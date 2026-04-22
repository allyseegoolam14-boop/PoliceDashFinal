const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');
const {
  client: supabase,
  uploadEvidenceObject,
  createEvidenceSignedUrl,
} = require('../utils/supabase');
const { analyzeEvidence } = require('../utils/evidence-analyzer');
const { emitRealtimeEvent } = require('../realtime');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const {
  sendApiError,
  createApiError,
  createValidationError,
} = require('../utils/api-error');
const {
  validateWith,
  ensureRequiredString,
  ensureEmail,
  ensureIsoDateIfPresent,
  ensureOptionalString,
  ensureEnum,
  ensureArrayIfPresent,
} = require('../middleware/validate');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 5,
  },
});

const ALLOWED_FILE_TYPES = [
  /^image\//i,
  /^video\//i,
  /^application\/pdf$/i,
  /^application\/msword$/i,
  /^application\/vnd.openxmlformats-officedocument.wordprocessingml.document$/i,
  /^text\/plain$/i,
];

function isAllowedFileType(mimeType) {
  return ALLOWED_FILE_TYPES.some((rule) => rule.test(mimeType || ''));
}

function toArray(value, fallback = []) {
  return Array.isArray(value) ? value : fallback;
}

function normalizeEvidenceArray(value, count, fillValue = null) {
  const array = Array.isArray(value) ? [...value] : [];
  while (array.length < count) {
    array.push(fillValue);
  }
  return array.slice(0, count);
}

function buildEvidenceAnalysisState(complaint, evidenceCount) {
  return {
    statusArray: normalizeEvidenceArray(complaint?.evidence_authenticity_status, evidenceCount, 'pending'),
    confidenceArray: normalizeEvidenceArray(complaint?.evidence_authenticity_confidence, evidenceCount, null),
    analysisArray: normalizeEvidenceArray(complaint?.evidence_analysis_results, evidenceCount, null),
    flaggedAtArray: normalizeEvidenceArray(complaint?.evidence_flagged_at, evidenceCount, null),
    verificationLogArray: normalizeEvidenceArray(complaint?.evidence_verification_log, evidenceCount, null),
  };
}

function extractPathFromMaybeUrl(value) {
  if (!value || typeof value !== 'string') return null;
  const marker = '/object/public/complaint-evidence/';
  if (!value.includes(marker)) return value;
  const [, path] = value.split(marker);
  return path || null;
}

function parsePagination(query) {
  const rawLimit = Number.parseInt(query.limit, 10);
  const rawOffset = Number.parseInt(query.offset, 10);

  const limit = Number.isNaN(rawLimit) ? 25 : Math.min(Math.max(rawLimit, 1), 100);
  const offset = Number.isNaN(rawOffset) ? 0 : Math.max(rawOffset, 0);

  return { limit, offset };
}

function isSupabaseNotFound(error) {
  return error?.code === 'PGRST116' || /no rows|0 rows/i.test(error?.message || '');
}

const COMPLAINT_STATUS_VALUES = ['submitted', 'under_review', 'resolved', 'closed'];

const validateCreateComplaint = validateWith((req) => {
  ensureRequiredString(req.body, 'citizen_name', 'citizen_name');
  ensureRequiredString(req.body, 'citizen_email', 'citizen_email');
  ensureRequiredString(req.body, 'description', 'description');
  ensureEmail(req.body, 'citizen_email', 'citizen_email');
  ensureIsoDateIfPresent(req.body, 'incident_date', 'incident_date');
  ensureOptionalString(req.body, 'location', 'location');
  ensureArrayIfPresent(req.body, 'evidence_urls', 'evidence_urls');
  ensureArrayIfPresent(req.body, 'evidence_paths', 'evidence_paths');
  ensureArrayIfPresent(req.body, 'evidence_file_names', 'evidence_file_names');
  ensureArrayIfPresent(req.body, 'evidence_mime_types', 'evidence_mime_types');
  ensureArrayIfPresent(req.body, 'evidence_sizes', 'evidence_sizes');
  ensureArrayIfPresent(req.body, 'evidence_uploaded_at', 'evidence_uploaded_at');
});

const validateStatusUpdate = validateWith((req) => {
  ensureRequiredString(req.body, 'status', 'status');
  ensureEnum(req.body, 'status', COMPLAINT_STATUS_VALUES, 'status');
  ensureOptionalString(req.body, 'findings', 'findings');
});

/**
 * Analyze evidence for a complaint asynchronously
 * Runs in the background without blocking the API response
 */
async function analyzeComplaintEvidenceAsync(complaintId, evidencePaths, evidenceMimeTypes, targetIndices = null) {
  if (!evidencePaths || evidencePaths.length === 0) {
    return;
  }

  try {
    console.log(`[ComplaintsRoute] Starting async evidence analysis for complaint ${complaintId}`);

    // Fetch current complaint to get existing analysis data
    const { data: complaint, error: fetchError } = await supabase
      .from('complaints')
      .select('evidence_authenticity_status, evidence_authenticity_confidence, evidence_analysis_results, evidence_flagged_at, evidence_verification_log')
      .eq('id', complaintId)
      .single();

    if (fetchError) {
      console.error(`[ComplaintsRoute] Failed to fetch complaint ${complaintId}:`, fetchError);
      return;
    }

    // Initialize or preserve existing analysis arrays
    const evidenceCount = Array.isArray(targetIndices)
      ? Math.max(...targetIndices) + 1
      : evidencePaths.length;
    const {
      statusArray,
      confidenceArray,
      analysisArray,
      flaggedAtArray,
    } = buildEvidenceAnalysisState(complaint, evidenceCount);

    // Analyze each evidence file
    for (let i = 0; i < evidencePaths.length; i++) {
      const path = evidencePaths[i];
      const mimeType = evidenceMimeTypes?.[i] || 'application/octet-stream';
      const evidenceIndex = Array.isArray(targetIndices) ? targetIndices[i] : i;

      console.log(`[ComplaintsRoute] Analyzing evidence ${evidenceIndex + 1}/${evidencePaths.length}: ${path} (${mimeType})`);

      const result = await analyzeEvidence(path, mimeType);

      // Update arrays with analysis result
      statusArray[evidenceIndex] = result.status;
      confidenceArray[evidenceIndex] = result.confidence;
      analysisArray[evidenceIndex] = result.analysis;
      flaggedAtArray[evidenceIndex] = result.flagged ? new Date().toISOString() : null;

      console.log(`[ComplaintsRoute] Evidence ${evidenceIndex + 1} analysis complete: ${result.status} (${result.confidence}% confidence)`);

      // Emit realtime event for each completed analysis
      emitRealtimeEvent('evidence:analyzed', {
        complaintId,
        evidenceIndex,
        authenticityStatus: result.status,
        confidenceScore: result.confidence,
        status: result.status,
        confidence: result.confidence,
        analysis: result.analysis || null,
        flagged: result.flagged,
      });
    }

    // Update complaint with all analysis results
    const { error: updateError } = await supabase
      .from('complaints')
      .update({
        evidence_authenticity_status: statusArray,
        evidence_authenticity_confidence: confidenceArray,
        evidence_analysis_results: analysisArray,
        evidence_flagged_at: flaggedAtArray,
        updated_at: new Date().toISOString(),
      })
      .eq('id', complaintId);

    if (updateError) {
      console.error(`[ComplaintsRoute] Failed to update complaint ${complaintId} with analysis results:`, updateError);
      return;
    }

    console.log(`[ComplaintsRoute] Evidence analysis complete for complaint ${complaintId}`);

    // Emit event that analysis is complete
    emitRealtimeEvent('evidence:analysis_complete', {
      complaintId,
      analyzedCount: evidencePaths.length,
      evidenceAuthenticityStatus: statusArray,
      evidenceAuthenticityConfidence: confidenceArray,
    });
  } catch (error) {
    console.error(`[ComplaintsRoute] Error analyzing evidence for complaint ${complaintId}:`, error);
  }
}


// Get all complaints (public - limited info)
router.get('/', async (req, res) => {
  try {
    const { limit, offset } = parsePagination(req.query);
    const { data, error } = await supabase
      .from('complaints')
      .select('id, status, created_at, incident_date')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Admin list with complete complaint details
router.get('/admin', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Get complaint by ID with full details (if public)
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (isSupabaseNotFound(error)) {
        throw createApiError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found');
      }
      throw error;
    }
    res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Create complaint (citizen submission)
router.post('/', validateCreateComplaint, async (req, res) => {
  try {
    const {
      citizen_name,
      citizen_email,
      description,
      incident_date,
      officer_id,
      location,
      evidence_urls,
      evidence_paths,
      evidence_file_names,
      evidence_mime_types,
      evidence_sizes,
      evidence_uploaded_at,
    } = req.body;
    const id = uuidv4();

    const parsedEvidencePaths = toArray(evidence_paths).map(extractPathFromMaybeUrl).filter(Boolean);
    const parsedEvidenceUrls = toArray(evidence_urls, parsedEvidencePaths);

    const evidencePaths = toArray(evidence_paths).map(extractPathFromMaybeUrl).filter(Boolean);
    const evidenceCount = evidencePaths.length;
    const evidenceStatus = evidenceCount > 0 ? Array(evidenceCount).fill('pending') : [];
    const evidenceConfidence = evidenceCount > 0 ? Array(evidenceCount).fill(null) : [];
    const analysisResults = evidenceCount > 0 ? Array(evidenceCount).fill(null) : [];
    const flaggedAt = evidenceCount > 0 ? Array(evidenceCount).fill(null) : [];
    const verificationLog = evidenceCount > 0 ? Array(evidenceCount).fill(null) : [];

    const payload = {
      id,
      citizen_name,
      citizen_email,
      description,
      incident_date,
      officer_id,
      location,
      evidence_urls: parsedEvidenceUrls,
      evidence_paths: evidencePaths,
      evidence_file_names: toArray(evidence_file_names),
      evidence_mime_types: toArray(evidence_mime_types),
      evidence_sizes: toArray(evidence_sizes),
      evidence_uploaded_at: toArray(evidence_uploaded_at),
      evidence_authenticity_status: evidenceStatus,
      evidence_authenticity_confidence: evidenceConfidence,
      evidence_analysis_results: analysisResults,
      evidence_flagged_at: flaggedAt,
      evidence_verification_log: verificationLog,
      status: 'submitted',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let data;
    let error;

    ({ data, error } = await supabase.from('complaints').insert([payload]).select());

    if (error && /evidence_paths|evidence_file_names|evidence_mime_types|evidence_sizes|evidence_uploaded_at/i.test(error.message || '')) {
      // Backward compatibility when migration hasn't been applied yet.
      ({ data, error } = await supabase
        .from('complaints')
        .insert([
          {
            id,
            citizen_name,
            citizen_email,
            description,
            incident_date,
            officer_id,
            location,
            evidence_urls: parsedEvidenceUrls,
            status: 'submitted',
            created_at: payload.created_at,
            updated_at: payload.updated_at,
          },
        ])
        .select());
    }

    if (error) throw error;
    emitRealtimeEvent('complaint:submitted', {
      complaintId: data[0].id,
      status: data[0].status,
      location: data[0].location,
      incidentDate: data[0].incident_date,
    });

    // Trigger async evidence analysis if evidence was provided
    if (evidencePaths.length > 0) {
      const mimeTypes = toArray(evidence_mime_types);
      analyzeComplaintEvidenceAsync(data[0].id, evidencePaths, mimeTypes).catch((error) => {
        console.error(`[ComplaintsRoute] Unhandled error in evidence analysis for complaint ${data[0].id}:`, error);
      });
    }

    res.status(201).json(data[0]);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Upload complaint evidence files
router.post('/evidence', upload.array('evidence', 5), async (req, res) => {
  try {
    const files = req.files || [];

    if (!files.length) {
      throw createValidationError('No evidence files were uploaded', { field: 'evidence' });
    }

    const uploadResults = await Promise.all(
      files.map(async (file) => {
        if (!isAllowedFileType(file.mimetype)) {
          throw createValidationError(`Unsupported file type: ${file.mimetype}`, {
            fileName: file.originalname,
            mimeType: file.mimetype,
          });
        }

        const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        const filePath = `evidence/${Date.now()}-${uuidv4()}-${safeName}`;

        await uploadEvidenceObject(filePath, file);

        return {
          path: filePath,
          file_name: safeName,
          mime_type: file.mimetype,
          size_bytes: file.size,
          uploaded_at: new Date().toISOString(),
        };
      })
    );

    return res.status(201).json({ files: uploadResults });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Get complaint status by complaint ID
router.get('/:id/status', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('complaints')
      .select('id, status, updated_at, findings')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (isSupabaseNotFound(error)) {
        throw createApiError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found');
      }
      throw error;
    }
    res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Update complaint status (admin only)
router.patch('/:id/status', requireAuth, requireAdmin, validateStatusUpdate, async (req, res) => {
  try {
    const { status, findings } = req.body;

    const { data, error } = await supabase
      .from('complaints')
      .update({ status, findings, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select();

    if (error) throw error;
    emitRealtimeEvent('complaint:status-updated', {
      complaintId: data[0].id,
      status: data[0].status,
      findings: data[0].findings,
    });
    res.json(data[0]);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Get signed evidence URL for admin investigation
router.get('/:id/evidence/:index', requireAuth, requireAdmin, async (req, res) => {
  try {
    const index = Number(req.params.index);
    if (Number.isNaN(index) || index < 0) {
      throw createValidationError('Evidence index must be a valid non-negative integer', {
        field: 'index',
      });
    }

    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      if (isSupabaseNotFound(error)) {
        throw createApiError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found');
      }
      throw error;
    }

    const pathFromPaths = toArray(data.evidence_paths)[index];
    const pathFromUrls = extractPathFromMaybeUrl(toArray(data.evidence_urls)[index]);
    const filePath = pathFromPaths || pathFromUrls;

    if (!filePath) {
      return sendApiError(
        res,
        req,
        createValidationError('Evidence file not found for this complaint index', {
          complaintId: req.params.id,
          index,
        })
      );
    }

    const signedUrl = await createEvidenceSignedUrl(filePath);

    return res.json({
      signedUrl,
      path: filePath,
      fileName: toArray(data.evidence_file_names)[index] || null,
      mimeType: toArray(data.evidence_mime_types)[index] || null,
      authenticityStatus: toArray(data.evidence_authenticity_status || [])[index] || null,
      authenticityConfidence: toArray(data.evidence_authenticity_confidence || [])[index] || null,
      analysisResults: toArray(data.evidence_analysis_results || [])[index] || null,
      expiresIn: Number(process.env.SIGNED_URL_EXPIRES_IN || 900),
    });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Verify/override evidence authenticity (admin only)
router.patch('/:id/verify-evidence/:index', requireAuth, requireAdmin, async (req, res) => {
  try {
    const complaintId = req.params.id;
    const index = Number(req.params.index);
    const { verified_status, reason } = req.body;

    if (Number.isNaN(index) || index < 0) {
      throw createValidationError('Evidence index must be a valid non-negative integer', {
        field: 'index',
      });
    }

    if (!['genuine', 'suspicious', 'likely_fabricated'].includes(verified_status)) {
      throw createValidationError('Invalid verification status', {
        field: 'verified_status',
      });
    }

    const { data: complaint, error: fetchError } = await supabase
      .from('complaints')
      .select('evidence_authenticity_status, evidence_verification_log')
      .eq('id', complaintId)
      .single();

    if (fetchError) {
      if (isSupabaseNotFound(fetchError)) {
        throw createApiError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found');
      }
      throw fetchError;
    }

    const evidenceCount = Math.max(
      toArray(complaint.evidence_authenticity_status).length,
      toArray(complaint.evidence_verification_log).length,
      index + 1
    );
    const { statusArray: statuses, verificationLogArray: logs } = buildEvidenceAnalysisState(
      complaint,
      evidenceCount
    );

    if (index >= statuses.length) {
      throw createValidationError('Evidence index is out of bounds', {
        field: 'index',
      });
    }

    const originalStatus = statuses[index];
    statuses[index] = verified_status;

    const logEntry = {
      verified_by: req.authUser?.id || 'unknown',
      verified_by_name: req.authUser?.name || 'Unknown',
      verified_status,
      reason: reason || null,
      verified_at: new Date().toISOString(),
      original_status: originalStatus,
    };
    logs[index] = logEntry;

    const { data: updated, error: updateError } = await supabase
      .from('complaints')
      .update({
        evidence_authenticity_status: statuses,
        evidence_verification_log: logs,
        updated_at: new Date().toISOString(),
      })
      .eq('id', complaintId)
      .select();

    if (updateError) throw updateError;

    emitRealtimeEvent('evidence:verified', {
      complaintId,
      index,
      verified_status,
      verified_by: req.authUser?.name || 'Unknown',
    });

    res.json({
      success: true,
      complaint: updated[0],
    });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Re-analyze one evidence file (admin only)
router.post('/:id/reverify-evidence/:index', requireAuth, requireAdmin, async (req, res) => {
  try {
    const complaintId = req.params.id;
    const index = Number(req.params.index);

    if (Number.isNaN(index) || index < 0) {
      throw createValidationError('Evidence index must be a valid non-negative integer', {
        field: 'index',
      });
    }

    const { data: complaint, error: fetchError } = await supabase
      .from('complaints')
      .select('evidence_paths, evidence_mime_types, evidence_authenticity_status, evidence_authenticity_confidence, evidence_analysis_results, evidence_flagged_at, evidence_verification_log')
      .eq('id', complaintId)
      .single();

    if (fetchError) {
      if (isSupabaseNotFound(fetchError)) {
        throw createApiError(404, 'COMPLAINT_NOT_FOUND', 'Complaint not found');
      }
      throw fetchError;
    }

    const evidencePaths = toArray(complaint.evidence_paths);
    const evidenceMimeTypes = toArray(complaint.evidence_mime_types);
    const {
      statusArray: statuses,
      confidenceArray: confidences,
      analysisArray: analysisResults,
      flaggedAtArray: flaggedAt,
      verificationLogArray: verificationLog,
    } = buildEvidenceAnalysisState(complaint, evidencePaths.length);

    if (index >= evidencePaths.length) {
      throw createValidationError('Evidence index is out of bounds', {
        field: 'index',
      });
    }

    statuses[index] = 'pending';
    confidences[index] = null;
    analysisResults[index] = null;
    flaggedAt[index] = null;
    verificationLog[index] = {
      requested_by: req.authUser?.id || 'unknown',
      requested_by_name: req.authUser?.name || 'Unknown',
      requested_at: new Date().toISOString(),
      action: 'reanalysis_requested',
    };

    const { data: updated, error: updateError } = await supabase
      .from('complaints')
      .update({
        evidence_authenticity_status: statuses,
        evidence_authenticity_confidence: confidences,
        evidence_analysis_results: analysisResults,
        evidence_flagged_at: flaggedAt,
        evidence_verification_log: verificationLog,
        updated_at: new Date().toISOString(),
      })
      .eq('id', complaintId)
      .select();

    if (updateError) throw updateError;

    analyzeComplaintEvidenceAsync(
      complaintId,
      [evidencePaths[index]],
      [evidenceMimeTypes[index]],
      [index]
    ).catch((error) => {
      console.error(`[ComplaintsRoute] Error re-analyzing evidence index ${index} for complaint ${complaintId}:`, error);
    });

    emitRealtimeEvent('evidence:reanalysis_requested', {
      complaintId,
      index,
    });

    res.json({
      success: true,
      message: `Evidence index ${index} is being re-analyzed`,
      complaint: updated[0],
    });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

// Re-analyze all evidence (admin only) - trigger batch re-analysis with updated detection
router.post('/admin/reanalyze-all', async (req, res) => {
  try {
    // Allow without auth in development; in production add requireAuth, requireAdmin
    console.log('[ComplaintsRoute] Admin triggered re-analysis of all evidence');

    // Fetch all complaints with evidence
    const { data: complaints, error: fetchError } = await supabase
      .from('complaints')
      .select('id, evidence_paths, evidence_mime_types')
      .not('evidence_paths', 'is', null);

    if (fetchError) throw fetchError;

    if (!complaints || complaints.length === 0) {
      return res.json({
        success: true,
        message: 'No evidence found to re-analyze',
        processed: 0,
      });
    }

    let processedCount = 0;

    // Trigger async re-analysis for each complaint
    for (const complaint of complaints) {
      const evidencePaths = toArray(complaint.evidence_paths);
      const evidenceMimeTypes = toArray(complaint.evidence_mime_types);

      if (evidencePaths.length > 0) {
        processedCount += evidencePaths.length;

        // Reset all evidence analysis status to pending for re-analysis
        const resetStatus = Array(evidencePaths.length).fill('pending');
        const resetConfidence = Array(evidencePaths.length).fill(null);
        const resetResults = Array(evidencePaths.length).fill(null);
        const resetFlaggedAt = Array(evidencePaths.length).fill(null);

        await supabase
          .from('complaints')
          .update({
            evidence_authenticity_status: resetStatus,
            evidence_authenticity_confidence: resetConfidence,
            evidence_analysis_results: resetResults,
            evidence_flagged_at: resetFlaggedAt,
            updated_at: new Date().toISOString(),
          })
          .eq('id', complaint.id);

        // Trigger async re-analysis with fresh detection
        analyzeComplaintEvidenceAsync(complaint.id, evidencePaths, evidenceMimeTypes).catch((error) => {
          console.error(`[ComplaintsRoute] Error re-analyzing evidence for complaint ${complaint.id}:`, error);
        });
      }
    }

    res.json({
      success: true,
      message: `Re-analysis triggered for ${processedCount} evidence file(s) across ${complaints.length} complaint(s)`,
      processed: processedCount,
      complaints: complaints.length,
    });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

module.exports = router;
