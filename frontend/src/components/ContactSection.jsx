import React, { useState } from 'react';
import { CheckCircle2, Mail, PhoneCall, Send } from 'lucide-react';
import { api } from '../api';
import { ContactIllustration } from './VectorIllustrations';

export default function ContactSection({ copy, courses = [], standalone = false }) {
  const HeadingTag = standalone ? 'h1' : 'h2';
  // Quick Phone Join State
  const [quickPhone, setQuickPhone] = useState('');
  const [quickName, setQuickName] = useState('');
  const [quickCourse, setQuickCourse] = useState('');
  const [quickSuccess, setQuickSuccess] = useState('');
  const [quickError, setQuickError] = useState('');
  const [quickLoading, setQuickLoading] = useState(false);

  // Full Contact Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactLoading, setContactLoading] = useState(false);

  const handleQuickJoin = async (e) => {
    e.preventDefault();
    setQuickError('');
    setQuickSuccess('');
    if (!quickName.trim()) {
      setQuickError('Please enter your name.');
      return;
    }
    if (!quickPhone.trim()) {
      setQuickError('Please enter your phone number.');
      return;
    }
    setQuickLoading(true);
    try {
      const res = await api.submitInquiry({
        inquiry_type: 'quick_join',
        name: quickName.trim(),
        phone: quickPhone.trim(),
        course_interest: quickCourse || 'General Batch Counseling'
      });
      setQuickSuccess(res.message);
      setQuickPhone('');
      setQuickName('');
    } catch (err) {
      setQuickError(err.message);
    } finally {
      setQuickLoading(false);
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactError('');
    setContactSuccess('');
    setContactLoading(true);
    try {
      const res = await api.submitInquiry({
        inquiry_type: 'contact',
        name,
        email,
        phone,
        subject,
        course_interest: subject,
        message
      });
      setContactSuccess(res.message);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setContactError(err.message);
    } finally {
      setContactLoading(false);
    }
  };

  return (
    <section className="section" id="contact" style={{ background: 'var(--surface-alt)', borderTop: '1px solid var(--border)' }}>
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow">{copy.contactEyebrow || 'Admissions & Support'}</div>
            <HeadingTag className="section-title">{copy.contactTitle}</HeadingTag>
            <p className="section-desc">{copy.contactDesc}</p>
          </div>
          <ContactIllustration />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 28 }}>
          {/* Quick Join via Phone Number */}
          <div className="card" style={{ background: 'linear-gradient(135deg, #0B2545 0%, #13315C 100%)', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span className="badge badge-amber" style={{ marginBottom: 12 }}>
                <PhoneCall size={13} /> {copy.directBatchBadge || 'Direct Batch Joining'}
              </span>
              <h3 style={{ margin: '0 0 10px', fontSize: '1.5rem', color: '#fff' }}>
                {copy.contactQuickJoinTitle || 'Join a Batch via Phone Call'}
              </h3>
              <p style={{ color: '#CBD5E1', fontSize: '0.92rem', marginBottom: 20 }}>
                {copy.quickJoinDesc || 'Drop your phone number below. Our admission counselor will call you to help pick the right Free or Paid batch and enroll you directly.'}
              </p>

              <form onSubmit={handleQuickJoin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="label" style={{ color: '#E2E8F0' }}>{copy.phoneNumberLabel || 'Phone Number *'}</label>
                  <input
                    className="input"
                    required
                    value={quickPhone}
                    onChange={(e) => setQuickPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label className="label" style={{ color: '#E2E8F0' }}>Your Name *</label>
                  <input
                    className="input"
                    required
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="e.g. Rohan Verma"
                  />
                </div>
                <div>
                  <label className="label" style={{ color: '#E2E8F0' }}>Preferred Course / Batch</label>
                  <select className="input" value={quickCourse} onChange={(e) => setQuickCourse(e.target.value)}>
                    <option value="">Help me choose</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title} ({c.is_free || c.price_inr === 0 ? 'FREE' : `₹${c.price_inr}`})
                      </option>
                    ))}
                  </select>
                </div>

                {quickError && <div style={{ color: '#FDA4AF', fontSize: '0.85rem' }}>{quickError}</div>}
                {quickSuccess && (
                  <div style={{ background: '#ECFDF5', color: '#065F46', padding: 10, borderRadius: 10, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={16} /> {quickSuccess}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={quickLoading} style={{ marginTop: 4 }}>
                  <PhoneCall size={16} /> {quickLoading ? 'Submitting...' : 'Request Call & Direct Join'}
                </button>
              </form>
            </div>
          </div>

          {/* Full Contact & Inquiry Form */}
          <div className="card" style={{ background: 'var(--cream)' }}>
            <h3 style={{ margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Mail size={20} color="var(--amber-hover)" /> Send Us an Inquiry
            </h3>
            <form onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="label">Full Name *</label>
                  <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
                </div>
                <div>
                  <label className="label">Phone Number *</label>
                  <input className="input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." />
                </div>
              </div>
              <div>
                <label className="label">Email Address</label>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <div>
                <label className="label">Subject / Course Interest</label>
                <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Spoken English Mastery / Corporate Training" />
              </div>
              <div>
                <label className="label">Message *</label>
                <textarea className="input" required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us about your learning goals or questions..." />
              </div>

              {contactError && <div style={{ color: 'var(--rose)', fontSize: '0.85rem' }}>{contactError}</div>}
              {contactSuccess && (
                <div style={{ background: '#ECFDF5', color: '#065F46', padding: 10, borderRadius: 10, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} /> {contactSuccess}
                </div>
              )}

              <button type="submit" className="btn btn-navy" disabled={contactLoading}>
                <Send size={16} /> {contactLoading ? 'Sending...' : 'Submit Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
