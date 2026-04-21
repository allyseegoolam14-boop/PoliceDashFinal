import { Link, useLocation } from 'react-router-dom';
import './Header.css';

const Header = () => {
  const location = useLocation();

  return (
    <header className="header">
      <div className="header-container">
        <div className="logo-section">
          <Link to="/" className="logo-link">
            <div className="logo">
              <div className="logo-icon">🚔</div>
              <div className="logo-text">
                <h1>Mauritius Police Force</h1>
                <p>Serving with Integrity</p>
              </div>
            </div>
          </Link>
        </div>

        <nav className="main-nav">
          <ul className="nav-list">
            <li>
              <Link to="/" className={location.pathname === '/' ? 'active' : ''}>
                Home
              </Link>
            </li>
            <li>
              <Link to="/about" className={location.pathname === '/about' ? 'active' : ''}>
                About Us
              </Link>
            </li>
            <li>
              <Link to="/divisions" className={location.pathname === '/divisions' ? 'active' : ''}>
                Divisions
              </Link>
            </li>
            <li>
              <Link to="/services" className={location.pathname === '/services' ? 'active' : ''}>
                Services
              </Link>
            </li>
            <li>
              <Link to="/news" className={location.pathname === '/news' ? 'active' : ''}>
                News
              </Link>
            </li>
            <li>
              <Link to="/contact" className={location.pathname === '/contact' ? 'active' : ''}>
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <div className="header-actions">
          <a
            href="http://localhost:3003"
            target="_blank"
            rel="noopener noreferrer"
            className="accountability-btn"
          >
            Public Accountability Portal
          </a>
          <div className="emergency-contact">
            <span className="emergency-label">Emergency:</span>
            <a href="tel:999" className="emergency-number">999</a>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;