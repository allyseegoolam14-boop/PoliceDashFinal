import React, { useEffect, useMemo, useState } from 'react';
import { recordingsApi } from '../services/api';
import './DashcamRecordings.css';

const STATUS_OPTIONS = [
  'uploaded',
  'under_review',
  'approved',
  'rejected',
  'archived',
];

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const size = bytes / 1024 ** power;
  return `${size.toFixed(size >= 10 || power === 0 ? 0 : 1)} ${units[power]}`;
}

function toLocalDateTimeInputValue(date) {
  const d = new Date(date || Date.now());
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function DashcamRecordings({ showToast, hidden, user }) {
  const [recordings, setRecordings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedRecordingId, setSelectedRecordingId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [openingRecordingId, setOpeningRecordingId] = useState(null);

  const [file, setFile] = useState(null);
  const [recordedAt, setRecordedAt] = useState(toLocalDateTimeInputValue());
  const [notes, setNotes] = useState('');
  const [incidentId, setIncidentId] = useState('');
  const [status, setStatus] = useState('uploaded');

  const selected = useMemo(
    () => recordings.find((item) => item.id === selectedRecordingId) || null,
    [recordings, selectedRecordingId]
  );

  const loadRecordings = async () => {
    try {
      setLoading(true);
      const params = filterStatus === 'all' ? {} : { status: filterStatus };
      const response = await recordingsApi.getAll(params);
      const items = Array.isArray(response.data) ? response.data : [];
      setRecordings(items);
      if (items.length && !selectedRecordingId) {
        setSelectedRecordingId(items[0].id);
      } else if (selectedRecordingId && !items.some((item) => item.id === selectedRecordingId)) {
        setSelectedRecordingId(items[0]?.id || null);
      }
    } catch (error) {
      setRecordings([]);
      showToast?.(error.response?.data?.error || 'Failed to load dashcam recordings', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hidden) return;
    loadRecordings();
  }, [filterStatus, hidden]);

  const resetForm = () => {
    setFile(null);
    setRecordedAt(toLocalDateTimeInputValue());
    setNotes('');
    setIncidentId('');
    setStatus('uploaded');
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!file) {
      showToast?.('Please select a recording file first', 'error');
      return;
    }
    if (!recordedAt) {
      showToast?.('Recording date/time is required', 'error');
      return;
    }

    try {
      setUploading(true);
      const response = await recordingsApi.upload({
        file,
        recordedAt,
        notes,
        incidentId: incidentId.trim(),
        status,
      });
      showToast?.('Dashcam recording uploaded', 'success');
      resetForm();

      setRecordings((prev) => [response.data, ...prev]);
      setSelectedRecordingId(response.data.id);
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenRecording = async (recordingId) => {
    try {
      setOpeningRecordingId(recordingId);
      const response = await recordingsApi.getSignedUrl(recordingId);
      const signedUrl = response.data?.signedUrl;
      if (!signedUrl) throw new Error('Unable to generate recording URL');
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      showToast?.(error.response?.data?.error || error.message || 'Unable to open recording', 'error');
    } finally {
      setOpeningRecordingId(null);
    }
  };

  const handleUpdateSelected = async (event) => {
    event.preventDefault();
    if (!selected) return;

    try {
      const payload = {
        status: selected.status,
        notes: selected.notes || null,
        incident_id: selected.incident_id || null,
        recorded_at: selected.recorded_at,
      };

      const response = await recordingsApi.update(selected.id, payload);
      setRecordings((prev) => prev.map((item) => (item.id === selected.id ? response.data : item)));
      showToast?.('Recording updated', 'success');
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Update failed', 'error');
    }
  };

  const handleArchiveSelected = async () => {
    if (!selected) return;

    try {
      const response = await recordingsApi.archive(selected.id);
      setRecordings((prev) => prev.map((item) => (item.id === selected.id ? response.data : item)));
      showToast?.('Recording archived', 'success');
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Archive failed', 'error');
    }
  };

  if (hidden) return null;

  return (
    <div className="dashcam-recordings">
      <h2>Dashcam Recordings</h2>

      <div className="dashcam-subhead">
        <p>
          Upload officer recordings and manage review status. {user?.role === 'admin'
            ? 'You can view all officers recordings.'
            : 'You can view your own recordings only.'}
        </p>
      </div>

      <div className="dashcam-layout">
        <section className="dashcam-upload-panel">
          <h3>Upload Recording</h3>
          <form onSubmit={handleUpload}>
            <div className="form-group">
              <label htmlFor="recording-file">Recording File *</label>
              <input
                id="recording-file"
                type="file"
                accept="video/*,audio/*,.mp4,.mov,.mkv,.avi,.mp3,.wav"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="recorded-at">Recorded At *</label>
              <input
                id="recorded-at"
                type="datetime-local"
                value={recordedAt}
                onChange={(e) => setRecordedAt(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="incident-id">Incident ID (optional)</label>
              <input
                id="incident-id"
                type="text"
                value={incidentId}
                onChange={(e) => setIncidentId(e.target.value)}
                placeholder="Link to an existing incident UUID"
              />
            </div>

            <div className="form-group">
              <label htmlFor="recording-status">Initial Status</label>
              <select
                id="recording-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {STATUS_OPTIONS.map((item) => (
                  <option key={item} value={item}>{item.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="upload-notes">Notes</label>
              <textarea
                id="upload-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Context for investigators"
              />
            </div>

            <button className="btn btn-primary" type="submit" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload Recording'}
            </button>
          </form>
        </section>

        <section className="dashcam-list-panel">
          <div className="dashcam-list-head">
            <h3>Recordings</h3>
            <div className="filter-group compact">
              <label htmlFor="recordings-status-filter">Filter</label>
              <select
                id="recordings-status-filter"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All statuses</option>
                {STATUS_OPTIONS.map((item) => (
                  <option key={item} value={item}>{item.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="dashcam-empty">Loading recordings...</div>
          ) : recordings.length === 0 ? (
            <div className="dashcam-empty">No recordings found for this filter.</div>
          ) : (
            <div className="dashcam-list">
              {recordings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`dashcam-item ${selected?.id === item.id ? 'selected' : ''}`}
                  onClick={() => setSelectedRecordingId(item.id)}
                >
                  <div className="dashcam-item-top">
                    <strong>{item.file_name}</strong>
                    <span className={`status-pill status-${item.status}`}>{item.status.replace('_', ' ')}</span>
                  </div>
                  <div className="dashcam-item-sub">
                    <span>{new Date(item.recorded_at).toLocaleString()}</span>
                    <span>{formatFileSize(item.size_bytes)}</span>
                  </div>
                  <div className="dashcam-item-sub">
                    <span>Officer: {item.officer_id}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="dashcam-detail-panel">
          <h3>Recording Detail</h3>
          {!selected ? (
            <div className="dashcam-empty">Select a recording to view details.</div>
          ) : (
            <form onSubmit={handleUpdateSelected}>
              <div className="detail-row">
                <span className="label">ID</span>
                <span className="value mono">{selected.id}</span>
              </div>
              <div className="detail-row">
                <span className="label">Officer</span>
                <span className="value mono">{selected.officer_id}</span>
              </div>
              <div className="detail-row">
                <span className="label">MIME Type</span>
                <span className="value">{selected.mime_type}</span>
              </div>
              <div className="detail-row">
                <span className="label">Size</span>
                <span className="value">{formatFileSize(selected.size_bytes)}</span>
              </div>

              <div className="form-group">
                <label htmlFor="detail-recorded-at">Recorded At</label>
                <input
                  id="detail-recorded-at"
                  type="datetime-local"
                  value={toLocalDateTimeInputValue(selected.recorded_at)}
                  onChange={(e) => {
                    const value = new Date(e.target.value).toISOString();
                    setRecordings((prev) => prev.map((item) => item.id === selected.id ? { ...item, recorded_at: value } : item));
                  }}
                />
              </div>

              <div className="form-group">
                <label htmlFor="detail-status">Status</label>
                <select
                  id="detail-status"
                  value={selected.status}
                  onChange={(e) => {
                    const value = e.target.value;
                    setRecordings((prev) => prev.map((item) => item.id === selected.id ? { ...item, status: value } : item));
                  }}
                >
                  {STATUS_OPTIONS.map((item) => (
                    <option key={item} value={item}>{item.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="detail-notes">Notes</label>
                <textarea
                  id="detail-notes"
                  rows={5}
                  value={selected.notes || ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    setRecordings((prev) => prev.map((item) => item.id === selected.id ? { ...item, notes: value } : item));
                  }}
                />
              </div>

              <div className="action-buttons">
                <button className="btn btn-primary" type="submit">Save Changes</button>
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => handleOpenRecording(selected.id)}
                  disabled={openingRecordingId === selected.id}
                >
                  {openingRecordingId === selected.id ? 'Opening...' : 'Open Recording'}
                </button>
                <button className="btn btn-secondary" type="button" onClick={handleArchiveSelected}>Archive</button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
