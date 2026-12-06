import React from 'react';
import BrandLogo from './BrandLogo';
import SocialIcons from './SocialIcons';

export default function Footer({ copy = {}, settings, onNavigate }) {
  const highlights = Array.isArray(settings.hero_highlights) ? settings.hero_highlights : [];
  const offerItem = highlights.find((h) => h.visible !== false && h.type === 'offer');

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ background: '#fff', display: 'inline-block', padding: '8px 12px', borderRadius: 12, marginBottom: 14 }}>
              <BrandLogo logoUrl={settings.logo_url} brandName={settings.brand_name} height={42} />
            </div>
            <p style={{ margin: '0 0 8px', color: '#FCD34D', fontWeight: 700, fontSize: '0.92rem' }}>
              {copy.tagline || settings.tagline || 'Think Better, Speak Better, Become Better.'}
            </p>
            <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: '#94A3B8' }}>
              {copy.footerDesc || 'Practical Spoken English, Professional Writing, and Personality Development cohorts built for ambitious learners.'}
            </p>
            <SocialIcons socialLinks={settings.social_links} variant="dark" />
          </div>

          <div>
            <h4 style={{ color: '#fff', marginTop: 0, marginBottom: 12 }}>{copy.footerExplore || 'Explore Pages'}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
              <a href="/courses" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/courses'); }}>{copy.footerAllCourses || 'All Courses (Paid & Free)'}</a>
              <a href="/mentors" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/mentors'); }}>{copy.footerOurMentors || 'Our Mentors'}</a>
              <a href="/showcase" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/showcase'); }}>{copy.footerShowcase || 'Student Videos & Gallery'}</a>
              <a href="/reviews" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/reviews'); }}>{copy.footerReviews || 'Learner Reviews'}</a>
              <a href="/blog" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/blog'); }}>{copy.footerBlog || 'Fluency Blog'}</a>
              <a href="/contact" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/contact'); }}>{copy.footerContact || 'Contact & Direct Join'}</a>
            </div>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginTop: 0, marginBottom: 12 }}>{copy.footerTools || 'Interactive Tools'}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
              <a href="/practice" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/practice'); }}>{copy.footerPracticeLab || 'Speaking Practice Lab'}</a>
              <a href="/speaking-partner" style={{ color: '#FCD34D', fontWeight: 700, textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/speaking-partner'); }}>{copy.footerSpeakingPartner || 'AI English Speaking Partner'}</a>
              <a href="/speaking-material" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/speaking-material'); }}>{copy.footerSpeakingMaterial || 'English Speaking Material'}</a>
              <a href="/chat" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/chat'); }}>{copy.footerChat || 'English Live Chat Room'}</a>
              <a href="/quiz" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/quiz'); }}>{copy.footerQuiz || '2-Min Fluency Quiz'}</a>
              <a href="/my-learning" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/my-learning'); }}>{copy.footerPortal || 'My Learning Portal'}</a>
            </div>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginTop: 0, marginBottom: 12 }}>{copy.footerSupport || 'Company & Support'}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
              <a href="/complaint" style={{ color: '#FCD34D', fontWeight: 700, textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/complaint'); }}>{copy.footerComplaint || 'Raise Anonymous Complaint'}</a>
              <a href="/about" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/about'); }}>{copy.footerAbout || 'About Fluent Personality'}</a>
              <a href="/privacy-policy" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/privacy-policy'); }}>{copy.footerPrivacy || 'Privacy Policy'}</a>
              <a href="/cookie-policy" style={{ color: '#CBD5E1', textDecoration: 'none' }} onClick={(e) => { e.preventDefault(); onNavigate('/cookie-policy'); }}>{copy.footerCookie || 'Cookie Policy'}</a>
              <a
                href={`mailto:${settings.support_email || 'support@fluentpersonality.com'}`}
                style={{ color: '#CBD5E1', textDecoration: 'none', wordBreak: 'break-word' }}
              >
                {settings.support_email || 'support@fluentpersonality.com'}
              </a>
              {offerItem && (
                <span style={{ color: '#FCD34D', fontWeight: 700 }}>{offerItem.value}</span>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ alignSelf: 'flex-start', marginTop: 6 }}
                onClick={() => onNavigate('/admin')}
              >
                {copy.footerAdmin || 'Admin Panel'}
              </button>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 20, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: '0.82rem', color: '#94A3B8' }}>
          <span>© {new Date().getFullYear()} Fluent Personality. {copy.footerRights || 'All rights reserved.'}</span>
          <span>{copy.tagline || 'Think Better, Speak Better, Become Better.'}</span>
        </div>
      </div>
    </footer>
  );
}
