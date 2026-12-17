import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  FileText,
  Calendar,
  Users,
  History,
  Moon,
  Sun,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  LogOut
} from 'lucide-react';
import DashboardView from './components/DashboardView';
import AiGeneratorView from './components/AiGeneratorView';
import DraftsView from './components/DraftsView';
import CalendarView from './components/CalendarView';
import AccountsView from './components/AccountsView';
import HistoryLogsView from './components/HistoryLogsView';
import './App.css';

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [theme, setTheme] = useState('dark');
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  // Data states
  const [dashboardData, setDashboardData] = useState(null);
  const [posts, setPosts] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [publishLogs, setPublishLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Toast notification
  const [notification, setNotification] = useState(null);

  const notify = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Toggle dark/light theme
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Helper for API calls
  const apiFetch = async (endpoint, options = {}) => {
    const headers = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...options.headers,
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(endpoint, { ...options, headers });
    if (res.status === 401) {
      // Re-authenticate
      await autoLogin();
      return null;
    }
    return res.json();
  };

  // Auto-login with default seeded demo user
  const autoLogin = async () => {
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          email: 'admin@linkedin-agent.com',
          password: 'password123',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        localStorage.setItem('token', data.token);
        setUser(data.user);
        return data.token;
      }
    } catch (e) {
      console.warn("Backend login offline or starting:", e.message);
    }
    return null;
  };

  // Fetch all initial data
  const loadAllData = async () => {
    setLoading(true);
    try {
      // 1. Dashboard
      const dash = await apiFetch('/api/analytics/dashboard');
      if (dash) setDashboardData(dash);

      // 2. Posts
      const postsRes = await apiFetch('/api/posts?status=all');
      if (postsRes) setPosts(postsRes.posts || []);

      // 3. Schedules
      const schedRes = await apiFetch('/api/schedules');
      if (schedRes) setSchedules(schedRes.schedules || []);

      // 4. Accounts
      const accRes = await apiFetch('/api/linkedin/accounts');
      if (accRes) setAccounts(accRes.accounts || []);

      // 5. Publishing Logs
      const pubRes = await apiFetch('/api/analytics/publishing-logs');
      if (pubRes) setPublishLogs(pubRes.data || []);

      // 6. Audit Logs
      const audRes = await apiFetch('/api/analytics/audit-logs');
      if (audRes) setAuditLogs(audRes.data || []);
    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    (async () => {
      let activeTok = token;
      if (!activeTok) {
        activeTok = await autoLogin();
      }

      // Check URL for LinkedIn OAuth redirection
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('connected') === 'true') {
        notify("LinkedIn Personal Profile connected successfully!", "success");
        window.history.replaceState({}, document.title, window.location.pathname);
        setActiveView('accounts');
      } else if (urlParams.get('error')) {
        notify(`LinkedIn connection notice: ${decodeURIComponent(urlParams.get('error'))}`, "error");
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (urlParams.get('code')) {
        const authCode = urlParams.get('code');
        window.history.replaceState({}, document.title, window.location.pathname);
        notify("Authenticating with LinkedIn...", "info");
        try {
          const callbackRes = await fetch('/api/linkedin/callback', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Authorization': `Bearer ${activeTok || localStorage.getItem('token') || ''}`,
            },
            body: JSON.stringify({ code: authCode }),
          });
          const callbackData = await callbackRes.json();
          if (callbackRes.ok) {
            notify("LinkedIn Personal Profile connected successfully!", "success");
            setActiveView('accounts');
          } else {
            notify(`LinkedIn error: ${callbackData.error || 'OAuth exchange failed'}`, "error");
          }
        } catch (e) {
          notify(`LinkedIn connection error: ${e.message}`, "error");
        }
      }

      if (activeTok) {
        await loadAllData();
      }
    })();
  }, []);

  // Post Actions
  const handleCreatePost = async (postData) => {
    try {
      const res = await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          linkedin_account_id: activeAccount?.id,
          ...postData,
        }),
      });
      if (res?.post) {
        notify("Post draft saved successfully!", "success");
        await loadAllData();
      }
    } catch (e) {
      notify(`Error creating post: ${e.message}`, "error");
    }
  };

  const handleUpdatePost = async (id, updateData) => {
    try {
      const res = await apiFetch(`/api/posts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });
      if (res?.post) {
        notify("Post updated successfully!", "success");
        await loadAllData();
      }
    } catch (e) {
      notify(`Error updating post: ${e.message}`, "error");
    }
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;
    try {
      await apiFetch(`/api/posts/${id}`, { method: 'DELETE' });
      notify("Post deleted", "info");
      await loadAllData();
    } catch (e) {
      notify(`Error deleting post: ${e.message}`, "error");
    }
  };

  const handleApprovePost = async (id) => {
    try {
      const res = await apiFetch(`/api/posts/${id}/approve`, { method: 'POST' });
      if (res?.post) {
        notify("Post approved and ready to publish or schedule!", "success");
        await loadAllData();
      }
    } catch (e) {
      notify(`Error approving post: ${e.message}`, "error");
    }
  };

  const handlePublishNow = async (postDataOrId) => {
    let postId = typeof postDataOrId === 'object' ? null : postDataOrId;

    if (!postId && typeof postDataOrId === 'object') {
      // Create first, then publish
      const created = await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          linkedin_account_id: activeAccount?.id,
          ...postDataOrId, 
          status: 'approved' 
        }),
      });
      postId = created?.post?.id;
    }

    if (!postId) return;

    try {
      notify("Dispatching post to LinkedIn gateway...", "info");
      const res = await apiFetch(`/api/posts/${postId}/publish`, { method: 'POST' });
      if (res?.target_urn) {
        notify(`Published successfully to LinkedIn! (URN: ${res.target_urn})`, "success");
        await loadAllData();
      } else {
        throw new Error(res?.error || "Publishing failed");
      }
    } catch (e) {
      notify(`Publishing failed: ${e.message}`, "error");
    }
  };

  const handleSchedulePost = async (postDataOrId, scheduledAt) => {
    let postId = typeof postDataOrId === 'object' ? null : postDataOrId;

    if (!postId && typeof postDataOrId === 'object') {
      const created = await apiFetch('/api/posts', {
        method: 'POST',
        body: JSON.stringify({
          linkedin_account_id: activeAccount?.id,
          ...postDataOrId, 
          status: 'approved' 
        }),
      });
      postId = created?.post?.id;
    }

    if (!postId) return;

    try {
      const res = await apiFetch(`/api/posts/${postId}/schedule`, {
        method: 'POST',
        body: JSON.stringify({ scheduled_at: scheduledAt }),
      });
      if (res?.schedule) {
        notify("Post scheduled successfully in publishing timeline!", "success");
        await loadAllData();
      }
    } catch (e) {
      notify(`Error scheduling: ${e.message}`, "error");
    }
  };

  const handleCancelSchedule = async (postId) => {
    try {
      await apiFetch(`/api/posts/${postId}/cancel-schedule`, { method: 'POST' });
      notify("Post schedule cancelled", "info");
      await loadAllData();
    } catch (e) {
      notify(`Error canceling schedule: ${e.message}`, "error");
    }
  };

  const handleDisconnectAccount = async (id) => {
    if (!window.confirm("Disconnect this LinkedIn account?")) return;
    try {
      await apiFetch(`/api/linkedin/accounts/${id}`, { method: 'DELETE' });
      notify("LinkedIn account disconnected", "info");
      await loadAllData();
    } catch (e) {
      notify(`Error disconnecting: ${e.message}`, "error");
    }
  };

  const activeAccount = accounts.length > 0 
    ? (accounts.find(a => a.name !== 'Alex Mercer') || accounts[0]) 
    : null;

  return (
    <div className="app-layout">
      {/* Toast Notification */}
      {notification && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: notification.type === 'error' ? 'var(--status-failed-bg)' : notification.type === 'success' ? 'var(--status-published-bg)' : 'var(--bg-surface)',
            color: notification.type === 'error' ? 'var(--status-failed-text)' : notification.type === 'success' ? 'var(--status-published-text)' : 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 20px',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            zIndex: 1000,
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          {notification.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Sidebar */}
      <aside className="app-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo-icon">
            <Sparkles size={20} />
          </div>
          <div className="sidebar-title">
            <h2>LinkAgent</h2>
            <span>Autonomous AI Suite</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveView('dashboard')}
          >
            <LayoutDashboard size={18} /> Overview
          </button>

          <button
            className={`nav-item ${activeView === 'generator' ? 'active' : ''}`}
            onClick={() => setActiveView('generator')}
          >
            <Sparkles size={18} /> AI Post Generator
          </button>

          <button
            className={`nav-item ${activeView === 'drafts' ? 'active' : ''}`}
            onClick={() => setActiveView('drafts')}
          >
            <FileText size={18} /> Drafts & Posts
          </button>

          <button
            className={`nav-item ${activeView === 'calendar' ? 'active' : ''}`}
            onClick={() => setActiveView('calendar')}
          >
            <Calendar size={18} /> Calendar Timeline
          </button>

          <button
            className={`nav-item ${activeView === 'accounts' ? 'active' : ''}`}
            onClick={() => setActiveView('accounts')}
          >
            <Users size={18} /> LinkedIn Accounts
          </button>

          <button
            className={`nav-item ${activeView === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveView('logs')}
          >
            <History size={18} /> Publishing Logs
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="account-pill">
            <img
              src={activeAccount?.profile_picture_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
              alt="Avatar"
              className="account-avatar-small"
            />
            <div className="account-pill-info">
              <h5>{activeAccount?.name || "Alex Mercer"}</h5>
              <span><ShieldCheck size={11} /> Connected</span>
            </div>
          </div>

          <button
            onClick={toggleTheme}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px' }}
            title="Toggle Dark/Light Mode"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </aside>

      {/* Main App Container */}
      <div className="app-main">
        {/* Top Header */}
        <header className="app-topbar">
          <div className="topbar-left">
            <h1>
              {activeView === 'dashboard' && 'Dashboard Overview'}
              {activeView === 'generator' && 'AI Content Engine & Simulator'}
              {activeView === 'drafts' && 'Post Management & Drafts'}
              {activeView === 'calendar' && 'Scheduled Content Calendar'}
              {activeView === 'accounts' && 'LinkedIn Accounts & OAuth Settings'}
              {activeView === 'logs' && 'Publishing Diagnostics & Audit Trail'}
            </h1>
            <p>
              {activeView === 'dashboard' && 'Monitor publishing queues, engagement metrics, and scheduled content'}
              {activeView === 'generator' && 'Generate structured, high-conversion LinkedIn posts with AI parameters'}
              {activeView === 'drafts' && 'Review, edit, approve, and manage post publication pipelines'}
              {activeView === 'calendar' && 'Visual distribution of scheduled upcoming posts'}
              {activeView === 'accounts' && 'OAuth 2.0 connection, scopes, and token encryption status for profiles and company pages'}
              {activeView === 'logs' && 'Complete delivery attempt audit logs and LinkedIn API responses'}
            </p>
          </div>

          <div className="topbar-actions">
            <span className="badge" style={{ background: 'rgba(10, 102, 194, 0.1)', color: '#38bdf8', textTransform: 'none' }}>
              MCP Server Active (8 Tools)
            </span>
          </div>
        </header>

        {/* Content Body */}
        <main className="app-content">
          {activeView === 'dashboard' && (
            <DashboardView
              stats={dashboardData?.stats}
              upcomingSchedules={dashboardData?.upcoming_schedules || schedules}
              recentPosts={dashboardData?.recent_posts || posts}
              onNavigate={(view) => setActiveView(view)}
              onRefresh={loadAllData}
              loading={loading}
            />
          )}

          {activeView === 'generator' && (
            <AiGeneratorView
              connectedAccount={activeAccount}
              onSaveDraft={handleCreatePost}
              onPublishNow={handlePublishNow}
              onSchedule={(post) => {
                // Navigate to drafts with post or trigger schedule
                handleCreatePost({ ...post, status: 'approved' });
                setActiveView('drafts');
              }}
              notify={notify}
            />
          )}

          {activeView === 'drafts' && (
            <DraftsView
              posts={posts}
              onCreatePost={handleCreatePost}
              onUpdatePost={handleUpdatePost}
              onDeletePost={handleDeletePost}
              onApprovePost={handleApprovePost}
              onPublishPost={handlePublishNow}
              onSchedulePost={handleSchedulePost}
              notify={notify}
            />
          )}

          {activeView === 'calendar' && (
            <CalendarView
              schedules={schedules}
              posts={posts}
              onCancelSchedule={handleCancelSchedule}
              notify={notify}
            />
          )}

          {activeView === 'accounts' && (
            <AccountsView
              accounts={accounts}
              onConnectAccount={loadAllData}
              onDisconnectAccount={handleDisconnectAccount}
              notify={notify}
            />
          )}

          {activeView === 'logs' && (
            <HistoryLogsView
              publishLogs={publishLogs}
              auditLogs={auditLogs}
              onRefresh={loadAllData}
              loading={loading}
            />
          )}
        </main>
      </div>
    </div>
  );
}
