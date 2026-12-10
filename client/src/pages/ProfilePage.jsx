import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Award, Flame, UserPlus, UserCheck, Edit3, Upload } from 'lucide-react';
import api, { API_BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import IdeaCard from '../components/IdeaCard';
import styles from './ProfilePage.module.css';

export default function ProfilePage() {
  const { username } = useParams();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [ideas, setIdeas] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [activeTab, setActiveTab] = useState('ideas');
  const [isFollowing, setIsFollowing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [loading, setLoading] = useState(true);

  const isOwnProfile = user?.username === username;

  useEffect(() => {
    setLoading(true);
    setActiveTab('ideas');
    api.get(`/users/${username}`)
      .then(({ data }) => {
        setProfile(data.profile);
        setStats(data.stats);
        setIdeas(data.ideas || []);
        setBio(data.profile.bio || '');
        setAvatar(data.profile.profilePicture || '');
        setIsFollowing(
          Boolean(user && data.profile.followers?.some((f) => (f._id || f) === user._id))
        );
      })
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
  }, [username, user?._id]);

  useEffect(() => {
    if (isOwnProfile && activeTab === 'bookmarks') {
      api.get('/users/me/bookmarks')
        .then(({ data }) => setBookmarks(data.bookmarks || []))
        .catch(() => {});
    }
  }, [isOwnProfile, activeTab]);

  const handleFollow = async () => {
    if (!user) return navigate('/login');
    const { data } = await api.put(`/users/${profile._id}/follow`);
    setIsFollowing(data.following);
    setStats((prev) => ({ ...prev, followersCount: data.followersCount }));
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post('/upload', formData);
    setAvatar(data.file.url);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await api.put('/users/profile', { bio, profilePicture: avatar });
    setProfile((prev) => ({ ...prev, bio, profilePicture: avatar }));
    setEditing(false);
    refreshUser();
  };

  if (loading) return <div className="container">Loading profile...</div>;
  if (!profile) return <div className="container">User not found.</div>;

  const xpIntoLevel = profile.xp % 100;
  const avatarUrl = (profile.profilePicture || '').startsWith('/uploads')
    ? `${API_BASE_URL}${profile.profilePicture}`
    : profile.profilePicture;

  return (
    <div className="container">
      <section className={styles.profileCard}>
        <div className={styles.top}>
          <div className={styles.identity}>
            <img src={avatarUrl} alt={profile.username} className={styles.avatar} />
            <div>
              <h1 className={styles.username}>{profile.username}</h1>
              <p className={styles.bio}>{profile.bio || 'Student innovator on IdeaSpark.'}</p>
            </div>
          </div>

          {isOwnProfile ? (
            <button type="button" onClick={() => setEditing((v) => !v)} className="btn">
              <Edit3 size={15} /> {editing ? 'Cancel' : 'Edit Profile'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFollow}
              className={`btn ${isFollowing ? '' : 'btn-primary'}`}
            >
              {isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />}
              <span>{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
          )}
        </div>

        <div className={styles.xpBox}>
          <div className={styles.xpHeader}>
            <span>Level {profile.level} · {profile.xp} Total XP</span>
            <span>
              <Flame size={14} style={{ verticalAlign: 'middle', color: 'var(--accent)' }} />{' '}
              {profile.dailyStreak || 1} Day Streak · {100 - xpIntoLevel} XP to Lv.{profile.level + 1}
            </span>
          </div>
          <div className={styles.progressTrack}>
            <div className={styles.progressFill} style={{ width: `${xpIntoLevel}%` }} />
          </div>
        </div>

        <div className={styles.statsGrid}>
          <div className={styles.statItem}>
            <span className={styles.statVal}>{stats?.ideasPosted || 0}</span>
            <span className={styles.statLabel}>Ideas Posted</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statVal}>{stats?.totalLikes || 0}</span>
            <span className={styles.statLabel}>Likes Earned</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statVal}>{stats?.followersCount || 0}</span>
            <span className={styles.statLabel}>Followers</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statVal}>{stats?.followingCount || 0}</span>
            <span className={styles.statLabel}>Following</span>
          </div>
        </div>

        {profile.badges?.length > 0 && (
          <div className={styles.badgesRow}>
            {profile.badges.map((badge) => (
              <span key={badge} className={styles.badgePill}>
                <Award size={14} /> {badge}
              </span>
            ))}
          </div>
        )}

        {editing && (
          <form onSubmit={handleSaveProfile} className={styles.editBox}>
            <label>
              Bio
              <textarea
                rows={3}
                maxLength={250}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className={styles.input}
                style={{ width: '100%', marginTop: 4 }}
              />
            </label>
            <label className="btn" style={{ width: 'fit-content' }}>
              <Upload size={15} /> Upload New Avatar
              <input type="file" hidden accept="image/*" onChange={handleAvatarUpload} />
            </label>
            <div>
              <button type="submit" className="btn btn-primary">Save Profile</button>
            </div>
          </form>
        )}
      </section>

      <div className={styles.tabs}>
        <button
          type="button"
          onClick={() => setActiveTab('ideas')}
          className={`btn ${activeTab === 'ideas' ? styles.activeTab : ''}`}
        >
          Posted Ideas ({ideas.length})
        </button>
        {isOwnProfile && (
          <button
            type="button"
            onClick={() => setActiveTab('bookmarks')}
            className={`btn ${activeTab === 'bookmarks' ? styles.activeTab : ''}`}
          >
            Saved Bookmarks
          </button>
        )}
      </div>

      <div className={styles.grid}>
        {(activeTab === 'ideas' ? ideas : bookmarks).map((idea) => (
          <IdeaCard key={idea._id} idea={idea} />
        ))}
      </div>
    </div>
  );
}
