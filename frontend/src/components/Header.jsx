import React, { useState } from 'react';
import { ArrowRight, Megaphone, Menu, Moon, Shield, ShoppingCart, Sun, User, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import SocialIcons from './SocialIcons';

export default function Header({
  copy,
  lang,
  setLang,
  theme,
  onToggleTheme,
  cartCount,
  onOpenCart,
  user,
  onOpenAuth,
  currentRoute,
  onNavigate,
  settings
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { path: '/', label: copy.navHome },
    { path: '/courses', label: copy.navCourses },
    { path: '/practice', label: copy.navLab },
    { path: '/speaking-partner', label: copy.navSpeakingPartner || 'AI Partner' },
    { path: '/speaking-material', label: copy.navSpeakingMaterial || 'Speaking Material' },
    { path: '/chat', label: copy.navChat || 'Live Chat' },
    { path: '/quiz', label: copy.navQuiz },
    { path: '/mentors', label: copy.navMentors },
    { path: '/showcase', label: copy.navShowcase },
    { path: '/reviews', label: copy.navReviews || 'Reviews' },
    { path: '/blog', label: copy.navBlog },
    { path: '/contact', label: copy.navContact },
    { path: '/my-learning', label: copy.navPortal }
  ];

  const handleNav = (path) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a
            href="/"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
          >
            <BrandLogo logoUrl={settings.logo_url} brandName={settings.brand_name} height={52} />
          </a>

          <nav className="nav-links" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.path}
                type="button"
                className={`nav-link ${currentRoute === item.path ? 'active' : ''}`}
                onClick={() => handleNav(item.path)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark mode"
              style={{ padding: '7px 10px' }}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div className="lang-toggle" role="group" aria-label="Language toggle">
              <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>
                EN
              </button>
              <button type="button" className={lang === 'hi' ? 'active' : ''} onClick={() => setLang('hi')}>
                Hinglish
              </button>
            </div>

            <button
              type="button"
              className="btn btn-outline btn-sm cart-btn"
              onClick={onOpenCart}
              aria-label="Open shopping cart"
            >
              <ShoppingCart size={17} />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </button>

            {user ? (
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={() => handleNav(user.role === 'admin' ? '/admin' : '/my-learning')}
              >
                {user.role === 'admin' ? <Shield size={16} /> : <User size={16} />}
                <span>{user.name.split(' ')[0]}</span>
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                <User size={16} />
                <span>{copy.loginBtn || 'Login'}</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-outline btn-sm mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {settings.announcement_active && settings.announcement_text && (
        <div className="announcement-bar">
          <div className="container announcement-inner">
            <div className="announcement-content">
              <span className="badge badge-amber" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span className="live-dot-wrap" aria-hidden="true">
                  <span className="live-dot-ping" />
                  <span className="live-dot-core" />
                </span>
                <Megaphone size={12} /> {copy.updateBadge || 'Update'}
              </span>
              <span className="announcement-text">{settings.announcement_text}</span>
              {settings.announcement_cta_text && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                  onClick={() => handleNav(settings.announcement_cta_link || '/courses')}
                >
                  <span>{settings.announcement_cta_text}</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
            <SocialIcons socialLinks={settings.social_links} variant="dark" />
          </div>
        </div>
      )}

      {mobileOpen && (
        <div className="drawer-backdrop mobile-drawer-left" onClick={() => setMobileOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <BrandLogo logoUrl={settings.logo_url} brandName={settings.brand_name} height={38} />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMobileOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              {navItems.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  className={`btn ${currentRoute === item.path ? 'btn-navy' : 'btn-outline'}`}
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => handleNav(item.path)}
                >
                  {item.label}
                </button>
              ))}
              {user?.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => handleNav('/admin')}
                >
                  Admin Studio
                </button>
              )}
            </div>

            <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>UI Language</span>
                <div className="lang-toggle">
                  <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>
                    EN
                  </button>
                  <button type="button" className={lang === 'hi' ? 'active' : ''} onClick={() => setLang('hi')}>
                    Hinglish
                  </button>
                </div>
              </div>
              <SocialIcons socialLinks={settings.social_links} variant="light" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
