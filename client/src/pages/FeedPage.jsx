import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Flame, Clock, Heart, MessageCircle, Plus, X } from 'lucide-react';
import api from '../services/api';
import IdeaCard from '../components/IdeaCard';
import styles from './FeedPage.module.css';

const CATEGORIES = [
  'All',
  'Startup Ideas',
  'AI Ideas',
  'Web Development',
  'Mobile Apps',
  'IoT',
  'Cyber Security',
  'Blockchain',
  'Robotics',
  'UI/UX',
  'Open Source',
  'College Projects',
  'Other',
];

const SORTS = [
  { key: 'trending', label: 'Trending', icon: Flame },
  { key: 'latest', label: 'Latest', icon: Clock },
  { key: 'mostLiked', label: 'Most Liked', icon: Heart },
  { key: 'mostCommented', label: 'Most Commented', icon: MessageCircle },
];

export default function FeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [ideas, setIdeas] = useState([]);
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('trending');
  const [tag, setTag] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';

  const fetchIdeas = async (targetPage = 1, append = false) => {
    setLoading(true);
    try {
      const { data } = await api.get('/ideas', {
        params: { search, category, tag, sort, page: targetPage, limit: 9 },
      });
      setIdeas((prev) => (append ? [...prev, ...data.ideas] : data.ideas));
      setPage(data.pagination.page);
      setPages(data.pagination.pages);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchIdeas(1, false);
  }, [search, category, tag, sort]);

  return (
    <div className="container">
      <section className={styles.hero}>
        <div>
          <h1 className={styles.heroTitle}>Share Bold Ideas. Level Up Together.</h1>
          <p className={styles.heroSub}>
            Discover student projects, gather feedback, and earn XP & badges.
          </p>
        </div>
        <Link to="/create" className="btn">
          <Plus size={18} />
          <span>Share Your Idea</span>
        </Link>
      </section>

      <div className={styles.controls}>
        <div className={styles.sortRow}>
          {SORTS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSort(key)}
              className={`${styles.sortBtn} ${sort === key ? styles.activeSort : ''}`}
            >
              <Icon size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} />
              {label}
            </button>
          ))}

          {tag && (
            <button type="button" onClick={() => setTag('')} className="btn">
              #{tag} <X size={14} />
            </button>
          )}

          {search && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="btn"
            >
              Search: "{search}" <X size={14} />
            </button>
          )}
        </div>

        <div className={styles.catRow}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`${styles.catPill} ${category === cat ? styles.activeCat : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading && ideas.length === 0 ? (
        <div className={styles.empty}>Loading innovative ideas...</div>
      ) : ideas.length === 0 ? (
        <div className={styles.empty}>No ideas match your filters yet. Be the first to post!</div>
      ) : (
        <div className={styles.grid}>
          {ideas.map((idea) => (
            <IdeaCard key={idea._id} idea={idea} onTagClick={(t) => setTag(t)} />
          ))}
        </div>
      )}

      {page < pages && (
        <div className={styles.loadMoreWrap}>
          <button
            type="button"
            disabled={loading}
            onClick={() => fetchIdeas(page + 1, true)}
            className="btn btn-primary"
          >
            {loading ? 'Loading...' : 'Load More Ideas'}
          </button>
        </div>
      )}
    </div>
  );
}