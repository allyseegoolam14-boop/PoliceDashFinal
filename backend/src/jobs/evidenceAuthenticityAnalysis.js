/**
 * Evidence Authenticity Analysis Job
 * Periodically processes pending evidence and analyzes for authenticity
 * Runs as a background job, updating complaint records with analysis results
 */

const { analyzeEvidence } = require('../utils/evidence-analyzer');
const { createClient } = require('@supabase/supabase-js');
const { emitRealtimeEvent } = require('../realtime');

// Initialize Supabase
let supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY
);

const JOB_NAME = 'evidenceAuthenticityAnalysis';
const BATCH_SIZE = 5; // Process up to 5 files per job run
const MAX_RETRIES = 3;

/**
 * Find complaints with pending evidence analysis
 */
async function fetchPendingEvidenceAnalysis() {
  try {
    // First, try to find complaints with 'pending' status
    let { data: complaints, error } = await supabase
      .from('complaints')
      .select(`
        id,
        evidence_urls,
        evidence_paths,
        evidence_file_names,
        evidence_mime_types,
        evidence_authenticity_status,
        evidence_authenticity_confidence,
        evidence_analysis_results,
        evidence_flagged_at,
        evidence_sizes
      `)
      .contains('evidence_authenticity_status', ['pending'])
      .limit(BATCH_SIZE);

    if (error) {
      throw new Error(`Failed to fetch pending evidence: ${error.message}`);
    }

    // If we didn't find enough pending analyses, also look for complaints with evidence but no authenticity status
    if (!complaints || complaints.length < BATCH_SIZE) {
      const additionalLimit = BATCH_SIZE - (complaints?.length || 0);
      
      // Get all complaints with evidence
      const { data: allWithEvidence, error: evidenceError } = await supabase
        .from('complaints')
        .select(`
          id,
          evidence_urls,
          evidence_paths,
          evidence_file_names,
          evidence_mime_types,
          evidence_authenticity_status,
          evidence_authenticity_confidence,
          evidence_analysis_results,
          evidence_flagged_at,
          evidence_sizes
        `)
        .or('evidence_urls.not.is.null,evidence_paths.not.is.null')
        .limit(additionalLimit * 2); // Get more to filter client-side

      if (!evidenceError && allWithEvidence) {
        // Filter client-side for complaints that need analysis
        const additionalComplaints = allWithEvidence.filter(complaint => {
          const evidenceCount = Math.max(
            Array.isArray(complaint.evidence_urls) ? complaint.evidence_urls.length : 0,
            Array.isArray(complaint.evidence_paths) ? complaint.evidence_paths.length : 0
          );
          const statusCount = Array.isArray(complaint.evidence_authenticity_status) ? complaint.evidence_authenticity_status.length : 0;
          return evidenceCount > statusCount; // Has evidence but not all analyzed
        }).slice(0, additionalLimit);
        
        complaints = [...(complaints || []), ...additionalComplaints];
      }
    }

    return complaints || [];
  } catch (error) {
    console.error(`[${JOB_NAME}] Failed to fetch pending complaints:`, error);
    return [];
  }
}

/**
 * Process evidence analysis for a single complaint
 */
async function processComplaintEvidence(complaint) {
  try {
    console.log(`[${JOB_NAME}] Processing complaint ${complaint.id}`);

    const {
      id: complaintId,
      evidence_paths: paths,
      evidence_file_names: fileNames,
      evidence_mime_types: mimeTypes,
      evidence_authenticity_status: status,
      evidence_authenticity_confidence,
      evidence_analysis_results,
      evidence_flagged_at,
      evidence_sizes: sizes
    } = complaint;

    if (!paths || paths.length === 0) {
      console.warn(`[${JOB_NAME}] Complaint ${complaintId} has no evidence paths`);
      return;
    }

    // Find indices of evidence that hasn't been analyzed yet
    // If status array is empty or shorter than evidence array, analyze all evidence
    const evidenceCount = paths.length;
    const statusCount = Array.isArray(status) ? status.length : 0;
    
    let pendingIndices = [];
    if (statusCount < evidenceCount) {
      // Status array is shorter than evidence, analyze missing indices
      pendingIndices = Array.from({ length: evidenceCount }, (_, i) => i).filter(i => i >= statusCount || !status[i] || status[i] === '');
    } else {
      // Check for empty/null status entries
      pendingIndices = status
        .map((s, idx) => (!s || s === '' ? idx : -1))
        .filter(idx => idx !== -1);
    }

    if (pendingIndices.length === 0) {
      console.log(`[${JOB_NAME}] No unanalyzed evidence found for complaint ${complaintId}`);
      return;
    }

    // Analyze each pending evidence file
    const updates = {
      authenticity_status: Array.isArray(status) ? [...status] : Array(paths.length).fill('pending'),
      authenticity_confidence: Array.isArray(evidence_authenticity_confidence)
        ? [...evidence_authenticity_confidence]
        : Array(paths.length).fill(null),
      analysis_results: Array.isArray(evidence_analysis_results)
        ? [...evidence_analysis_results]
        : Array(paths.length).fill(null),
      flagged_at: Array.isArray(evidence_flagged_at)
        ? [...evidence_flagged_at]
        : Array(paths.length).fill(null)
    };

    while (updates.authenticity_status.length < paths.length) updates.authenticity_status.push('pending');
    while (updates.authenticity_confidence.length < paths.length) updates.authenticity_confidence.push(null);
    while (updates.analysis_results.length < paths.length) updates.analysis_results.push(null);
    while (updates.flagged_at.length < paths.length) updates.flagged_at.push(null);

    for (const idx of pendingIndices) {
      try {
        const path = paths[idx];
        const mimeType = mimeTypes?.[idx] || 'application/octet-stream';
        const fileName = fileNames?.[idx] || `evidence-${idx}`;

        console.log(`[${JOB_NAME}] Analyzing evidence: ${fileName} (${mimeType})`);

        // Run analysis
        const analysisResult = await analyzeEvidence(path, mimeType);

        // Update results
        updates.authenticity_status[idx] = analysisResult.status;
        updates.authenticity_confidence[idx] = analysisResult.confidence;
        updates.analysis_results[idx] = {
          ...analysisResult.analysis,
          flagged: analysisResult.flagged,
          file_name: fileName,
          analysis_version: 1
        };

        if (analysisResult.status !== 'genuine') {
          updates.flagged_at[idx] = new Date().toISOString();
        }

        console.log(
          `[${JOB_NAME}] Analysis complete: ${fileName} -> ${analysisResult.status} (${analysisResult.confidence}%)`
        );
      } catch (error) {
        console.error(
          `[${JOB_NAME}] Error analyzing evidence at index ${idx}:`,
          error
        );

        // Mark as analysis failed
        updates.authenticity_status[idx] = 'analysis_failed';
        updates.analysis_results[idx] = {
          error: error.message,
          timestamp: new Date().toISOString(),
          file_name: fileNames?.[idx] || `evidence-${idx}`
        };
      }
    }

    // Update complaint in database
    const { error: updateError } = await supabase
      .from('complaints')
      .update({
        evidence_authenticity_status: updates.authenticity_status,
        evidence_authenticity_confidence: updates.authenticity_confidence,
        evidence_analysis_results: updates.analysis_results,
        evidence_flagged_at: updates.flagged_at,
        updated_at: new Date().toISOString()
      })
      .eq('id', complaintId);

    if (updateError) {
      throw new Error(`Failed to update complaint: ${updateError.message}`);
    }

    console.log(`[${JOB_NAME}] Complaint ${complaintId} updated successfully`);

    // Emit realtime event for evidence analysis completion
    emitRealtimeEvent('evidence:analysis-completed', {
      complaintId,
      authenticityStatus: updates.authenticity_status,
      confidenceScore: updates.authenticity_confidence,
      evidenceAuthenticityStatus: updates.authenticity_status,
      evidenceAuthenticityConfidence: updates.authenticity_confidence,
      evidenceAnalysisResults: updates.analysis_results,
      evidenceFlaggedAt: updates.flagged_at,
    });
  } catch (error) {
    console.error(`[${JOB_NAME}] Error processing complaint:`, error);
  }
}

/**
 * Main job function
 */
async function run() {
  try {
    console.log(`[${JOB_NAME}] Starting evidence authenticity analysis job`);

    const complaints = await fetchPendingEvidenceAnalysis();

    if (complaints.length === 0) {
      console.log(`[${JOB_NAME}] No pending evidence to analyze`);
      return;
    }

    console.log(`[${JOB_NAME}] Found ${complaints.length} complaints with pending analysis`);

    // Process each complaint
    for (const complaint of complaints) {
      await processComplaintEvidence(complaint);
    }

    console.log(`[${JOB_NAME}] Job completed`);
  } catch (error) {
    console.error(`[${JOB_NAME}] Job failed:`, error);
    throw error;
  }
}

/**
 * Start the job on a fixed interval.
 * Returns a cleanup function that stops the job.
 */
function startEvidenceAuthenticityAnalysis(supabaseClient) {
  if (!supabaseClient) {
    console.warn(`[${JOB_NAME}] No supabase client provided — evidence analysis disabled.`);
    return () => {};
  }

  supabase = supabaseClient;

  console.log(`[${JOB_NAME}] Started — interval: 5 minutes`);
  run();
  const intervalId = setInterval(async () => {
    try {
      await run();
    } catch (error) {
      console.error(`[${JOB_NAME}] Scheduled job failed:`, error);
    }
  }, 5 * 60 * 1000);

  return () => {
    clearInterval(intervalId);
    console.log(`[${JOB_NAME}] Stopped.`);
  };
}

module.exports = {
  run,
  startEvidenceAuthenticityAnalysis,
  JOB_NAME
};
