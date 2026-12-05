import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  Trophy, Plus, Edit3, Trash2, Upload, Download, Check, X, Calendar,
  Users, Eye, EyeOff, Save, Image as ImageIcon, CheckSquare, Square
} from 'lucide-react';
import { api } from '../api';

function getInitials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';
}

export default function AdminChallengesTab({ onRefreshAll, notify }) {
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [allChallenges, setAllChallenges] = useState([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState(null);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [title, setTitle] = useState('30-Day Fluency Challenge');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [durationDays, setDurationDays] = useState(30);
  const [congratsEnabled, setCongratsEnabled] = useState(true);
  const [congratsTitle, setCongratsTitle] = useState('');
  const [congratsMessage, setCongratsMessage] = useState('');
  const [dates, setDates] = useState([]);
  const [participants, setParticipants] = useState([]);

  // New Challenge Modal/Form State
  const [showNewChallengeForm, setShowNewChallengeForm] = useState(false);
  const [newChTitle, setNewChTitle] = useState('');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChStart, setNewChStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [newChDays, setNewChDays] = useState(30);
  const [creatingChallenge, setCreatingChallenge] = useState(false);

  // Add / Edit Participant Modal State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formName, setFormName] = useState('');
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [savingParticipant, setSavingParticipant] = useState(false);

  // Import state
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);

  const applyChallengePayload = (data) => {
    setAllChallenges(Array.isArray(data.allChallenges) ? data.allChallenges : []);
    setIsEnabled(Boolean(data.isEnabled));
    if (data.challenge) {
      setSelectedChallengeId(data.challenge.id);
      setTitle(data.challenge.title || '30-Day Fluency Challenge');
      setDescription(data.challenge.description || '');
      setIsCompleted(Boolean(data.challenge.is_completed));
      setStartDate(
        data.challenge.start_date
          ? String(data.challenge.start_date).slice(0, 10)
          : new Date().toISOString().slice(0, 10)
      );
      setDurationDays(Number(data.challenge.duration_days) || 30);
      setCongratsEnabled(data.challenge.congrats_enabled !== false);
      setCongratsTitle(data.challenge.congrats_title || '');
      setCongratsMessage(data.challenge.congrats_message || '');
    }
    setDates(Array.isArray(data.dates) ? data.dates : []);
    setParticipants(Array.isArray(data.participants) ? data.participants : []);
  };

  const loadData = async (targetChallengeId = selectedChallengeId) => {
    setLoading(true);
    try {
      const data = await api.getAdminChallenge(targetChallengeId);
      applyChallengePayload(data);
    } catch (err) {
      notify(err.message || 'Failed to load Joined Challenges Leaderboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(null);
  }, []);

  const handleSaveSettings = async (e, overrideEnabled) => {
    if (e) e.preventDefault();
    const nextEnabled = overrideEnabled !== undefined ? overrideEnabled : isEnabled;
    setSavingSettings(true);
    try {
      const payload = {
        title: title.trim() || '30-Day Fluency Challenge',
        description: description.trim(),
        start_date: startDate,
        duration_days: Number(durationDays) || 30,
        is_enabled: nextEnabled,
        congrats_enabled: congratsEnabled,
        congrats_title: congratsTitle.trim(),
        congrats_message: congratsMessage.trim()
      };
      const res = selectedChallengeId
        ? await api.updateChallengeById(selectedChallengeId, payload)
        : await api.updateChallengeSettings(payload);
      applyChallengePayload(res);
      notify('Challenge & Congratulations settings saved to MySQL!');
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to save settings', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateChallenge = async (e) => {
    e.preventDefault();
    if (!newChTitle.trim()) return;
    setCreatingChallenge(true);
    try {
      const res = await api.createChallenge({
        title: newChTitle.trim(),
        description: newChDesc.trim(),
        start_date: newChStart,
        duration_days: Number(newChDays) || 30,
        is_enabled: true,
        congrats_enabled: true
      });
      applyChallengePayload(res);
      setNewChTitle('');
      setNewChDesc('');
      setNewChDays(30);
      setShowNewChallengeForm(false);
      notify('New challenge created in MySQL!');
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to create challenge', 'error');
    } finally {
      setCreatingChallenge(false);
    }
  };

  const handleDeleteChallenge = async (cid, cname) => {
    if (allChallenges.length <= 1) {
      notify('At least one challenge must remain. Edit this challenge or add another first.', 'error');
      return;
    }
    if (!window.confirm(`Delete challenge "${cname}" and all its participants permanently?`)) return;
    try {
      const res = await api.deleteChallengeById(cid);
      applyChallengePayload(res);
      notify(`Challenge "${cname}" deleted from MySQL.`);
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to delete challenge', 'error');
    }
  };

  const handleToggleEnabled = () => {
    const next = !isEnabled;
    setIsEnabled(next);
    handleSaveSettings(null, next);
  };

  const openAddForm = () => {
    setEditingId(null);
    setFormName('');
    setFormPhotoUrl('');
    setShowForm(true);
  };

  const openEditForm = (p) => {
    setEditingId(p.id);
    setFormName(p.name || '');
    setFormPhotoUrl(p.photo_url || '');
    setShowForm(true);
  };

  const handlePhotoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      notify('Please choose an image smaller than 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveParticipant = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      notify('Participant name is required.', 'error');
      return;
    }
    setSavingParticipant(true);
    try {
      if (editingId) {
        await api.updateChallengeParticipant(editingId, {
          name: formName.trim(),
          photo_url: formPhotoUrl.trim(),
        });
        notify('Participant updated!');
      } else {
        await api.addChallengeParticipant({
          challenge_id: selectedChallengeId,
          name: formName.trim(),
          photo_url: formPhotoUrl.trim(),
        });
        notify('Participant added!');
      }
      setShowForm(false);
      await loadData(selectedChallengeId);
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to save participant', 'error');
    } finally {
      setSavingParticipant(false);
    }
  };

  const handleDeleteParticipant = async (p) => {
    if (!window.confirm(`Delete "${p.name}" from the leaderboard?`)) return;
    try {
      await api.deleteChallengeParticipant(p.id);
      setParticipants((prev) => prev.filter((item) => item.id !== p.id));
      notify(`Deleted ${p.name}`);
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to delete participant', 'error');
    }
  };

  const handleToggleTick = async (participant, dateStr) => {
    const currentTicks = Array.isArray(participant.daily_ticks) ? participant.daily_ticks : [];
    const nextChecked = !currentTicks.includes(dateStr);
    // Optimistic UI update
    setParticipants((prev) =>
      prev.map((item) => {
        if (item.id !== participant.id) return item;
        const base = Array.isArray(item.daily_ticks) ? item.daily_ticks : [];
        const nextTicks = nextChecked
          ? Array.from(new Set([...base, dateStr]))
          : base.filter((d) => d !== dateStr);
        return { ...item, daily_ticks: nextTicks, completed_days: nextTicks.length };
      })
    );
    try {
      await api.toggleChallengeTick(participant.id, dateStr, nextChecked);
      await loadData();
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to update day tick', 'error');
      loadData();
    }
  };

  const handleDownloadTemplate = () => {
    const sampleHeaders = ['Name', 'Photo URL', 'Completed Days'];
    const sampleDates = dates.slice(0, 5).map((d) => d.date);
    const headerRow = [...sampleHeaders, ...sampleDates];
    const row1 = ['Aarav Sharma', 'https://i.pravatar.cc/150?img=11', '3', '1', '1', '1', '0', '0'];
    const row2 = ['Priya Verma', '', '2', '1', '1', '0', '0', '0'];
    const csvLines = [headerRow, row1, row2]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'joined-challenges-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
      if (!rows.length) {
        notify('The selected spreadsheet is empty.', 'error');
        return;
      }

      const dateKeySet = new Set(dates.map((d) => d.date));
      const parsed = [];

      for (const row of rows) {
        const keys = Object.keys(row);
        const nameKey = keys.find((k) => /^(name|participant|student|full\s*name)$/i.test(k.trim())) || keys[0];
        const photoKey = keys.find((k) => /^(photo|photo\s*url|avatar|image|img)$/i.test(k.trim()));
        const completedKey = keys.find((k) => /^(completed|completed\s*days|days)$/i.test(k.trim()));

        const name = String(row[nameKey] || '').trim();
        if (!name) continue;

        const photo_url = photoKey ? String(row[photoKey] || '').trim() : '';
        const tickSet = new Set();

        for (const k of keys) {
          const trimmed = k.trim();
          if (dateKeySet.has(trimmed)) {
            const val = String(row[k]).trim().toLowerCase();
            if (val === '1' || val === 'true' || val === 'yes' || val === 'y' || val === '✓' || val === 'x') {
              tickSet.add(trimmed);
            }
          } else {
            const dayMatch = trimmed.match(/^day\s*(\d+)$/i);
            if (dayMatch) {
              const dayIdx = Number(dayMatch[1]) - 1;
              if (dates[dayIdx]) {
                const val = String(row[k]).trim().toLowerCase();
                if (val === '1' || val === 'true' || val === 'yes' || val === 'y' || val === '✓' || val === 'x') {
                  tickSet.add(dates[dayIdx].date);
                }
              }
            }
          }
        }

        // If no explicit date columns were ticked, allow "Completed Days" column to auto-tick Day 1..N
        if (tickSet.size === 0 && completedKey) {
          const count = Math.max(0, Math.min(dates.length, parseInt(row[completedKey], 10) || 0));
          for (let i = 0; i < count; i++) {
            if (dates[i]) tickSet.add(dates[i].date);
          }
        }

        const daily_ticks = Array.from(tickSet);
        parsed.push({
          name,
          photo_url,
          daily_ticks,
          completed_days: daily_ticks.length,
        });
      }

      if (!parsed.length) {
        notify('No valid participant rows found. Ensure a "Name" column exists.', 'error');
        return;
      }

      const res = await api.importChallengeParticipants(parsed, selectedChallengeId);
      await loadData(selectedChallengeId);
      notify(`Imported ${res.imported || parsed.length} participant(s) successfully!`);
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message || 'Failed to parse or import spreadsheet', 'error');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="admin-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading Joined Challenges Leaderboard...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Multi-Challenge Switcher & Add / Delete Bar */}
      <div className="admin-card" style={{ padding: '1.25rem', borderRadius: '14px', border: '1px solid var(--border-color)', background: 'var(--bg-card)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              All Challenges ({allChallenges.length})
            </h3>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Create, switch, edit, or delete multiple challenges and manage their Congratulations Banner together.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowNewChallengeForm((v) => !v)}
          >
            <Plus size={15} /> {showNewChallengeForm ? 'Cancel' : 'Add New Challenge'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {allChallenges.map((ch) => {
            const active = ch.id === selectedChallengeId;
            return (
              <div
                key={ch.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 10px',
                  borderRadius: 10,
                  border: active ? '2px solid #F59E0B' : '1px solid var(--border)',
                  background: active ? 'rgba(245, 158, 11, 0.14)' : 'var(--cream)'
                }}
              >
                <button
                  type="button"
                  onClick={() => loadData(ch.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    color: 'var(--navy)',
                    padding: 0
                  }}
                >
                  {ch.title} ({ch.duration_days}d • {ch.participant_count} joined)
                </button>
                {allChallenges.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteChallenge(ch.id, ch.title)}
                    title="Delete challenge"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'inline-flex' }}
                  >
                    <Trash2 size={13} color="var(--rose)" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {showNewChallengeForm && (
          <form
            onSubmit={handleCreateChallenge}
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 10,
              alignItems: 'end'
            }}
          >
            <div>
              <label className="label">New Challenge Title *</label>
              <input
                className="input"
                required
                value={newChTitle}
                onChange={(e) => setNewChTitle(e.target.value)}
                placeholder="e.g. 15-Day Confidence Sprint"
              />
            </div>
            <div>
              <label className="label">Start Date</label>
              <input className="input" type="date" value={newChStart} onChange={(e) => setNewChStart(e.target.value)} />
            </div>
            <div>
              <label className="label">Duration (Days)</label>
              <input className="input" type="number" min={1} max={365} value={newChDays} onChange={(e) => setNewChDays(e.target.value)} />
            </div>
            <div>
              <label className="label">Description (Optional)</label>
              <input className="input" value={newChDesc} onChange={(e) => setNewChDesc(e.target.value)} placeholder="Short challenge goal..." />
            </div>
            <div>
              <button type="submit" className="btn btn-navy btn-sm" disabled={creatingChallenge}>
                <Save size={14} /> {creatingChallenge ? 'Creating...' : 'Create Challenge'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Settings & Home Visibility + Integrated Congratulations Banner Card */}
      <div className="admin-card" style={{ padding: '1.5rem', borderRadius: '14px', border: '1px solid var(--border-color)', background: 'var(--bg-card)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.14)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Trophy size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Joined Challenges Leaderboard
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Manage active challenge duration, auto-generated daily dates, Excel imports, and participant progress.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleEnabled}
            disabled={savingSettings}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.55rem 1rem',
              borderRadius: '999px',
              border: '1px solid',
              borderColor: isEnabled ? '#10B981' : 'var(--border-color)',
              background: isEnabled ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-secondary)',
              color: isEnabled ? '#059669' : 'var(--text-muted)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            {isEnabled ? <Eye size={16} /> : <EyeOff size={16} />}
            {isEnabled ? 'Home Section: Enabled' : 'Home Section: Disabled'}
          </button>
        </div>

        <form onSubmit={handleSaveSettings} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
              Challenge Name
            </label>
            <input
              type="text"
              className="form-control"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 30-Day Fluency Challenge"
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
              Start Date
            </label>
            <input
              type="date"
              className="form-control"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem', color: 'var(--text-secondary)' }}>
              Duration (Days)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              className="form-control"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              required
            />
          </div>

          <div style={{ gridColumn: '1 / -1', padding: '12px 14px', borderRadius: 10, background: 'var(--cream)', border: '1px solid var(--border)', display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: '0.88rem', color: 'var(--navy)' }}>
                Integrated Congratulations Banner ({isCompleted ? 'Challenge Completed — Eligible to Show' : 'Auto-Shows on Completion'})
              </strong>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={congratsEnabled}
                  onChange={(e) => setCongratsEnabled(e.target.checked)}
                />
                Enable Congratulations Banner
              </label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              <input
                className="input"
                value={congratsTitle}
                onChange={(e) => setCongratsTitle(e.target.value)}
                placeholder="Congratulations Banner Headline (optional)"
              />
              <input
                className="input"
                value={congratsMessage}
                onChange={(e) => setCongratsMessage(e.target.value)}
                placeholder="Congratulations Message (optional)"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={savingSettings}
              style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.62rem 1rem' }}
            >
              <Save size={15} />
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>

      {/* Actions & Bulk Import Toolbar */}
      <div className="admin-card" style={{ padding: '1.25rem 1.5rem', borderRadius: '14px', border: '1px solid var(--border-color)', background: 'var(--bg-card)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.95rem' }}>
          <Users size={18} style={{ color: '#F59E0B' }} />
          <span>Participants ({participants.length})</span>
          <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-muted)' }}>
            • {dates.length} Auto-Generated Day Columns
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleDownloadTemplate} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}>
            <Download size={14} /> Sample Template (.csv)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}
          >
            <Upload size={14} /> {importing ? 'Importing...' : 'Import Excel / CSV'}
          </button>

          <button type="button" className="btn btn-primary btn-sm" onClick={openAddForm} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}>
            <Plus size={15} /> Add Participant
          </button>
        </div>
      </div>

      {/* Add / Edit Participant Inline Modal */}
      {showForm && (
        <div className="admin-card" style={{ padding: '1.5rem', borderRadius: '14px', border: '2px solid #F59E0B', background: 'var(--bg-card)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
              {editingId ? 'Edit Participant' : 'Add New Participant'}
            </h4>
            <button type="button" onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleSaveParticipant} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Participant Name *
              </label>
              <input
                type="text"
                className="form-control"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                Profile Photo URL (or upload)
              </label>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  type="text"
                  className="form-control"
                  value={formPhotoUrl}
                  onChange={(e) => setFormPhotoUrl(e.target.value)}
                  placeholder="https://... or leave blank"
                />
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePhotoFileChange}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => photoInputRef.current?.click()}
                  title="Upload Photo"
                  style={{ flexShrink: 0 }}
                >
                  <ImageIcon size={15} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingParticipant} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Check size={15} /> {savingParticipant ? 'Saving...' : editingId ? 'Update' : 'Add'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Day-by-Day Tick Matrix Table */}
      <div className="admin-card" style={{ borderRadius: '14px', border: '1px solid var(--border-color)', background: 'var(--bg-card)', overflow: 'hidden' }}>
        {participants.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No participants added yet. Click <strong>Add Participant</strong> or <strong>Import Excel / CSV</strong> to get started.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'left', position: 'sticky', left: 0, background: 'var(--bg-secondary)', zIndex: 2, minWidth: '210px' }}>
                    Participant
                  </th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'center', minWidth: '90px' }}>
                    Completed
                  </th>
                  <th style={{ padding: '0.75rem 0.75rem', textAlign: 'center', minWidth: '95px' }}>
                    Actions
                  </th>
                  {dates.map((d) => (
                    <th key={d.date} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', minWidth: '64px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>D{d.dayNumber}</div>
                      <div>{d.label}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {participants.map((p, idx) => {
                  const tickSet = new Set(Array.isArray(p.daily_ticks) ? p.daily_ticks : []);
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.65rem 1rem', position: 'sticky', left: 0, background: 'var(--bg-card)', zIndex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#F59E0B', minWidth: '22px' }}>#{idx + 1}</span>
                          {p.photo_url ? (
                            <img src={p.photo_url} alt={p.name} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                          ) : (
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#0B2545', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.75rem', flexShrink: 0 }}>
                              {getInitials(p.name)}
                            </div>
                          )}
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center', fontWeight: 700, color: '#059669' }}>
                        {p.completed_days} / {durationDays}
                      </td>
                      <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                          <button type="button" onClick={() => openEditForm(p)} title="Edit" style={{ background: 'none', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.3rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
                            <Edit3 size={14} />
                          </button>
                          <button type="button" onClick={() => handleDeleteParticipant(p)} title="Delete" style={{ background: 'none', border: '1px solid rgba(239,68,68,0.35)', borderRadius: '6px', padding: '0.3rem', cursor: 'pointer', color: '#EF4444' }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                      {dates.map((d) => {
                        const checked = tickSet.has(d.date);
                        return (
                          <td key={d.date} style={{ padding: '0.5rem', textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleTick(p, d.date)}
                              aria-label={`${p.name} Day ${d.dayNumber} (${d.label})`}
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                padding: '0.2rem',
                                color: checked ? '#10B981' : 'var(--text-muted)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {checked ? <CheckSquare size={18} /> : <Square size={18} />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
