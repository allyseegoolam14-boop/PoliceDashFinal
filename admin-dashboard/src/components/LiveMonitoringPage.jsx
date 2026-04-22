import React, { useMemo, useState } from 'react';
import './MediaMonitoring.css';

const LIVE_MONITORING_FEED = [
  {
    id: 'alpha-12',
    unit: 'Bodycam Alpha-12',
    officer: 'PC N. Ramdass',
    zone: 'Port Louis Waterfront',
    status: 'active',
    latency: '1.3s',
    battery: '82%',
    signal: '5G Mesh',
    angle: 'Street-facing patrol sweep',
    summary: 'Placeholder preview for future live bodycam ingest and event overlays.',
  },
  {
    id: 'bravo-07',
    unit: 'Dashcam Bravo-07',
    officer: 'Sgt. A. Mungur',
    zone: 'Moka Interchange',
    status: 'standby',
    latency: '2.1s',
    battery: 'Vehicle power',
    signal: 'LTE fallback',
    angle: 'Forward vehicle view',
    summary: 'Future work: real HLS stream, officer telemetry, and incident pinning.',
  },
  {
    id: 'charlie-03',
    unit: 'Bodycam Charlie-03',
    officer: 'PC S. Bissessur',
    zone: 'Rose Hill Market',
    status: 'syncing',
    latency: 'Queued',
    battery: '47%',
    signal: 'Wi-Fi relay',
    angle: 'Pedestrian checkpoint',
    summary: 'Future work: stream health diagnostics, alerts, and recording retention rules.',
  },
];

const ALERT_STRIP = [
  { label: 'Demo Streams', value: '03', tone: 'info' },
  { label: 'Future Overlay', value: 'GPS + Audio', tone: 'warm' },
  { label: 'Command Mode', value: 'Preview', tone: 'success' },
];

const ROADMAP_ITEMS = [
  'Real Raspberry Pi ingestion and authenticated HLS playback',
  'Incident-linked bookmarks with officer notes and GPS trail',
  'Live AI alerts for crowding, pursuit, and distress escalation',
  'Supervisor handoff controls, clip export, and evidence retention',
];

function statusLabel(status) {
  if (status === 'active') return 'Live Demo';
  if (status === 'standby') return 'Standby';
  if (status === 'syncing') return 'Sync Queue';
  return 'Preview';
}

function LiveMonitoringPage() {
  const [selectedFeedId, setSelectedFeedId] = useState(LIVE_MONITORING_FEED[0].id);

  const selectedFeed = useMemo(
    () => LIVE_MONITORING_FEED.find((feed) => feed.id === selectedFeedId) || LIVE_MONITORING_FEED[0],
    [selectedFeedId]
  );

  return (
    <div className="media-page media-page-monitoring">
      <section className="media-hero">
        <div className="media-hero-copy">
          <span className="media-eyebrow">Live Monitoring</span>
          <h1>Command-center preview for bodycam and dashcam operations</h1>
          <p>
            This section is intentionally hardcoded for now. It gives your admin dashboard a polished
            operational layout while the real Raspberry Pi stream ingest, health telemetry, and alert
            overlays are still future work.
          </p>
          <div className="media-pill-row">
            {ALERT_STRIP.map((item) => (
              <div key={item.label} className={`media-pill media-pill-${item.tone}`}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="media-hero-panel">
          <div className="media-panel-head">
            <span className="media-dot-group">
              <span />
              <span />
              <span />
            </span>
            <span className="media-panel-title">Supervisor Preview Canvas</span>
          </div>
          <div className="media-preview-screen">
            <div className="media-preview-grid" />
            <div className="media-preview-scanline" />
            <div className="media-preview-overlay media-preview-overlay-top">
              <span>LIVE PLACEHOLDER</span>
              <span>{selectedFeed.zone}</span>
            </div>
            <div className="media-preview-center">
              <div className="media-preview-reticle" />
              <div className="media-preview-caption">
                Future live stream viewport
                <small>{selectedFeed.angle}</small>
              </div>
            </div>
            <div className="media-preview-overlay media-preview-overlay-bottom">
              <span>{selectedFeed.officer}</span>
              <span>{selectedFeed.signal}</span>
              <span>{selectedFeed.latency}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="media-metrics">
        <div className="media-stat-card">
          <span>Active Windows</span>
          <strong>12</strong>
          <p>Demo value for multi-feed watchlists and supervisor routing.</p>
        </div>
        <div className="media-stat-card">
          <span>Alert Routing</span>
          <strong>Future Work</strong>
          <p>Placeholder for event triggers, distress escalation, and dispatch acknowledgements.</p>
        </div>
        <div className="media-stat-card">
          <span>Archive Sync</span>
          <strong>Queued</strong>
          <p>Reserved for segment retention, signed playback, and evidence chain automation.</p>
        </div>
      </section>

      <section className="media-layout">
        <div className="media-main-column">
          <div className="media-section-card">
            <div className="media-section-head">
              <div>
                <span className="media-section-kicker">Feed Shelf</span>
                <h2>Available demo monitoring sources</h2>
              </div>
              <span className="media-badge-outline">Hardcoded Preview</span>
            </div>
            <div className="media-feed-list">
              {LIVE_MONITORING_FEED.map((feed) => (
                <button
                  key={feed.id}
                  type="button"
                  className={`media-feed-card ${selectedFeed.id === feed.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedFeedId(feed.id)}
                >
                  <div className="media-feed-card-top">
                    <div>
                      <h3>{feed.unit}</h3>
                      <p>{feed.officer}</p>
                    </div>
                    <span className={`media-status-chip media-status-chip-${feed.status}`}>
                      {statusLabel(feed.status)}
                    </span>
                  </div>
                  <div className="media-feed-meta">
                    <span>{feed.zone}</span>
                    <span>{feed.signal}</span>
                    <span>{feed.battery}</span>
                  </div>
                  <p className="media-feed-summary">{feed.summary}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="media-section-card">
            <div className="media-section-head">
              <div>
                <span className="media-section-kicker">Roadmap</span>
                <h2>What this page will become next</h2>
              </div>
            </div>
            <div className="media-roadmap">
              {ROADMAP_ITEMS.map((item, index) => (
                <div key={item} className="media-roadmap-item">
                  <span className="media-roadmap-index">{String(index + 1).padStart(2, '0')}</span>
                  <p>{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="media-side-column">
          <div className="media-side-card media-side-card-highlight">
            <span className="media-section-kicker">Selected Feed</span>
            <h3>{selectedFeed.unit}</h3>
            <ul className="media-detail-list">
              <li>
                <span>Officer</span>
                <strong>{selectedFeed.officer}</strong>
              </li>
              <li>
                <span>Coverage Zone</span>
                <strong>{selectedFeed.zone}</strong>
              </li>
              <li>
                <span>Signal Path</span>
                <strong>{selectedFeed.signal}</strong>
              </li>
              <li>
                <span>Latency</span>
                <strong>{selectedFeed.latency}</strong>
              </li>
            </ul>
          </div>

          <div className="media-side-card">
            <span className="media-section-kicker">Supervisor Notes</span>
            <h3>Future controls placeholder</h3>
            <p>
              This block is reserved for stream pinning, officer chat, quick evidence clipping,
              distress acknowledgement, and geo-fence alerts.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
}

export default LiveMonitoringPage;
