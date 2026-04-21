import './Divisions.css';

const Divisions = () => {
  const divisions = [
    {
      name: "Metro North Division",
      description: "Serving the northern metropolitan areas including Port Louis, Pamplemousses, and surrounding communities.",
      stations: 25,
      population: "180,000",
      contact: "+230 210 1234",
      address: "Line Barracks, Port Louis",
      services: ["Emergency Response", "Traffic Control", "Community Policing", "Criminal Investigation"]
    },
    {
      name: "Metro South Division",
      description: "Covering the southern metropolitan regions including Curepipe, Quatre Bornes, and Vacoas-Phoenix.",
      stations: 22,
      population: "195,000",
      contact: "+230 210 5678",
      address: "Emmanuel Anquetil Street, Curepipe",
      services: ["Emergency Response", "Traffic Management", "Youth Programs", "Crime Prevention"]
    },
    {
      name: "Central Division",
      description: "Serving central Mauritius including Beau Bassin-Rose Hill, Moka, and surrounding areas.",
      stations: 18,
      population: "150,000",
      contact: "+230 210 9012",
      address: "Royal Road, Beau Bassin",
      services: ["Emergency Services", "Traffic Control", "Community Safety", "Investigation Support"]
    },
    {
      name: "Northern Division",
      description: "Covering the northern regions including Grand Baie, Cap Malheureux, and coastal communities.",
      stations: 15,
      population: "120,000",
      contact: "+230 210 3456",
      address: "Royal Road, Grand Baie",
      services: ["Coastal Security", "Tourist Safety", "Traffic Control", "Community Policing"]
    },
    {
      name: "Eastern Division",
      description: "Serving the eastern coastal areas including Mahébourg, Souillac, and surrounding communities.",
      stations: 12,
      population: "95,000",
      contact: "+230 210 7890",
      address: "Royal Road, Mahébourg",
      services: ["Coastal Patrol", "Emergency Response", "Traffic Safety", "Marine Security"]
    },
    {
      name: "Western Division",
      description: "Covering western Mauritius including Flic en Flac, Tamarin, and development areas.",
      stations: 14,
      population: "110,000",
      contact: "+230 210 1111",
      address: "Royal Road, Flic en Flac",
      services: ["Beach Safety", "Traffic Control", "Development Security", "Community Programs"]
    },
    {
      name: "Southern Division",
      description: "Serving southern communities including Bel Ombre, Chamarel, and tourism areas.",
      stations: 10,
      population: "85,000",
      contact: "+230 210 2222",
      address: "Royal Road, Bel Ombre",
      services: ["Tourism Security", "Nature Reserve Protection", "Emergency Response", "Traffic Management"]
    },
    {
      name: "Rodrigues Division",
      description: "Island of Rodrigues administration and policing services.",
      stations: 8,
      population: "45,000",
      contact: "+230 210 3333",
      address: "Port Mathurin, Rodrigues",
      services: ["Island Security", "Coastal Patrol", "Community Policing", "Emergency Services"]
    }
  ];

  return (
    <div className="divisions">
      <div className="container">
        {/* Hero Section */}
        <section className="divisions-hero">
          <h1>Police Divisions</h1>
          <p>Eight specialized divisions working together to ensure safety across Mauritius</p>
        </section>

        {/* Overview */}
        <section className="overview-section">
          <div className="overview-content">
            <h2>Division Overview</h2>
            <p>The Mauritius Police Force is organized into eight divisions, each serving specific geographic areas and communities. Our divisions work collaboratively to provide comprehensive policing services while maintaining local expertise and community relationships.</p>
            <div className="overview-stats">
              <div className="stat">
                <span className="stat-number">8</span>
                <span className="stat-label">Divisions</span>
              </div>
              <div className="stat">
                <span className="stat-number">150+</span>
                <span className="stat-label">Police Stations</span>
              </div>
              <div className="stat">
                <span className="stat-number">1.2M+</span>
                <span className="stat-label">Population Served</span>
              </div>
            </div>
          </div>
        </section>

        {/* Divisions Grid */}
        <section className="divisions-grid-section">
          <div className="divisions-grid">
            {divisions.map((division, index) => (
              <div key={index} className="division-card">
                <div className="division-header">
                  <h3>{division.name}</h3>
                  <div className="division-stats">
                    <span className="stations">{division.stations} stations</span>
                    <span className="population">{division.population} people</span>
                  </div>
                </div>
                <div className="division-content">
                  <p className="description">{division.description}</p>
                  <div className="services">
                    <h4>Key Services:</h4>
                    <ul>
                      {division.services.map((service, idx) => (
                        <li key={idx}>{service}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="contact-info">
                    <div className="contact-item">
                      <span className="label">📞 Contact:</span>
                      <span className="value">{division.contact}</span>
                    </div>
                    <div className="contact-item">
                      <span className="label">📍 Address:</span>
                      <span className="value">{division.address}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Map Section */}
        <section className="map-section">
          <h2>Division Coverage Map</h2>
          <div className="map-container">
            <div className="map-placeholder">
              <div className="map-icon">🗺️</div>
              <p>Interactive map showing division boundaries and police station locations</p>
              <span className="coming-soon">Coming Soon</span>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="contact-section">
          <div className="contact-content">
            <h2>Need Help?</h2>
            <p>Contact your local police division for assistance or visit the nearest police station.</p>
            <div className="emergency-contact">
              <h3>Emergency</h3>
              <p>For immediate assistance, call our emergency hotline</p>
              <a href="tel:999" className="emergency-btn">Call 999</a>
            </div>
            <div className="general-contact">
              <h3>General Inquiries</h3>
              <p>For non-emergency matters</p>
              <a href="tel:148" className="general-btn">Call 148</a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Divisions;