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
    fileSize: 25 * 1024 * 1024,
    files: 1,
  },
});

const ACTIVE_STREAM_STATUSES = new Set(['initializing', 'active', 'finalizing']);
const ALLOWED_STREAM_STATUSES = new Set(['initializing', 'active', 'finalizing', 'completed', 'failed']);
const HEARTBEAT_TIMEOUT_SECONDS = Number(process.env.STREAM_HEARTBEAT_TIMEOUT_SECONDS || 25);
const FAIL_TIMEOUT_SECONDS = Number(process.env.STREAM_FAIL_TIMEOUT_SECONDS || 90);

function computeHeartbeatAgeSeconds(value) {
  if (!value) return null;
  const timestampMs = new Date(value).getTime();
  if (!Number.isFinite(timestampMs)) return null;
  return Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
}

function annotateStreamHealth(stream) {
  const heartbeatAgeSeconds = computeHeartbeatAgeSeconds(stream?.last_heartbeat_at);
  const isActive = ACTIVE_STREAM_STATUSES.has(stream?.status);
  const isPotentiallyStale =
    heartbeatAgeSeconds !== null &&
    heartbeatAgeSeconds > HEARTBEAT_TIMEOUT_SECONDS &&
    isActive;

  const secondsUntilAutoFail =
    isPotentiallyStale
      ? Math.max(0, FAIL_TIMEOUT_SECONDS - heartbeatAgeSeconds)
      : null;

  return {
    ...stream,
    heartbeat_age_seconds: heartbeatAgeSeconds,
    is_stale: isPotentiallyStale,
    stale_timeout_seconds: HEARTBEAT_TIMEOUT_SECONDS,
    fail_timeout_seconds: FAIL_TIMEOUT_SECONDS,
    seconds_until_auto_fail: secondsUntilAutoFail,
  };
}

function canAccessStream(user, stream) {
  if (!user || !stream) return false;
  return user.role === 'admin' || stream.officer_id === user.id;
}

async function fetchStreamById(streamId) {
  const { data, error } = await supabase
    .from('live_streams')
    .select('id, officer_id, incident_id, device_id, status, started_at, ended_at, last_heartbeat_at, notes, created_at, updated_at')
    .eq('id', streamId)
    .single();

  if (error || !data) {
    throw createApiError(404, 'STREAM_NOT_FOUND', 'Stream not found');
  }

  return data;
}

router.use(requireAuth, requireOfficerOrAdmin);

router.post('/init', async (req, res) => {
  try {
    const { incident_id, device_id, notes } = req.body || {};

    if (device_id && String(device_id).length > 100) {
      throw createValidationError('device_id must be 100 characters or less', {
        field: 'device_id',
      });
    }

    const payload = {
      id: uuidv4(),
      officer_id: req.authUser.id,
      incident_id: incident_id || null,
      device_id: device_id || null,
      notes: notes || null,
      status: 'initializing',
      started_at: new Date().toISOString(),
      last_heartbeat_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('live_streams')
      .insert([payload])
      .select('id, officer_id, incident_id, device_id, status, started_at, ended_at, last_heartbeat_at, notes, created_at, updated_at')
      .single();

    if (error) throw error;

    return res.status(201).json({
      ...annotateStreamHealth(data),
      uploadPathPrefix: `streams/${data.id}`,
    });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.get('/', async (req, res) => {
  try {
    const { status = 'active', includeCompleted = 'false' } = req.query;

    let query = supabase
      .from('live_streams')
      .select('id, officer_id, incident_id, device_id, status, started_at, ended_at, last_heartbeat_at, notes, created_at, updated_at')
      .order('started_at', { ascending: false });

    if (req.authUser.role !== 'admin') {
      query = query.eq('officer_id', req.authUser.id);
    }

    if (status && status !== 'all') {
      if (!ALLOWED_STREAM_STATUSES.has(String(status))) {
        throw createValidationError('Invalid status value', {
          field: 'status',
          allowedValues: Array.from(ALLOWED_STREAM_STATUSES),
        });
      }
      query = query.eq('status', status);
    } else if (String(includeCompleted).toLowerCase() !== 'true') {
      query = query.in('status', ['initializing', 'active', 'finalizing']);
    }

    const { data, error } = await query;
    if (error) throw error;

    return res.json((data || []).map(annotateStreamHealth));
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.get('/:id', async (req, res) => {
  try {
    const stream = await fetchStreamById(req.params.id);

    if (!canAccessStream(req.authUser, stream)) {
      throw createApiError(403, 'STREAM_ACCESS_DENIED', 'You are not allowed to access this stream');
    }

    const { data: segments, error: segmentsError } = await supabase
      .from('stream_segments')
      .select('id, sequence_index, file_name, mime_type, size_bytes, duration_ms, uploaded_at')
      .eq('stream_id', stream.id)
      .order('sequence_index', { ascending: true })
      .limit(50);

    if (segmentsError) throw segmentsError;

    return res.json({
      ...annotateStreamHealth(stream),
      segmentCount: (segments || []).length,
      latestSegments: segments || [],
    });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.post('/:id/heartbeat', async (req, res) => {
  try {
    const stream = await fetchStreamById(req.params.id);

    if (!canAccessStream(req.authUser, stream)) {
      throw createApiError(403, 'STREAM_ACCESS_DENIED', 'You are not allowed to update heartbeat for this stream');
    }

    if (!ACTIVE_STREAM_STATUSES.has(stream.status)) {
      throw createApiError(409, 'STREAM_NOT_ACTIVE', 'Cannot heartbeat a non-active stream');
    }

    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('live_streams')
      .update({
        last_heartbeat_at: now,
        updated_at: now,
        status: stream.status === 'initializing' ? 'active' : stream.status,
      })
      .eq('id', stream.id)
      .select('id, officer_id, incident_id, device_id, status, started_at, ended_at, last_heartbeat_at, notes, created_at, updated_at')
      .single();

    if (error) throw error;

    return res.json(annotateStreamHealth(data));
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.post('/:id/segment', upload.single('segment'), async (req, res) => {
  try {
    const file = req.file;
    const { sequence_index, duration_ms, heartbeat = true } = req.body || {};

    if (!file) {
      throw createValidationError('Segment file is required', { field: 'segment' });
    }

    const stream = await fetchStreamById(req.params.id);

    if (!canAccessStream(req.authUser, stream)) {
      throw createApiError(403, 'STREAM_ACCESS_DENIED', 'You are not allowed to upload to this stream');
    }

    if (!ACTIVE_STREAM_STATUSES.has(stream.status)) {
      throw createApiError(409, 'STREAM_NOT_WRITABLE', 'Stream is not accepting new segments');
    }

    const parsedSequence = Number(sequence_index);
    if (!Number.isInteger(parsedSequence) || parsedSequence < 0) {
      throw createValidationError('sequence_index must be an integer >= 0', {
        field: 'sequence_index',
      });
    }

    const parsedDuration = typeof duration_ms === 'undefined' ? null : Number(duration_ms);
    if (parsedDuration !== null && (!Number.isFinite(parsedDuration) || parsedDuration <= 0)) {
      throw createValidationError('duration_ms must be a number > 0 when provided', {
        field: 'duration_ms',
      });
    }

    const extension = (file.originalname.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const safeFileName = `${String(parsedSequence).padStart(8, '0')}.${extension}`;
    const segmentPath = `streams/${stream.id}/segments/${safeFileName}`;

    const { data: existingSegment, error: existingError } = await supabase
      .from('stream_segments')
      .select('id, sequence_index, file_name, uploaded_at')
      .eq('stream_id', stream.id)
      .eq('sequence_index', parsedSequence)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existingSegment) {
      return res.status(200).json({
        streamId: stream.id,
        segmentId: existingSegment.id,
        sequenceIndex: existingSegment.sequence_index,
        duplicate: true,
        heartbeat_age_seconds: computeHeartbeatAgeSeconds(stream.last_heartbeat_at),
      });
    }

    await uploadStorageObject(segmentPath, {
      buffer: file.buffer,
      mimetype: file.mimetype || 'application/octet-stream',
    });

    const now = new Date().toISOString();
    const payload = {
      id: uuidv4(),
      stream_id: stream.id,
      sequence_index: parsedSequence,
      segment_path: segmentPath,
      file_name: safeFileName,
      mime_type: file.mimetype || 'application/octet-stream',
      size_bytes: file.size,
      duration_ms: parsedDuration,
      uploaded_at: now,
      created_at: now,
    };

    const { data, error } = await supabase
      .from('stream_segments')
      .insert([payload])
      .select('id, stream_id, sequence_index, file_name, mime_type, size_bytes, duration_ms, uploaded_at')
      .single();

    if (error) throw error;

    const streamUpdates = {
      updated_at: now,
      status: stream.status === 'initializing' ? 'active' : stream.status,
    };

    if (String(heartbeat).toLowerCase() !== 'false') {
      streamUpdates.last_heartbeat_at = now;
    }

    const { error: updateError } = await supabase
      .from('live_streams')
      .update(streamUpdates)
      .eq('id', stream.id);

    if (updateError) throw updateError;

    return res.status(201).json({
      streamId: stream.id,
      segment: data,
      duplicate: false,
      heartbeat_age_seconds: 0,
    });
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.get('/:id/manifest', async (req, res) => {
  try {
    const stream = await fetchStreamById(req.params.id);

    if (!canAccessStream(req.authUser, stream)) {
      throw createApiError(403, 'STREAM_ACCESS_DENIED', 'You are not allowed to access this stream');
    }

    const { data: segments, error } = await supabase
      .from('stream_segments')
      .select('sequence_index, segment_path, duration_ms')
      .eq('stream_id', stream.id)
      .order('sequence_index', { ascending: true })
      .limit(200);

    if (error) throw error;

    const items = segments || [];
    if (items.length === 0) {
      return res.status(200).type('application/vnd.apple.mpegurl').send('#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:4\n#EXT-X-MEDIA-SEQUENCE:0\n');
    }

    const signedSegments = await Promise.all(
      items.map(async (segment) => ({
        ...segment,
        signedUrl: await createSignedStorageUrl(segment.segment_path),
      }))
    );

    const targetDuration = Math.max(
      1,
      ...signedSegments.map((segment) => Math.ceil((Number(segment.duration_ms) || 4000) / 1000))
    );

    const lines = [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      `#EXT-X-TARGETDURATION:${targetDuration}`,
      `#EXT-X-MEDIA-SEQUENCE:${signedSegments[0].sequence_index}`,
    ];

    signedSegments.forEach((segment) => {
      const durationSec = ((Number(segment.duration_ms) || 4000) / 1000).toFixed(3);
      lines.push(`#EXTINF:${durationSec},`);
      lines.push(segment.signedUrl);
    });

    if (stream.status === 'completed' || stream.status === 'failed') {
      lines.push('#EXT-X-ENDLIST');
    }

    return res.status(200).type('application/vnd.apple.mpegurl').send(`${lines.join('\n')}\n`);
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

router.post('/:id/finalize', async (req, res) => {
  try {
    const stream = await fetchStreamById(req.params.id);

    if (!canAccessStream(req.authUser, stream)) {
      throw createApiError(403, 'STREAM_ACCESS_DENIED', 'You are not allowed to finalize this stream');
    }

    if (stream.status === 'completed') {
      return res.json(annotateStreamHealth(stream));
    }

    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('live_streams')
      .update({
        status: 'completed',
        ended_at: now,
        updated_at: now,
        last_heartbeat_at: now,
      })
      .eq('id', stream.id)
      .select('id, officer_id, incident_id, device_id, status, started_at, ended_at, last_heartbeat_at, notes, created_at, updated_at')
      .single();

    if (error) throw error;

    return res.json(annotateStreamHealth(data));
  } catch (error) {
    return sendApiError(res, req, error);
  }
});

module.exports = router;
