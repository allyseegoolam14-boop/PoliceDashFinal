import React from 'react';
import './MediaMonitoring.css';

const DASHCAM_ARCHIVE = [
  {
    id: 'dc-401',
    title: 'Northern Corridor Patrol',
    vehicle: 'Interceptor 401',
    officer: 'Sgt. K. Jeetun',
    date: '22 Apr 2026',
    duration: '18m 42s',
    tag: 'Review Ready',
    note: 'Placeholder archive card for future vehicle footage ingestion and signed playback.',
  },
  {
    id: 'dc-125',
    title: 'City Centre Traffic Stop',
    vehicle: 'Unit 125',
    officer: 'PC D. Bundhun',
    date: '21 Apr 2026',
    duration: '07m 11s',
    tag: 'Flagged',
    note: 'Future work: timeline scrubbing, annotation markers, and retention workflow.',
  },
  {
    id: 'dc-228',
    title: 'Coastal Route Escort',
    vehicle: 'Patrol SUV 228',
    officer: 'Insp. R. Peerun',
    date: '20 Apr 2026',
    duration: '32m 06s',
    tag: 'Synced',
    note: 'Future work: incident linkage, automated metadata extraction, and clip export.',
  },
];

const DASHCAM_QUEUE = [
  { label: 'Uploads Pending', value: '14 clips' },
  { label: 'Retention Rules', value: 'Future Work' },
  { label: 'Evidence Sync', value: 'Mocked' },
];

function DashcamRecording() {
  return (
    <div className="media-page media-page-dashcam">
      <section className="media-hero media-hero-dashcam">
        <div className="media-hero-copy">
          <span className="media-eyebrow">Dashcam Recordings</span>
          <h1>Placeholder for upcoming vehicle footage workflows</h1>
          <p>
            This page is hardcoded on purpose so the dashboard looks production-ready while the real
            dashcam upload, signed playback, search, and evidence tooling are still being built.
          </p>
          <div className="media-inline-stats">
            {DASHCAM_QUEUE.map((item) => (
              <div key={item.label} className="media-inline-stat">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="media-archive-hero-card">
          <div className="media-panel-head">
            <span className="media-dot-group">
              <span />
              <span />
              <span />
            </span>
            <span className="media-panel-title">Archive Shelf Preview</span>
          </div>
          <div className="media-film-strip">
            <div className="media-film-frame media-film-frame-primary">
              <span>Vehicle Cam</span>
              <strong>Future Playback Window</strong>
            </div>
            <div className="media-film-frame" />
            <div className="media-film-frame" />
            <div className="media-film-frame" />
          </div>
          <p className="media-archive-caption">
            Reserved for searchable recordings, retention state, review approvals, and export actions.
          </p>
        </div>
      </section>

      <section className="media-layout">
        <div className="media-main-column">
          <div className="media-section-card">
            <div className="media-section-head">
              <div>
                <span className="media-section-kicker">Archive Queue</span>
                <h2>Dashcam entries</h2>
              </div>
              <span className="media-badge-outline">Demo Data</span>
            </div>
            <div className="media-recording-grid">
              {DASHCAM_ARCHIVE.map((recording) => (
                <article key={recording.id} className="media-recording-card">
                  <div className="media-recording-thumb">
                    <div className="media-recording-overlay">
                      <span>{recording.vehicle}</span>
                      <strong>{recording.duration}</strong>
                    </div>
                  </div>
                  <div className="media-recording-body">
                    <div className="media-recording-head">
                      <div>
                        <h3>{recording.title}</h3>
                        <p>{recording.officer}</p>
                      </div>
                      <span className="media-badge-solid">{recording.tag}</span>
                    </div>
                    <div className="media-recording-meta">
                      <span>{recording.date}</span>
                      <span>{recording.id}</span>
                    </div>
                    <p className="media-recording-note">{recording.note}</p>
                    <div className="media-recording-actions">
                      <button type="button">Preview Placeholder</button>
                      <button type="button" className="is-ghost">Future Review Tools</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="media-section-card">
            <div className="media-section-head">
              <div>
                <span className="media-section-kicker">Future Work</span>
                <h2>Dashcam roadmap blocks</h2>
              </div>
            </div>
            <div className="media-future-grid">
              <div className="media-future-card">
                <h3>Smart Search</h3>
                <p>Reserved for filtering by vehicle, officer, route, date window, and incident ID.</p>
              </div>
              <div className="media-future-card">
                <h3>Playback Review</h3>
                <p>Reserved for waveform markers, timeline notes, and event bookmarks.</p>
              </div>
              <div className="media-future-card">
                <h3>Evidence Export</h3>
                <p>Reserved for signed downloads, court bundles, and retention exceptions.</p>
              </div>
            </div>
          </div>
        </div>

        <aside className="media-side-column">
          <div className="media-side-card media-side-card-highlight">
            <span className="media-section-kicker">Archive Status</span>
            <h3>Placeholder operations panel</h3>
            <ul className="media-detail-list">
              <li>
                <span>Source</span>
                <strong>Vehicle Dashcams</strong>
              </li>
              <li>
                <span>Ingestion</span>
                <strong>Future API</strong>
              </li>
              <li>
                <span>Review State</span>
                <strong>Hardcoded Demo</strong>
              </li>
              <li>
                <span>Storage Policy</span>
                <strong>To Be Implemented</strong>
              </li>
            </ul>
          </div>

          <div className="media-side-card">
            <span className="media-section-kicker">Design Intent</span>
            <h3>Why this is hardcoded</h3>
            <p>
              The goal here is to give the admin dashboard a finished-feeling archive experience now,
              while leaving clean room for future backend wiring and real evidence workflows later.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
}

export default DashcamRecording;
