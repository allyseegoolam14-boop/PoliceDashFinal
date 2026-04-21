import React from 'react';
import './EvidenceAuthenticityDetails.css';

export default function EvidenceAuthenticityDetails({ item, onClose }) {
  if (!item) return null;

  return (
    <div className="evidence-authenticity-modal">
      <div className="evidence-authenticity-panel">
        <div className="panel-header">
          <h3>Evidence Authenticity Details</h3>
          <button className="close-button" onClick={onClose} type="button">×</button>
        </div>

        <div className="panel-body">
          <div className="detail-row">
            <span className="detail-label">File</span>
            <span className="detail-value">{item.fileName}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Mime Type</span>
            <span className="detail-value">{item.mimeType || 'Unknown'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Status</span>
            <span className="detail-value">{item.authenticityStatus}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Confidence</span>
            <span className="detail-value">
              {item.authenticityConfidence !== null && item.authenticityConfidence !== undefined
                ? `${item.authenticityConfidence}%`
                : 'Pending'}
            </span>
          </div>
          <div className="detail-section">
            <h4>Analysis Results</h4>
            {item.analysisResults ? (
              <pre className="analysis-json">{JSON.stringify(item.analysisResults, null, 2)}</pre>
            ) : (
              <p className="analysis-empty">Analysis details are not available yet. Please check back after processing.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
