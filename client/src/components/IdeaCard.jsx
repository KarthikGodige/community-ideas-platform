import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Share2, Sparkles, Check } from 'lucide-react';
import api, { API_BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import styles from './IdeaCard.module.css';

export default function IdeaCard({ idea, onTagClick }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [liked, setLiked] = useState(
    () => Boolean(user && idea.likes?.some((id) => id === user._id || id?._id === user._id))
  );
  const [likesCount, setLikesCount] = useState(idea.likes?.length || 0);
  const [saved, setSaved] = useState(
    () => Boolean(user?.bookmarks?.includes(idea._id))
  );
  const [savesCount, setSavesCount] = useState(idea.savesCount || 0);
  const [copied, setCopied] = useState(false);

  const handleLike = async () => {
    if (!user) return navigate('/login');
    try {
      const { data } = await api.put(`/ideas/${idea._id}/like`);
      setLiked(data.liked);
      setLikesCount(data.likesCount);
    } catch {}
  };

  const handleBookmark = async () => {
    if (!user) return navigate('/login');
    try {
      const { data } = await api.put(`/ideas/${idea._id}/bookmark`);
      setSaved(data.bookmarked);
      setSavesCount(data.savesCount);
    } catch {}
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/ideas/${idea._id}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    api.put(`/ideas/${idea._id}/share`).catch(() => {});
  };

  const imageUrl = idea.images?.[0]
    ? idea.images[0].startsWith('/uploads')
      ? `${API_BASE_URL}${idea.images[0]}`
      : idea.images[0]
    : null;

  return (
    <article className={styles.card}>
      <div className={styles.topRow}>
        <Link to={`/profile/${idea.author?.username}`} className={styles.author}>
          <img
            src={idea.author?.profilePicture}
            alt={idea.author?.username}
            className={styles.avatar}
          />
          <span>{idea.author?.username || 'Student'}</span>
          <span className={styles.levelTag}>Lv.{idea.author?.level || 1}</span>
        </Link>

        <div className={styles.badgesRight}>
          {idea.isFeatured && (
            <span className={styles.featuredPill}>
              <Sparkles size={12} /> Featured
            </span>
          )}
          <span className={styles.categoryPill}>{idea.category}</span>
        </div>
      </div>

      <Link to={`/ideas/${idea._id}`} className={styles.title}>
        {idea.title}
      </Link>

      <p className={styles.description}>{idea.description}</p>

      {imageUrl && <img src={imageUrl} alt={idea.title} className={styles.thumb} />}

      {idea.tags?.length > 0 && (
        <div className={styles.tags}>
          {idea.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick?.(tag)}
              className={styles.tag}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <div className={styles.footer}>
        <div className={styles.actionGroup}>
          <button
            type="button"
            onClick={handleLike}
            className={`${styles.actionBtn} ${liked ? styles.liked : ''}`}
          >
            <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
            <span>{likesCount}</span>
          </button>

          <Link to={`/ideas/${idea._id}`} className={styles.actionBtn}>
            <MessageCircle size={17} />
            <span>{idea.commentsCount || 0}</span>
          </Link>

          <button
            type="button"
            onClick={handleBookmark}
            className={`${styles.actionBtn} ${saved ? styles.saved : ''}`}
          >
            <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
            <span>{savesCount}</span>
          </button>
        </div>

        <button type="button" onClick={handleShare} className={styles.actionBtn}>
          {copied ? <Check size={16} /> : <Share2 size={16} />}
          <span>{copied ? 'Copied!' : 'Share'}</span>
        </button>
      </div>
    </article>
  );
}