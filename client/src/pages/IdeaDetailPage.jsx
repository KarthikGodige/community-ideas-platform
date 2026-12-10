import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  Heart,
  Bookmark,
  Share2,
  Flag,
  Edit,
  Trash2,
  FileText,
  Reply,
  Check,
} from 'lucide-react';
import api, { API_BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import styles from './IdeaDetailPage.module.css';

export default function IdeaDetailPage() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [idea, setIdea] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [ideaRes, commentsRes] = await Promise.all([
          api.get(`/ideas/${id}`),
          api.get(`/comments/${id}`),
        ]);
        const loaded = ideaRes.data.idea;
        setIdea(loaded);
        setLikesCount(loaded.likes?.length || 0);
        setLiked(Boolean(user && loaded.likes?.some((uid) => uid === user._id || uid?._id === user._id)));
        setSaved(Boolean(user?.bookmarks?.includes(loaded._id)));
        setComments(commentsRes.data.comments || []);
      } catch {}
      setLoading(false);
    };
    loadData();
  }, [id, user?._id]);

  // Real-Time Socket.io Room for Live Comments & Likes
  useEffect(() => {
    if (!socket) return;
    socket.emit('joinIdeaRoom', id);

    const onNewComment = (newComment) => {
      setComments((prev) =>
        prev.some((c) => c._id === newComment._id) ? prev : [newComment, ...prev]
      );
    };

    const onIdeaLiked = ({ ideaId, likesCount: updatedCount }) => {
      if (ideaId === id) setLikesCount(updatedCount);
    };

    socket.on('newComment', onNewComment);
    socket.on('ideaLiked', onIdeaLiked);

    return () => {
      socket.emit('leaveIdeaRoom', id);
      socket.off('newComment', onNewComment);
      socket.off('ideaLiked', onIdeaLiked);
    };
  }, [socket, id]);

  const handleLike = async () => {
    if (!user) return navigate('/login');
    const { data } = await api.put(`/ideas/${id}/like`);
    setLiked(data.liked);
    setLikesCount(data.likesCount);
  };

  const handleBookmark = async () => {
    if (!user) return navigate('/login');
    const { data } = await api.put(`/ideas/${id}/bookmark`);
    setSaved(data.bookmarked);
    refreshUser();
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    api.put(`/ideas/${id}/share`).catch(() => {});
  };

  const handleReport = async () => {
    if (!user) return navigate('/login');
    await api.put(`/ideas/${id}/report`);
    alert('Thank you! This idea has been flagged for admin review.');
  };

  const handleDeleteIdea = async () => {
    if (!window.confirm('Delete this idea permanently?')) return;
    await api.delete(`/ideas/${id}`);
    navigate('/');
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    if (!commentText.trim()) return;

    const { data } = await api.post(`/comments/${id}`, {
      content: commentText,
      parentComment: replyTo?._id || null,
    });
    setComments((prev) =>
      prev.some((c) => c._id === data.comment._id) ? prev : [data.comment, ...prev]
    );
    setCommentText('');
    setReplyTo(null);
    refreshUser();
  };

  const handleDeleteComment = async (commentId) => {
    await api.delete(`/comments/item/${commentId}`);
    setComments((prev) => prev.filter((c) => c._id !== commentId && c.parentComment !== commentId));
  };

  if (loading) return <div className="container">Loading idea...</div>;
  if (!idea) return <div className="container">Idea not found.</div>;

  const isOwnerOrAdmin = user && (user._id === idea.author?._id || user.role === 'admin');
  const topComments = comments.filter((c) => !c.parentComment);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parentComment) {
      acc[c.parentComment] = acc[c.parentComment] || [];
      acc[c.parentComment].push(c);
    }
    return acc;
  }, {});

  return (
    <div className="container">
      <div className={styles.layout}>
        <article className={styles.card}>
          <div className={styles.header}>
            <Link to={`/profile/${idea.author?.username}`} className={styles.authorRow}>
              <img src={idea.author?.profilePicture} alt="" className={styles.avatar} />
              <div>
                <span className={styles.authorName}>{idea.author?.username}</span>
                <span className={styles.meta}>
                  Level {idea.author?.level} · {new Date(idea.createdAt).toLocaleDateString()}
                </span>
              </div>
            </Link>
            <span className={styles.tag}>{idea.category}</span>
          </div>

          <h1 className={styles.title}>{idea.title}</h1>

          <div className={styles.markdown}>
            <ReactMarkdown>{idea.description}</ReactMarkdown>
          </div>

          {idea.images?.length > 0 && (
            <div className={styles.gallery}>
              {idea.images.map((url, idx) => (
                <img
                  key={idx}
                  src={url.startsWith('/uploads') ? `${API_BASE_URL}${url}` : url}
                  alt="attachment"
                />
              ))}
            </div>
          )}

          {idea.attachments?.length > 0 && (
            <div className={styles.tags}>
              {idea.attachments.map((att, idx) => (
                <a
                  key={idx}
                  href={att.url.startsWith('/uploads') ? `${API_BASE_URL}${att.url}` : att.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn"
                >
                  <FileText size={15} /> {att.name}
                </a>
              ))}
            </div>
          )}

          {idea.tags?.length > 0 && (
            <div className={styles.tags}>
              {idea.tags.map((t) => (
                <span key={t} className={styles.tag}>#{t}</span>
              ))}
            </div>
          )}

          <div className={styles.actionsBar}>
            <div className={styles.btnGroup}>
              <button type="button" onClick={handleLike} className="btn">
                <Heart size={16} color={liked ? 'var(--danger)' : 'currentColor'} fill={liked ? 'var(--danger)' : 'none'} />
                <span>{likesCount} Likes</span>
              </button>
              <button type="button" onClick={handleBookmark} className="btn">
                <Bookmark size={16} fill={saved ? 'var(--primary)' : 'none'} />
                <span>{saved ? 'Saved' : 'Save'}</span>
              </button>
              <button type="button" onClick={handleShare} className="btn">
                {copied ? <Check size={16} /> : <Share2 size={16} />}
                <span>{copied ? 'Link Copied!' : 'Share'}</span>
              </button>
              <button type="button" onClick={handleReport} className="btn">
                <Flag size={16} />
              </button>
            </div>

            {isOwnerOrAdmin && (
              <div className={styles.btnGroup}>
                <Link to={`/edit/${idea._id}`} className="btn">
                  <Edit size={15} /> Edit
                </Link>
                <button type="button" onClick={handleDeleteIdea} className="btn btn-danger">
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            )}
          </div>
        </article>

        <section className={styles.card}>
          <h2 style={{ marginBottom: '1rem' }}>Discussion ({comments.length})</h2>

          {user ? (
            <form onSubmit={handleAddComment} className={styles.commentForm}>
              {replyTo && (
                <small>
                  Replying to <strong>@{replyTo.author?.username}</strong>{' '}
                  <button type="button" onClick={() => setReplyTo(null)} className={styles.linkBtn}>
                    (cancel)
                  </button>
                </small>
              )}
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share constructive feedback... (Tip: @mention someone to notify them!)"
                className={styles.commentInput}
              />
              <div>
                <button type="submit" className="btn btn-primary">Post Comment (+5 XP)</button>
              </div>
            </form>
          ) : (
            <p style={{ marginBottom: '1rem' }}>
              <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>Log in</Link> to join the discussion.
            </p>
          )}

          <div className={styles.commentList}>
            {topComments.map((c) => (
              <div key={c._id}>
                <div className={styles.commentItem}>
                  <div className={styles.commentHead}>
                    <Link to={`/profile/${c.author?.username}`}>
                      <strong>{c.author?.username}</strong> · Lv.{c.author?.level}
                    </Link>
                    <span className={styles.meta}>
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p>{c.content}</p>
                  <div className={styles.commentActions}>
                    <button type="button" onClick={() => setReplyTo(c)} className={styles.linkBtn}>
                      <Reply size={14} /> Reply
                    </button>
                    {user && (user._id === c.author?._id || user.role === 'admin') && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c._id)}
                        className={styles.linkBtn}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </div>

                {(repliesByParent[c._id] || []).map((rep) => (
                  <div key={rep._id} className={`${styles.commentItem} ${styles.replyItem}`}>
                    <div className={styles.commentHead}>
                      <Link to={`/profile/${rep.author?.username}`}>
                        <strong>{rep.author?.username}</strong> · Lv.{rep.author?.level}
                      </Link>
                      <span className={styles.meta}>
                        {new Date(rep.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p>{rep.content}</p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}