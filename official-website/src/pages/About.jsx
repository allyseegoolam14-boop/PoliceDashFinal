import './About.css';

const About = () => {
  return (
    <div className="about">
      <div className="container">
        {/* Hero Section */}
        <section className="about-hero">
          <h1>About Mauritius Police Force</h1>
          <p>Serving Mauritius with integrity, courage, and dedication since 1767</p>
        </section>

        {/* Mission & Vision */}
        <section className="mission-vision">
          <div className="mission-card">
            <h2>Our Mission</h2>
            <p>To maintain law and order, protect life and property, prevent and detect crime, and uphold justice for all citizens of Mauritius.</p>
          </div>
          <div className="vision-card">
            <h2>Our Vision</h2>
            <p>To be a modern, professional, and trusted police service that ensures the safety and security of our nation and its people.</p>
          </div>
        </section>

        {/* History */}
        <section className="history-section">
          <h2>Our History</h2>
          <div className="history-content">
            <div className="history-text">
              <p>The Mauritius Police Force was established in 1767 during the French colonial period. Since then, it has evolved from a small colonial police force into a modern, professional law enforcement agency serving a population of over 1.2 million people.</p>
              <p>Throughout its history, the MPF has played a crucial role in maintaining peace, combating crime, and supporting national development. From colonial times through independence in 1968 to the present day, the force has continuously adapted to meet the changing needs of our society.</p>
            </div>
            <div className="history-timeline">
              <div className="timeline-item">
                <div className="timeline-year">1767</div>
                <div className="timeline-content">
                  <h4>Establishment</h4>
                  <p>Founded during French colonial rule</p>
                </div>
              </div>
              <div className="timeline-item">
                <div className="timeline-year">1810</div>
                <div className="timeline-content">
                  <h4>British Rule</h4>
                  <p>Transferred to British administration</p>
                </div>
              </div>
              <div className="timeline-item">
                <div className="timeline-year">1968</div>
                <div className="timeline-content">
                  <h4>Independence</h4>
                  <p>Became independent Mauritius Police Force</p>
                </div>
              </div>
              <div className="timeline-item">
                <div className="timeline-year">2026</div>
                <div className="timeline-content">
                  <h4>Modern Era</h4>
                  <p>Digital transformation and community policing</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Values */}
        <section className="values-section">
          <h2>Our Core Values</h2>
          <div className="values-grid">
            <div className="value-card">
              <div className="value-icon">⚖️</div>
              <h3>Integrity</h3>
              <p>Upholding the highest standards of honesty and ethical conduct in all our actions.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🛡️</div>
              <h3>Service</h3>
              <p>Dedicated to protecting and serving the community with professionalism and compassion.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">👥</div>
              <h3>Respect</h3>
              <p>Treating all individuals with dignity and respect, regardless of background or status.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🎯</div>
              <h3>Excellence</h3>
              <p>Striving for the highest standards of performance in all police operations.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🤝</div>
              <h3>Partnership</h3>
              <p>Working collaboratively with communities and other agencies to ensure public safety.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">📈</div>
              <h3>Innovation</h3>
              <p>Embracing new technologies and methods to improve policing effectiveness.</p>
            </div>
          </div>
        </section>

        {/* Leadership */}
        <section className="leadership-section">
          <h2>Leadership</h2>
          <div className="leadership-grid">
            <div className="leader-card">
              <div className="leader-image">
                <div className="placeholder-image">👮‍♂️</div>
              </div>
              <div className="leader-info">
                <h3>Commissioner of Police</h3>
                <p className="leader-name">Mr. Johnny Ramlall</p>
                <p className="leader-role">Chief Executive Officer</p>
              </div>
            </div>
            <div className="leader-card">
              <div className="leader-image">
                <div className="placeholder-image">👮‍♀️</div>
              </div>
              <div className="leader-info">
                <h3>Deputy Commissioner</h3>
                <p className="leader-name">Mrs. Marie-France Roussety</p>
                <p className="leader-role">Operations & Administration</p>
              </div>
            </div>
          </div>
        </section>

        {/* Statistics */}
        <section className="stats-section">
          <h2>By the Numbers</h2>
          <div className="stats-overview">
            <div className="stat-box">
              <div className="stat-number">4,200+</div>
              <div className="stat-label">Police Officers</div>
            </div>
            <div className="stat-box">
              <div className="stat-number">150+</div>
              <div className="stat-label">Police Stations</div>
            </div>
            <div className="stat-box">
              <div className="stat-number">8</div>
              <div className="stat-label">Divisions</div>
            </div>
            <div className="stat-box">
              <div className="stat-number">24/7</div>
              <div className="stat-label">Emergency Response</div>
            </div>
            <div className="stat-box">
              <div className="stat-number">99%</div>
              <div className="stat-label">Response Rate</div>
            </div>
            <div className="stat-box">
              <div className="stat-number">50+</div>
              <div className="stat-label">Years of Service</div>
            </div>
          </div>
        </section>

        {/* Join Us */}
        <section className="join-section">
          <div className="join-content">
            <h2>Join Our Force</h2>
            <p>Be part of a proud tradition of service to the community. We offer rewarding careers with opportunities for growth and development.</p>
            <div className="join-benefits">
              <div className="benefit">
                <h4>Competitive Salary</h4>
                <p>Attractive compensation packages with benefits</p>
              </div>
              <div className="benefit">
                <h4>Professional Development</h4>
                <p>Continuous training and career advancement opportunities</p>
              </div>
              <div className="benefit">
                <h4>Work-Life Balance</h4>
                <p>Flexible schedules and comprehensive support systems</p>
              </div>
            </div>
            <a href="/contact" className="btn-primary">Apply Now</a>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;