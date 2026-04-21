import './News.css';

const News = () => {
  const newsArticles = [
    {
      id: 1,
      title: "New Community Policing Initiative Launched",
      date: "March 15, 2026",
      category: "Public Safety",
      summary: "The Mauritius Police Force has launched a comprehensive community policing program to enhance safety and build trust with citizens across all divisions.",
      content: "The initiative includes regular community meetings, youth outreach programs, and collaborative efforts with local organizations to prevent crime and improve community relations.",
      image: "📰",
      featured: true
    },
    {
      id: 2,
      title: "Advanced Cybersecurity Training Completed",
      date: "March 10, 2026",
      category: "Training",
      summary: "50 officers completed specialized training in digital forensics and cybercrime investigation.",
      content: "The training program covered advanced techniques in cybercrime investigation, digital evidence collection, and online security measures.",
      image: "💻",
      featured: false
    },
    {
      id: 3,
      title: "Officer of the Year Awards Ceremony",
      date: "March 5, 2026",
      category: "Awards",
      summary: "Outstanding officers recognized for their dedication and service to the community.",
      content: "The annual awards ceremony honored police officers who demonstrated exceptional bravery, community service, and professional excellence.",
      image: "🏆",
      featured: false
    },
    {
      id: 4,
      title: "Traffic Safety Campaign Shows Results",
      date: "February 28, 2026",
      category: "Traffic",
      summary: "Recent road safety initiatives have reduced accidents by 15% in metropolitan areas.",
      content: "The campaign included increased police presence, public awareness programs, and stricter enforcement of traffic regulations.",
      image: "🚦",
      featured: false
    },
    {
      id: 5,
      title: "New Police Station Opens in Rodrigues",
      date: "February 20, 2026",
      category: "Infrastructure",
      summary: "Modern police facility inaugurated to better serve the island community.",
      content: "The new station features state-of-the-art facilities, improved technology, and expanded community service capabilities.",
      image: "🏗️",
      featured: false
    },
    {
      id: 6,
      title: "Youth Crime Prevention Program Success",
      date: "February 15, 2026",
      category: "Community",
      summary: "School-based program reaches over 5,000 students across Mauritius.",
      content: "The program focuses on education, mentorship, and positive activities to prevent youth involvement in criminal activities.",
      image: "🎓",
      featured: false
    },
    {
      id: 7,
      title: "Environmental Protection Unit Established",
      date: "February 10, 2026",
      category: "Environment",
      summary: "New specialized unit to combat environmental crimes and protect natural resources.",
      content: "The unit will focus on illegal dumping, wildlife protection, and marine conservation efforts.",
      image: "🌿",
      featured: false
    },
    {
      id: 8,
      title: "Digital Transformation Initiative Progress",
      date: "February 5, 2026",
      category: "Technology",
      summary: "MPF implements new digital systems for improved service delivery.",
      content: "The initiative includes online reporting systems, digital case management, and enhanced communication platforms.",
      image: "📱",
      featured: false
    }
  ];

  const categories = ["All", "Public Safety", "Training", "Awards", "Traffic", "Infrastructure", "Community", "Environment", "Technology"];

  return (
    <div className="news">
      <div className="container">
        {/* Hero Section */}
        <section className="news-hero">
          <h1>News & Updates</h1>
          <p>Stay informed about the latest developments and initiatives from the Mauritius Police Force</p>
        </section>

        {/* Category Filter */}
        <section className="news-filter">
          <div className="filter-buttons">
            {categories.map((category) => (
              <button
                key={category}
                className="filter-btn"
                data-category={category.toLowerCase().replace(' ', '-')}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        {/* Featured News */}
        <section className="featured-news">
          {newsArticles.filter(article => article.featured).map((article) => (
            <div key={article.id} className="featured-article">
              <div className="featured-image">
                <div className="article-icon">{article.image}</div>
                <span className="article-category">{article.category}</span>
              </div>
              <div className="featured-content">
                <h2>{article.title}</h2>
                <div className="article-meta">
                  <span className="date">{article.date}</span>
                </div>
                <p className="summary">{article.summary}</p>
                <p className="content">{article.content}</p>
                <a href={`/news/${article.id}`} className="read-more">Read Full Article</a>
              </div>
            </div>
          ))}
        </section>

        {/* News Grid */}
        <section className="news-grid-section">
          <div className="news-grid">
            {newsArticles.map((article) => (
              <article key={article.id} className="news-card" data-category={article.category.toLowerCase().replace(' ', '-')}>
                <div className="news-image">
                  <div className="article-icon">{article.image}</div>
                  <span className="article-category">{article.category}</span>
                </div>
                <div className="news-content">
                  <h3>{article.title}</h3>
                  <div className="article-meta">
                    <span className="date">{article.date}</span>
                  </div>
                  <p className="summary">{article.summary}</p>
                  <a href={`/news/${article.id}`} className="read-more">Read More</a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Newsletter Signup */}
        <section className="newsletter-section">
          <div className="newsletter-content">
            <h2>Stay Updated</h2>
            <p>Subscribe to our newsletter for the latest news, safety tips, and police updates.</p>
            <form className="newsletter-form">
              <input type="email" placeholder="Enter your email address" required />
              <button type="submit" className="subscribe-btn">Subscribe</button>
            </form>
            <p className="privacy-note">We respect your privacy and will never share your information.</p>
          </div>
        </section>

        {/* Press Releases */}
        <section className="press-section">
          <h2>Press Releases</h2>
          <div className="press-releases">
            <div className="press-release">
              <div className="press-date">March 12, 2026</div>
              <h3>Quarterly Crime Statistics Report</h3>
              <p>Official crime statistics for the period January-March 2026 now available.</p>
              <a href="#" className="download-link">Download PDF</a>
            </div>
            <div className="press-release">
              <div className="press-date">March 8, 2026</div>
              <h3>Annual Police Report 2025</h3>
              <p>Comprehensive annual report detailing police activities and achievements.</p>
              <a href="#" className="download-link">Download PDF</a>
            </div>
            <div className="press-release">
              <div className="press-date">March 1, 2026</div>
              <h3>Traffic Safety Guidelines Update</h3>
              <p>New guidelines for road safety and traffic regulations implementation.</p>
              <a href="#" className="download-link">Download PDF</a>
            </div>
          </div>
        </section>

        {/* Media Gallery */}
        <section className="media-section">
          <h2>Media Gallery</h2>
          <div className="media-gallery">
            <div className="media-item">
              <div className="media-icon">📹</div>
              <h4>Community Policing Video</h4>
              <p>Short documentary about our community policing initiatives</p>
              <a href="#" className="media-link">Watch Video</a>
            </div>
            <div className="media-item">
              <div className="media-icon">📸</div>
              <h4>Officer Training Photos</h4>
              <p>Latest training session photographs</p>
              <a href="#" className="media-link">View Gallery</a>
            </div>
            <div className="media-item">
              <div className="media-icon">🎙️</div>
              <h4>Police Radio Broadcast</h4>
              <p>Weekly public safety announcements</p>
              <a href="#" className="media-link">Listen Now</a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default News;