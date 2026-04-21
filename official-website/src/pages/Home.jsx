import './Home.css';

const Home = () => {
  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-content">
            <h1>Serving Mauritius with Integrity</h1>
            <p>
              The Mauritius Police Force is committed to maintaining law and order,
              protecting citizens, and upholding justice across our beautiful island nation.
            </p>
            <div className="hero-actions">
              <a href="/services" className="btn-primary">Our Services</a>
              <a href="/contact" className="btn-secondary">Report Incident</a>
            </div>
          </div>
          <div className="hero-image">
            <div className="hero-badge">
              <span className="badge-text">EST. 1767</span>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Alert */}
      <section className="alert-section">
        <div className="alert-container">
          <div className="alert-content">
            <div className="alert-icon">🚨</div>
            <div className="alert-text">
              <h3>Emergency Services</h3>
              <p>For immediate assistance, call our emergency hotline</p>
            </div>
            <div className="alert-contact">
              <a href="tel:999" className="emergency-btn">Call 999</a>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Services */}
      <section className="services-section">
        <div className="container">
          <h2>Quick Services</h2>
          <div className="services-grid">
            <div className="service-card">
              <div className="service-icon">📋</div>
              <h3>Report Crime</h3>
              <p>File a police report online or visit your nearest station</p>
              <a href="/services" className="service-link">Learn More →</a>
            </div>
            <div className="service-card">
              <div className="service-icon">🔍</div>
              <h3>Track Complaint</h3>
              <p>Check the status of your filed complaints</p>
              <a href="http://localhost:3003" target="_blank" className="service-link">Access Portal →</a>
            </div>
            <div className="service-card">
              <div className="service-icon">🚗</div>
              <h3>Traffic Services</h3>
              <p>License renewals, vehicle registration, and road safety</p>
              <a href="/services" className="service-link">Learn More →</a>
            </div>
            <div className="service-card">
              <div className="service-icon">👮</div>
              <h3>Recruitment</h3>
              <p>Join our force and serve the community</p>
              <a href="/about" className="service-link">Apply Now →</a>
            </div>
          </div>
        </div>
      </section>

      {/* News Section */}
      <section className="news-section">
        <div className="container">
          <h2>Latest News & Updates</h2>
          <div className="news-grid">
            <div className="news-card featured">
              <div className="news-image">
                <span className="news-category">Public Safety</span>
              </div>
              <div className="news-content">
                <h3>New Community Policing Initiative Launched</h3>
                <p>The Mauritius Police Force has launched a comprehensive community policing program to enhance safety and build trust with citizens across all divisions.</p>
                <div className="news-meta">
                  <span className="date">March 15, 2026</span>
                  <a href="/news" className="read-more">Read More</a>
                </div>
              </div>
            </div>
            <div className="news-card">
              <div className="news-image">
                <span className="news-category">Training</span>
              </div>
              <div className="news-content">
                <h3>Advanced Cybersecurity Training Completed</h3>
                <p>50 officers completed specialized training in digital forensics and cybercrime investigation.</p>
                <div className="news-meta">
                  <span className="date">March 10, 2026</span>
                  <a href="/news" className="read-more">Read More</a>
                </div>
              </div>
            </div>
            <div className="news-card">
              <div className="news-image">
                <span className="news-category">Awards</span>
              </div>
              <div className="news-content">
                <h3>Officer of the Year Awards Ceremony</h3>
                <p>Outstanding officers recognized for their dedication and service to the community.</p>
                <div className="news-meta">
                  <span className="date">March 5, 2026</span>
                  <a href="/news" className="read-more">Read More</a>
                </div>
              </div>
            </div>
          </div>
          <div className="news-actions">
            <a href="/news" className="btn-secondary">View All News</a>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="stats-section">
        <div className="container">
          <h2>Our Impact</h2>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-number">4,200+</div>
              <div className="stat-label">Police Officers</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">8</div>
              <div className="stat-label">Divisions</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">150+</div>
              <div className="stat-label">Police Stations</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">24/7</div>
              <div className="stat-label">Emergency Response</div>
            </div>
          </div>
        </div>
      </section>

      {/* Divisions Preview */}
      <section className="divisions-preview">
        <div className="container">
          <h2>Our Divisions</h2>
          <p>Serving communities across Mauritius with specialized units and local expertise</p>
          <div className="divisions-grid">
            <div className="division-card">
              <h3>Metro North Division</h3>
              <p>Covering the northern metropolitan areas</p>
            </div>
            <div className="division-card">
              <h3>Metro South Division</h3>
              <p>Serving the southern metropolitan regions</p>
            </div>
            <div className="division-card">
              <h3>Central Division</h3>
              <p>Central Mauritius policing</p>
            </div>
            <div className="division-card">
              <h3>Northern Division</h3>
              <p>Northern regions and coastal areas</p>
            </div>
            <div className="division-card">
              <h3>Eastern Division</h3>
              <p>Eastern coastal communities</p>
            </div>
            <div className="division-card">
              <h3>Western Division</h3>
              <p>Western regions and development areas</p>
            </div>
            <div className="division-card">
              <h3>Southern Division</h3>
              <p>Southern communities and tourism areas</p>
            </div>
            <div className="division-card">
              <h3>Rodrigues Division</h3>
              <p>Island of Rodrigues administration</p>
            </div>
          </div>
          <div className="divisions-actions">
            <a href="/divisions" className="btn-primary">Explore All Divisions</a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;