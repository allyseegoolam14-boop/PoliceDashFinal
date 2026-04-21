import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-grid">
          <div className="footer-section">
            <h3>Mauritius Police Force</h3>
            <p>Serving the nation with integrity, courage, and dedication since 1767.</p>
            <div className="social-links">
              <a href="#" className="social-link">📘 Facebook</a>
              <a href="#" className="social-link">🐦 Twitter</a>
              <a href="#" className="social-link">📷 Instagram</a>
            </div>
          </div>

          <div className="footer-section">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="/about">About Us</a></li>
              <li><a href="/divisions">Divisions</a></li>
              <li><a href="/services">Services</a></li>
              <li><a href="/news">Latest News</a></li>
              <li><a href="/contact">Contact Us</a></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>Emergency Contacts</h4>
            <ul>
              <li><strong>Police Emergency:</strong> 999</li>
              <li><strong>Fire Brigade:</strong> 995</li>
              <li><strong>Ambulance:</strong> 114</li>
              <li><strong>Coast Guard:</strong> 102</li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>Headquarters</h4>
            <address>
              Line Barracks<br />
              Port Louis<br />
              Mauritius<br />
              <a href="tel:+2302113141">+230 211 3141</a><br />
              <a href="mailto:info@police.govmu.org">info@police.govmu.org</a>
            </address>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-content">
            <p>&copy; 2026 Mauritius Police Force. All rights reserved.</p>
            <div className="footer-links">
              <a href="#">Privacy Policy</a>
              <a href="#">Terms of Service</a>
              <a href="#">Accessibility</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;