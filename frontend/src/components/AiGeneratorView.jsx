import React, { useState } from 'react';
import { Sparkles, Send, CheckCircle2, Calendar, BookmarkPlus, ThumbsUp, MessageSquare, Repeat2, Share2, Globe, Cpu, Loader2 } from 'lucide-react';

const SUGGESTED_TOPICS = [
  "Autonomous AI Agents in 2026",
  "Engineering Culture & High Velocity",
  "Model Context Protocol (MCP) Explained",
  "Why Most AI Implementations Fail",
  "Scaling from $0 to $1M ARR",
  "Technical Debt vs Product Velocity"
];

const AUDIENCES = [
  "Engineering Leaders & CTOs",
  "Tech Founders & CEOs",
  "Product Managers",
  "Software Architects",
  "B2B Marketers"
];

const TONES = [
  "Authoritative & Insightful",
  "Storytelling & Vulnerable",
  "Contrarian & Provocative",
  "Actionable & Framework-Driven",
  "Casual & Relatable"
];

const LENGTHS = [
  "Short (under 100 words)",
  "Medium (150-250 words)",
  "Deep Dive (300+ words)"
];

export default function AiGeneratorView({ connectedAccount, onSaveDraft, onPublishNow, onSchedule, notify }) {
  const [topic, setTopic] = useState("Autonomous AI Agents with Model Context Protocol (MCP)");
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [tone, setTone] = useState(TONES[0]);
  const [length, setLength] = useState(LENGTHS[1]);
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState("");
  const [currentProvider, setCurrentProvider] = useState("");
  const [tokensUsed, setTokensUsed] = useState(0);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      notify?.("Please enter a topic", "error");
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
        },
        body: JSON.stringify({
          topic,
          audience,
          tone,
          length,
          prompt,
          save_as_draft: false,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Generation failed');
      }

      setGeneratedContent(data.content);
      setCurrentProvider(data.provider);
      setTokensUsed(data.tokens_used);
      notify?.("Post generated successfully!", "success");
    } catch (err) {
      notify?.(`Generation error: ${err.message}`, "error");
    } finally {
      setGenerating(false);
    }
  };

  const handleAction = async (actionType) => {
    if (!generatedContent) {
      notify?.("Please generate or enter post content first", "error");
      return;
    }

    if (actionType === 'draft') {
      await onSaveDraft?.({ title: topic, content: generatedContent });
    } else if (actionType === 'publish') {
      await onPublishNow?.({ title: topic, content: generatedContent });
    } else if (actionType === 'schedule') {
      await onSchedule?.({ title: topic, content: generatedContent });
    }
  };

  const wordCount = generatedContent.trim() ? generatedContent.trim().split(/\s+/).length : 0;
  const charCount = generatedContent.length;

  return (
    <div className="ai-generator-grid">
      {/* Left Column: Generator Form Controls */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <div className="kpi-icon-wrapper" style={{ background: 'rgba(10, 102, 194, 0.2)', color: '#38bdf8' }}>
            <Sparkles size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.2rem' }}>AI Prompt & Strategy Builder</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Configure parameters for high-performing LinkedIn commentary</p>
          </div>
        </div>

        {/* Topic Input */}
        <div className="form-group">
          <label className="form-label">Core Topic / Angle</label>
          <input
            type="text"
            className="form-input"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Why microservices fail without platform engineering..."
          />
          <div style={{ marginTop: '10px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Suggested Inspiration:
            </span>
            <div className="chips-row">
              {SUGGESTED_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip-btn ${topic === t ? 'active' : ''}`}
                  onClick={() => setTopic(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Target Audience */}
        <div className="form-group">
          <label className="form-label">Target Audience</label>
          <div className="chips-row">
            {AUDIENCES.map((a) => (
              <button
                key={a}
                type="button"
                className={`chip-btn ${audience === a ? 'active' : ''}`}
                onClick={() => setAudience(a)}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {/* Tone of Voice */}
        <div className="form-group">
          <label className="form-label">Tone of Voice</label>
          <div className="chips-row">
            {TONES.map((t) => (
              <button
                key={t}
                type="button"
                className={`chip-btn ${tone === t ? 'active' : ''}`}
                onClick={() => setTone(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Desired Length */}
        <div className="form-group">
          <label className="form-label">Post Length</label>
          <div className="chips-row">
            {LENGTHS.map((l) => (
              <button
                key={l}
                type="button"
                className={`chip-btn ${length === l ? 'active' : ''}`}
                onClick={() => setLength(l)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Additional Constraints */}
        <div className="form-group">
          <label className="form-label">Custom Directives / Nuance (Optional)</label>
          <textarea
            className="form-textarea"
            style={{ minHeight: '80px' }}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Reference our team's recent migration from Docker to Kubernetes, include 3 specific metric gains..."
          />
        </div>

        {/* Generate Button */}
        <button
          className="btn btn-primary"
          style={{ width: '100%', padding: '14px', fontSize: '1rem', marginTop: '10px' }}
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? (
            <>
              <Loader2 size={20} className="spin" /> Generating High-Impact Post...
            </>
          ) : (
            <>
              <Sparkles size={18} /> Generate Post with AI
            </>
          )}
        </button>
      </div>

      {/* Right Column: Live LinkedIn Simulator */}
      <div>
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Globe size={18} color="#0a66c2" /> Real-Time LinkedIn Feed Simulator
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {currentProvider && (
                <span className="badge" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', textTransform: 'none' }}>
                  <Cpu size={12} /> {currentProvider} ({tokensUsed} tokens)
                </span>
              )}
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {wordCount} words • {charCount} chars
              </span>
            </div>
          </div>

          {/* LinkedIn Post Mockup Box */}
          <div className="linkedin-preview-card">
            {/* Header: Author Info */}
            <div className="linkedin-author-row">
              <img
                src={connectedAccount?.profile_picture_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"}
                alt="Author"
                className="linkedin-avatar"
              />
              <div className="linkedin-author-info">
                <h4>{connectedAccount?.name || "Alex Mercer"}</h4>
                <p>AI Architect & Technical Strategist • 1st</p>
                <p style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '1px' }}>
                  <span>Just now</span> • <Globe size={12} />
                </p>
              </div>
            </div>

            {/* Editable Content */}
            <div className="linkedin-post-body">
              {generatedContent ? (
                <textarea
                  style={{
                    width: '100%',
                    minHeight: '260px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    fontFamily: 'inherit',
                    fontSize: '0.925rem',
                    lineHeight: '1.6',
                    resize: 'vertical',
                    outline: 'none',
                  }}
                  value={generatedContent}
                  onChange={(e) => setGeneratedContent(e.target.value)}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                  <Sparkles size={40} style={{ opacity: 0.3, marginBottom: '12px' }} />
                  <p style={{ fontWeight: 600 }}>Your LinkedIn preview will render here</p>
                  <p style={{ fontSize: '0.8rem', marginTop: '4px' }}>
                    Select your topic and parameters on the left, then click "Generate Post with AI".
                  </p>
                </div>
              )}
            </div>

            {/* Engagement Simulation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)', paddingBottom: '8px' }}>
              <span>👍 💡 184</span>
              <span>32 comments • 14 reposts</span>
            </div>

            <div className="linkedin-engagement-bar">
              <button className="linkedin-engagement-btn"><ThumbsUp size={16} /> Like</button>
              <button className="linkedin-engagement-btn"><MessageSquare size={16} /> Comment</button>
              <button className="linkedin-engagement-btn"><Repeat2 size={16} /> Repost</button>
              <button className="linkedin-engagement-btn"><Share2 size={16} /> Send</button>
            </div>
          </div>
        </div>

        {/* Action Controls Bar */}
        {generatedContent && (
          <div className="card" style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={() => handleAction('draft')}>
              <BookmarkPlus size={16} /> Save as Draft
            </button>
            <button className="btn btn-secondary" onClick={() => handleAction('schedule')}>
              <Calendar size={16} /> Schedule Post
            </button>
            <button className="btn btn-primary" onClick={() => handleAction('publish')}>
              <Send size={16} /> Publish to LinkedIn Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
