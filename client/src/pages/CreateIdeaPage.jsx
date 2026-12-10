import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { Sparkles, Wand2, Upload, FileText } from 'lucide-react';
import api, { API_BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';
import styles from './CreateIdeaPage.module.css';

const CATEGORIES = [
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

export default function CreateIdeaPage() {
  const { id } = useParams(); // Present when editing (/edit/:id)
  const isEditing = Boolean(id);
  const { user, loading: authLoading, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('AI Ideas');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [images, setImages] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [tab, setTab] = useState('write');
  const [suggestedTitles, setSuggestedTitles] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!isEditing) return;
    api.get(`/ideas/${id}`)
      .then(({ data }) => {
        const idea = data.idea;
        setTitle(idea.title);
        setCategory(idea.category);
        setDescription(idea.description);
        setTagsInput((idea.tags || []).join(', '));
        setImages(idea.images || []);
        setAttachments(idea.attachments || []);
      })
      .catch(() => setError('Could not load idea for editing'));
  }, [id, isEditing]);

  const handleSuggestTitles = async () => {
    if (description.trim().length < 10) {
      return setError('Write at least 10 characters in the description first so AI can suggest titles.');
    }
    setError('');
    setAiLoading(true);
    try {
      const { data } = await api.post('/ai/suggest-titles', { description, category });
      setSuggestedTitles(data.titles || []);
    } catch (err) {
      setError(err.response?.data?.message || 'AI suggestion failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleImproveGrammar = async () => {
    if (!description.trim()) return;
    setError('');
    setAiLoading(true);
    try {
      const { data } = await api.post('/ai/improve-grammar', { text: description });
      if (data.improvedText) setDescription(data.improvedText);
    } catch (err) {
      setError(err.response?.data?.message || 'Grammar improvement failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/upload', formData);

      if (data.file.mimetype.startsWith('image/')) {
        setImages((prev) => [...prev, data.file.url]);
      } else {
        setAttachments((prev) => [...prev, { name: data.file.name, url: data.file.url }]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'File upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = { title, description, category, tags: tagsInput, images, attachments };
      const { data } = isEditing
        ? await api.put(`/ideas/${id}`, payload)
        : await api.post('/ideas', payload);

      await refreshUser(); // Updates XP & Level in Navbar immediately!
      navigate(`/ideas/${data.idea._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save idea');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className={styles.card}>
        <h1 className={styles.heading}>
          {isEditing ? 'Edit Your Idea' : 'Share an Innovative Idea (+25 XP)'}
        </h1>
        <p className={styles.sub}>
          Supports Markdown formatting, image/document attachments, and AI writing assistance.
        </p>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.field}>
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={styles.select}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <div className={styles.field}>
            <div className={styles.toolbar}>
              <span>Description (Markdown supported)</span>
              <div className={styles.tabs}>
                <button
                  type="button"
                  onClick={() => setTab('write')}
                  className={`${styles.tabBtn} ${tab === 'write' ? styles.activeTab : ''}`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setTab('preview')}
                  className={`${styles.tabBtn} ${tab === 'preview' ? styles.activeTab : ''}`}
                >
                  Preview
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleImproveGrammar}
                  className={styles.aiBtn}
                >
                  <Wand2 size={14} />
                  <span>{aiLoading ? 'Working...' : 'AI Polish Grammar'}</span>
                </button>
              </div>
            </div>

            {tab === 'write' ? (
              <textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the problem, your proposed solution, tech stack, and impact..."
                className={styles.textarea}
              />
            ) : (
              <div className={styles.previewBox}>
                <ReactMarkdown>{description || '*Nothing to preview yet.*'}</ReactMarkdown>
              </div>
            )}
          </div>

          <div className={styles.field}>
            <div className={styles.toolbar}>
              <span>Idea Title</span>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleSuggestTitles}
                className={styles.aiBtn}
              >
                <Sparkles size={14} />
                <span>AI Suggest Titles</span>
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., AI-Powered Campus Study Matcher"
              className={styles.input}
            />

            {suggestedTitles.length > 0 && (
              <div className={styles.aiSuggestions}>
                <small>Click a suggestion to apply:</small>
                {suggestedTitles.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTitle(t)}
                    className={styles.suggestionBtn}
                  >
                    ✨ {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className={styles.field}>
            Tags (comma-separated)
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="react, ai, student-life, open-source"
              className={styles.input}
            />
          </label>

          <div className={styles.field}>
            <span>Images & Documents (Optional, max 5MB)</span>
            <div className={styles.uploadRow}>
              <label className="btn">
                <Upload size={16} />
                <span>{uploading ? 'Uploading...' : 'Upload Image / PDF'}</span>
                <input
                  type="file"
                  hidden
                  accept="image/*,.pdf,.txt,.md"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
              </label>
            </div>

            {images.length > 0 && (
              <div className={styles.filePreviewList}>
                {images.map((url, idx) => (
                  <div key={idx} className={styles.imgChip}>
                    <img src={url.startsWith('/uploads') ? `${API_BASE_URL}${url}` : url} alt="upload" />
                    <button
                      type="button"
                      className={styles.removeChip}
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            {attachments.length > 0 && (
              <div className={styles.filePreviewList}>
                {attachments.map((att, idx) => (
                  <span key={idx} className="btn">
                    <FileText size={14} /> {att.name}
                    <button
                      type="button"
                      style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                      onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Publishing...' : isEditing ? 'Save Changes' : 'Publish Idea (+25 XP)'}
          </button>
        </form>
      </div>
    </div>
  );
}