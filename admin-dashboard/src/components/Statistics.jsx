import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import './Statistics.css';

const MONTHLY_OVERSIGHT = [
  { month: 'Nov', complaints: 22, incidents: 61, resolved: 17 },
  { month: 'Dec', complaints: 27, incidents: 65, resolved: 20 },
  { month: 'Jan', complaints: 31, incidents: 72, resolved: 24 },
  { month: 'Feb', complaints: 25, incidents: 68, resolved: 21 },
  { month: 'Mar', complaints: 29, incidents: 76, resolved: 26 },
  { month: 'Apr', complaints: 24, incidents: 70, resolved: 23 },
];

const DIVISION_RISK = [
  { name: 'Metro North', risk: 82, complaints: 12 },
  { name: 'Central', risk: 65, complaints: 8 },
  { name: 'Western', risk: 74, complaints: 10 },
  { name: 'Eastern', risk: 48, complaints: 5 },
  { name: 'Southern', risk: 69, complaints: 7 },
];

const COMPLAINT_MIX = [
  { name: 'Use of Force', value: 34 },
  { name: 'Conduct / Courtesy', value: 26 },
  { name: 'Procedure Breach', value: 18 },
  { name: 'Evidence Handling', value: 12 },
  { name: 'Other', value: 10 },
];

const QUALITY_RADAR = [
  { subject: 'Response Time', value: 84 },
  { subject: 'Report Quality', value: 78 },
  { subject: 'Evidence Integrity', value: 88 },
  { subject: 'Supervisor Follow-up', value: 74 },
  { subject: 'Public Confidence', value: 71 },
  { subject: 'Bodycam Discipline', value: 91 },
];

const OFFICER_PRESSURE = [
  { name: 'Ramdass', complaints: 1, incidents: 14, compliance: 93 },
  { name: 'Bissessur', complaints: 3, incidents: 9, compliance: 81 },
  { name: 'Bundhun', complaints: 0, incidents: 5, compliance: 89 },
  { name: 'Peerun', complaints: 0, incidents: 16, compliance: 97 },
  { name: 'William', complaints: 4, incidents: 7, compliance: 72 },
];

const COLORS = ['#0d6efd', '#19875a', '#f39200', '#ff7c7c', '#7c63ff'];

export default function Statistics() {
  const totals = {
    complaintVolume: MONTHLY_OVERSIGHT.reduce((sum, item) => sum + item.complaints, 0),
    incidentVolume: MONTHLY_OVERSIGHT.reduce((sum, item) => sum + item.incidents, 0),
    resolvedVolume: MONTHLY_OVERSIGHT.reduce((sum, item) => sum + item.resolved, 0),
    avgRisk:
      Math.round(
        DIVISION_RISK.reduce((sum, item) => sum + item.risk, 0) / DIVISION_RISK.length
      ),
  };

  return (
    <div className="statistics">
      <section className="statistics-hero">
        <div className="statistics-hero-copy">
          <span className="statistics-eyebrow">Oversight Analytics</span>
          <h2>Realistic performance and conduct intelligence for command review</h2>
          <p>
            Complaint pressure, division risk, evidence quality, and officer performance are brought
            together in one command-ready oversight view for faster review and sharper operational
            decision-making.
          </p>
        </div>

        <div className="statistics-kpis">
          <div className="statistics-kpi-card">
            <span>6-Month Complaints</span>
            <strong>{totals.complaintVolume}</strong>
            <p>Tracked complaints currently feeding command oversight analysis.</p>
          </div>
          <div className="statistics-kpi-card">
            <span>Incident Activity</span>
            <strong>{totals.incidentVolume}</strong>
            <p>Total incidents logged against roster activity during the same window.</p>
          </div>
          <div className="statistics-kpi-card">
            <span>Resolved Cases</span>
            <strong>{totals.resolvedVolume}</strong>
            <p>Supervisor closures and findings recorded through review workflows.</p>
          </div>
          <div className="statistics-kpi-card">
            <span>Average Division Risk</span>
            <strong>{totals.avgRisk}</strong>
            <p>Composite oversight score blending complaint density and conduct signals.</p>
          </div>
        </div>
      </section>

      <section className="statistics-grid">
        <div className="statistics-card statistics-card-large">
          <div className="statistics-card-head">
            <div>
              <span className="statistics-card-kicker">Trendline</span>
              <h3>Complaint, incident, and resolution flow</h3>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={MONTHLY_OVERSIGHT}>
              <defs>
                <linearGradient id="complaintsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0d6efd" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0d6efd" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#19875a" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#19875a" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(127, 163, 187, 0.28)" />
              <XAxis dataKey="month" stroke="var(--text-muted)" />
              <YAxis stroke="var(--text-muted)" />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="complaints"
                stroke="#0d6efd"
                fill="url(#complaintsFill)"
                strokeWidth={3}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                stroke="#19875a"
                fill="url(#resolvedFill)"
                strokeWidth={3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="statistics-card">
          <div className="statistics-card-head">
            <div>
              <span className="statistics-card-kicker">Complaint Mix</span>
              <h3>Case categories</h3>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={COMPLAINT_MIX}
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={96}
                dataKey="value"
                label={({ value }) => `${value}%`}
              >
                {COMPLAINT_MIX.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value}%`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="statistics-grid">
        <div className="statistics-card">
          <div className="statistics-card-head">
            <div>
              <span className="statistics-card-kicker">Division Risk</span>
              <h3>Hotspot watchlist</h3>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={DIVISION_RISK}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(127, 163, 187, 0.28)" />
              <XAxis dataKey="name" stroke="var(--text-muted)" />
              <YAxis stroke="var(--text-muted)" />
              <Tooltip />
              <Bar dataKey="risk" radius={[8, 8, 0, 0]} fill="#f39200" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="statistics-card">
          <div className="statistics-card-head">
            <div>
              <span className="statistics-card-kicker">Quality Index</span>
              <h3>Oversight performance radar</h3>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={QUALITY_RADAR}>
              <PolarGrid />
              <PolarAngleAxis dataKey="subject" />
              <PolarRadiusAxis angle={90} domain={[0, 100]} />
              <Radar
                name="Score"
                dataKey="value"
                stroke="#7c63ff"
                fill="#7c63ff"
                fillOpacity={0.45}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="statistics-grid">
        <div className="statistics-card statistics-card-large">
          <div className="statistics-card-head">
            <div>
              <span className="statistics-card-kicker">Officer Pressure</span>
              <h3>Complaint burden versus incident exposure</h3>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={OFFICER_PRESSURE}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(127, 163, 187, 0.28)" />
              <XAxis dataKey="name" stroke="var(--text-muted)" />
              <YAxis stroke="var(--text-muted)" />
              <Tooltip />
              <Bar dataKey="complaints" fill="#ff7c7c" radius={[8, 8, 0, 0]} />
              <Bar dataKey="incidents" fill="#0d6efd" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="statistics-card">
          <div className="statistics-card-head">
            <div>
              <span className="statistics-card-kicker">Insights</span>
              <h3>Command readout</h3>
            </div>
          </div>
          <div className="statistics-insights">
            <div className="statistics-insight">
              <h4>Highest concern zone</h4>
              <p>Metro North carries the strongest complaint pressure and overall division risk score.</p>
            </div>
            <div className="statistics-insight">
              <h4>Evidence strength</h4>
              <p>Bodycam discipline is outperforming report quality, which suggests process gaps after capture.</p>
            </div>
            <div className="statistics-insight">
              <h4>Officer watchlist</h4>
              <p>Marcus William shows the heaviest complaint burden relative to incident exposure.</p>
            </div>
            <div className="statistics-insight">
              <h4>Resolution capacity</h4>
              <p>Resolved volume is improving, but follow-up quality should be the next supervision target.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
