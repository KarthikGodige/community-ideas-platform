import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Lightbulb,
  Search,
  Bell,
  Sun,
  Moon,
  Plus,
  LogOut,
  Trophy,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <Lightbulb size={22} />
          <span>IdeaSpark</span>
        </Link>

        <form onSubmit={handleSearch} className={styles.searchForm}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search ideas, tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </form>

        <nav className={styles.actions}>
          <Link to="/leaderboard" className={styles.navLink}>
            <Trophy size={17} />
            <span>Leaderboard</span>
          </Link>

          {user?.role === 'admin' && (
            <Link to="/admin" className={styles.navLink}>
              <Shield size={17} />
              <span>Admin</span>
            </Link>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className={styles.iconBtn}
            title="Toggle Dark/Light Mode"
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {user ? (
            <>
              <Link to="/create" className="btn btn-primary">
                <Plus size={16} />
                <span>Post Idea</span>
              </Link>

              <div className={styles.notifWrapper}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => setShowNotifs((prev) => !prev)}
                  title="Notifications"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
                </button>

                {showNotifs && (
                  <div className={styles.notifDropdown}>
                    <div className={styles.notifHeader}>
                      <span>Notifications</span>
                      {unreadCount > 0 && (
                        <button onClick={markAllAsRead} className={styles.markAllBtn}>
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className={styles.notifItem}>No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`${styles.notifItem} ${!n.isRead ? styles.unread : ''}`}
                          onClick={() => {
                            if (!n.isRead) markAsRead(n._id);
                            setShowNotifs(false);
                            if (n.idea) navigate(`/ideas/${n.idea._id || n.idea}`);
                          }}
                        >
                          <p>{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

            <Link to={`/profile/${user.username}`} className={styles.userPill} title="View My Profile">
             <span>{user.username}</span>
            <span>·</span>
            <span>Lv.{user.level}</span>
            <span>·</span>
            <span>{user.xp} XP</span>
            </Link>

              <button type="button" onClick={logout} className={styles.iconBtn} title="Logout">
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn">Login</Link>
              <Link to="/register" className="btn btn-primary">Join Free</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}