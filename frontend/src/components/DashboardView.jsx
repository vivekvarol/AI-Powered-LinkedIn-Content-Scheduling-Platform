import React from 'react';
import { Sparkles, Clock, Send, FileText, CheckCircle2, AlertTriangle, ArrowUpRight, Plus, RefreshCw } from 'lucide-react';

export default function DashboardView({ stats, upcomingSchedules, recentPosts, onNavigate, onRefresh, loading }) {
  return (
    <div className="dashboard-view">
      {/* KPI Grid */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
            <FileText size={24} />
          </div>
          <div className="kpi-info">
            <h3>{stats?.total ?? 0}</h3>
            <p>Total Posts</p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }}>
            <Clock size={24} />
          </div>
          <div className="kpi-info">
            <h3>{stats?.scheduled ?? 0}</h3>
            <p>Scheduled Upcoming</p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ background: 'rgba(34, 197, 94, 0.15)', color: '#4ade80' }}>
            <Send size={24} />
          </div>
          <div className="kpi-info">
            <h3>{stats?.published ?? 0}</h3>
            <p>Published Live</p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}>
            <CheckCircle2 size={24} />
          </div>
          <div className="kpi-info">
            <h3>{stats?.approved ?? 0}</h3>
            <p>Approved Ready</p>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#facc15' }}>
            <Sparkles size={24} />
          </div>
          <div className="kpi-info">
            <h3>{stats?.drafts ?? 0}</h3>
            <p>Drafts in Review</p>
          </div>
        </div>
      </div>

      {/* Main Row: Quick Action Banner + Upcoming Schedules */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '24px', marginBottom: '28px' }}>
        {/* Quick Launch Banner */}
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(10, 102, 194, 0.2) 0%, rgba(56, 189, 248, 0.05) 100%)', border: '1px solid rgba(10, 102, 194, 0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div>
              <span className="badge badge-approved" style={{ marginBottom: '10px' }}>AI Autonomous Engine Ready</span>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>Craft high-engagement LinkedIn posts in seconds</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '480px' }}>
                Leverage Model Context Protocol (MCP) and LLM prompt engineering tailored specifically for executive thought leadership and B2B growth.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
            <button className="btn btn-primary" onClick={() => onNavigate('generator')}>
              <Sparkles size={16} /> Launch AI Generator
            </button>
            <button className="btn btn-secondary" onClick={() => onNavigate('drafts')}>
              <Plus size={16} /> Write Blank Post
            </button>
          </div>
        </div>

        {/* Upcoming Schedules */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} color="#c084fc" /> Next Scheduled Posts
            </h3>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('calendar')}>
              View Calendar <ArrowUpRight size={14} />
            </button>
          </div>

          {upcomingSchedules && upcomingSchedules.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {upcomingSchedules.map((schedule) => (
                <div key={schedule.id} style={{ padding: '12px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.78rem', color: '#c084fc', fontWeight: 600 }}>
                      📅 {new Date(schedule.scheduled_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="badge badge-scheduled">Scheduled</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {schedule.post?.title || schedule.post?.content?.substring(0, 60)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
              <Clock size={32} style={{ opacity: 0.4, marginBottom: '8px' }} />
              <p style={{ fontSize: '0.85rem' }}>No posts currently scheduled in the queue.</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.05rem' }}>Recent Posts & Activity</h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary btn-sm" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('drafts')}>
              All Posts
            </button>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Title / Preview</th>
              <th>Status</th>
              <th>Account</th>
              <th>Target Visibility</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {recentPosts && recentPosts.length > 0 ? (
              recentPosts.map((post) => (
                <tr key={post.id}>
                  <td style={{ maxWidth: '320px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
                      {post.title || 'Untitled Post'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {post.content}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${post.status}`}>{post.status}</span>
                  </td>
                  <td>{post.linkedin_account?.name || 'Default Account'}</td>
                  <td>{post.visibility}</td>
                  <td>{new Date(post.updated_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('drafts', post)}>
                      Inspect
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  No posts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
