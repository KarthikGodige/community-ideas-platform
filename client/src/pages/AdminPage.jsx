import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Sparkles, Trash2, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import styles from './AdminPage.module.css';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [reportedIdeas, setReportedIdeas] = useState([]);
  const [recentIdeas, setRecentIdeas] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, repRes, ideasRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/reported'),
        api.get('/ideas', { params: { sort: 'latest', limit: 15 } }),
      ]);
      setAnalytics(statsRes.data.analytics);
      setReportedIdeas(repRes.data.reportedIdeas || []);
      setRecentIdeas(ideasRes.data.ideas || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAdminData();
    else setLoading(false);
  }, [user?.role]);

  const handleToggleFeature = async (id) => {
    await api.put(`/admin/ideas/${id}/feature`);
    loadAdminData();
  };

  const handleDismiss = async (id) => {
    await api.put(`/admin/ideas/${id}/dismiss`);
    loadAdminData();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this idea?')) return;
    await api.delete(`/admin/ideas/${id}`);
    loadAdminData();
  };

  if (authLoading || loading) return <div className="container">Loading dashboard...</div>;

  if (!user || user.role !== 'admin') {
    return (
      <div className="container">
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
          Admin privileges are required to view this dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>
        <Shield size={24} style={{ verticalAlign: 'middle', color: 'var(--primary)', marginRight: 8 }} />
        Admin Moderation & Analytics
      </h1>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{analytics?.totalUsers || 0}</div>
          <div>Total Students</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{analytics?.totalIdeas || 0}</div>
          <div>Ideas Shared</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{analytics?.totalComments || 0}</div>
          <div>Comments Posted</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statNum}>{analytics?.reportedIdeasCount || 0}</div>
          <div>Flagged Ideas</div>
        </div>
      </div>

      <section className={styles.section}>
        <h2>Reported Content Queue ({reportedIdeas.length})</h2>
        {reportedIdeas.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No reported ideas—community is clean!</p>
        ) : (
          reportedIdeas.map((idea) => (
            <div key={idea._id} className={styles.row}>
              <div>
                <Link to={`/ideas/${idea._id}`}><strong>{idea.title}</strong></Link>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Author: {idea.author?.username}
                </div>
              </div>
              <div className={styles.actions}>
                <button type="button" onClick={() => handleDismiss(idea._id)} className="btn">
                  <CheckCircle size={15} /> Dismiss
                </button>
                <button type="button" onClick={() => handleDelete(idea._id)} className="btn btn-danger">
                  <Trash2 size={15} /> Remove
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className={styles.section}>
        <h2>Manage & Feature Recent Ideas</h2>
        {recentIdeas.map((idea) => (
          <div key={idea._id} className={styles.row}>
            <div>
              <Link to={`/ideas/${idea._id}`}><strong>{idea.title}</strong></Link>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {idea.category} · by {idea.author?.username}
              </div>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                onClick={() => handleToggleFeature(idea._id)}
                className={`btn ${idea.isFeatured ? 'btn-primary' : ''}`}
              >
                <Sparkles size={15} /> {idea.isFeatured ? 'Featured' : 'Feature'}
              </button>
              <button type="button" onClick={() => handleDelete(idea._id)} className="btn btn-danger">
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}