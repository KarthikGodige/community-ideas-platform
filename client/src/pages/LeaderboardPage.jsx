import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Heart } from 'lucide-react';
import api from '../services/api';
import styles from './LeaderboardPage.module.css';

const PERIODS = [
  { key: 'all', label: 'All-Time XP' },
  { key: 'weekly', label: 'Weekly Leaders' },
  { key: 'monthly', label: 'Monthly Leaders' },
  { key: 'highlights', label: 'Top Ideas & Creators' },
];

export default function LeaderboardPage() {
  const [tab, setTab] = useState('all');
  const [leaders, setLeaders] = useState([]);
  const [highlights, setHighlights] = useState({ topIdeas: [], topCreators: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (tab === 'highlights') {
      api.get('/leaderboard/highlights')
        .then(({ data }) => setHighlights({ topIdeas: data.topIdeas, topCreators: data.topCreators }))
        .finally(() => setLoading(false));
    } else {
      api.get('/leaderboard', { params: { period: tab } })
        .then(({ data }) => setLeaders(data.leaders || []))
        .finally(() => setLoading(false));
    }
  }, [tab]);

  const rankClass = (idx) => {
    if (idx === 0) return styles.gold;
    if (idx === 1) return styles.silver;
    if (idx === 2) return styles.bronze;
    return '';
  };

  return (
    <div className="container">
      <div className={styles.header}>
        <h1 className={styles.title}>
          <Trophy size={26} style={{ verticalAlign: 'middle', color: 'var(--accent)', marginRight: 8 }} />
          Community Leaderboard
        </h1>
        <p className={styles.sub}>Top student innovators ranked by XP, consistency, and community impact.</p>
      </div>

      <div className={styles.tabs}>
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setTab(p.key)}
            className={`btn ${tab === p.key ? styles.activeTab : ''}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading rankings...</p>
      ) : tab === 'highlights' ? (
        <div className={styles.highlightsGrid}>
          <div className={styles.panel}>
            <h2>Most Liked Ideas</h2>
            <div className={styles.list}>
              {highlights.topIdeas.map((idea, idx) => (
                <Link key={idea._id} to={`/ideas/${idea._id}`} className={styles.row}>
                  <div className={styles.left}>
                    <span className={`${styles.rank} ${rankClass(idx)}`}>{idx + 1}</span>
                    <div>
                      <strong>{idea.title}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        by {idea.author?.username}
                      </div>
                    </div>
                  </div>
                  <span className={styles.xpBadge}>
                    <Heart size={13} style={{ verticalAlign: 'middle' }} /> {idea.likesCount}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className={styles.panel}>
            <h2>Top Idea Creators</h2>
            <div className={styles.list}>
              {highlights.topCreators.map((c, idx) => (
                <Link key={c._id} to={`/profile/${c.username}`} className={styles.row}>
                  <div className={styles.left}>
                    <span className={`${styles.rank} ${rankClass(idx)}`}>{idx + 1}</span>
                    <img src={c.profilePicture} alt="" className={styles.avatar} />
                    <div>
                      <strong>{c.username}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {c.ideasCount} ideas · {c.totalLikes} likes
                      </div>
                    </div>
                  </div>
                  <span className={styles.xpBadge}>Lv.{c.level}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.list}>
          {leaders.length === 0 ? (
            <p>No activity recorded for this period yet.</p>
          ) : (
            leaders.map((u, idx) => (
              <Link key={u._id} to={`/profile/${u.username}`} className={styles.row}>
                <div className={styles.left}>
                  <span className={`${styles.rank} ${rankClass(idx)}`}>{idx + 1}</span>
                  <img src={u.profilePicture} alt="" className={styles.avatar} />
                  <div>
                    <strong>{u.username}</strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Level {u.level} {u.badges?.length ? `· ${u.badges[u.badges.length - 1]}` : ''}
                    </div>
                  </div>
                </div>
                <span className={styles.xpBadge}>{u.xp} XP</span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}