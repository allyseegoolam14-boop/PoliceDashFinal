import React, { useEffect, useMemo, useState } from 'react';
import { streamingApi } from '../services/api';
import './LiveMonitoring.css';

function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString();
}

function streamStatusClass(status) {
  if (status === 'active') return 'is-active';
  if (status === 'completed') return 'is-completed';
  if (status === 'failed') return 'is-failed';
  return 'is-pending';
}

function isStreamStale(stream) {
  return Boolean(stream?.is_stale);
}

export default function LiveMonitoring({ hidden, showToast }) {
  const [streams, setStreams] = useState([]);
  const [selectedStreamId, setSelectedStreamId] = useState(null);
  const [selectedStreamDetail, setSelectedStreamDetail] = useState(null);
  const [manifestText, setManifestText] = useState('');
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  const [deviceId, setDeviceId] = useState('pi-unit-01');
  const [incidentId, setIncidentId] = useState('');
  const [notes, setNotes] = useState('');

  const selectedStream = useMemo(
    () => streams.find((stream) => stream.id === selectedStreamId) || null,
    [streams, selectedStreamId]
  );

  const loadStreams = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const response = await streamingApi.list({ status: 'all', includeCompleted: 'true' });
      const items = Array.isArray(response.data) ? response.data : [];
      setStreams(items);

      if (!selectedStreamId && items.length > 0) {
        setSelectedStreamId(items[0].id);
      }

      if (selectedStreamId && !items.some((item) => item.id === selectedStreamId)) {
        setSelectedStreamId(items[0]?.id || null);
      }
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Unable to load streams', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadStreamDetail = async (streamId) => {
    if (!streamId) {
      setSelectedStreamDetail(null);
      setManifestText('');
      return;
    }

    try {
      const [detailResponse, manifestResponse] = await Promise.all([
        streamingApi.getById(streamId),
        streamingApi.getManifestText(streamId),
      ]);
      setSelectedStreamDetail(detailResponse.data || null);
      setManifestText(String(manifestResponse.data || ''));
    } catch (error) {
      setSelectedStreamDetail(null);
      setManifestText('');
      showToast?.(error.response?.data?.error || 'Unable to load selected stream', 'error');
    }
  };

  useEffect(() => {
    if (hidden) return;

    loadStreams();

    const interval = setInterval(() => {
      loadStreams({ silent: true });
    }, 7000);

    return () => clearInterval(interval);
  }, [hidden]);

  useEffect(() => {
    if (hidden) return;
    loadStreamDetail(selectedStreamId);
  }, [selectedStreamId, hidden]);

  const handleStartStream = async (event) => {
    event.preventDefault();
    setStarting(true);

    try {
      const response = await streamingApi.init({
        deviceId: deviceId.trim(),
        incidentId: incidentId.trim(),
        notes: notes.trim(),
      });

      const created = response.data;
      showToast?.('New stream session initialized. Raspberry Pi can now upload segments.', 'success');

      setStreams((current) => [created, ...current]);
      setSelectedStreamId(created.id);
      setNotes('');
      setIncidentId('');
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Failed to start stream', 'error');
    } finally {
      setStarting(false);
    }
  };

  const handleFinalizeStream = async () => {
    if (!selectedStream) return;

    setFinalizing(true);
    try {
      const response = await streamingApi.finalize(selectedStream.id);
      const updated = response.data;
      setStreams((current) => current.map((stream) => (stream.id === updated.id ? updated : stream)));
      setSelectedStreamDetail((current) => ({ ...(current || {}), ...updated }));
      showToast?.('Stream finalized and closed', 'success');
      loadStreamDetail(updated.id);
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Unable to finalize stream', 'error');
    } finally {
      setFinalizing(false);
    }
  };

  if (hidden) return null;

  return (
    <div className="live-monitoring">
      <h2>Live Monitoring (Raspberry Pi Bodycam)</h2>
      <p className="live-monitoring-subtitle">
        Near-live monitoring uses chunked uploads from Raspberry Pi bodycams with HLS-style manifests.
      </p>

      <div className="live-monitoring-grid">
        <section className="live-panel start-panel">
          <h3>Initialize Stream Session</h3>
          <form onSubmit={handleStartStream}>
            <label htmlFor="stream-device-id">Device ID</label>
            <input
              id="stream-device-id"
              type="text"
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              required
              maxLength={100}
            />

            <label htmlFor="stream-incident-id">Incident ID (optional)</label>
            <input
              id="stream-incident-id"
              type="text"
              value={incidentId}
              onChange={(e) => setIncidentId(e.target.value)}
              placeholder="Link to an incident UUID"
            />

            <label htmlFor="stream-notes">Notes (optional)</label>
            <textarea
              id="stream-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Shift context, patrol route, operation details"
            />

            <button className="btn btn-primary" type="submit" disabled={starting || !deviceId.trim()}>
              {starting ? 'Initializing...' : 'Start New Stream Session'}
            </button>
          </form>
        </section>

        <section className="live-panel list-panel">
          <div className="list-header">
            <h3>Active and Recent Streams</h3>
            <button className="btn btn-secondary" type="button" onClick={() => loadStreams()} disabled={loading}>
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="stream-empty">Loading stream sessions...</div>
          ) : streams.length === 0 ? (
            <div className="stream-empty">No streams found yet.</div>
          ) : (
            <div className="stream-list">
              {streams.map((stream) => (
                <button
                  key={stream.id}
                  type="button"
                  className={`stream-item ${stream.id === selectedStreamId ? 'selected' : ''}`}
                  onClick={() => setSelectedStreamId(stream.id)}
                >
                  <div className="stream-item-top">
                    <strong>{stream.device_id || 'Unknown Device'}</strong>
                    <span className={`stream-status ${isStreamStale(stream) ? 'is-stale' : streamStatusClass(stream.status)}`}>
                      {isStreamStale(stream) ? 'stale alert' : stream.status}
                    </span>
                  </div>
                  <div className="stream-item-sub">Officer: {stream.officer_id}</div>
                  <div className="stream-item-sub">Started: {formatDateTime(stream.started_at)}</div>
                  <div className="stream-item-sub">Heartbeat: {formatDateTime(stream.last_heartbeat_at)}</div>
                  <div className="stream-item-sub">Heartbeat age: {stream.heartbeat_age_seconds ?? '-'}s</div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="live-panel detail-panel">
          <h3>Selected Stream</h3>
          {!selectedStream ? (
            <div className="stream-empty">Select a stream to inspect manifest and metadata.</div>
          ) : (
            <div>
              {isStreamStale(selectedStream) && (
                <div className="stale-alert-box">
                  <div>STALE STREAM ALERT — no heartbeat for {selectedStream.heartbeat_age_seconds ?? '?'}s (stale after {selectedStream.stale_timeout_seconds ?? '?'}s)</div>
                  {typeof selectedStream.seconds_until_auto_fail === 'number' && (
                    <div className="stale-countdown">
                      Auto-fail in ~{selectedStream.seconds_until_auto_fail}s
                      &nbsp;(threshold: {selectedStream.fail_timeout_seconds ?? '?'}s)
                    </div>
                  )}
                </div>
              )}

              {selectedStream.status === 'failed' && !isStreamStale(selectedStream) && (
                <div className="failed-notice-box">
                  This stream was auto-failed by the server — the Pi device stopped sending heartbeats and exceeded the {selectedStream.fail_timeout_seconds ?? 90}s timeout.
                </div>
              )}

              <div className="detail-row"><span>Stream ID</span><code>{selectedStream.id}</code></div>
              <div className="detail-row"><span>Status</span><strong>{selectedStream.status}</strong></div>
              <div className="detail-row"><span>Started</span><span>{formatDateTime(selectedStream.started_at)}</span></div>
              <div className="detail-row"><span>Ended</span><span>{formatDateTime(selectedStream.ended_at)}</span></div>
              <div className="detail-row"><span>Heartbeat Age</span><span>{selectedStream.heartbeat_age_seconds ?? '-'}s</span></div>
              <div className="detail-row"><span>Stale Timeout</span><span>{selectedStream.stale_timeout_seconds ?? '-'}s</span></div>

              <div className="detail-row">
                <span>Latest Segment Count</span>
                <strong>{selectedStreamDetail?.segmentCount ?? '-'}</strong>
              </div>

              <div className="stream-actions">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => loadStreamDetail(selectedStream.id)}
                >
                  Reload Manifest
                </button>
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={handleFinalizeStream}
                  disabled={finalizing || selectedStream.status === 'completed'}
                >
                  {finalizing ? 'Finalizing...' : 'Finalize Stream'}
                </button>
              </div>

              <label htmlFor="manifest-preview">Manifest Preview (m3u8)</label>
              <textarea
                id="manifest-preview"
                className="manifest-preview"
                value={manifestText}
                readOnly
                rows={13}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
