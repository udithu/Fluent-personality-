import React, { useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Cookie, Mic, ShieldCheck, Users } from 'lucide-react';
import { api } from '../api';

function renderInlineFormatting(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, idx) => {
    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return <strong key={idx} style={{ color: 'var(--navy)' }}>{boldMatch[1]}</strong>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target={/^https?:/i.test(linkMatch[2]) ? '_blank' : undefined}
          rel={/^https?:/i.test(linkMatch[2]) ? 'noopener noreferrer' : undefined}
          style={{ color: 'var(--amber-hover)', fontWeight: 700 }}
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function RichPageContent({ content = '' }) {
  const lines = String(content || '').split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = (keyPrefix) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`${keyPrefix}-ul`} style={{ margin: '0 0 12px', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, color: 'var(--slate)', fontSize: '0.95rem' }}>
          {listItems.map((li, i) => (
            <li key={i}>{renderInlineFormatting(li)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(`h3-${idx}`);
      blocks.push(
        <h4 key={`h3-${idx}`} style={{ margin: '14px 0 6px', fontSize: '1.08rem', color: 'var(--navy)' }}>
          {renderInlineFormatting(line.slice(4))}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      flushList(`h2-${idx}`);
      blocks.push(
        <h3 key={`h2-${idx}`} style={{ margin: '16px 0 8px', fontSize: '1.22rem', color: 'var(--navy)' }}>
          {renderInlineFormatting(line.slice(3))}
        </h3>
      );
    } else if (line.startsWith('• ') || line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2).trim());
    } else {
      flushList(`p-${idx}`);
      blocks.push(
        <p key={`p-${idx}`} style={{ margin: '0 0 10px', color: 'var(--slate)', fontSize: '0.95rem', lineHeight: 1.7 }}>
          {renderInlineFormatting(line)}
        </p>
      );
    }
  });
  flushList('end');

  return <div style={{ display: 'flex', flexDirection: 'column' }}>{blocks}</div>;
}

function useCmsPage(slug, fallback) {
  const [page, setPage] = useState(fallback);

  useEffect(() => {
    let active = true;
    api
      .getPage(slug)
      .then((res) => {
        if (active && res?.page) {
          setPage(res.page);
        }
      })
      .catch(() => {
        // fallback stays
      });
    return () => {
      active = false;
    };
  }, [slug]);

  return page;
}

export function AboutPage({ settings, onNavigate }) {
  const supportEmail = settings.support_email || 'support@fluentpersonality.com';
  const page = useCmsPage('about', {
    title: `${settings.brand_name || 'Fluent Personality'} — ${settings.tagline || 'Think Better, Speak Better, Become Better.'}`,
    subtitle:
      'Fluent Personality is an EdTech and communication coaching academy dedicated to helping students, job seekers, and working professionals overcome hesitation, master spoken & written English, and project confident leadership presence.',
    content: ''
  });

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 960 }}>
        <div className="section-eyebrow">About Us</div>
        <h1 className="section-title" style={{ marginBottom: 14 }}>{page.title}</h1>
        {page.subtitle && (
          <p style={{ color: 'var(--slate)', fontSize: '1.05rem', marginBottom: 28 }}>{page.subtitle}</p>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: 20, marginBottom: 28 }}>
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
              <div style={{ width: 42, height: 42, borderRadius: 10, background: '#0B2545', color: 'var(--amber)', display: 'grid', placeItems: 'center', marginBottom: 12 }}>
                <item.icon size={20} />
              </div>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.2rem' }}>{item.title}</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate)' }}>{item.desc}</p>
            </div>
          ))}
        </div>

        {page.content && (
          <div className="card" style={{ marginBottom: 24 }}>
            <RichPageContent content={page.content} />
          </div>
        )}

        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h3 style={{ margin: '0 0 6px' }}>Ready to Start Your Transformation?</h3>
            <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.92rem' }}>
              Meet our mentors Girish Pandey, Ritu Singh, and Sweta Gupta or reach us at <strong>{supportEmail}</strong>.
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
  const supportEmail = settings.support_email || 'support@fluentpersonality.com';
  const page = useCmsPage('privacy-policy', {
    title: 'Privacy Policy',
    subtitle: 'How Fluent Personality protects your account, learning logs, and payment information.',
    content: `## 1. Information We Collect\nWe collect only the information needed to deliver your courses and support: your name, email address, phone number, course enrollment records, and optional Practice Lab logs.\n\n## 2. Payments & Security\nPaid course transactions are processed securely through configured payment gateways (such as Razorpay or Stripe). We never store raw card numbers or CVV details.\n\n## 3. Microphone & Practice Lab Recordings\nBrowser microphone access is activated only when you click record and is used solely for your session.\n\n## 4. Automated Enrollment Emails & Inquiries\nWhen you enroll in a course, we send an automated confirmation email.`
  });

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="section-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={14} /> Legal & Privacy
        </div>
        <h1 className="section-title" style={{ marginBottom: 10 }}>{page.title}</h1>
        {page.subtitle && <p style={{ color: 'var(--slate)', marginBottom: 8 }}>{page.subtitle}</p>}
        <p style={{ color: 'var(--slate)', fontSize: '0.86rem', marginBottom: 24 }}>
          Last Updated: {page.last_updated_at ? new Date(page.last_updated_at).toLocaleDateString('en-IN') : new Date().getFullYear()} • {settings.brand_name || 'Fluent Personality'}
        </p>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <RichPageContent content={page.content} />

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <a href={`mailto:${supportEmail}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem', color: 'var(--emerald)', fontWeight: 700, textDecoration: 'none' }}>
              <CheckCircle2 size={16} /> Questions? Contact {supportEmail}
            </a>
            <button type="button" className="btn btn-navy btn-sm" onClick={() => onNavigate('/contact')}>
              Contact Us
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CookiePolicyPage({ settings, onNavigate }) {
  const supportEmail = settings.support_email || 'support@fluentpersonality.com';
  const page = useCmsPage('cookie-policy', {
    title: 'Cookie Policy',
    subtitle: 'Details on essential cookies and local browser storage used on Fluent Personality.',
    content: `## 1. Essential Storage We Use\n• **Authentication Session (fp_token):** Keeps you securely logged in.\n• **Learning Cart (fp_cart):** Preserves courses in your cart before checkout.\n• **English Room Guest ID (fp_ghostchat_guest_id):** Keeps your Guest ID active until you leave.\n\n## 2. Functional & Preference Storage\n• **Theme Preference (fp_theme):** Remembers your Light or Dark Mode choice.`
  });

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="section-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Cookie size={14} /> Cookies & Storage
        </div>
        <h1 className="section-title" style={{ marginBottom: 10 }}>{page.title}</h1>
        {page.subtitle && <p style={{ color: 'var(--slate)', marginBottom: 8 }}>{page.subtitle}</p>}
        <p style={{ color: 'var(--slate)', fontSize: '0.86rem', marginBottom: 24 }}>
          Last Updated: {page.last_updated_at ? new Date(page.last_updated_at).toLocaleDateString('en-IN') : new Date().getFullYear()} • {settings.brand_name || 'Fluent Personality'}
        </p>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <RichPageContent content={page.content} />

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <a href={`mailto:${supportEmail}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem', color: 'var(--emerald)', fontWeight: 700, textDecoration: 'none' }}>
              <CheckCircle2 size={16} /> Questions? Contact {supportEmail}
            </a>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('/privacy-policy')}>
                Privacy Policy
              </button>
              <button type="button" className="btn btn-navy btn-sm" onClick={() => onNavigate('/contact')}>
                Contact Us
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
