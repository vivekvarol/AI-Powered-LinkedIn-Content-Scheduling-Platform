import React, { useState } from 'react';
import { Plus, Search, Filter, Edit3, Trash2, Send, CheckCircle2, Clock, Calendar, Globe, AlertCircle } from 'lucide-react';

const STATUS_FILTERS = [
  { label: 'All Posts', value: 'all' },
  { label: 'Drafts', value: 'draft' },
  { label: 'Review', value: 'review' },
  { label: 'Approved', value: 'approved' },
  { label: 'Scheduled', value: 'scheduled' },
  { label: 'Published', value: 'published' },
  { label: 'Failed', value: 'failed' },
];

export default function DraftsView({ posts, onUpdatePost, onCreatePost, onDeletePost, onApprovePost, onPublishPost, onSchedulePost, notify }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Edit form state
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editVisibility, setEditVisibility] = useState('PUBLIC');

  // Schedule modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('14:30');

  const filteredPosts = posts.filter((p) => {
    const matchesFilter = activeFilter === 'all' || p.status === activeFilter;
    const matchesSearch =
      (p.title && p.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.content && p.content.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  const openEditor = (post) => {
    setSelectedPost(post);
    setEditTitle(post?.title || '');
    setEditContent(post?.content || '');
    setEditVisibility(post?.visibility || 'PUBLIC');
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) {
      notify?.("Post content cannot be empty", "error");
      return;
    }

    if (selectedPost) {
      await onUpdatePost?.(selectedPost.id, {
        title: editTitle,
        content: editContent,
        visibility: editVisibility,
      });
    } else {
      await onCreatePost?.({
        title: editTitle,
        content: editContent,
        visibility: editVisibility,
        status: 'draft',
      });
    }
    setIsEditing(false);
    setSelectedPost(null);
  };

  const handleScheduleSubmit = async () => {
    if (!scheduleDate) {
      notify?.("Please pick a date for publishing", "error");
      return;
    }

    const scheduledTimestamp = `${scheduleDate}T${scheduleTime}:00Z`;
    await onSchedulePost?.(selectedPost.id, scheduledTimestamp);
    setShowScheduleModal(false);
    setIsEditing(false);
    setSelectedPost(null);
  };

  return (
    <div className="drafts-view">
      {/* Top Controls Bar */}
      <div className="card" style={{ marginBottom: '24px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          {/* Status Filter Chips */}
          <div className="chips-row">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`chip-btn ${activeFilter === f.value ? 'active' : ''}`}
                onClick={() => setActiveFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Search & New Post Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search posts..."
                className="form-input"
                style={{ paddingLeft: '36px', width: '220px', height: '38px' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setSelectedPost(null);
                setEditTitle('');
                setEditContent('');
                setEditVisibility('PUBLIC');
                setIsEditing(true);
              }}
            >
              <Plus size={16} /> New Post
            </button>
          </div>
        </div>
      </div>

      {/* Posts Table / Grid */}
      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Title / Content Preview</th>
              <th>Status</th>
              <th>Target Account</th>
              <th>Visibility</th>
              <th>Created / Scheduled</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPosts.length > 0 ? (
              filteredPosts.map((post) => (
                <tr key={post.id}>
                  <td style={{ maxWidth: '400px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      {post.title || 'Untitled Post'}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {post.content}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${post.status}`}>{post.status}</span>
                  </td>
                  <td>
                    <span className="badge" style={{ background: post.linkedin_account?.account_type === 'organization' ? 'rgba(168, 85, 247, 0.15)' : 'rgba(56, 189, 248, 0.12)', color: post.linkedin_account?.account_type === 'organization' ? '#c084fc' : '#38bdf8', fontSize: '0.72rem' }}>
                      {post.linkedin_account ? (post.linkedin_account.account_type === 'organization' ? `🏢 ${post.linkedin_account.name}` : `👤 ${post.linkedin_account.name}`) : 'Default Account'}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem' }}>
                      <Globe size={13} /> {post.visibility}
                    </span>
                  </td>
                  <td>
                    {post.schedule ? (
                      <span style={{ fontSize: '0.8rem', color: '#c084fc', fontWeight: 500 }}>
                        ⏰ {new Date(post.schedule.scheduled_at).toLocaleDateString()} {new Date(post.schedule.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {new Date(post.created_at).toLocaleDateString()}
                      </span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-secondary btn-sm" title="Edit Post" onClick={() => openEditor(post)}>
                        <Edit3 size={14} />
                      </button>
                      {post.status !== 'approved' && post.status !== 'published' && (
                        <button className="btn btn-success btn-sm" title="Approve Post" onClick={() => onApprovePost?.(post.id)}>
                          <CheckCircle2 size={14} />
                        </button>
                      )}
                      <button className="btn btn-danger btn-sm" title="Delete Post" onClick={() => onDeletePost?.(post.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  No posts match your active filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Post Editor Modal */}
      {isEditing && (
        <div className="modal-backdrop" onClick={() => setIsEditing(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.15rem' }}>
                {selectedPost ? 'Edit Post Draft' : 'Create New LinkedIn Post'}
              </h3>
              <button
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}
                onClick={() => setIsEditing(false)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Internal Headline / Topic</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. 5 Lessons on Scalable Systems"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="form-label">Post Content</label>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {editContent.length} characters • {editContent.trim() ? editContent.trim().split(/\s+/).length : 0} words
                  </span>
                </div>
                <textarea
                  className="form-textarea"
                  style={{ minHeight: '220px', fontFamily: 'inherit' }}
                  placeholder="Type your LinkedIn post commentary..."
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">LinkedIn Visibility</label>
                <select
                  className="form-select"
                  value={editVisibility}
                  onChange={(e) => setEditVisibility(e.target.value)}
                >
                  <option value="PUBLIC">Public (Anyone on or off LinkedIn)</option>
                  <option value="CONNECTIONS">Connections Only</option>
                </select>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setIsEditing(false)}>
                Cancel
              </button>
              {selectedPost && (
                <>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowScheduleModal(true);
                    }}
                  >
                    <Calendar size={16} /> Schedule
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      onPublishPost?.(selectedPost.id);
                      setIsEditing(false);
                    }}
                  >
                    <Send size={16} /> Publish Now
                  </button>
                </>
              )}
              <button className="btn btn-primary" onClick={handleSaveEdit}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Picker Modal */}
      {showScheduleModal && (
        <div className="modal-backdrop" onClick={() => setShowScheduleModal(false)}>
          <div className="modal-content" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={18} color="#c084fc" /> Schedule Publication
              </h3>
              <button
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}
                onClick={() => setShowScheduleModal(false)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Publish Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={scheduleDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setScheduleDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Publish Time (UTC)</label>
                <input
                  type="time"
                  className="form-input"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowScheduleModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleScheduleSubmit}>
                Confirm Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
