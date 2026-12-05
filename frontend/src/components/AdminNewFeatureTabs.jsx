import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Edit3,
  Mail,
  MessageSquareWarning,
  Mic,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import { api } from '../api';

export function InquiryForwardSettingsBox({ settings, onRefreshAll, notify }) {
  const [forwardEmail, setForwardEmail] = useState(settings?.inquiry_forward_email || '');
  const [forwardEnabled, setForwardEnabled] = useState(Boolean(settings?.inquiry_forward_enabled));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForwardEmail(settings?.inquiry_forward_email || '');
    setForwardEnabled(Boolean(settings?.inquiry_forward_enabled));
  }, [settings?.inquiry_forward_email, settings?.inquiry_forward_enabled]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings({
        inquiry_forward_email: forwardEmail.trim(),
        inquiry_forward_enabled: forwardEnabled
      });
      notify(
        forwardEnabled && forwardEmail.trim()
          ? `Inquiry auto-forwarding enabled to ${forwardEmail.trim()}!`
          : 'Inquiry forward email settings saved!'
      );
      if (onRefreshAll) await onRefreshAll();
    } catch (err) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      style={{
        padding: 16,
        borderRadius: 12,
        background: 'var(--cream)',
        border: '1px solid var(--border)',
        marginBottom: 18,
        display: 'grid',
        gap: 10
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--navy)' }}>
          <Mail size={16} color="var(--amber-hover)" /> Inquiry Auto-Forward Email (Saved in MySQL)
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={forwardEnabled}
            onChange={(e) => setForwardEnabled(e.target.checked)}
          />
          Enable Auto-Forwarding
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          type="email"
          className="input"
          style={{ flex: '1 1 260px' }}
          value={forwardEmail}
          onChange={(e) => setForwardEmail(e.target.value)}
          placeholder="counselor@fluentpersonality.com"
        />
        <button type="submit" className="btn btn-navy btn-sm" disabled={saving}>
          <Save size={14} /> {saving ? 'Saving...' : 'Save Forward Email'}
        </button>
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>
        Every new inquiry is saved here in Admin AND automatically emailed to this address (configure SMTP in Email Settings for live email delivery).
      </div>
    </form>
  );
}

export default function AdminNewFeatureTabs({ tab, onRefreshAll, notify }) {
  // 1. Filler Words state
  const [fillerWords, setFillerWords] = useState([]);
  const [newWord, setNewWord] = useState('');
  const [editWordId, setEditWordId] = useState(null);
  const [editWordText, setEditWordText] = useState('');

  // 2. Anonymous Complaints state
  const [complaints, setComplaints] = useState([]);
  const [replyingId, setReplyingId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');

  const loadTabData = async () => {
    try {
      if (tab === 'filler_words') {
        const res = await api.getFillerWords(true);
        setFillerWords(res.fillerWords || []);
      } else if (tab === 'complaints') {
        const res = await api.getComplaints();
        setComplaints(res.complaints || []);
      }
    } catch (err) {
      notify(err.message);
    }
  };

  useEffect(() => {
    if (['filler_words', 'complaints'].includes(tab)) {
      loadTabData();
    }
  }, [tab]);

  // --- FILLER WORDS TAB ---
  if (tab === 'filler_words') {
    return (
      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Mic size={19} color="var(--amber-hover)" /> Filler Words Manager ({fillerWords.length})
        </h3>
        <p style={{ marginTop: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>
          Add, edit, toggle, or delete filler words and phrases. The Live Fluency Meter automatically detects every active item below.
        </p>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newWord.trim()) return;
            try {
              await api.addFillerWord({ word: newWord.trim(), is_active: true });
              setNewWord('');
              notify('Filler word added!');
              await loadTabData();
              if (onRefreshAll) await onRefreshAll();
            } catch (err) {
              notify(err.message);
            }
          }}
          style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}
        >
          <input
            className="input"
            style={{ flex: '1 1 240px' }}
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            placeholder="Add filler word or phrase (e.g. you see, honestly, umm)..."
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={15} /> Add Filler Word
          </button>
        </form>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 10 }}>
          {fillerWords.map((fw) => {
            const isEditing = editWordId === fw.id;
            return (
              <div
                key={fw.id}
                style={{
                  padding: 10,
                  borderRadius: 10,
                  background: 'var(--cream)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8
                }}
              >
                {isEditing ? (
                  <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                    <input
                      className="input"
                      style={{ padding: '4px 8px', fontSize: '0.84rem' }}
                      value={editWordText}
                      onChange={(e) => setEditWordText(e.target.value)}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ padding: '4px 8px' }}
                      onClick={async () => {
                        try {
                          await api.updateFillerWord(fw.id, { word: editWordText.trim() });
                          setEditWordId(null);
                          notify('Filler word updated!');
                          await loadTabData();
                          if (onRefreshAll) await onRefreshAll();
                        } catch (err) {
                          notify(err.message);
                        }
                      }}
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 8px' }}
                      onClick={() => setEditWordId(null)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: '0.9rem', opacity: fw.is_active ? 1 : 0.5 }}>{fw.word}</strong>
                      {!fw.is_active && (
                        <span className="badge badge-navy" style={{ marginLeft: 6, fontSize: '0.68rem' }}>
                          Paused
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '3px 7px', fontSize: '0.72rem' }}
                        onClick={async () => {
                          try {
                            await api.updateFillerWord(fw.id, { is_active: !fw.is_active });
                            await loadTabData();
                            if (onRefreshAll) await onRefreshAll();
                          } catch (err) {
                            notify(err.message);
                          }
                        }}
                      >
                        {fw.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 6px' }}
                        onClick={() => {
                          setEditWordId(fw.id);
                          setEditWordText(fw.word);
                        }}
                      >
                        <Edit3 size={14} color="var(--navy)" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 6px' }}
                        onClick={async () => {
                          if (!window.confirm(`Delete filler word "${fw.word}"?`)) return;
                          try {
                            await api.deleteFillerWord(fw.id);
                            notify('Filler word deleted.');
                            await loadTabData();
                            if (onRefreshAll) await onRefreshAll();
                          } catch (err) {
                            notify(err.message);
                          }
                        }}
                      >
                        <Trash2 size={14} color="var(--rose)" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // --- ANONYMOUS COMPLAINTS TAB ---
  if (tab === 'complaints') {
    const openCount = complaints.filter((c) => c.status !== 'Closed').length;
    return (
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquareWarning size={19} color="var(--amber-hover)" /> Anonymous Complaints ({complaints.length})
            </h3>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>
              {openCount} open concern(s) awaiting resolution. Click &ldquo;Close Complaint&rdquo; once resolved.
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadTabData}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {complaints.length === 0 ? (
          <p style={{ color: 'var(--slate)' }}>No anonymous complaints submitted yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {complaints.map((c) => {
              const isClosed = c.status === 'Closed';
              return (
                <div
                  key={c.id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: 'var(--cream)',
                    border: `1px solid ${isClosed ? 'var(--border)' : 'var(--amber)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 14,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span className="badge badge-navy">{c.category}</span>
                      <span className={`badge ${isClosed ? 'badge-emerald' : 'badge-amber'}`}>
                        {isClosed ? 'Closed / Resolved' : 'Open'}
                      </span>
                      <span style={{ fontSize: '0.76rem', color: 'var(--slate)' }}>
                        {new Date(c.created_at).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {c.message}
                    </p>
                    {c.admin_reply && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: 'var(--white)',
                          border: '1px solid var(--border)',
                          borderLeft: '3px solid var(--emerald)'
                        }}
                      >
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--emerald)', marginBottom: 4 }}>
                          Admin Reply {c.replied_at ? `• ${new Date(c.replied_at).toLocaleString('en-IN')}` : ''} {c.replied_by ? `(${c.replied_by})` : ''}
                        </div>
                        <div style={{ fontSize: '0.86rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {c.admin_reply}
                        </div>
                      </div>
                    )}
                    {replyingId === c.id && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!replyDraft.trim()) return;
                          try {
                            await api.replyComplaint(c.id, replyDraft.trim());
                            setReplyingId(null);
                            setReplyDraft('');
                            notify('Reply saved to MySQL!');
                            await loadTabData();
                          } catch (err) {
                            notify(err.message);
                          }
                        }}
                        style={{ marginTop: 10, display: 'grid', gap: 8 }}
                      >
                        <textarea
                          className="input"
                          rows={2}
                          required
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          placeholder="Write your official admin reply or resolution note..."
                        />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="submit" className="btn btn-navy btn-sm">
                            <Save size={14} /> Save Reply
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setReplyingId(null);
                              setReplyDraft('');
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                    {isClosed && c.closed_at && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--emerald)', marginTop: 6 }}>
                        Closed on {new Date(c.closed_at).toLocaleString('en-IN')} {c.closed_by ? `by ${c.closed_by}` : ''}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        if (replyingId === c.id) {
                          setReplyingId(null);
                          setReplyDraft('');
                        } else {
                          setReplyingId(c.id);
                          setReplyDraft(c.admin_reply || '');
                        }
                      }}
                    >
                      <Edit3 size={14} />
                      <span>{c.admin_reply ? 'Edit Reply' : 'Reply'}</span>
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${isClosed ? 'btn-outline' : 'btn-primary'}`}
                      onClick={async () => {
                        try {
                          await api.closeComplaint(c.id, isClosed ? 'Open' : 'Closed');
                          notify(isClosed ? 'Complaint reopened.' : 'Complaint marked as Closed!');
                          await loadTabData();
                        } catch (err) {
                          notify(err.message);
                        }
                      }}
                    >
                      <CheckCircle2 size={14} />
                      <span>{isClosed ? 'Reopen' : 'Close Complaint'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      title="Delete complaint"
                      onClick={async () => {
                        if (!window.confirm('Delete this complaint permanently?')) return;
                        try {
                          await api.deleteComplaint(c.id);
                          notify('Complaint deleted.');
                          await loadTabData();
                        } catch (err) {
                          notify(err.message);
                        }
                      }}
                    >
                      <Trash2 size={14} color="var(--rose)" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return null;
}
