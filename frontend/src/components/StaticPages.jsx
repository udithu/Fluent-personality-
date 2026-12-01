import React from 'react';
import { Award, BookOpen, CheckCircle2, Mic, ShieldCheck, Users } from 'lucide-react';

export function AboutPage({ settings, onNavigate }) {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 960 }}>
        <div className="section-eyebrow">About Us</div>
        <h1 className="section-title" style={{ marginBottom: 14 }}>
          {settings.brand_name || 'Fluent Personality'} — {settings.tagline || 'Think Better, Speak Better, Become Better.'}
        </h1>
        <p style={{ color: 'var(--slate)', fontSize: '1.05rem', marginBottom: 32 }}>
          Fluent Personality is an EdTech and communication coaching academy dedicated to helping students, job seekers, and working professionals overcome hesitation, master spoken & written English, and project confident leadership presence.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, marginBottom: 34 }}>
          {[
            {
              icon: Mic,
              title: 'Spoken English Fluency',
              desc: 'Break word-by-word translation habits and build spontaneous speaking confidence with 60-second daily drills.'
            },
            {
              icon: BookOpen,
              title: 'Professional English Writing',
              desc: 'Write clear, persuasive emails, proposals, and reports using proven corporate frameworks like BLUF.'
            },
            {
              icon: Award,
              title: 'Personality & Public Speaking',
              desc: 'Master body language, vocal authority, interview storytelling, and stage poise under expert guidance.'
            }
          ].map((item, idx) => (
            <div key={idx} className="card">
              <div style={{ width: 42, height: 42, borderRadius: 10, background: 'var(--navy)', color: 'var(--amber)', display: 'grid', placeItems: 'center', marginBottom: 12 }}>
                <item.icon size={20} />
              </div>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem' }}>{item.title}</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate)' }}>{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h3 style={{ margin: '0 0 6px' }}>Ready to Start Your Transformation?</h3>
            <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.92rem' }}>
              Meet our mentors Girish Pandey, Ritu Singh, and Sweta Gupta or explore our Free & Paid cohorts.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('/mentors')}>
              <Users size={16} /> Meet Mentors
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('/courses')}>
              Explore Courses
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PrivacyPolicyPage({ settings, onNavigate }) {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="section-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={14} /> Legal & Privacy
        </div>
        <h1 className="section-title" style={{ marginBottom: 12 }}>Privacy Policy</h1>
        <p style={{ color: 'var(--slate)', marginBottom: 24 }}>
          Effective Date: {new Date().getFullYear()} • {settings.brand_name || 'Fluent Personality'}
        </p>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <h3 style={{ margin: '0 0 8px' }}>1. Information We Collect</h3>
            <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.94rem' }}>
              We collect only the information needed to deliver your courses and support: your name, email address, phone number (when registering or submitting an inquiry), course enrollment records, and optional Practice Lab logs (speaking/writing exercises you choose to save).
            </p>
          </div>

          <div>
            <h3 style={{ margin: '0 0 8px' }}>2. Payments & Security</h3>
            <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.94rem' }}>
              Paid course transactions are processed securely through configured payment gateways (such as Razorpay or Stripe). We never store raw credit/debit card numbers or CVV details on our servers.
            </p>
          </div>

          <div>
            <h3 style={{ margin: '0 0 8px' }}>3. Microphone & Practice Lab Recordings</h3>
            <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.94rem' }}>
              Browser microphone access in the Practice Lab is activated only when you click “Start Speaking” and is used solely for your personal playback and fluency tracking.
            </p>
          </div>

          <div>
            <h3 style={{ margin: '0 0 8px' }}>4. Automated Enrollment Emails & Inquiries</h3>
            <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.94rem' }}>
              When you enroll in a course, we send an automated order confirmation and course access email. Phone numbers submitted via the Quick-Join or Contact form are used strictly by our admissions counselors to assist with your batch inquiry.
            </p>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem', color: 'var(--emerald)', fontWeight: 700 }}>
              <CheckCircle2 size={16} /> Questions? Contact support@fluentpersonality.in
            </span>
            <button type="button" className="btn btn-navy btn-sm" onClick={() => onNavigate('/contact')}>
              Contact Us
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
