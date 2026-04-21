import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { complaintsApi, formatApiError } from '../services/api';
import './ComplaintTracking.css';

export default function ComplaintTracking() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [complaintId, setComplaintId] = useState(searchParams.get('id') || '');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorRequestId, setErrorRequestId] = useState('');
  const [isAutoRefreshing, setIsAutoRefreshing] = useState(false);
  const [isRefreshingNow, setIsRefreshingNow] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');

  const fetchComplaintStatus = async (id, { silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
      setErrorRequestId('');
    }

    try {
      const response = await complaintsApi.getComplaintStatus(id);
      setComplaint(response.data);
      setLastCheckedAt(new Date());
      return response.data;
    } catch (err) {
      const parsed = formatApiError(err, 'Complaint not found. Please check your Complaint ID.');
      if (!silent) {
        setComplaint(null);
        setError(parsed.message);
        setErrorRequestId(parsed.requestId || '');
      }
      throw err;
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setErrorRequestId('');
    setComplaint(null);
    setActiveTab('summary');

    const normalizedId = complaintId.trim();
    if (!normalizedId) {
      setError('Please enter a Complaint ID.');
      return;
    }

    try {
      await fetchComplaintStatus(normalizedId);
      setSearchParams({ id: normalizedId });
      setIsAutoRefreshing(true);
    } catch {
      setIsAutoRefreshing(false);
    }
  };

  const handleManualRefresh = async () => {
    if (!complaint?.id || isRefreshingNow) return;
    setIsRefreshingNow(true);
    try {
      await fetchComplaintStatus(complaint.id, { silent: true });
      setError('');
      setErrorRequestId('');
    } catch {
      setIsAutoRefreshing(false);
    } finally {
      setIsRefreshingNow(false);
    }
  };

  useEffect(() => {
    const initialId = searchParams.get('id');
    if (!initialId || complaint) {
      return;
    }

    const normalizedId = initialId.trim();
    if (!normalizedId) {
      return;
    }

    setComplaintId(normalizedId);
    fetchComplaintStatus(normalizedId)
      .then(() => setIsAutoRefreshing(true))
      .catch(() => setIsAutoRefreshing(false));
  }, [searchParams]);

  useEffect(() => {
    if (!complaint?.id || !isAutoRefreshing) {
      return undefined;
    }

    const intervalId = window.setInterval(async () => {
      try {
        await fetchComplaintStatus(complaint.id, { silent: true });
      } catch {
        setIsAutoRefreshing(false);
      }
    }, 15000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [complaint?.id, isAutoRefreshing]);

  const getStatusStep = (status) => {
    const steps = {
      submitted: 1,
      under_review: 2,
      resolved: 3,
      closed: 4,
    };
    return steps[status] || 0;
  };

  const currentStep = complaint ? getStatusStep(complaint.status) : 0;

  const tabs = [
    { id: 'summary', label: 'Summary' },
    { id: 'log', label: 'Investigation Log' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'support', label: 'Support' },
  ];

  return (
    <div className="complaint-tracking-container">
      <h2>Track Your Complaint</h2>
      <p className="tracking-description">
        Enter your Complaint ID to check the status of your complaint and view case details.
      </p>

      <form onSubmit={handleSearch} className="tracking-form">
        <div className="search-group">
          <input
            type="text"
            value={complaintId}
            onChange={(e) => setComplaintId(e.target.value)}
            placeholder="Enter your Complaint ID"
            className="search-input"
          />
          <button type="submit" disabled={loading} className="btn-search">
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>

      {error && (
        <div className="error-message">
          <div>{error}</div>
          {errorRequestId && <div className="error-meta">Request ID: {errorRequestId}</div>}
        </div>
      )}

      {complaint && (
        <div className="complaint-status">
          <h3>Case Status</h3>
          <div className="tracking-meta">
            <span className={`tracking-pill ${isAutoRefreshing ? 'live' : ''}`}>
              {isAutoRefreshing ? 'Auto-refreshing every 15 seconds' : 'Auto-refresh paused'}
            </span>
            {lastCheckedAt && <span className="tracking-last-checked">Last checked: {lastCheckedAt.toLocaleTimeString()}</span>}
          </div>

          <div className="tracking-controls">
            <button type="button" className="btn-inline" onClick={handleManualRefresh} disabled={isRefreshingNow}>
              {isRefreshingNow ? 'Refreshing...' : 'Refresh now'}
            </button>
            <button
              type="button"
              className="btn-inline secondary"
              onClick={() => setIsAutoRefreshing((prev) => !prev)}
            >
              {isAutoRefreshing ? 'Pause auto-refresh' : 'Resume auto-refresh'}
            </button>
          </div>

          <div className="status-timeline">
            <div className={`timeline-step ${currentStep >= 1 ? 'active' : ''}`}>
              <div className="timeline-dot">1</div>
              <div className="timeline-label">Submitted</div>
            </div>
            <div className={`timeline-connector ${currentStep >= 2 ? 'active' : ''}`} />
            <div className={`timeline-step ${currentStep >= 2 ? 'active' : ''}`}>
              <div className="timeline-dot">2</div>
              <div className="timeline-label">Under Review</div>
            </div>
            <div className={`timeline-connector ${currentStep >= 3 ? 'active' : ''}`} />
            <div className={`timeline-step ${currentStep >= 3 ? 'active' : ''}`}>
              <div className="timeline-dot">3</div>
              <div className="timeline-label">Resolved</div>
            </div>
            <div className={`timeline-connector ${currentStep >= 4 ? 'active' : ''}`} />
            <div className={`timeline-step ${currentStep >= 4 ? 'active' : ''}`}>
              <div className="timeline-dot">4</div>
              <div className="timeline-label">Closed</div>
            </div>
          </div>

          <div className="status-details">
            <div className="detail-row">
              <span className="label">Complaint ID:</span>
              <span className="value">{complaint.id}</span>
            </div>
            <div className="detail-row">
              <span className="label">Current Status:</span>
              <span className={`value status-badge ${complaint.status}`}>
                {complaint.status.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div className="detail-row">
              <span className="label">Last Updated:</span>
              <span className="value">{new Date(complaint.updated_at).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="tab-panel">
            <div className="tab-controls">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`tab-button${activeTab === tab.id ? ' active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="tab-content">
              {activeTab === 'summary' && (
                <div>
                  <h4>Complaint Summary</h4>
                  <div className="detail-row detail-row--col">
                    <span className="label">Complaint Category:</span>
                    <span className="value">{complaint.category || 'Not specified'}</span>
                  </div>
                  <div className="detail-row detail-row--col">
                    <span className="label">Reported Against:</span>
                    <span className="value">{complaint.target || 'Individual or organization'}</span>
                  </div>
                  <div className="detail-row detail-row--col">
                    <span className="label">Location:</span>
                    <span className="value">{complaint.location || 'Unknown'}</span>
                  </div>
                  <div className="detail-row detail-row--col">
                    <span className="label">Description:</span>
                    <span className="value desc-value">{complaint.description || 'No description available.'}</span>
                  </div>
                </div>
              )}

              {activeTab === 'log' && (
                <div>
                  <h4>Investigation Log</h4>
                  <p className="log-copy">
                    {complaint.investigation_notes
                      ? complaint.investigation_notes
                      : 'The case is under review. Our investigators are analysing submitted evidence and gathering supplementary information.'}
                  </p>
                  <ul className="log-list">
                    <li>Intake received and assigned to case officer.</li>
                    <li>Evidence verification in progress.</li>
                    <li>External witness statements being reviewed.</li>
                    <li>Final determination will be published once review completes.</li>
                  </ul>
                </div>
              )}

              {activeTab === 'evidence' && (
                <div>
                  <h4>Evidence Summary</h4>
                  {complaint.evidence_files?.length > 0 ? (
                    <ul className="evidence-list">
                      {complaint.evidence_files.map((file, idx) => (
                        <li key={`${file}-${idx}`}>{file}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="log-copy">No evidence file list is available for this case yet. Supporting material may still be under review.</p>
                  )}
                </div>
              )}

              {activeTab === 'support' && (
                <div>
                  <h4>Support &amp; Next Steps</h4>
                  <p className="log-copy">
                    Your case is being handled by the Public Complaints Office. Expect a formal update within 14 business days unless otherwise advised.
                  </p>
                  <div className="support-box">
                    <div className="support-item">
                      <span className="support-label">Support Email</span>
                      <span>accountability@police.mu</span>
                    </div>
                    <div className="support-item">
                      <span className="support-label">Review Team</span>
                      <span>Public Complaints Intake Unit</span>
                    </div>
                    <div className="support-item">
                      <span className="support-label">Advice</span>
                      <span>Keep your Complaint ID safe and use it for all future updates.</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {complaint.findings && (
            <div className="findings-section">
              <h4>Investigation Findings</h4>
              <div className="findings-content">{complaint.findings}</div>
            </div>
          )}

          <details className="complaint-details-accordion">
            <summary className="accordion-summary">View Complaint Details</summary>
            <div className="accordion-body">
              {complaint.created_at && (
                <div className="detail-row">
                  <span className="label">Date Submitted:</span>
                  <span className="value">{new Date(complaint.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
              )}
              {complaint.location && (
                <div className="detail-row">
                  <span className="label">Location:</span>
                  <span className="value">{complaint.location}</span>
                </div>
              )}
              {complaint.description && (
                <div className="detail-row detail-row--col">
                  <span className="label">Your Complaint:</span>
                  <span className="value desc-value">{complaint.description}</span>
                </div>
              )}
            </div>
          </details>

          <div className="info-box">
            <p>
              Need help? Contact the Complaints Office at <strong>accountability@police.mu</strong>
            </p>
          </div>
        </div>
      )}

      {!complaint && !error && (
        <div className="placeholder">
          <p>Enter your Complaint ID above to view the status and any investigation findings.</p>
        </div>
      )}
    </div>
  );
}
