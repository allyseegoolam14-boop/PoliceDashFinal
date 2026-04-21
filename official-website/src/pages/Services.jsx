import './Services.css';

const Services = () => {
  const services = [
    {
      title: "Emergency Response",
      icon: "🚨",
      description: "24/7 emergency response services for immediate assistance and crisis situations.",
      features: ["Immediate response to 999 calls", "Medical emergencies", "Fire incidents", "Natural disasters"],
      contact: "999"
    },
    {
      title: "Crime Prevention",
      icon: "🛡️",
      description: "Proactive measures to prevent crime and ensure community safety.",
      features: ["Community policing programs", "Security awareness campaigns", "Neighborhood watch", "Crime prevention education"],
      contact: "Local station"
    },
    {
      title: "Traffic Control",
      icon: "🚦",
      description: "Road safety management and traffic law enforcement services.",
      features: ["Traffic accident response", "Road safety campaigns", "License and registration", "Parking enforcement"],
      contact: "Traffic Division"
    },
    {
      title: "Criminal Investigation",
      icon: "🔍",
      description: "Professional investigation services for criminal cases and offenses.",
      features: ["Forensic analysis", "Witness interviews", "Evidence collection", "Case prosecution support"],
      contact: "CID Division"
    },
    {
      title: "Community Policing",
      icon: "👥",
      description: "Building relationships with communities to prevent crime and improve safety.",
      features: ["Community meetings", "Youth programs", "Senior citizen support", "Local partnerships"],
      contact: "Local station"
    },
    {
      title: "Cybercrime Unit",
      icon: "💻",
      description: "Specialized services for investigating cybercrimes and online threats.",
      features: ["Online fraud investigation", "Cyberbullying support", "Digital forensics", "IT security advice"],
      contact: "Cybercrime Unit"
    },
    {
      title: "Domestic Violence Support",
      icon: "🏠",
      description: "Support services for victims of domestic violence and family disputes.",
      features: ["Emergency protection orders", "Victim support counseling", "Safe housing assistance", "Legal guidance"],
      contact: "999 or local station"
    },
    {
      title: "Tourist Safety",
      icon: "🏖️",
      description: "Specialized services for tourists and visitors to Mauritius.",
      features: ["Tourist police assistance", "Lost property recovery", "Travel safety advice", "Emergency translation"],
      contact: "Tourist Police"
    },
    {
      title: "Youth Services",
      icon: "🎓",
      description: "Programs and services dedicated to youth development and safety.",
      features: ["Youth outreach programs", "School safety initiatives", "Anti-drug campaigns", "Career guidance"],
      contact: "Youth Division"
    },
    {
      title: "Victim Support",
      icon: "🤝",
      description: "Comprehensive support services for crime victims and their families.",
      features: ["Emotional support", "Legal assistance", "Financial aid information", "Medical referrals"],
      contact: "Victim Support Unit"
    }
  ];

  const quickLinks = [
    { title: "Report a Crime", description: "File a police report online", link: "/contact", icon: "📝" },
    { title: "Track Complaint", description: "Check complaint status", link: "http://localhost:3003", icon: "🔍", external: true },
    { title: "Emergency Contacts", description: "Important phone numbers", link: "#emergency", icon: "📞" },
    { title: "Traffic Services", description: "License and vehicle services", link: "#traffic", icon: "🚗" }
  ];

  return (
    <div className="services">
      <div className="container">
        {/* Hero Section */}
        <section className="services-hero">
          <h1>Our Services</h1>
          <p>Comprehensive policing services dedicated to keeping Mauritius safe and secure</p>
        </section>

        {/* Quick Links */}
        <section className="quick-links">
          <h2>Quick Access</h2>
          <div className="quick-links-grid">
            {quickLinks.map((link, index) => (
              <a
                key={index}
                href={link.link}
                className="quick-link-card"
                target={link.external ? "_blank" : "_self"}
                rel={link.external ? "noopener noreferrer" : ""}
              >
                <div className="link-icon">{link.icon}</div>
                <div className="link-content">
                  <h3>{link.title}</h3>
                  <p>{link.description}</p>
                </div>
                <div className="link-arrow">→</div>
              </a>
            ))}
          </div>
        </section>

        {/* Services Grid */}
        <section className="services-grid-section">
          <div className="services-grid">
            {services.map((service, index) => (
              <div key={index} className="service-card">
                <div className="service-header">
                  <div className="service-icon">{service.icon}</div>
                  <h3>{service.title}</h3>
                </div>
                <div className="service-content">
                  <p className="service-description">{service.description}</p>
                  <div className="service-features">
                    <h4>Services Include:</h4>
                    <ul>
                      {service.features.map((feature, idx) => (
                        <li key={idx}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="service-contact">
                    <span className="contact-label">Contact:</span>
                    <span className="contact-value">{service.contact}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Emergency Services */}
        <section id="emergency" className="emergency-section">
          <h2>Emergency Services</h2>
          <div className="emergency-content">
            <div className="emergency-info">
              <h3>When to Call Emergency Services</h3>
              <p>Call 999 for immediate assistance in life-threatening situations:</p>
              <ul>
                <li>Medical emergencies</li>
                <li>Fire incidents</li>
                <li>Serious accidents</li>
                <li>Violent crimes in progress</li>
                <li>Natural disasters</li>
              </ul>
            </div>
            <div className="emergency-contacts">
              <div className="contact-card">
                <div className="contact-icon">🚨</div>
                <h4>Police Emergency</h4>
                <a href="tel:999" className="emergency-btn">999</a>
              </div>
              <div className="contact-card">
                <div className="contact-icon">🚒</div>
                <h4>Fire Services</h4>
                <a href="tel:995" className="emergency-btn">995</a>
              </div>
              <div className="contact-card">
                <div className="contact-icon">🚑</div>
                <h4>Ambulance</h4>
                <a href="tel:114" className="emergency-btn">114</a>
              </div>
              <div className="contact-card">
                <div className="contact-icon">⚡</div>
                <h4>Electricity Emergency</h4>
                <a href="tel:102" className="emergency-btn">102</a>
              </div>
            </div>
          </div>
        </section>

        {/* How to Report */}
        <section className="report-section">
          <h2>How to Report a Crime</h2>
          <div className="report-methods">
            <div className="report-method">
              <div className="method-icon">📞</div>
              <h3>Phone</h3>
              <p>Call your local police station or emergency services</p>
              <span className="method-detail">Available 24/7</span>
            </div>
            <div className="report-method">
              <div className="method-icon">🏢</div>
              <h3>In Person</h3>
              <p>Visit your nearest police station</p>
              <span className="method-detail">Office hours</span>
            </div>
            <div className="report-method">
              <div className="method-icon">💻</div>
              <h3>Online</h3>
              <p>Use our online reporting system</p>
              <span className="method-detail">Public Portal</span>
            </div>
            <div className="report-method">
              <div className="method-icon">📱</div>
              <h3>Mobile App</h3>
              <p>Report through our mobile application</p>
              <span className="method-detail">Coming Soon</span>
            </div>
          </div>
        </section>

        {/* Service Standards */}
        <section className="standards-section">
          <h2>Our Service Standards</h2>
          <div className="standards-content">
            <div className="standard">
              <div className="standard-icon">⚡</div>
              <h3>Response Time</h3>
              <p>Emergency calls answered within 10 seconds, response within 10 minutes in urban areas</p>
            </div>
            <div className="standard">
              <div className="standard-icon">🎯</div>
              <h3>Professionalism</h3>
              <p>All officers maintain the highest standards of professional conduct and service</p>
            </div>
            <div className="standard">
              <div className="standard-icon">🤝</div>
              <h3>Community Focus</h3>
              <p>Building trust and partnerships with communities across Mauritius</p>
            </div>
            <div className="standard">
              <div className="standard-icon">📊</div>
              <h3>Transparency</h3>
              <p>Regular reporting on service delivery and performance metrics</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Services;