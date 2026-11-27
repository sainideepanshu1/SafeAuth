import { useEffect, useState } from 'react';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { AlertBanner } from '../components/AlertBanner.jsx';
import { apiRequest } from '../utils/api.js';
import { formatDateTime } from '../utils/formatters.js';

export function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ successfulLogins: 0, failedLogins: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      try {
        const data = await apiRequest('/user/profile');
        if (mounted) {
          setProfile(data.profile);
          setStats(data.stats);
        }
      } catch (err) {
        if (mounted) {
          setError(err.message || 'Failed to load profile.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <DashboardLayout title="Profile" subtitle="Your account identity and status details.">
      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <div className="card loading-state">Loading profile...</div>
      ) : (
        <div className="two-col-grid">
          <section className="card">
            <h2>Account Details</h2>
            <dl className="info-list">
              <div className="info-row">
                <dt>Display Name</dt>
                <dd>{profile?.name}</dd>
              </div>
              <div className="info-row">
                <dt>Email Address</dt>
                <dd>{profile?.email}</dd>
              </div>
              <div className="info-row">
                <dt>Account Created</dt>
                <dd>{formatDateTime(profile?.createdAt)}</dd>
              </div>
              <div className="info-row">
                <dt>Current Role</dt>
                <dd>
                  <span
                    className={`badge ${profile?.role === 'admin' ? 'badge-info' : 'badge-neutral'}`}
                  >
                    {profile?.role}
                  </span>
                </dd>
              </div>
              <div className="info-row">
                <dt>Account Status</dt>
                <dd>
                  <span className={`badge ${profile?.isActive ? 'badge-success' : 'badge-danger'}`}>
                    {profile?.isActive ? 'Active' : 'Disabled'}
                  </span>
                </dd>
              </div>
              <div className="info-row">
                <dt>Email Verification</dt>
                <dd>
                  <span
                    className={`badge ${profile?.isEmailVerified ? 'badge-success' : 'badge-warning'}`}
                  >
                    {profile?.isEmailVerified ? 'Verified' : 'Unverified'}
                  </span>
                </dd>
              </div>
            </dl>
          </section>

          <section className="card">
            <h2>Authentication Summary</h2>
            <dl className="info-list">
              <div className="info-row">
                <dt>Total Successful Logins</dt>
                <dd>{stats.successfulLogins}</dd>
              </div>
              <div className="info-row">
                <dt>Total Failed Login Attempts</dt>
                <dd>{stats.failedLogins}</dd>
              </div>
            </dl>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
