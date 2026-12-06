import React, { useEffect, useState } from 'react';
import { Activity, Eye, EyeOff, IndianRupee, KeyRound, Mic, Save, Sparkles, Users, Wallet } from 'lucide-react';
import { api } from '../api';

export default function AdminSpeakingPartnerTab({ notify, onRefreshAll }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const [form, setForm] = useState({
    is_free_enabled: false,
    free_trial_limit: 5,
    pricing_mode: 'session_pass',
    session_price: 19,
    session_duration_mins: 30,
    pack_messages: 25,
    ai_provider: 'gemini',
    ai_model: 'gemini-2.0-flash',
    ai_api_key: ''
  });

  const [analytics, setAnalytics] = useState({
    total_sessions: 0,
    total_messages: 0,
    active_learners_today: 0,
    total_wallet_revenue: 0,
    paid_unlocks: 0,
    recent_transactions: []
  });

  const [creditEmail, setCreditEmail] = useState('');
  const [creditAmount, setCreditAmount] = useState(50);
  const [creditNote, setCreditNote] = useState('Admin Wallet Top-Up');
  const [crediting, setCrediting] = useState(false);

  const loadData = async () => {
    try {
      const res = await api.getAdminSpeakingPartnerSettings();
      if (res.settings) {
        setForm({
          is_free_enabled: Boolean(res.settings.is_free_enabled),
          free_trial_limit: Number(res.settings.free_trial_limit ?? 5),
          pricing_mode: res.settings.pricing_mode || 'session_pass',
          session_price: Number(res.settings.session_price ?? 19),
          session_duration_mins: Number(res.settings.session_duration_mins ?? 30),
          pack_messages: Number(res.settings.pack_messages ?? 25),
          ai_provider: res.settings.ai_provider || 'gemini',
          ai_model: res.settings.ai_model || 'gemini-2.0-flash',
          ai_api_key: res.settings.ai_api_key || ''
        });
      }
      if (res.analytics) {
        setAnalytics(res.analytics);
      }
    } catch (err) {
      if (notify) notify(err.message || 'Failed to load AI Speaking Partner settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateAdminSpeakingPartnerSettings(form);
      if (notify) notify(res.message || 'AI Speaking Partner settings saved!');
      await loadData();
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      if (notify) notify(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreditWallet = async (e) => {
    e.preventDefault();
    setCrediting(true);
    try {
      const res = await api.adminCreditWallet({
        email: creditEmail.trim(),
        amount: Number(creditAmount),
        note: creditNote.trim()
      });
      if (notify) notify(res.message || 'Wallet credited successfully!');
      setCreditEmail('');
      await loadData();
    } catch (err) {
      if (notify) notify(err.message || 'Failed to credit wallet.');
    } finally {
      setCrediting(false);
    }
  };

  if (loading) {
    return <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--slate)' }}>Loading AI Speaking Partner studio...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Analytics KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
        <div className="card" style={{ padding: 16, borderTop: '3px solid #F59E0B' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={14} color="#F59E0B" /> Total Sessions
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginTop: 4 }}>
            {analytics.total_sessions}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>{analytics.total_messages} total turns</div>
        </div>

        <div className="card" style={{ padding: 16, borderTop: '3px solid var(--emerald)' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={14} color="var(--emerald)" /> Active Learners Today
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginTop: 4 }}>
            {analytics.active_learners_today}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>Practiced today</div>
        </div>

        <div className="card" style={{ padding: 16, borderTop: '3px solid #0B2545' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <IndianRupee size={14} color="#F59E0B" /> Total Wallet Revenue
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginTop: 4 }}>
            ₹{Number(analytics.total_wallet_revenue || 0).toFixed(2)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>{analytics.paid_unlocks} paid unlocks</div>
        </div>
      </div>

      {/* Settings Form */}
      <form className="card" onSubmit={handleSave} style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Mic size={18} color="#F59E0B" /> AI Speaking Partner Settings
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--slate)' }}>
              Control Master Free Mode, Free Trial limits, Wallet pricing, and AI LLM API credentials live in MySQL.
            </p>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {/* 1. Master Free Mode Toggle */}
        <div
          style={{
            padding: 16,
            borderRadius: 12,
            background: form.is_free_enabled ? 'rgba(16, 185, 129, 0.12)' : 'var(--cream)',
            border: form.is_free_enabled ? '1.5px solid var(--emerald)' : '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div>
            <div style={{ fontWeight: 800, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} color="#F59E0B" /> Master Free Mode ({form.is_free_enabled ? 'ON — Unlimited Free' : 'OFF — Trial + Wallet Active'})
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--slate)', marginTop: 3 }}>
              When ON, all users get 100% unlimited free access without deducting Wallet balance. When OFF, Free Trial + Wallet rules apply automatically.
            </div>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.is_free_enabled}
              onChange={(e) => setForm((f) => ({ ...f, is_free_enabled: e.target.checked }))}
            />
            <span>{form.is_free_enabled ? 'Free Mode ON' : 'Enable Free Mode'}</span>
          </label>
        </div>

        {/* 2. Free Trial & Custom Pricing */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div>
            <label className="label">Free Trial Allowance (Messages)</label>
            <input
              type="number"
              min={0}
              max={500}
              className="input"
              value={form.free_trial_limit}
              onChange={(e) => setForm((f) => ({ ...f, free_trial_limit: Number(e.target.value) }))}
            />
          </div>

          <div>
            <label className="label">Pricing Mode</label>
            <select
              className="input"
              value={form.pricing_mode}
              onChange={(e) => setForm((f) => ({ ...f, pricing_mode: e.target.value }))}
            >
              <option value="session_pass">Time Pass (Per Session / Daily Pass)</option>
              <option value="message_pack">Message Pack (Pay-Per-Pack)</option>
            </select>
          </div>

          <div>
            <label className="label">Unlock Price (INR ₹)</label>
            <input
              type="number"
              min={1}
              max={5000}
              step="1"
              className="input"
              value={form.session_price}
              onChange={(e) => setForm((f) => ({ ...f, session_price: Number(e.target.value) }))}
            />
          </div>

          {form.pricing_mode === 'session_pass' ? (
            <div>
              <label className="label">Pass Duration (Minutes)</label>
              <input
                type="number"
                min={5}
                max={1440}
                className="input"
                value={form.session_duration_mins}
                onChange={(e) => setForm((f) => ({ ...f, session_duration_mins: Number(e.target.value) }))}
              />
            </div>
          ) : (
            <div>
              <label className="label">Messages Per Pack</label>
              <input
                type="number"
                min={1}
                max={1000}
                className="input"
                value={form.pack_messages}
                onChange={(e) => setForm((f) => ({ ...f, pack_messages: Number(e.target.value) }))}
              />
            </div>
          )}
        </div>

        {/* 3. AI API Key & Model Config */}
        <div style={{ padding: 14, borderRadius: 12, background: 'var(--cream)', border: '1px solid var(--border)', display: 'grid', gap: 10 }}>
          <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <KeyRound size={15} color="#F59E0B" /> AI Model & API Key Config (.env fallback supported)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <div>
              <label className="label">AI Provider</label>
              <select
                className="input"
                value={form.ai_provider}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    ai_provider: e.target.value,
                    ai_model: e.target.value === 'openai' ? 'gpt-4o-mini' : 'gemini-2.0-flash'
                  }))
                }
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI (ChatGPT)</option>
              </select>
            </div>
            <div>
              <label className="label">Model Name</label>
              <input
                className="input"
                value={form.ai_model}
                onChange={(e) => setForm((f) => ({ ...f, ai_model: e.target.value }))}
                placeholder="gemini-2.0-flash or gpt-4o-mini"
              />
            </div>
            <div>
              <label className="label">API Key (Stored in MySQL)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  className="input"
                  value={form.ai_api_key}
                  onChange={(e) => setForm((f) => ({ ...f, ai_api_key: e.target.value }))}
                  placeholder="Paste Gemini / OpenAI API Key (optional)"
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowKey((v) => !v)}
                  title={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Admin Quick Wallet Credit + Recent Wallet Transactions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        <form className="card" onSubmit={handleCreditWallet} style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={17} color="#F59E0B" /> Credit Learner Wallet
          </h4>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--slate)' }}>
            Manually top-up a student&apos;s Website Wallet balance by email (recorded in wallet transaction logs).
          </p>
          <input
            type="email"
            className="input"
            required
            placeholder="Student email address"
            value={creditEmail}
            onChange={(e) => setCreditEmail(e.target.value)}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input
              type="number"
              min={1}
              max={50000}
              className="input"
              required
              placeholder="Amount ₹"
              value={creditAmount}
              onChange={(e) => setCreditAmount(e.target.value)}
            />
            <input
              className="input"
              placeholder="Note / Reference"
              value={creditNote}
              onChange={(e) => setCreditNote(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={crediting}>
            {crediting ? 'Crediting...' : `Credit ₹${creditAmount} to Wallet`}
          </button>
        </form>

        <div className="card">
          <h4 style={{ marginTop: 0, marginBottom: 10 }}>Recent Wallet Activity ({analytics.recent_transactions.length})</h4>
          {analytics.recent_transactions.length === 0 ? (
            <div style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>No wallet transactions recorded yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
              {analytics.recent_transactions.map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'var(--cream)',
                    fontSize: '0.82rem'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{tx.user_name || tx.user_email || `User #${tx.user_id}`}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>{tx.description}</div>
                  </div>
                  <strong style={{ color: tx.type === 'credit' ? 'var(--emerald)' : '#DC2626', flexShrink: 0 }}>
                    {tx.type === 'credit' ? '+' : '-'}₹{Number(tx.amount).toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
