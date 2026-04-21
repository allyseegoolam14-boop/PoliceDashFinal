const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const {
  client: supabase,
  uploadStorageObject,
  createSignedStorageUrl,
} = require('../utils/supabase');
const { requireAuth, requireOfficerOrAdmin } = require('../middleware/auth');
const {
  sendApiError,
  createApiError,
  createValidationError,
} = require('../utils/api-error');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 250 * 1024 * 1024,
    files: 1,
  },
});

const ALLOWED_RECORDING_TYPES = [
  /^video\//i,
  /^audio\//i,
  /^application\/octet-stream$/i,
];

const ALLOWED_STATUSES = new Set([
  'uploaded',
  'under_review',
  'approved',
  'rejected',
  'archived',
]);

function isAllowedRecordingType(mimeType) {
  return ALLOWED_RECORDING_TYPES.some((rule) => rule.test(mimeType || ''));
}

function canAccessRecording(user, recording) {
  if (!user || !recording) return false;
  return user.role === 'admin' || recording.officer_id === user.id;
}

router.use(requireAuth, requireOfficerOrAdmin);

router.post('/upload', upload.single('recording'), async (req, res) => {
  try {
    const file = req.file;
    const { recorded_at, notes, incident_id, status } = req.body;

    if (!file) {
      throw createValidationError('Recording file is required', { field: 'recording' });
    }

    if (!recorded_at) {
      throw createValidationError('recorded_at is required', { field: 'recorded_at' });
    }

    const parsedRecordedAt = new Date(recorded_at);
    if (Number.isNaN(parsedRecordedAt.getTime())) {
      throw createValidationError('recorded_at must be a valid date/time', { field: 'recorded_at' });
    }

    if (!isAllowedRecordingType(file.mimetype)) {
      throw createValidationError(`Unsupported recording type: ${file.mimetype}`, {
        fileName: file.originalname,
        mimeType: file.mimetype,
      });
    }

    const normalizedStatus = status || 'uploaded';
    if (!ALLOWED_STATUSES.has(normalizedStatus)) {
      throw createValidationError('Invalid status value', {
        field: 'status',
        allowedValues: Array.from(ALLOWED_STATUSES),
      });
    }

    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const recordingPath = `dashcam/${req.authUser.id}/${Date.now()}-${uuidv4()}-${safeName}`;

    await uploadStorageObject(recordingPath, file);

    const payload = {
      id: uuidv4(),
      officer_id: req.authUser.id,
      incident_id: incident_id || null,
      recording_path: recordingPath,
      file_name: safeName,
      mime_type: file.mimetype,
      size_bytes: file.size,
      recorded_at: parsedRecordedAt.toISOString(),
      notes: notes || null,
      status: normalizedStatus,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('dashcam_recordings')
      .insert([payload])
      .select('id, officer_id, incident_id, file_name, mime_type, size_bytes, recorded_at, notes, status, created_at, updated_at')
      .single();

    if (error) throw error;

    return res.status(201).json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.get('/', async (req, res) => {
  try {
    const { status, officer_id, start_date, end_date } = req.query;

    let query = supabase
      .from('dashcam_recordings')
      .select('id, officer_id, incident_id, file_name, mime_type, size_bytes, recorded_at, notes, status, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);

    if (req.authUser.role === 'admin') {
      if (officer_id) query = query.eq('officer_id', officer_id);
    } else {
      query = query.eq('officer_id', req.authUser.id);
    }

    if (start_date) query = query.gte('recorded_at', start_date);
    if (end_date) query = query.lte('recorded_at', end_date);

    const { data, error } = await query;
    if (error) throw error;

    return res.json(data || []);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.get('/:id/signed-url', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('dashcam_recordings')
      .select('id, officer_id, recording_path, file_name, mime_type, size_bytes, recorded_at, notes, status, created_at, updated_at')
      .eq('id', req.params.id)
      .single();

    if (error || !data) {
      throw createApiError(404, 'RECORDING_NOT_FOUND', 'Recording not found');
    }

    if (!canAccessRecording(req.authUser, data)) {
      throw createApiError(403, 'RECORDING_ACCESS_DENIED', 'You are not allowed to access this recording');
    }

    const signedUrl = await createSignedStorageUrl(data.recording_path);
    return res.json({ signedUrl, recording: data });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { status, notes, incident_id, recorded_at } = req.body;

    const { data: existing, error: existingError } = await supabase
      .from('dashcam_recordings')
      .select('id, officer_id')
      .eq('id', req.params.id)
      .single();

    if (existingError || !existing) {
      throw createApiError(404, 'RECORDING_NOT_FOUND', 'Recording not found');
    }

    if (!canAccessRecording(req.authUser, existing)) {
      throw createApiError(403, 'RECORDING_ACCESS_DENIED', 'You are not allowed to modify this recording');
    }

    const updates = {
      updated_at: new Date().toISOString(),
    };

    if (typeof status !== 'undefined') {
      if (!ALLOWED_STATUSES.has(status)) {
        throw createValidationError('Invalid status value', {
          field: 'status',
          allowedValues: Array.from(ALLOWED_STATUSES),
        });
      }
      updates.status = status;
    }

    if (typeof notes !== 'undefined') updates.notes = notes || null;
    if (typeof incident_id !== 'undefined') updates.incident_id = incident_id || null;

    if (typeof recorded_at !== 'undefined') {
      const parsedRecordedAt = new Date(recorded_at);
      if (Number.isNaN(parsedRecordedAt.getTime())) {
        throw createValidationError('recorded_at must be a valid date/time', { field: 'recorded_at' });
      }
      updates.recorded_at = parsedRecordedAt.toISOString();
    }

    const { data, error } = await supabase
      .from('dashcam_recordings')
      .update(updates)
      .eq('id', req.params.id)
      .select('id, officer_id, incident_id, file_name, mime_type, size_bytes, recorded_at, notes, status, created_at, updated_at')
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { data: existing, error: existingError } = await supabase
      .from('dashcam_recordings')
      .select('id, officer_id')
      .eq('id', req.params.id)
      .single();

    if (existingError || !existing) {
      throw createApiError(404, 'RECORDING_NOT_FOUND', 'Recording not found');
    }

    if (!canAccessRecording(req.authUser, existing)) {
      throw createApiError(403, 'RECORDING_ACCESS_DENIED', 'You are not allowed to archive this recording');
    }

    const { data, error } = await supabase
      .from('dashcam_recordings')
      .update({
        status: 'archived',
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .select('id, officer_id, incident_id, file_name, mime_type, size_bytes, recorded_at, notes, status, created_at, updated_at')
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

module.exports = router;
