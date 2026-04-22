import React, { useMemo, useState } from 'react';
import './UsersManagement.css';

const OFFICERS = [
  {
    id: 1,
    name: 'Insp. Kaviraj Appadu',
    email: 'k.appadu@police.govmu',
    role: 'admin',
    badge: 'HQ-014',
    division: 'Central Command',
    status: 'active',
    joinDate: '2016-02-18',
    performance: 94,
    complaintsOpen: 0,
    incidentsHandled: 128,
    bodycamCompliance: 98,
    shift: 'Command Desk',
    region: 'Port Louis',
    lastSeen: '6 min ago',
    note: 'Command oversight lead for cross-division review and escalation approvals.',
  },
  {
    id: 2,
    name: 'Sgt. Aaliyah Mungur',
    email: 'a.mungur@police.govmu',
    role: 'supervisor',
    badge: 'N-221',
    division: 'Northern Division',
    status: 'active',
    joinDate: '2018-07-22',
    performance: 91,
    complaintsOpen: 1,
    incidentsHandled: 84,
    bodycamCompliance: 96,
    shift: 'Patrol Alpha',
    region: 'Grand Baie',
    lastSeen: '12 min ago',
    note: 'High field leadership score with strong documentation and camera compliance.',
  },
  {
    id: 3,
    name: 'PC Nilesh Ramdass',
    email: 'n.ramdass@police.govmu',
    role: 'officer',
    badge: 'PL-118',
    division: 'Metro North',
    status: 'active',
    joinDate: '2020-09-03',
    performance: 88,
    complaintsOpen: 1,
    incidentsHandled: 63,
    bodycamCompliance: 93,
    shift: 'Waterfront Patrol',
    region: 'Port Louis',
    lastSeen: 'Live now',
    note: 'Assigned to high-visibility patrol sectors with consistent upload history.',
  },
  {
    id: 4,
    name: 'PC Sarah Bissessur',
    email: 's.bissessur@police.govmu',
    role: 'officer',
    badge: 'RH-073',
    division: 'Western Division',
    status: 'review',
    joinDate: '2019-11-11',
    performance: 74,
    complaintsOpen: 3,
    incidentsHandled: 58,
    bodycamCompliance: 81,
    shift: 'Market Response',
    region: 'Rose Hill',
    lastSeen: '38 min ago',
    note: 'Under command review after repeat reporting gaps on two recent incident files.',
  },
  {
    id: 5,
    name: 'PC Dev Bundhun',
    email: 'd.bundhun@police.govmu',
    role: 'officer',
    badge: 'MK-146',
    division: 'Central Division',
    status: 'training',
    joinDate: '2023-01-10',
    performance: 79,
    complaintsOpen: 0,
    incidentsHandled: 21,
    bodycamCompliance: 89,
    shift: 'Field Training',
    region: 'Moka',
    lastSeen: '1 hr ago',
    note: 'New intake officer currently paired with transport and checkpoint operations.',
  },
  {
    id: 6,
    name: 'Sgt. Riya Peerun',
    email: 'r.peerun@police.govmu',
    role: 'supervisor',
    badge: 'CS-204',
    division: 'Coastal Security',
    status: 'active',
    joinDate: '2017-05-09',
    performance: 90,
    complaintsOpen: 0,
    incidentsHandled: 92,
    bodycamCompliance: 97,
    shift: 'Escort Unit',
    region: 'Flic en Flac',
    lastSeen: '22 min ago',
    note: 'Strong escort and coastal route command record with low complaint recurrence.',
  },
  {
    id: 7,
    name: 'PC Marcus William',
    email: 'm.william@police.govmu',
    role: 'officer',
    badge: 'SD-056',
    division: 'Southern Division',
    status: 'investigating',
    joinDate: '2019-03-18',
    performance: 61,
    complaintsOpen: 4,
    incidentsHandled: 49,
    bodycamCompliance: 72,
    shift: 'Rapid Intercept',
    region: 'Souillac',
    lastSeen: '2 hr ago',
    note: 'Temporarily restricted pending internal review and evidence verification.',
  },
  {
    id: 8,
    name: 'PC Emily Dookhee',
    email: 'e.dookhee@police.govmu',
    role: 'officer',
    badge: 'ER-102',
    division: 'Eastern Division',
    status: 'active',
    joinDate: '2021-02-25',
    performance: 92,
    complaintsOpen: 0,
    incidentsHandled: 54,
    bodycamCompliance: 99,
    shift: 'School Corridor Watch',
    region: 'Flacq',
    lastSeen: '16 min ago',
    note: 'Excellent compliance record and strongest evidence packaging score this quarter.',
  },
];

const ROLE_OPTIONS = ['all', 'admin', 'supervisor', 'officer'];
const STATUS_OPTIONS = ['all', 'active', 'training', 'review', 'investigating'];

function roleLabel(role) {
  if (role === 'admin') return 'Command Admin';
  if (role === 'supervisor') return 'Supervisor';
  return 'Field Officer';
}

function statusLabel(status) {
  if (status === 'review') return 'Under Review';
  if (status === 'investigating') return 'Investigating';
  if (status === 'training') return 'Training';
  return 'Active';
}

function performanceTier(score) {
  if (score >= 90) return 'elite';
  if (score >= 80) return 'strong';
  if (score >= 70) return 'watch';
  return 'risk';
}

export default function UsersManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedOfficerId, setSelectedOfficerId] = useState(OFFICERS[0].id);

  const filteredOfficers = useMemo(() => {
    return OFFICERS.filter((officer) => {
      const query = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !query ||
        officer.name.toLowerCase().includes(query) ||
        officer.email.toLowerCase().includes(query) ||
        officer.badge.toLowerCase().includes(query) ||
        officer.division.toLowerCase().includes(query);

      const matchesRole = filterRole === 'all' || officer.role === filterRole;
      const matchesStatus = filterStatus === 'all' || officer.status === filterStatus;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [searchTerm, filterRole, filterStatus]);

  const selectedOfficer =
    filteredOfficers.find((officer) => officer.id === selectedOfficerId) ||
    filteredOfficers[0] ||
    OFFICERS[0];

  const summary = useMemo(() => {
    const active = OFFICERS.filter((officer) => officer.status === 'active').length;
    const underReview = OFFICERS.filter((officer) =>
      ['review', 'investigating'].includes(officer.status)
    ).length;
    const avgCompliance = Math.round(
      OFFICERS.reduce((total, officer) => total + officer.bodycamCompliance, 0) / OFFICERS.length
    );
    const avgPerformance = Math.round(
      OFFICERS.reduce((total, officer) => total + officer.performance, 0) / OFFICERS.length
    );

    return { active, underReview, avgCompliance, avgPerformance };
  }, []);

  return (
    <div className="users-management">
      <section className="officers-hero">
        <div className="officers-hero-copy">
          <span className="officers-eyebrow">Officer Command</span>
          <h2>Operational roster, conduct signals, and readiness overview</h2>
          <p>
            Field availability, compliance posture, complaint pressure, and supervisor review
            signals are surfaced in one operational roster built for command visibility.
          </p>
        </div>
        <div className="officers-kpi-grid">
          <div className="officers-kpi-card">
            <span>Active Officers</span>
            <strong>{summary.active}</strong>
            <p>Currently marked available for patrol or command assignments.</p>
          </div>
          <div className="officers-kpi-card">
            <span>Under Review</span>
            <strong>{summary.underReview}</strong>
            <p>Open conduct checks, investigations, or remedial oversight actions.</p>
          </div>
          <div className="officers-kpi-card">
            <span>Bodycam Compliance</span>
            <strong>{summary.avgCompliance}%</strong>
            <p>Average capture, upload, and retention adherence across the roster.</p>
          </div>
          <div className="officers-kpi-card">
            <span>Performance Index</span>
            <strong>{summary.avgPerformance}</strong>
            <p>Composite operational score across reporting, response, and documentation.</p>
          </div>
        </div>
      </section>

      <section className="officers-layout">
        <aside className="officers-filters">
          <div className="officers-panel-heading">
            <span className="officers-panel-kicker">Roster Filters</span>
            <h3>Search and narrow command view</h3>
          </div>

          <div className="officers-search-box">
            <input
              type="text"
              placeholder="Search badge, officer, division, or email"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="officers-filter-group">
            <label htmlFor="officer-role-filter">Role</label>
            <select
              id="officer-role-filter"
              value={filterRole}
              onChange={(event) => setFilterRole(event.target.value)}
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {role === 'all' ? 'All roles' : roleLabel(role)}
                </option>
              ))}
            </select>
          </div>

          <div className="officers-filter-group">
            <label htmlFor="officer-status-filter">Status</label>
            <select
              id="officer-status-filter"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status === 'all' ? 'All statuses' : statusLabel(status)}
                </option>
              ))}
            </select>
          </div>

          <div className="officers-filter-summary">
            <div>
              <strong>{filteredOfficers.length}</strong>
              <span>Visible officers</span>
            </div>
            <div>
              <strong>{OFFICERS.reduce((sum, officer) => sum + officer.complaintsOpen, 0)}</strong>
              <span>Open conduct items</span>
            </div>
            <div>
              <strong>{Math.max(...OFFICERS.map((officer) => officer.incidentsHandled))}</strong>
              <span>Highest incident load</span>
            </div>
          </div>
        </aside>

        <div className="officers-main">
          <div className="officers-roster-card">
            <div className="officers-panel-heading">
              <span className="officers-panel-kicker">Live Roster</span>
              <h3>Officer readiness and conduct watchlist</h3>
            </div>

            <div className="officers-roster-list">
              {filteredOfficers.map((officer) => (
                <button
                  key={officer.id}
                  type="button"
                  className={`officer-row ${selectedOfficer?.id === officer.id ? 'is-selected' : ''}`}
                  onClick={() => setSelectedOfficerId(officer.id)}
                >
                  <div className="officer-row-badge">{officer.badge}</div>
                  <div className="officer-row-main">
                    <div className="officer-row-title">
                      <h4>{officer.name}</h4>
                      <span className={`officer-tier officer-tier-${performanceTier(officer.performance)}`}>
                        {officer.performance}
                      </span>
                    </div>
                    <p>{officer.division} - {officer.shift}</p>
                    <div className="officer-row-tags">
                      <span className={`officer-role officer-role-${officer.role}`}>{roleLabel(officer.role)}</span>
                      <span className={`officer-status officer-status-${officer.status}`}>{statusLabel(officer.status)}</span>
                      <span className="officer-meta-chip">{officer.bodycamCompliance}% bodycam</span>
                    </div>
                  </div>
                  <div className="officer-row-side">
                    <strong>{officer.complaintsOpen}</strong>
                    <span>open items</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="officer-profile-card">
            <div className="officers-panel-heading">
              <span className="officers-panel-kicker">Selected Officer</span>
              <h3>{selectedOfficer.name}</h3>
            </div>

            <div className="officer-profile-top">
              <div>
                <p className="officer-profile-note">{selectedOfficer.note}</p>
                <div className="officer-profile-tags">
                  <span>{selectedOfficer.badge}</span>
                  <span>{selectedOfficer.region}</span>
                  <span>{selectedOfficer.lastSeen}</span>
                </div>
              </div>
              <div className={`officer-status-bill officer-status-bill-${selectedOfficer.status}`}>
                {statusLabel(selectedOfficer.status)}
              </div>
            </div>

            <div className="officer-metric-grid">
              <div className="officer-metric-card">
                <span>Performance</span>
                <strong>{selectedOfficer.performance}/100</strong>
              </div>
              <div className="officer-metric-card">
                <span>Incidents Managed</span>
                <strong>{selectedOfficer.incidentsHandled}</strong>
              </div>
              <div className="officer-metric-card">
                <span>Bodycam Compliance</span>
                <strong>{selectedOfficer.bodycamCompliance}%</strong>
              </div>
              <div className="officer-metric-card">
                <span>Open Complaint Items</span>
                <strong>{selectedOfficer.complaintsOpen}</strong>
              </div>
            </div>

            <div className="officer-detail-grid">
              <div className="officer-detail-block">
                <h4>Profile</h4>
                <div className="officer-detail-row">
                  <span>Email</span>
                  <strong>{selectedOfficer.email}</strong>
                </div>
                <div className="officer-detail-row">
                  <span>Division</span>
                  <strong>{selectedOfficer.division}</strong>
                </div>
                <div className="officer-detail-row">
                  <span>Joined</span>
                  <strong>{new Date(selectedOfficer.joinDate).toLocaleDateString()}</strong>
                </div>
                <div className="officer-detail-row">
                  <span>Assignment</span>
                  <strong>{selectedOfficer.shift}</strong>
                </div>
              </div>

              <div className="officer-detail-block">
                <h4>Supervisory Readout</h4>
                <div className="officer-progress-block">
                  <span>Performance strength</span>
                  <div className="officer-progress-bar">
                    <div style={{ width: `${selectedOfficer.performance}%` }} />
                  </div>
                </div>
                <div className="officer-progress-block">
                  <span>Bodycam discipline</span>
                  <div className="officer-progress-bar is-success">
                    <div style={{ width: `${selectedOfficer.bodycamCompliance}%` }} />
                  </div>
                </div>
                <p className="officer-supervisor-text">
                  Supervisor status, operational discipline, and evidence-readiness indicators are
                  consolidated here for quick command review.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
