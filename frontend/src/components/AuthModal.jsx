import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, LogIn, UserPlus, X } from 'lucide-react';
import { api } from '../api';

export default function AuthModal({ copy = {}, isOpen, onClose, onSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, phone, password });
      localStorage.setItem('fp_token', res.token);
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setDevOtpHint('');
    setLoading(true);
    try {
      const res = await api.forgotPassword(email);
      setSuccessMsg(res.message);
      if (res.devOtp) setDevOtpHint(res.devOtp);
      setMode('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.resetPassword({ email, otp, newPassword });
      setSuccessMsg(res.message);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setDevOtpHint('');
      setMode('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.45rem' }}>
            {mode === 'login'
              ? (copy.authWelcomeBack || 'Welcome Back, Learner')
              : mode === 'register'
              ? (copy.authCreateAccount || 'Create Your Student Account')
              : (copy.authResetPassword || 'Reset Your Password')}
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="tabs-bar" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <button
              type="button"
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => { setMode('login'); setError(''); setSuccessMsg(''); }}
            >
              <LogIn size={15} /> Login
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => { setMode('register'); setError(''); setSuccessMsg(''); }}
            >
              <UserPlus size={15} /> Register
            </button>
          </div>
        )}

        {successMsg && (
          <div style={{ background: '#ECFDF5', color: '#065F46', padding: 10, borderRadius: 10, fontSize: '0.84rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} /> {successMsg}
          </div>
        )}

        {devOtpHint && (
          <div style={{ background: '#FEF3C7', color: '#92400E', padding: 10, borderRadius: 10, fontSize: '0.84rem', marginBottom: 12 }}>
            <strong>Dev/Demo OTP:</strong> <code>{devOtpHint}</code>
          </div>
        )}

        {mode === 'forgot' ? (
          <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Registered Email Address</label>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            {error && <div style={{ color: 'var(--rose)', fontSize: '0.86rem', fontWeight: 600 }}>{error}</div>}
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <KeyRound size={16} /> {loading ? 'Sending OTP...' : 'Send Reset OTP'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMode('login'); setError(''); }}>
              <ArrowLeft size={14} /> Back to Login
            </button>
          </form>
        ) : mode === 'reset' ? (
          <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">6-Digit OTP Code</label>
              <input className="input" required value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter 6-digit OTP" />
            </div>
            <div>
              <label className="label">New Password</label>
              <input className="input" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 6 characters" />
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input className="input" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" />
            </div>
            {error && <div style={{ color: 'var(--rose)', fontSize: '0.86rem', fontWeight: 600 }}>{error}</div>}
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMode('login'); setError(''); }}>
              <ArrowLeft size={14} /> Back to Login
            </button>
          </form>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {mode === 'register' && (
              <>
                <div>
                  <label className="label">Full Name (printed on certificate)</label>
                  <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Verma" />
                </div>
                <div>
                  <label className="label">Phone Number (optional)</label>
                  <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                </div>
              </>
            )}
            <div>
              <label className="label">Email Address</label>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label className="label" style={{ marginBottom: 0 }}>Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setSuccessMsg(''); }}
                    style={{ background: 'none', border: 'none', color: 'var(--amber-hover)', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', padding: 0 }}
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 characters" />
            </div>

            {error && <div style={{ color: 'var(--rose)', fontSize: '0.86rem', fontWeight: 600 }}>{error}</div>}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In to Portal' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
