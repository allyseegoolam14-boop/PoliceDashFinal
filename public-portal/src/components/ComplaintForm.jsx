import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { complaintsApi, formatApiError } from '../services/api';
import './ComplaintForm.css';

export default function ComplaintForm() {
  const [formData, setFormData] = useState({
    citizen_name: '',
    citizen_email: '',
    citizen_phone: '',
    description: '',
    incident_date: '',
    location: '',
    complaint_against_type: 'police_officer',
    accused_name: '',
    accused_role: '',
    accused_identifier: '',
    evidence_urls: [],
  });

  const [isAnonymous, setIsAnonymous] = useState(false);
  const [complaintCategory, setComplaintCategory] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState([]);

  const [loading, setLoading] = useState(false);
  const [submitPhase, setSubmitPhase] = useState('idle');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [errorMeta, setErrorMeta] = useState(null);
  const [complaintId, setComplaintId] = useState('');
  const [copiedComplaintId, setCopiedComplaintId] = useState(false);

  const evidenceInputRef = useRef(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (success) setSuccess(false);
    if (error) setError('');
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const normalizeFiles = (files) => {
    const filtered = files.filter((file) => (
      file.type.match(/image|video/i) || file.name.match(/\.(pdf|doc|docx|txt)$/i)
    ));

    const unique = [];
    const seen = new Set();
    filtered.forEach((file) => {
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(file);
      }
    });

    return unique;
  };

  const setFilesWithLimit = (files) => {
    const normalized = normalizeFiles(files);
    if (normalized.length > 5) {
      setError('You can upload up to 5 evidence files per complaint.');
      setEvidenceFiles(normalized.slice(0, 5));
    } else {
      setError('');
      setEvidenceFiles(normalized);
    }

    setErrorMeta(null);
    if (success) setSuccess(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    setFilesWithLimit([...evidenceFiles, ...dropped]);
  };

  const removeFile = (idx) => {
    setEvidenceFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleEvidenceFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setFilesWithLimit([...evidenceFiles, ...files]);
    e.target.value = '';
  };

  const resetFormState = () => {
    setFormData({
      citizen_name: '',
      citizen_email: '',
      citizen_phone: '',
      description: '',
      incident_date: '',
      location: '',
      complaint_against_type: 'police_officer',
      accused_name: '',
      accused_role: '',
      accused_identifier: '',
      evidence_urls: [],
    });
    setEvidenceFiles([]);
    setComplaintCategory('');
    setIsAnonymous(false);
  };

  const copyComplaintId = async () => {
    if (!complaintId) return;

    try {
      await navigator.clipboard.writeText(String(complaintId));
      setCopiedComplaintId(true);
      window.setTimeout(() => setCopiedComplaintId(false), 1500);
    } catch {
      setError('Unable to copy complaint ID. Please copy it manually.');
      setErrorMeta(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorMeta(null);
    setSuccess(false);

    if ((!isAnonymous && (!formData.citizen_name || !formData.citizen_email)) || !formData.description) {
      setError('Please fill in all required fields.');
      return;
    }

    try {
      setLoading(true);
      setSubmitPhase('uploading');

      let uploadedEvidenceFiles = [];
      if (evidenceFiles.length > 0) {
        const uploadResponse = await complaintsApi.uploadEvidence(evidenceFiles);
        uploadedEvidenceFiles = uploadResponse.data?.files || [];
      }

      setSubmitPhase('submitting');

      const accusedContext = [
        complaintCategory ? `Nature of complaint: ${complaintCategory}` : null,
        `Complaint against type: ${formData.complaint_against_type.replace('_', ' ')}`,
        formData.accused_name ? `Accused name: ${formData.accused_name}` : null,
        formData.accused_role ? `Accused role/title: ${formData.accused_role}` : null,
        formData.accused_identifier ? `Badge/ID/identifier: ${formData.accused_identifier}` : null,
        formData.citizen_phone ? `Complainant phone: ${formData.citizen_phone}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      const payload = {
        citizen_name: isAnonymous ? 'Anonymous' : formData.citizen_name,
        citizen_email: isAnonymous ? 'anonymous@noreply.mu' : formData.citizen_email,
        incident_date: formData.incident_date || null,
        location: formData.location,
        officer_id: null,
        evidence_paths: uploadedEvidenceFiles.map((file) => file.path),
        evidence_file_names: uploadedEvidenceFiles.map((file) => file.file_name),
        evidence_mime_types: uploadedEvidenceFiles.map((file) => file.mime_type),
        evidence_sizes: uploadedEvidenceFiles.map((file) => file.size_bytes),
        evidence_uploaded_at: uploadedEvidenceFiles.map((file) => file.uploaded_at),
        description: accusedContext
          ? `${formData.description.trim()}\n\n--- Intake Context ---\n${accusedContext}`
          : formData.description.trim(),
      };

      const response = await complaintsApi.submitComplaint(payload);
      setComplaintId(response.data.id);
      setSuccess(true);
      resetFormState();
    } catch (err) {
      const parsed = formatApiError(err, 'Failed to submit complaint.');
      setError(parsed.message);
      setErrorMeta({
        field: parsed.details?.field || null,
        errorCode: parsed.errorCode,
        requestId: parsed.requestId,
      });
    } finally {
      setLoading(false);
      setSubmitPhase('idle');
    }
  };

  return (
    <div className="complaint-form-container">
      <h2>File a Public Complaint</h2>
      <p className="form-description">
        Report incidents involving any person, including police officers. You can attach supporting evidence for investigators.
      </p>

      {error && (
        <div className="error-message">
          <div>{error}</div>
          {errorMeta && (
            <div className="error-meta">
              {errorMeta.field && <span>Field: {errorMeta.field}</span>}
              {errorMeta.errorCode && <span>Code: {errorMeta.errorCode}</span>}
              {errorMeta.requestId && <span>Request ID: {errorMeta.requestId}</span>}
            </div>
          )}
        </div>
      )}

      <div className="security-notice">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
        <span>Your submission is <strong>encrypted</strong> and handled <strong>confidentially</strong> by authorised accountability staff only. Personal information is never shared publicly.</span>
      </div>

      <form onSubmit={handleSubmit} className="complaint-form">
        <div className="anon-toggle-row">
          <label className="anon-toggle-label" htmlFor="anon-toggle">
            <span>Submit Anonymously</span>
            <span className="anon-sub">Your name and email will not be recorded</span>
          </label>
          <button
            id="anon-toggle"
            type="button"
            role="switch"
            aria-checked={isAnonymous}
            className={`toggle-switch${isAnonymous ? ' on' : ''}`}
            onClick={() => setIsAnonymous((a) => !a)}
          >
            <span className="toggle-thumb" />
          </button>
        </div>

        <div className="form-section">
          <h3>Complainant Details</h3>

          <div className="form-group">
            <label htmlFor="citizen_name">
              Full Name {!isAnonymous && <span className="required">*</span>}
            </label>
            <input
              type="text"
              id="citizen_name"
              name="citizen_name"
              value={formData.citizen_name}
              onChange={handleInputChange}
              placeholder="John Doe"
              required={!isAnonymous}
              disabled={isAnonymous}
            />
          </div>

          <div className="form-group">
            <label htmlFor="citizen_email">
              Email Address {!isAnonymous && <span className="required">*</span>}
            </label>
            <input
              type="email"
              id="citizen_email"
              name="citizen_email"
              value={formData.citizen_email}
              onChange={handleInputChange}
              placeholder="your.email@example.com"
              required={!isAnonymous}
              disabled={isAnonymous}
            />
          </div>

          <div className="form-group">
            <label htmlFor="citizen_phone">Phone Number (Optional)</label>
            <input
              type="tel"
              id="citizen_phone"
              name="citizen_phone"
              value={formData.citizen_phone}
              onChange={handleInputChange}
              placeholder="+230 0000 0000"
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Who Is This Complaint Against?</h3>

          <div className="form-group">
            <label htmlFor="complaint_category">Nature of Complaint</label>
            <select id="complaint_category" value={complaintCategory} onChange={(e) => setComplaintCategory(e.target.value)}>
              <option value="">- Select category -</option>
              <option value="Use of Force">Use of Force</option>
              <option value="Corruption / Bribery">Corruption / Bribery</option>
              <option value="Discrimination">Discrimination</option>
              <option value="Misconduct">Misconduct</option>
              <option value="Negligence / Inaction">Negligence / Inaction</option>
              <option value="Verbal Abuse / Harassment">Verbal Abuse / Harassment</option>
              <option value="Unlawful Arrest / Detention">Unlawful Arrest / Detention</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="complaint_against_type">
              Type of Person/Organization <span className="required">*</span>
            </label>
            <select
              id="complaint_against_type"
              name="complaint_against_type"
              value={formData.complaint_against_type}
              onChange={handleInputChange}
              required
            >
              <option value="police_officer">Police Officer</option>
              <option value="civilian">Civilian</option>
              <option value="government_employee">Government Employee</option>
              <option value="private_individual">Private Individual</option>
              <option value="organization">Organization or Group</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="suspect-profile">
            <h4 className="suspect-profile-title">Suspect/Accused Information</h4>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="accused_name">Name or Description</label>
                <input
                  type="text"
                  id="accused_name"
                  name="accused_name"
                  value={formData.accused_name}
                  onChange={handleInputChange}
                  placeholder="e.g., John Smith"
                />
              </div>

              <div className="form-group">
                <label htmlFor="accused_role">Position/Title</label>
                <input
                  type="text"
                  id="accused_role"
                  name="accused_role"
                  value={formData.accused_role}
                  onChange={handleInputChange}
                  placeholder="e.g., Sergeant, Manager"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="accused_identifier">
                <span>Badge #, Employee ID, or Other Identifier</span>
                <span className="optional-label">(if known)</span>
              </label>
              <input
                type="text"
                id="accused_identifier"
                name="accused_identifier"
                value={formData.accused_identifier}
                onChange={handleInputChange}
                placeholder="Badge #12345 or any unique identifier"
              />
            </div>

            {(formData.accused_name || formData.accused_role || formData.accused_identifier) && (
              <div className="suspect-summary">
                <div className="summary-title">Suspect Profile:</div>
                {formData.accused_name && <div className="summary-item"><strong>Name:</strong> {formData.accused_name}</div>}
                {formData.accused_role && <div className="summary-item"><strong>Position:</strong> {formData.accused_role}</div>}
                {formData.accused_identifier && <div className="summary-item"><strong>ID:</strong> {formData.accused_identifier}</div>}
              </div>
            )}
          </div>
        </div>

        <div className="form-section">
          <h3>Incident Details</h3>

          <div className="form-group">
            <label htmlFor="incident_date">Date of Incident</label>
            <input
              type="date"
              id="incident_date"
              name="incident_date"
              value={formData.incident_date}
              onChange={handleInputChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="location">Location</label>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              placeholder="Address or intersection"
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Your Complaint</h3>

          <div className="form-group">
            <label htmlFor="description">
              Describe What Happened <span className="required">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Please provide as much detail as possible about the incident..."
              rows="8"
              required
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Attach Proof (Optional)</h3>

          <div className="form-group">
            <label>Upload photos, videos, or documents</label>
            <div
              className={`drop-zone${dragOver ? ' drag-over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => evidenceInputRef.current?.click()}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
              <p className="drop-label">Drag and drop files here, or <span>click to browse</span></p>
              <p className="drop-sub">Images, videos, PDF, DOC, TXT - max 5 files</p>
            </div>
            <input
              ref={evidenceInputRef}
              id="evidence_files"
              type="file"
              onChange={handleEvidenceFileChange}
              multiple
              accept="image/*,video/*,.pdf,.doc,.docx,.txt"
              style={{ display: 'none' }}
            />
            {evidenceFiles.length > 0 && (
              <div className="selected-files">
                {evidenceFiles.map((file, idx) => (
                  <div key={`${file.name}-${file.size}`} className="selected-file-item">
                    <span>{file.name}</span>
                    <span>{Math.round(file.size / 1024)} KB</span>
                    <button type="button" className="remove-file-btn" onClick={() => removeFile(idx)}>x</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="proof-acknowledgment">
            <div className="acknowledgment-header">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4v2m0-11V5m7.07 6.93l1.414 1.414m-2.828 2.828l1.414 1.414M5.757 5.757L7.171 7.171m2.828-2.828L7.171 7.171M19 12a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <h4>Proof Authenticity Acknowledgment</h4>
            </div>
            <p className="acknowledgment-text">
              I hereby certify that the proof and evidence I am uploading is authentic, genuine, and not fabricated, AI-generated, or artificially manipulated. I understand that providing false, fake, or AI-created evidence constitutes perjury and fraud, and I may be subject to legal prosecution, fines, and imprisonment as per applicable law.
            </p>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" disabled={loading} className="btn-submit">
            {loading
              ? submitPhase === 'uploading'
                ? 'Uploading Evidence...'
                : 'Submitting Complaint...'
              : 'Submit Complaint'}
          </button>
        </div>

        {success && (
          <div className="success-card success-card-after-form">
            <div className="success-card-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <h3>Complaint Submitted Successfully</h3>
              <p>Your reference number is shown below. Save it to track your case.</p>
              <div className="complaint-id-box">
                <span className="complaint-id-value">{complaintId}</span>
                <button type="button" className="copy-btn" onClick={copyComplaintId}>
                  {copiedComplaintId ? 'Copied' : 'Copy ID'}
                </button>
              </div>
              <div className="success-actions">
                <Link to={`/track?id=${encodeURIComponent(complaintId)}`} className="track-link">Track my complaint -&gt;</Link>
                <button type="button" className="track-link as-button" onClick={() => setSuccess(false)}>File another complaint</button>
              </div>
            </div>
            <button type="button" className="success-dismiss" onClick={() => setSuccess(false)} aria-label="Dismiss">x</button>
          </div>
        )}
      </form>

      <div className="privacy-notice">
        <p>
          <strong>Privacy Notice:</strong> Your submission is confidential and reviewed by authorized accountability staff only.
        </p>
      </div>
    </div>
  );
}
