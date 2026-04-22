import React, { useEffect, useRef, useState } from 'react';
import { complaintsApi } from '../services/api';
import { connectRealtime } from '../services/realtime';
import './ComplaintsManagement.css';

const FALLBACK = [
  { id: 1245, citizen_name: 'James Mitchell', citizen_email: 'james.m@email.com', created_at: '2024-03-28', description: 'Excessive force at Central Station', location: 'Central Station', status: 'submitted' },
  { id: 1244, citizen_name: 'Maria Rodriguez', citizen_email: 'maria.r@email.com', created_at: '2024-03-27', description: 'Unprofessional language during traffic stop', location: 'Broadway & 5th', status: 'under_review' },
  { id: 1243, citizen_name: 'David Chen', citizen_email: 'david.c@email.com', created_at: '2024-03-26', description: 'Slow response to emergency call', location: 'North District', status: 'under_review' },
  { id: 1242, citizen_name: 'Sarah Williams', citizen_email: 'sarah.w@email.com', created_at: '2024-03-25', description: 'Alleged discrimination during arrest', location: 'South Precinct', status: 'resolved' },
  { id: 1241, citizen_name: 'Michael Johnson', citizen_email: 'michael.j@email.com', created_at: '2024-03-24', description: 'Multiple citations for minor infractions', location: 'Downtown', status: 'under_review' },
  { id: 1240, citizen_name: 'Emma Davis', citizen_email: 'emma.d@email.com', created_at: '2024-03-23', description: 'Harassment and intimidation', location: 'School Zone', status: 'closed' },
];

export default function ComplaintsManagement({ showToast, hidden }) {
  const [complaints, setComplaints] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [updatedStatus, setUpdatedStatus] = useState('');
  const [investigation, setInvestigation] = useState('');
  const [saving, setSaving] = useState(false);
  const [openingEvidenceIndex, setOpeningEvidenceIndex] = useState(null);
  const [recheckingEvidenceIndex, setRecheckingEvidenceIndex] = useState(null);
  const [activeEvidenceDetail, setActiveEvidenceDetail] = useState(null);
  const selectedComplaintIdRef = useRef(null);

  const refreshComplaints = async (selectedId = null) => {
    try {
      const res = await complaintsApi.getAllAdmin();
      const items = res.data?.length ? res.data : [];
      setComplaints(items);

      const complaintIdToKeep = selectedId ?? selectedComplaintIdRef.current ?? null;
      if (complaintIdToKeep) {
        const refreshedSelected = items.find((item) => item.id === complaintIdToKeep) || null;
        setSelectedComplaint(refreshedSelected);
        if (refreshedSelected) {
          setUpdatedStatus(refreshedSelected.status);
          setInvestigation(refreshedSelected.findings || '');
        }
      }
    } catch {
      setComplaints([]);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    selectedComplaintIdRef.current = selectedComplaint?.id || null;
  }, [selectedComplaint?.id]);

  useEffect(() => {
    refreshComplaints();

    // Connect to realtime updates
    const socket = connectRealtime();
    const refreshFromRealtime = (data) => {
      refreshComplaints(data?.complaintId || null);
    };
    socket.on('evidence:analyzed', refreshFromRealtime);
    socket.on('evidence:analysis_complete', refreshFromRealtime);
    socket.on('evidence:analysis-completed', refreshFromRealtime);
    socket.on('evidence:verified', refreshFromRealtime);

    // Cleanup socket connection on unmount
    return () => {
      socket.off('evidence:analyzed', refreshFromRealtime);
      socket.off('evidence:analysis_complete', refreshFromRealtime);
      socket.off('evidence:analysis-completed', refreshFromRealtime);
      socket.off('evidence:verified', refreshFromRealtime);
      socket.disconnect();
    };
  }, []);

  const filteredComplaints = complaints.filter(
    (c) => filterStatus === 'all' || c.status === filterStatus
  );

  const handleSelectComplaint = (complaint) => {
    setSelectedComplaint(complaint);
    setUpdatedStatus(complaint.status);
    setInvestigation(complaint.findings || '');
  };

  const handleUpdateStatus = async () => {
    if (!selectedComplaint) return;
    setSaving(true);
    try {
      await complaintsApi.updateStatus(selectedComplaint.id, updatedStatus, investigation);
      setComplaints((prev) =>
        prev.map((c) => c.id === selectedComplaint.id ? { ...c, status: updatedStatus, findings: investigation } : c)
      );
      setSelectedComplaint((prev) => ({ ...prev, status: updatedStatus, findings: investigation }));
      showToast?.(`Complaint #${selectedComplaint.id} updated to ${updatedStatus.replace('_', ' ')}`);
    } catch {
      showToast?.('Failed to update complaint — using local update', 'error');
      setComplaints((prev) =>
        prev.map((c) => c.id === selectedComplaint.id ? { ...c, status: updatedStatus, findings: investigation } : c)
      );
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      submitted: '#8884d8',
      under_review: '#ffc658',
      resolved: '#82ca9d',
      closed: '#bbb',
    };
    return colors[status] || '#999';
  };

  const getStatusLabel = (status) => {
    const labels = {
      submitted: '📥 Submitted',
      under_review: '🔍 Under Review',
      resolved: '✅ Resolved',
      closed: '⚫ Closed',
    };
    return labels[status] || status;
  };

  const getEvidenceItems = (complaint) => {
    if (!complaint) return [];

    const paths = complaint.evidence_paths || complaint.evidence_urls || [];
    return paths.map((path, index) => ({
      index,
      path,
      fileName: complaint.evidence_file_names?.[index] || `Evidence ${index + 1}`,
      mimeType: complaint.evidence_mime_types?.[index] || '',
      sizeBytes: complaint.evidence_sizes?.[index] || null,
      authenticityStatus: complaint.evidence_authenticity_status?.[index] || 'unknown',
      authenticityConfidence: complaint.evidence_authenticity_confidence?.[index] ?? null,
      analysisResults: complaint.evidence_analysis_results?.[index] || null,
    }));
  };

  const getEvidenceAuthLabel = (status) => {
    const labels = {
      pending: 'Pending review',
      genuine: 'Genuine',
      suspicious: 'Suspicious',
      likely_fabricated: 'Likely fabricated',
      analysis_failed: 'Analysis failed',
      unknown: 'Unknown',
    };
    return labels[status] || status;
  };

  const getEvidenceAuthColor = (status) => {
    const colors = {
      pending: '#999',
      genuine: '#82ca9d',
      suspicious: '#ffc658',
      likely_fabricated: '#ff6b6b',
      analysis_failed: '#d9534f',
      unknown: '#bbb',
    };
    return colors[status] || '#ccc';
  };

  const hasSuspiciousEvidence = (complaint) =>
    (complaint?.evidence_authenticity_status || []).some(
      (status) => status === 'suspicious' || status === 'likely_fabricated'
    );

  const openEvidence = async (complaintId, index) => {
    setOpeningEvidenceIndex(index);
    try {
      const response = await complaintsApi.getEvidenceSignedUrl(complaintId, index);
      const url = response.data?.signedUrl;
      if (!url) throw new Error('Evidence link not available');
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Unable to open evidence file', 'error');
    } finally {
      setOpeningEvidenceIndex(null);
    }
  };

  const reverifyEvidence = async (complaintId, index) => {
    setRecheckingEvidenceIndex(index);
    try {
      await complaintsApi.reverifyEvidence(complaintId, index);
      showToast?.(`Re-analysis requested for evidence #${index + 1}`);
      await refreshComplaints(complaintId);
    } catch (error) {
      showToast?.(error.response?.data?.error || 'Failed to request evidence re-analysis', 'error');
    } finally {
      setRecheckingEvidenceIndex(null);
    }
  };

  const openEvidenceDetails = (item) => {
    setActiveEvidenceDetail(item);
  };

  const closeEvidenceDetails = () => {
    setActiveEvidenceDetail(null);
  };

  const getEvidenceAnalysisHighlights = (analysisResults) => {
    if (!analysisResults || typeof analysisResults !== 'object') return [];

    const highlights = [];
    if (analysisResults.model_used) highlights.push(`Model: ${analysisResults.model_used}`);
    if (analysisResults.method) highlights.push(`Method: ${analysisResults.method}`);
    if (analysisResults.type) highlights.push(`Type: ${analysisResults.type}`);
    if (analysisResults.total_processing_time_ms) {
      highlights.push(`Processing: ${analysisResults.total_processing_time_ms} ms`);
    }
    return highlights;
  };

  const parseComplaintDescription = (fullDescription) => {
    if (!fullDescription) return { narrative: '', intakeContext: null };

    const parts = fullDescription.split('--- Intake Context ---');
    const narrative = parts[0].trim();
    
    if (parts.length === 1) {
      return { narrative, intakeContext: null };
    }

    const contextRaw = parts[1].trim();
    const contextLines = contextRaw.split('\n').filter(line => line.trim());
    
    const intakeContext = {};
    contextLines.forEach(line => {
      const [key, value] = line.split(':').map(s => s.trim());
      if (key && value) {
        intakeContext[key] = value;
      }
    });

    return { narrative, intakeContext };
  };

  if (hidden) return null;

  return (
    <div className="complaints-management">
      <h2>Complaint Management</h2>

      <div className="complaints-container">
        <div className="complaints-filters">
          <h3>Filters & Search</h3>

          <div className="filter-group">
            <label>Status</label>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="all">All Status</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="filter-stats">
            <p><strong>{filteredComplaints.length}</strong> complaints</p>
            <p><strong>{complaints.filter((c) => c.status === 'submitted').length}</strong> new</p>
            <p><strong>{complaints.filter((c) => c.status === 'under_review').length}</strong> under review</p>
            <p><strong>{complaints.filter((c) => c.status === 'resolved').length}</strong> resolved</p>
          </div>
        </div>

        <div className="complaints-content">
          <div className="complaints-list">
            {loadingList ? (
              <div className="skeleton-list">
                {[1,2,3,4].map((n) => <div key={n} className="skeleton-card" />)}
              </div>
            ) : filteredComplaints.length === 0 ? (
              <div className="no-results">No complaints found.</div>
            ) : (
              filteredComplaints.map((complaint) => (
                <div
                  key={complaint.id}
                  className={`complaint-card ${selectedComplaint?.id === complaint.id ? 'selected' : ''}`}
                  onClick={() => handleSelectComplaint(complaint)}
                >
                  <div className="complaint-header">
                    <div className="complaint-info">
                      <h4>Complaint #{complaint.id}</h4>
                      <p className="citizen-name">{complaint.citizen_name}</p>
                      <p className="complaint-date">{new Date(complaint.created_at).toLocaleDateString()}</p>
                    </div>
                    <span className="status-badge" style={{ background: getStatusColor(complaint.status) }}>
                      {getStatusLabel(complaint.status)}
                    </span>
                  </div>
                  <p className="complaint-description">{complaint.description}</p>
                  <div className="complaint-meta">
                    <span><strong>Location:</strong> {complaint.location || '—'}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {selectedComplaint && (
            <div className="complaint-details">
              <h3>Complaint #{selectedComplaint.id}</h3>

              <div className="detail-section">
                <h4>Complainant Information</h4>
                <div className="detail-row">
                  <span className="label">Name:</span>
                  <span className="value">{selectedComplaint.citizen_name}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Email:</span>
                  <span className="value">{selectedComplaint.citizen_email}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Date Submitted:</span>
                  <span className="value">{new Date(selectedComplaint.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="detail-section">
                <h4>Incident Details</h4>
                <div className="detail-row">
                  <span className="label">Location:</span>
                  <span className="value">{selectedComplaint.location || '—'}</span>
                </div>
              </div>

              <div className="detail-section">
                <h4>Complaint Description</h4>
                {(() => {
                  const { narrative, intakeContext } = parseComplaintDescription(selectedComplaint.description);
                  return (
                    <>
                      <p className="description-text">{narrative}</p>
                      {intakeContext && Object.keys(intakeContext).length > 0 && (
                        <div className="intake-context">
                          <div className="intake-header">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            <span>Intake Information</span>
                          </div>
                          <div className="intake-details">
                            {Object.entries(intakeContext).map(([key, value]) => (
                              <div key={key} className="intake-item">
                                <span className="intake-label">{key}</span>
                                <span className="intake-value">{value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="detail-section">
                <h4>Evidence Attachments</h4>
                {hasSuspiciousEvidence(selectedComplaint) && (
                  <div className="alert alert-warning">
                    This complaint contains evidence flagged as suspicious or potentially fabricated. Review carefully.
                  </div>
                )}
                {getEvidenceItems(selectedComplaint).length === 0 ? (
                  <p className="description-text">No evidence files were attached by the complainant.</p>
                ) : (
                  <div className="evidence-list">
                    {getEvidenceItems(selectedComplaint).map((item) => (
                      <div key={`${selectedComplaint.id}-${item.index}`} className="evidence-item">
                        <div className="evidence-header">
                          <div className="evidence-title-row">
                            <span className="evidence-index">Evidence #{item.index + 1}</span>
                            <span
                              className="evidence-status-badge"
                              style={{ background: getEvidenceAuthColor(item.authenticityStatus) }}
                            >
                              {getEvidenceAuthLabel(item.authenticityStatus)}
                            </span>
                          </div>
                          <div className="evidence-name">{item.fileName}</div>
                        </div>

                        <div className="evidence-details">
                          <div className="evidence-meta-row">
                            <span className="evidence-type">{item.mimeType || 'Unknown type'}</span>
                            {item.sizeBytes ? <span className="evidence-size">{Math.round(item.sizeBytes / 1024)} KB</span> : null}
                          </div>
                          {item.authenticityConfidence !== null && item.authenticityConfidence !== undefined && (
                            <div className="evidence-confidence-row">
                              <span className="confidence-label">Confidence:</span>
                              <span className="confidence-value">{item.authenticityConfidence}%</span>
                            </div>
                          )}
                        </div>

                        <div className="evidence-actions">
                          <button
                            className="btn btn-secondary evidence-open"
                            type="button"
                            onClick={() => openEvidence(selectedComplaint.id, item.index)}
                            disabled={openingEvidenceIndex === item.index}
                          >
                            {openingEvidenceIndex === item.index ? 'Opening…' : 'Open Evidence'}
                          </button>
                          <button
                            className="btn btn-secondary"
                            type="button"
                            onClick={() => openEvidenceDetails(item)}
                          >
                            View Authenticity
                          </button>
                          <button
                            className="btn btn-tertiary"
                            type="button"
                            onClick={() => reverifyEvidence(selectedComplaint.id, item.index)}
                            disabled={recheckingEvidenceIndex === item.index}
                          >
                            {recheckingEvidenceIndex === item.index ? 'Rechecking…' : 'Recheck Authenticity'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="detail-section">
                <h4>Update Status</h4>
                <div className="form-group">
                  <label>New Status</label>
                  <select value={updatedStatus} onChange={(e) => setUpdatedStatus(e.target.value)}>
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Investigation Findings / Notes</label>
                  <textarea
                    value={investigation}
                    onChange={(e) => setInvestigation(e.target.value)}
                    placeholder="Document your investigation findings here..."
                    rows="5"
                  ></textarea>
                </div>
              </div>

              <div className="action-buttons">
                <button className="btn btn-primary" onClick={handleUpdateStatus} disabled={saving}>
                  {saving ? 'Saving…' : 'Save Update'}
                </button>
                <button className="btn btn-secondary" type="button" disabled>
                  Evidence linked for review
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {activeEvidenceDetail && (
        <div className="evidence-modal-backdrop" onClick={closeEvidenceDetails}>
          <div className="evidence-modal" onClick={(event) => event.stopPropagation()}>
            <div className="evidence-modal-header">
              <div>
                <h3>{activeEvidenceDetail.fileName}</h3>
                <p>Authenticity review summary</p>
              </div>
              <button type="button" className="evidence-modal-close" onClick={closeEvidenceDetails}>
                ×
              </button>
            </div>

            <div className="evidence-modal-status-row">
              <span
                className="evidence-status-badge"
                style={{ background: getEvidenceAuthColor(activeEvidenceDetail.authenticityStatus) }}
              >
                {getEvidenceAuthLabel(activeEvidenceDetail.authenticityStatus)}
              </span>
              <span className="evidence-modal-confidence">
                Confidence: {activeEvidenceDetail.authenticityConfidence ?? 'n/a'}%
              </span>
            </div>

            <div className="evidence-modal-grid">
              <div className="evidence-modal-card">
                <h4>Evidence File</h4>
                <p>{activeEvidenceDetail.fileName}</p>
                <p>{activeEvidenceDetail.mimeType || 'Unknown type'}</p>
                <p>
                  {activeEvidenceDetail.sizeBytes
                    ? `${Math.round(activeEvidenceDetail.sizeBytes / 1024)} KB`
                    : 'Size unavailable'}
                </p>
              </div>

              <div className="evidence-modal-card">
                <h4>Analysis Highlights</h4>
                {getEvidenceAnalysisHighlights(activeEvidenceDetail.analysisResults).length === 0 ? (
                  <p>No detailed analysis metadata is available yet.</p>
                ) : (
                  <ul className="evidence-highlight-list">
                    {getEvidenceAnalysisHighlights(activeEvidenceDetail.analysisResults).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="evidence-modal-card">
              <h4>Metadata Warnings</h4>
              {activeEvidenceDetail.analysisResults?.metadata_warnings?.length ? (
                <ul className="evidence-highlight-list">
                  {activeEvidenceDetail.analysisResults.metadata_warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              ) : (
                <p>No metadata warnings were recorded for this evidence item.</p>
              )}
            </div>

            <div className="evidence-modal-card">
              <h4>Raw Analysis Snapshot</h4>
              <pre className="evidence-analysis-json">
                {JSON.stringify(activeEvidenceDetail.analysisResults || {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
