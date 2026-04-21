import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Link } from 'react-router-dom';
import ComplaintForm from './components/ComplaintForm';
import ComplaintTracking from './components/ComplaintTracking';
import TrackingModal from './components/TrackingModal';
import './App.css';

function App() {
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="app">
        <header className="header">
          <div className="header-content">
            <div className="logo-area">
              <p className="eyebrow">Mauritius Police Service</p>
              <h1>Public Complaints &amp; Accountability Portal</h1>
              <p>Securely submit complaints, track case progress, and access public accountability resources.</p>
            </div>
            <div className="header-chip">Independent Public Intake</div>
          </div>
        </header>

        <nav className="navbar">
          <ul>
            <li>
              <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/complaint" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                Complaint
              </NavLink>
            </li>
            <li>
              <button 
                className="nav-link nav-track-btn" 
                onClick={() => setIsTrackingModalOpen(true)}
              >
                Track
              </button>
            </li>
            <li>
              <NavLink to="/info" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                Public Info
              </NavLink>
            </li>
            <li>
              <NavLink to="/contact" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                Contact
              </NavLink>
            </li>
          </ul>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage onOpenTracking={() => setIsTrackingModalOpen(true)} />} />
            <Route path="/complaint" element={<ComplaintForm />} />
            <Route path="/track" element={<ComplaintTracking />} />
            <Route path="/info" element={<InfoPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>

        <TrackingModal isOpen={isTrackingModalOpen} onClose={() => setIsTrackingModalOpen(false)} />

        <footer className="footer">
          <div className="footer-columns">
            <div>
              <h4>Public Intake Office</h4>
              <p>© 2026 Mauritius Police Service • Public Complaints Office</p>
            </div>
            <div>
              <p>For emergencies, call <strong>999</strong>. This portal is for non-emergency concerns.</p>
            </div>
          </div>
        </footer>
      </div>
    </Router>
  );
}

function HomePage({ onOpenTracking }) {
  return (
    <>
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="hero-eyebrow">Official Citizen Service</span>
          <h2>Welcome to the Police Public Accountability Hub</h2>
          <p>Use this portal to file a complaint, upload evidence, review case progress, and access transparency resources for public confidence.</p>
          <div className="hero-actions">
            <Link to="/complaint" className="hero-button primary">File a complaint</Link>
            <button onClick={onOpenTracking} className="hero-button secondary">Track a case</button>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-visual-card hero-visual-content">
            <p>Trusted intake for public complaints, officer accountability, and community transparency.</p>
          </div>
        </div>
      </section>

      <section className="overview-section">
        <div className="overview-grid">
          <div className="overview-card overview-card-text">
            <h3>Complaint Submission</h3>
            <p>Submit details, choose categories, and attach evidence safely using a secure intake form.</p>
          </div>
          <div className="overview-card overview-card-text">
            <h3>Real-Time Tracking</h3>
            <p>Check the status of your complaint and review investigator notes in one place.</p>
          </div>
          <div className="overview-card overview-card-text">
            <h3>Evidence Protection</h3>
            <p>Uploaded files are encrypted and retained only for authorized review.</p>
          </div>
        </div>
      </section>

      <section className="laws-section">
        <div className="page-hero">
          <h2>Laws &amp; Legislation</h2>
          <p>Understand the key laws that guide police conduct, evidence handling, and citizen rights in Mauritius.</p>
        </div>

        <div className="law-grid">
          <article className="law-card">
            <h4>Police Act</h4>
            <p>Defines police authority, responsibility, and public order duties while outlining officer conduct and oversight.</p>
          </article>
          <article className="law-card">
            <h4>Criminal Procedure Act</h4>
            <p>Governs arrest, detention, investigation, and trial procedures to ensure fair treatment and due process.</p>
          </article>
          <article className="law-card">
            <h4>Evidence Act</h4>
            <p>Sets the rules for admissibility, handling, and preservation of evidence in complaints and criminal proceedings.</p>
          </article>
          <article className="law-card">
            <h4>Data Protection Act</h4>
            <p>Protects personal information collected during complaint intake and ensures secure, lawful data processing.</p>
          </article>
          <article className="law-card">
            <h4>Fundamental Rights</h4>
            <p>Ensures citizens are protected against unlawful arrest, discrimination, and abuse while preserving civil liberties.</p>
          </article>
          <article className="law-card">
            <h4>Public Complaints Regulations</h4>
            <p>Establishes complaint review, investigation, resolution and appeals processes for transparency and accountability.</p>
          </article>
        </div>

        <div className="law-footer">
          <p>For the full list of legislation, visit the official government justice portal.</p>
          <a href="https://govmu.org/EN/infoservices/justiceanddefence/Pages/legislations.aspx" target="_blank" rel="noreferrer" className="hero-button secondary">Explore legislation</a>
        </div>
      </section>

      <section className="policies-grid">
        <h2>Featured Resources</h2>
        <div className="policy-card-grid">
          <article className="policy-card">
            <h4>Complaint Categories</h4>
            <p>Learn about the most commonly reported issues, from misconduct and discrimination to unlawful detention.</p>
          </article>
          <article className="policy-card">
            <h4>Evidence Guidance</h4>
            <p>Find tips for photos, videos, witness statements, and document uploads to improve case review.</p>
          </article>
          <article className="policy-card">
            <h4>Data Protection</h4>
            <p>Understand how your personal information is used, protected, and retained during complaint handling.</p>
          </article>
        </div>
      </section>
    </>
  );
}

function InfoPage() {
  return (
    <section className="info-page">
      <div className="page-hero">
        <h2>Public Information &amp; Accountability</h2>
        <p>Official guidance, timelines, and process details for citizens engaging with the complaints system.</p>
      </div>

      <div className="info-grid">
        <article className="info-card">
          <h3>Complaint Process</h3>
          <p>Our complaints office follows a transparent process from intake through investigation and final response.</p>
          <ol>
            <li>Intake and acknowledgment</li>
            <li>Review and classification</li>
            <li>Investigation or mediation</li>
            <li>Outcome and closure</li>
          </ol>
        </article>
        <article className="info-card">
          <h3>Confidentiality</h3>
          <p>Personal details are only accessible to authorized staff and are not published. Anonymous complaints remain protected.</p>
        </article>
        <article className="info-card">
          <h3>Expected Timeframes</h3>
          <p>Case milestones are typically completed within the following windows:</p>
          <ul>
            <li>Initial review: 48 hours</li>
            <li>Detailed assessment: 7–10 business days</li>
            <li>Full investigation: up to 60 days</li>
          </ul>
        </article>
        <article className="info-card">
          <h3>Evidence Standards</h3>
          <p>Upload clear, original media files and supporting documents. False evidence may lead to investigation delays.</p>
        </article>
      </div>

      <section className="laws-section laws-page-section">
        <div className="page-hero">
          <h2>Key Legislation</h2>
          <p>This portal is built to reflect the legislation that governs police conduct, investigations, and citizen rights.</p>
        </div>

        <div className="law-grid">
          <article className="law-card">
            <h4>Police Act</h4>
            <p>Defines police powers, duties, disciplinary procedures, and public order responsibilities.</p>
          </article>
          <article className="law-card">
            <h4>Criminal Procedure Act</h4>
            <p>Outlines arrest, detention, search, and prosecution procedures to protect due process.</p>
          </article>
          <article className="law-card">
            <h4>Evidence Act</h4>
            <p>Specifies how evidence is accepted, preserved, and reviewed during complaint and criminal investigations.</p>
          </article>
          <article className="law-card">
            <h4>Data Protection Act</h4>
            <p>Controls the processing and storage of personal information submitted through this portal.</p>
          </article>
          <article className="law-card">
            <h4>Fundamental Rights</h4>
            <p>Ensures protections against unlawful detention, discrimination, and abuse during any inquiry.</p>
          </article>
          <article className="law-card">
            <h4>Public Complaints Regulations</h4>
            <p>Establishes review, investigation, resolution, and appeal pathways for citizen complaints.</p>
          </article>
        </div>

        <div className="law-footer">
          <p>For the official legislation list and details, visit the government justice portal.</p>
          <a href="https://govmu.org/EN/infoservices/justiceanddefence/Pages/legislations.aspx" target="_blank" rel="noreferrer" className="hero-button secondary">View full legislation</a>
        </div>
      </section>
    </section>
  );
}

function ContactPage() {
  return (
    <section className="contact-page">
      <div className="page-hero">
        <h2>Contact the Public Complaints Office</h2>
        <p>Get help submitting a complaint, check case status, or request support for your report.</p>
      </div>

      <div className="contact-grid">
        <div className="contact-card">
          <h3>General Inquiries</h3>
          <p><strong>Email:</strong> accountability@police.mu</p>
          <p><strong>Phone:</strong> +230 1234 5678</p>
          <p><strong>Hours:</strong> Mon–Fri, 08:00–17:00</p>
        </div>
        <div className="contact-card">
          <h3>Submit Evidence</h3>
          <p>Use the complaint form to securely upload photos, video, and documents.</p>
          <p>Accepted file types: JPEG, PNG, MP4, PDF, DOCX, TXT.</p>
        </div>
        <div className="contact-card">
          <h3>Helpline</h3>
          <p>For urgent non-emergency assistance, use our dedicated support channel.</p>
          <p><strong>Dedicated line:</strong> +230 8765 4321</p>
        </div>
      </div>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section className="not-found-page">
      <div className="page-hero">
        <h2>Page Not Found</h2>
        <p>The page you are looking for does not exist. Use the navigation above to return to the portal.</p>
      </div>
    </section>
  );
}

export default App;
