import React, { useEffect, useState } from 'react';
import { Activity, Eye, EyeOff, IndianRupee, KeyRound, Mic, Save, Sparkles, Users, Volume2 } from 'lucide-react';
import { api } from '../api';

export default function AdminSpeakingPartnerTab({ notify, onRefreshAll }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [showTtsKey, setShowTtsKey] = useState(false);

  const [form, setForm] = useState({
    is_free_enabled: false,
    free_trial_minutes: 5,
    unlock_price: 199,
    plan_duration_days: 180,
    ai_provider: 'groq',
    ai_model: 'openai/gpt-oss-120b',
    ai_api_key: '',
    tts_api_key: ''
  });

  const [analytics, setAnalytics] = useState({
    total_sessions: 0,
    total_messages: 0,
    active_subscribers: 0,
    active_learners_today: 0,
    total_subscription_revenue: 0,
    paid_subscriptions: 0
  });

  const loadData = async () => {
    try {
      const res = await api.getAdminSpeakingPartnerSettings();
      if (res.settings) {
        setForm({
          is_free_enabled: Boolean(res.settings.is_free_enabled),
          free_trial_minutes: Number(res.settings.free_trial_minutes ?? 5),
          unlock_price: Number(res.settings.unlock_price ?? 199),
          plan_duration_days: Number(res.settings.plan_duration_days ?? 180),
          ai_provider: res.settings.ai_provider || 'groq',
          ai_model: res.settings.ai_model || 'openai/gpt-oss-120b',
          ai_api_key: res.settings.ai_api_key || '',
          tts_api_key: res.settings.tts_api_key || ''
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

  if (loading) {
    return <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--slate)' }}>Loading AI Speaking Partner settings...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Analytics KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
        <div className="card" style={{ padding: 16, borderTop: '3px solid #F59E0B' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={14} color="#F59E0B" /> Total Sessions
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--navy)', marginTop: 4 }}>
            {analytics.total_sessions}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>{analytics.total_messages} total turns</div>
        </div>

        <div className="card" style={{ padding: 16, borderTop: '3px solid var(--emerald)' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={14} color="var(--emerald)" /> Active Learners Today
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--navy)', marginTop: 4 }}>
            {analytics.active_learners_today}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>{analytics.active_subscribers} active 6-month plans</div>
        </div>

        <div className="card" style={{ padding: 16, borderTop: '3px solid #0B2545' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--slate)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <IndianRupee size={14} color="#F59E0B" /> 6-Month Plan Revenue
          </div>
          <div style={{ fontSize: '1.7rem', fontWeight: 800, color: 'var(--navy)', marginTop: 4 }}>
            ₹{Number(analytics.total_subscription_revenue || 0).toFixed(2)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>{analytics.paid_subscriptions} paid subscriptions</div>
        </div>
      </div>

      {/* Main Settings Form */}
      <form className="card" onSubmit={handleSave} style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Mic size={18} color="#F59E0B" /> AI Speaking Partner Settings
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--slate)' }}>
              Connected directly to your existing website Payment Gateway (no separate wallet).
            </p>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {/* 1. Free Enable Toggle */}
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
              <Sparkles size={16} color="#F59E0B" /> Free Enable Toggle ({form.is_free_enabled ? 'ON — Unlimited Free' : 'OFF — Free Trial + Paid Subscription'})
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--slate)', marginTop: 3 }}>
              When ON, everyone enters directly for free without timer or subscription popup. When OFF, users get a one-time {form.free_trial_minutes}-minute free trial and then see the subscription screen.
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

        {/* 2. Subscription Price, Duration (Months / Days) & Free Trial Minutes */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
          <div>
            <label className="label">Subscription Price (INR ₹)</label>
            <input
              type="number"
              min={1}
              max={100000}
              step="1"
              className="input"
              value={form.unlock_price}
              onChange={(e) => setForm((f) => ({ ...f, unlock_price: Number(e.target.value) }))}
            />
          </div>

          <div>
            <label className="label">Plan Duration (Days)</label>
            <input
              type="number"
              min={1}
              max={3650}
              step="1"
              className="input"
              value={form.plan_duration_days}
              onChange={(e) => setForm((f) => ({ ...f, plan_duration_days: Math.max(1, Number(e.target.value)) }))}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {[
                { label: '1 Month', days: 30 },
                { label: '3 Months', days: 90 },
                { label: '6 Months', days: 180 },
                { label: '12 Months', days: 365 }
              ].map((preset) => (
                <button
                  key={preset.days}
                  type="button"
                  className={`filter-pill ${Number(form.plan_duration_days) === preset.days ? 'active' : ''}`}
                  style={{ padding: '3px 9px', fontSize: '0.72rem' }}
                  onClick={() => setForm((f) => ({ ...f, plan_duration_days: preset.days }))}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Free Trial Duration (Minutes, One-Time)</label>
            <input
              type="number"
              min={0}
              max={1440}
              step="1"
              className="input"
              value={form.free_trial_minutes}
              onChange={(e) => setForm((f) => ({ ...f, free_trial_minutes: Math.max(0, Number(e.target.value)) }))}
            />
            <div style={{ fontSize: '0.73rem', color: 'var(--slate)', marginTop: 4 }}>
              Default: 5 minutes. Set 0 to lock immediately without free trial.
            </div>
          </div>
        </div>

        {/* 3. AI API Key & Model Config */}
        <div style={{ padding: 14, borderRadius: 12, background: 'var(--cream)', border: '1px solid var(--border)', display: 'grid', gap: 12 }}>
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
                    ai_model:
                      e.target.value === 'groq'
                        ? 'openai/gpt-oss-120b'
                        : e.target.value === 'openai'
                        ? 'gpt-4o-mini'
                        : 'gemini-3.8-flash'
                  }))
                }
              >
                <option value="groq">Groq (Free GPT-OSS / Llama)</option>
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
              <label className="label">AI API Key</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  className="input"
                  value={form.ai_api_key}
                  onChange={(e) => setForm((f) => ({ ...f, ai_api_key: e.target.value }))}
                  placeholder="Paste Gemini / OpenAI API Key"
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowKey((v) => !v)}>
                  {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>

          {/* Optional Cloud TTS Hook for future studio-grade voices */}
          <div>
            <label className="label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Volume2 size={13} color="#F59E0B" /> Optional Cloud TTS API Key (Google Cloud / OpenAI TTS Hook)
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type={showTtsKey ? 'text' : 'password'}
                className="input"
                value={form.tts_api_key}
                onChange={(e) => setForm((f) => ({ ...f, tts_api_key: e.target.value }))}
                placeholder="Optional — leave blank to use built-in natural browser voices"
              />
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowTtsKey((v) => !v)}>
                {showTtsKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
