import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="container landing-nav">
          <div className="brand">
            <span className="brand-dot" />
            <span>SafeAuth</span>
          </div>
          <div className="landing-actions">
            {!loading && user ? (
              <Link to="/dashboard" className="btn btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary">
                  Log In
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container landing-main">
        <section className="hero-section">
          <span className="hero-tag">MERN Security Portfolio Project</span>
          <h1>SafeAuth Security Management System</h1>
          <p className="hero-description">
            A clean, beginner-friendly web application demonstrating authentication with HttpOnly
            JWT cookies, role-based access control, account management, and real security activity
            logging.
          </p>
          <div className="hero-buttons">
            {!loading && user ? (
              <Link to="/dashboard" className="btn btn-primary btn-lg">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Create Account
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Sign In
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="features-section">
          <h2>Core Implemented Features</h2>
          <div className="features-grid">
            <article className="card">
              <h3>HttpOnly Cookie Authentication</h3>
              <p>
                JWT tokens are stored in HttpOnly cookies with SameSite protection rather than
                browser storage, helping protect sessions from client-side script access.
              </p>
            </article>
            <article className="card">
              <h3>Password Hashing &amp; Policy</h3>
              <p>
                Passwords require at least 12 characters, enforce bcrypt&apos;s 72-byte limit, and
                are hashed with bcryptjs before saving to MongoDB.
              </p>
            </article>
            <article className="card">
              <h3>Role-Based Access Control</h3>
              <p>
                Public registration always creates standard user accounts. Administrative routes
                are protected by server-side role checks.
              </p>
            </article>
            <article className="card">
              <h3>Security Activity Logging</h3>
              <p>
                Logins, failed attempts, logouts, password changes, and account status updates are
                recorded in MongoDB with timestamps and request metadata.
              </p>
            </article>
          </div>
        </section>

        <section className="card notice-card">
          <h3>Learning &amp; Portfolio Scope</h3>
          <p>
            SafeAuth is designed as an educational portfolio application to practice secure MERN
            fundamentals such as rate limiting, Zod validation, Helmet headers, and origin checks.
            It is not a production-certified security product.
          </p>
        </section>
      </main>
    </div>
  );
}
