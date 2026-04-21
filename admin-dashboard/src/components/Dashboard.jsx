import React, { useEffect, useMemo, useState } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { connectRealtime, formatRealtimeEvent } from '../services/realtime';
import { complaintsApi, incidentsApi } from '../services/api';
import './Dashboard.css';

export default function Dashboard() {
  const [connectionState, setConnectionState] = useState('connecting');
  const [liveEvents, setLiveEvents] = useState([]);
  const [liveMetrics, setLiveMetrics] = useState({
    totalComplaints: 0,
    activeIncidents: 0,
    distressAlerts: 0,
    resolved: 0,
  });
  const [complaintStatusData, setComplaintStatusData] = useState([
    { name: 'Submitted', value: 0, fill: '#8884d8' },
    { name: 'Under Review', value: 0, fill: '#82ca9d' },
    { name: 'Resolved', value: 0, fill: '#ffc658' },
    { name: 'Closed', value: 0, fill: '#ff7c7c' },
  ]);

  // Fetch historical metrics from API (nationwide data)
  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const [complaintsRes, incidentsRes] = await Promise.all([
          complaintsApi.getAllAdmin(),
          incidentsApi.getAll(),
        ]);

        const complaints = complaintsRes.data || [];
        const incidents = incidentsRes.data || [];

        const distressCount = incidents.filter((i) => i.is_distress === true).length;
        const resolvedCount = complaints.filter((c) => c.status === 'resolved').length;
        const submittedCount = complaints.filter((c) => c.status === 'submitted').length;
        const underReviewCount = complaints.filter((c) => c.status === 'under_review').length;
        const closedCount = complaints.filter((c) => c.status === 'closed').length;

        setLiveMetrics({
          totalComplaints: complaints.length,
          activeIncidents: incidents.filter((i) => !i.is_distress).length,
          distressAlerts: distressCount,
          resolved: resolvedCount,
        });

        setComplaintStatusData([
          { name: 'Submitted', value: submittedCount, fill: '#8884d8' },
          { name: 'Under Review', value: underReviewCount, fill: '#82ca9d' },
          { name: 'Resolved', value: resolvedCount, fill: '#ffc658' },
          { name: 'Closed', value: closedCount, fill: '#ff7c7c' },
        ]);
      } catch (error) {
        console.error('Failed to fetch metrics:', error);
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 300000); // Refresh every 5 minutes for nationwide data
    return () => clearInterval(interval);
  }, []);

  const incidentTypeData = [
    { name: 'Paramilitary & Security', value: 25 },
    { name: 'Tactical & Riot Control', value: 20 },
    { name: 'Criminal Investigation', value: 18 },
    { name: 'Anti-Drug & Smuggling', value: 15 },
    { name: 'Cybercrime & Digital', value: 12 },
    { name: 'Emergency Response', value: 10 },
  ];

  const monthlyTrendData = [
    { month: 'Jan', complaints: 24, incidents: 18, resolved: 12 },
    { month: 'Feb', complaints: 28, incidents: 22, resolved: 15 },
    { month: 'Mar', complaints: 32, incidents: 26, resolved: 18 },
    { month: 'Apr', complaints: 26, incidents: 20, resolved: 14 },
    { month: 'May', complaints: 38, incidents: 30, resolved: 22 },
    { month: 'Jun', complaints: 42, incidents: 35, resolved: 28 },
  ];

  const regionalData = [
    { region: 'Northern Division', complaints: 58, incidents: 42, resolved: 35 },
    { region: 'Eastern Division', complaints: 65, incidents: 48, resolved: 38 },
    { region: 'Western Division', complaints: 72, incidents: 55, resolved: 45 },
    { region: 'Southern Division', complaints: 78, incidents: 58, resolved: 48 },
    { region: 'Central Division', complaints: 95, incidents: 75, resolved: 62 },
    { region: 'Metro North Division', complaints: 165, incidents: 135, resolved: 110 },
    { region: 'Metro South Division', complaints: 180, incidents: 145, resolved: 120 },
    { region: 'Rodrigues Division', complaints: 32, incidents: 24, resolved: 18 },
  ];

  const yearlyTrendData = [
    { year: '2020', complaints: 200, incidents: 150, resolved: 120 },
    { year: '2021', complaints: 250, incidents: 180, resolved: 140 },
    { year: '2022', complaints: 300, incidents: 220, resolved: 180 },
    { year: '2023', complaints: 350, incidents: 250, resolved: 200 },
    { year: '2024', complaints: 400, incidents: 280, resolved: 220 },
  ];

  const officerPerformanceData = [
    { name: 'PC A', complaints: 5, incidents: 3, rating: 7.8 },
    { name: 'PC B', complaints: 2, incidents: 1, rating: 9.2 },
    { name: 'PC C', complaints: 8, incidents: 6, rating: 5.4 },
    { name: 'PC D', complaints: 3, incidents: 2, rating: 8.6 },
    { name: 'PC E', complaints: 6, incidents: 4, rating: 6.9 },
  ];

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#FF6B6B'];

  // Removed realtime connection for nationwide focus

  const dashboardMetrics = useMemo(
    () => ({
      totalComplaints: liveMetrics.totalComplaints,
      activeIncidents: liveMetrics.activeIncidents,
      distressAlerts: liveMetrics.distressAlerts,
      resolved: liveMetrics.resolved,
    }),
    [liveMetrics]
  );

  return (
    <div className="dashboard">
      {/* Modern Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <div className="header-badge">OVERSIGHT SYSTEM</div>
            <h1>Police Accountability Dashboard</h1>
            <p>Nationwide performance metrics and compliance monitoring</p>
          </div>
          <div className="header-stats">
            <div className="stat-chip">
              <span className="stat-label">System Status</span>
              <span className="stat-value">Active</span>
            </div>
            <div className="stat-chip">
              <span className="stat-label">Last Updated</span>
              <span className="stat-value">Now</span>
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics - Enhanced */}
      <div className="metrics-section">
        <h2 className="section-title">Key Performance Indicators</h2>
        <div className="metrics-grid">
          <div className="metric-card metric-card-primary">
            <div className="metric-inner">
              <div className="metric-icon-box">
                <svg className="metric-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M9 11H3v8a2 2 0 002 2h14a2 2 0 002-2v-8h-6m0-4V7a2 2 0 00-2-2H9a2 2 0 00-2 2v4" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="metric-details">
                <h4>Total Complaints</h4>
                <div className="metric-value">{dashboardMetrics.totalComplaints}</div>
                <p className="metric-subtitle">Filed this period</p>
              </div>
            </div>
          </div>

          <div className="metric-card metric-card-info">
            <div className="metric-inner">
              <div className="metric-icon-box">
                <svg className="metric-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M3 8h8v8H3z" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="metric-details">
                <h4>Active Incidents</h4>
                <div className="metric-value">{dashboardMetrics.activeIncidents}</div>
                <p className="metric-subtitle">Under investigation</p>
              </div>
            </div>
          </div>

          <div className="metric-card metric-card-success">
            <div className="metric-inner">
              <div className="metric-icon-box">
                <svg className="metric-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="metric-details">
                <h4>Resolved Cases</h4>
                <div className="metric-value">{dashboardMetrics.resolved}</div>
                <p className="metric-subtitle">Closed investigations</p>
              </div>
            </div>
          </div>

          <div className="metric-card metric-card-danger">
            <div className="metric-inner">
              <div className="metric-icon-box">
                <svg className="metric-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M12 9v2m0 4v2m-6-4h12a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6a2 2 0 012-2z" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="metric-details">
                <h4>Officer Alerts</h4>
                <div className="metric-value" style={{ color: dashboardMetrics.distressAlerts > 0 ? '#d32f2f' : '#333' }}>
                  {dashboardMetrics.distressAlerts}
                </div>
                <p className="metric-subtitle">Active distress incidents</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section - Organized */}
      <div className="charts-section">
        <h2 className="section-title">Complaint Analytics</h2>
        <div className="charts-row">
          <div className="chart-container chart-half">
            <div className="chart-header">
              <h3>Status Distribution</h3>
              <span className="chart-badge">Real-time</span>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={complaintStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={90}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {complaintStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-container chart-half">
            <div className="chart-header">
              <h3>Incident Categories</h3>
              <span className="chart-badge">Classification</span>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={incidentTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={90}
                  fill="#82ca9d"
                  dataKey="value"
                >
                  {incidentTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Trends Section */}
      <div className="charts-section">
        <h2 className="section-title">Historical Trends</h2>
        <div className="chart-container full-width">
          <div className="chart-header">
            <h3>Monthly Performance - Last 6 Months</h3>
            <span className="chart-badge">Comparison View</span>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={monthlyTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="month" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip contentStyle={{ backgroundColor: '#f5f5f5', border: '1px solid #ddd' }} />
              <Legend />
              <Line type="monotone" dataKey="complaints" stroke="#1976d2" strokeWidth={3} dot={{ fill: '#1976d2', r: 4 }} />
              <Line type="monotone" dataKey="incidents" stroke="#388e3c" strokeWidth={3} dot={{ fill: '#388e3c', r: 4 }} />
              <Line type="monotone" dataKey="resolved" stroke="#fbc02d" strokeWidth={3} dot={{ fill: '#fbc02d', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Regional Section */}
      <div className="charts-section">
        <h2 className="section-title">Regional Breakdown</h2>
        <div className="chart-container full-width">
          <div className="chart-header">
            <h3>Performance by Region</h3>
            <span className="chart-badge">Comparative Analysis</span>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={regionalData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="region" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip contentStyle={{ backgroundColor: '#f5f5f5', border: '1px solid #ddd' }} />
              <Legend />
              <Bar dataKey="complaints" fill="#e53935" radius={[8, 8, 0, 0]} />
              <Bar dataKey="incidents" fill="#1976d2" radius={[8, 8, 0, 0]} />
              <Bar dataKey="resolved" fill="#388e3c" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Yearly Trends */}
      <div className="charts-section">
        <h2 className="section-title">Year-over-Year Analysis</h2>
        <div className="chart-container full-width">
          <div className="chart-header">
            <h3>5-Year Performance Trend</h3>
            <span className="chart-badge">Long-term View</span>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={yearlyTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="year" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip contentStyle={{ backgroundColor: '#f5f5f5', border: '1px solid #ddd' }} />
              <Legend />
              <Line type="monotone" dataKey="complaints" stroke="#1976d2" strokeWidth={3} dot={{ fill: '#1976d2', r: 4 }} />
              <Line type="monotone" dataKey="incidents" stroke="#388e3c" strokeWidth={3} dot={{ fill: '#388e3c', r: 4 }} />
              <Line type="monotone" dataKey="resolved" stroke="#fbc02d" strokeWidth={3} dot={{ fill: '#fbc02d', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Officer Performance */}
      <div className="charts-section">
        <h2 className="section-title">Officer Performance</h2>
        <div className="chart-container full-width">
          <div className="chart-header">
            <h3>Complaints by Officer</h3>
            <span className="chart-badge">Individual Assessment</span>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={officerPerformanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip contentStyle={{ backgroundColor: '#f5f5f5', border: '1px solid #ddd' }} />
              <Legend />
              <Bar dataKey="complaints" fill="#e53935" radius={[8, 8, 0, 0]} />
              <Bar dataKey="incidents" fill="#1976d2" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
