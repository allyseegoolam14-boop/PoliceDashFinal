import './Contact.css';

const Contact = () => {
  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle form submission
    alert('Thank you for your message. We will get back to you soon.');
  };

  return (
    <div className="contact">
      <div className="container">
        {/* Hero Section */}
        <section className="contact-hero">
          <h1>Contact Us</h1>
          <p>Get in touch with the Mauritius Police Force</p>
        </section>

        {/* Contact Form */}
        <section className="contact-form-section">
          <div className="contact-content">
            <div className="contact-info">
              <h2>Get in Touch</h2>
              <p>Have a question or need assistance? Contact us using the form below or reach out directly.</p>

              <div className="contact-methods">
                <div className="contact-method">
                  <div className="method-icon">📞</div>
                  <h3>Phone</h3>
                  <p>Emergency: <a href="tel:999">999</a></p>
                  <p>General: <a href="tel:148">148</a></p>
                </div>
                <div className="contact-method">
                  <div className="method-icon">📧</div>
                  <h3>Email</h3>
                  <p><a href="mailto:info@police.govmu.org">info@police.govmu.org</a></p>
                  <p>Response within 24 hours</p>
                </div>
                <div className="contact-method">
                  <div className="method-icon">🏢</div>
                  <h3>Visit Us</h3>
                  <p>Line Barracks, Port Louis</p>
                  <p>Monday - Friday: 8:00 AM - 4:00 PM</p>
                </div>
              </div>
            </div>

            <div className="contact-form">
              <h2>Send us a Message</h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="name">Full Name *</label>
                  <input type="text" id="name" name="name" required />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email Address *</label>
                  <input type="email" id="email" name="email" required />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Phone Number</label>
                  <input type="tel" id="phone" name="phone" />
                </div>

                <div className="form-group">
                  <label htmlFor="subject">Subject *</label>
                  <select id="subject" name="subject" required>
                    <option value="">Select a subject</option>
                    <option value="general">General Inquiry</option>
                    <option value="complaint">File a Complaint</option>
                    <option value="report">Report a Crime</option>
                    <option value="recruitment">Recruitment</option>
                    <option value="press">Press/Media</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="division">Division (if applicable)</label>
                  <select id="division" name="division">
                    <option value="">Select division</option>
                    <option value="metro-north">Metro North Division</option>
                    <option value="metro-south">Metro South Division</option>
                    <option value="central">Central Division</option>
                    <option value="northern">Northern Division</option>
                    <option value="eastern">Eastern Division</option>
                    <option value="western">Western Division</option>
                    <option value="southern">Southern Division</option>
                    <option value="rodrigues">Rodrigues Division</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="message">Message *</label>
                  <textarea id="message" name="message" rows="6" required
                    placeholder="Please provide details about your inquiry..."></textarea>
                </div>

                <div className="form-group checkbox-group">
                  <label className="checkbox-label">
                    <input type="checkbox" name="urgent" />
                    <span className="checkmark"></span>
                    This is an urgent matter
                  </label>
                </div>

                <button type="submit" className="submit-btn">Send Message</button>
              </form>
            </div>
          </div>
        </section>

        {/* Headquarters */}
        <section className="headquarters-section">
          <h2>Headquarters</h2>
          <div className="headquarters-content">
            <div className="headquarters-info">
              <h3>Mauritius Police Force Headquarters</h3>
              <div className="address">
                <h4>Address:</h4>
                <p>Line Barracks<br />
                Port Louis<br />
                Mauritius</p>
              </div>
              <div className="office-hours">
                <h4>Office Hours:</h4>
                <p>Monday - Friday: 8:00 AM - 4:00 PM<br />
                Saturday: 8:00 AM - 12:00 PM<br />
                Sunday: Closed (Emergency services available 24/7)</p>
              </div>
              <div className="parking">
                <h4>Parking:</h4>
                <p>Public parking available on surrounding streets</p>
              </div>
            </div>
            <div className="headquarters-image">
              <div className="placeholder-image">🏛️</div>
              <p>Mauritius Police Force Headquarters</p>
            </div>
          </div>
        </section>

        {/* Divisions Contact */}
        <section className="divisions-contact">
          <h2>Division Contacts</h2>
          <p>For division-specific inquiries, contact your local police station directly.</p>
          <div className="divisions-grid">
            <div className="division-contact">
              <h4>Metro North Division</h4>
              <p>Line Barracks, Port Louis</p>
              <p><a href="tel:+2302101234">+230 210 1234</a></p>
            </div>
            <div className="division-contact">
              <h4>Metro South Division</h4>
              <p>Emmanuel Anquetil Street, Curepipe</p>
              <p><a href="tel:+2302105678">+230 210 5678</a></p>
            </div>
            <div className="division-contact">
              <h4>Central Division</h4>
              <p>Royal Road, Beau Bassin</p>
              <p><a href="tel:+2302109012">+230 210 9012</a></p>
            </div>
            <div className="division-contact">
              <h4>Northern Division</h4>
              <p>Royal Road, Grand Baie</p>
              <p><a href="tel:+2302103456">+230 210 3456</a></p>
            </div>
            <div className="division-contact">
              <h4>Eastern Division</h4>
              <p>Royal Road, Mahébourg</p>
              <p><a href="tel:+2302107890">+230 210 7890</a></p>
            </div>
            <div className="division-contact">
              <h4>Western Division</h4>
              <p>Royal Road, Flic en Flac</p>
              <p><a href="tel:+2302101111">+230 210 1111</a></p>
            </div>
            <div className="division-contact">
              <h4>Southern Division</h4>
              <p>Royal Road, Bel Ombre</p>
              <p><a href="tel:+2302102222">+230 210 2222</a></p>
            </div>
            <div className="division-contact">
              <h4>Rodrigues Division</h4>
              <p>Port Mathurin, Rodrigues</p>
              <p><a href="tel:+2302103333">+230 210 3333</a></p>
            </div>
          </div>
        </section>

        {/* Emergency Numbers */}
        <section className="emergency-section">
          <h2>Emergency Numbers</h2>
          <div className="emergency-numbers">
            <div className="emergency-card">
              <div className="emergency-icon">🚨</div>
              <h3>Police Emergency</h3>
              <a href="tel:999" className="emergency-number">999</a>
              <p>Immediate police assistance</p>
            </div>
            <div className="emergency-card">
              <div className="emergency-icon">🚒</div>
              <h3>Fire Services</h3>
              <a href="tel:995" className="emergency-number">995</a>
              <p>Fire emergencies and rescue</p>
            </div>
            <div className="emergency-card">
              <div className="emergency-icon">🚑</div>
              <h3>Ambulance</h3>
              <a href="tel:114" className="emergency-number">114</a>
              <p>Medical emergencies</p>
            </div>
            <div className="emergency-card">
              <div className="emergency-icon">⚡</div>
              <h3>Electricity Emergency</h3>
              <a href="tel:102" className="emergency-number">102</a>
              <p>Power outages and electrical hazards</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Contact;