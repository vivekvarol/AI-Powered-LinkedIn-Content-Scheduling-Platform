import React, { useState } from 'react';
import { History, ShieldAlert, Code, CheckCircle2, XCircle, RefreshCw, Eye } from 'lucide-react';

export default function HistoryLogsView({ publishLogs, auditLogs, onRefresh, loading }) {
  const [activeTab, setActiveTab] = useState('publish');
  const [selectedLog, setSelectedLog] = useState(null);

  return (
    <div className="history-logs-view">
      {/* Tab Switcher */}
      <div className="card" style={{ marginBottom: '24px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div className="chips-row">
            <button
              type="button"
              className={`chip-btn ${activeTab === 'publish' ? 'active' : ''}`}
              onClick={() => setActiveTab('publish')}
            >
              <History size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              LinkedIn Publishing History
            </button>
            <button
              type="button"
              className={`chip-btn ${activeTab === 'audit' ? 'active' : ''}`}
              onClick={() => setActiveTab('audit')}
            >
              <ShieldAlert size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
              Security & Audit Trail
            </button>
          </div>

          <button className="btn btn-secondary btn-sm" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh Logs
          </button>
        </div>
      </div>

      {/* Tab 1: Publishing Logs */}
      {activeTab === 'publish' && (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Post / Topic</th>
                <th>Attempt</th>
                <th>HTTP Status</th>
                <th>LinkedIn Share URN</th>
                <th>Executed At</th>
                <th>Diagnostic</th>
              </tr>
            </thead>
            <tbody>
              {publishLogs && publishLogs.length > 0 ? (
                publishLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span className={`badge badge-${log.status}`}>
                        {log.status === 'success' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {log.status}
                      </span>
                    </td>
                    <td style={{ maxWidth: '280px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
                        {log.post?.title || `Post #${log.post_id}`}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.post?.content}
                      </div>
                    </td>
                    <td>Attempt #{log.attempt_number}</td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: log.http_status === 201 ? 'var(--status-published-text)' : 'var(--status-failed-text)' }}>
                        {log.http_status || 'N/A'}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {log.linkedin_post_urn || '—'}
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(log.created_at).toLocaleString()}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => setSelectedLog(log)}>
                        <Eye size={13} /> View Payload
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No publishing logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Audit Logs */}
      {activeTab === 'audit' && (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Entity</th>
                <th>IP Address</th>
                <th>User Agent</th>
                <th>Timestamp</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs && auditLogs.length > 0 ? (
                auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#38bdf8', fontSize: '0.8rem' }}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      {log.entity_type ? `${log.entity_type} #${log.entity_id || ''}` : 'system'}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{log.ip_address || '127.0.0.1'}</td>
                    <td style={{ fontSize: '0.78rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.user_agent || 'Client API'}
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(log.created_at).toLocaleString()}</td>
                    <td>
                      <pre style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', background: 'var(--bg-surface)', padding: '4px 8px', borderRadius: 'var(--radius-sm)', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {JSON.stringify(log.details)}
                      </pre>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    No audit logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Log Payload Modal */}
      {selectedLog && (
        <div className="modal-backdrop" onClick={() => setSelectedLog(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code size={18} /> LinkedIn API Delivery Diagnostic (Log #{selectedLog.id})
              </h3>
              <button
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}
                onClick={() => setSelectedLog(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div style={{ marginBottom: '16px' }}>
                <h5 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Execution Details:
                </h5>
                <p style={{ fontSize: '0.85rem' }}>
                  <strong>Status:</strong> {selectedLog.status} • <strong>HTTP Code:</strong> {selectedLog.http_status} • <strong>Share URN:</strong> {selectedLog.linkedin_post_urn || 'None'}
                </p>
                {selectedLog.error_message && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--status-failed-text)', marginTop: '4px' }}>
                    <strong>Error:</strong> {selectedLog.error_message}
                  </p>
                )}
              </div>

              <div style={{ marginBottom: '16px' }}>
                <h5 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Sent Request Payload:
                </h5>
                <pre style={{ background: 'var(--bg-primary)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)', overflowX: 'auto', border: '1px solid var(--border-subtle)' }}>
                  {JSON.stringify(selectedLog.request_payload, null, 2)}
                </pre>
              </div>

              <div>
                <h5 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Received LinkedIn Response:
                </h5>
                <pre style={{ background: 'var(--bg-primary)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)', overflowX: 'auto', border: '1px solid var(--border-subtle)' }}>
                  {JSON.stringify(selectedLog.response_payload, null, 2)}
                </pre>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedLog(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
