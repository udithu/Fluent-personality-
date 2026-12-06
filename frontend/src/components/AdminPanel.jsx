import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookMarked,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileText,
  GraduationCap,
  HelpCircle,
  Image,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  Megaphone,
  MessageCircle,
  Mic,
  PhoneCall,
  Plus,
  Save,
  Search,
  Shield,
  Star,
  Tag,
  Trash2,
  Trophy,
  Upload,
  Users,
  Video
} from 'lucide-react';
import { api } from '../api';
import AdminExtraTabs from './AdminExtraTabs';
import AdminChallengesTab from './AdminChallengesTab';
import AdminReviewsTab from './AdminReviewsTab';
import AdminSpeakingPartnerTab from './AdminSpeakingPartnerTab';
import AdminNewFeatureTabs, { InquiryForwardSettingsBox } from './AdminNewFeatureTabs';
import { compressImageFileToDataUrl } from '../utils/compressImage';

function readFileAsDataUrl(file, cb) {
  if (!file) return;
  compressImageFileToDataUrl(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.8 })
    .then((dataUrl) => {
      if (dataUrl) cb(dataUrl);
    })
    .catch(() => {});
}

export default function AdminPanel({
  user,
  courses,
  categories = [],
  mentors,
  videos,
  gallery,
  vocabulary = [],
  settings,
  onRefreshAll,
  onLoginSuccess,
  onLogout,
  onBackHome
}) {
  const [tab, setTab] = useState(() => sessionStorage.getItem('fp_admin_tab') || 'purchases');
  useEffect(() => {
    try {
      sessionStorage.setItem('fp_admin_tab', tab);
    } catch {}
  }, [tab]);
  const [statusMsg, setStatusMsg] = useState('');

  // Admin Auth / Forgot & Reset Password state
  const [authMode, setAuthMode] = useState('login');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Settings, Announcement, Auto-Popup, Hero Highlights & Socials
  const [logoUrl, setLogoUrl] = useState(settings.logo_url || '/logo.jpg');
  const [tagline, setTagline] = useState(settings.tagline || '');
  const [supportEmail, setSupportEmail] = useState(settings.support_email || 'support@fluentpersonality.com');
  const [trainedCount, setTrainedCount] = useState(settings.trained_students_count || 18500);
  const [bannerActive, setBannerActive] = useState(Boolean(settings.announcement_active));
  const [bannerText, setBannerText] = useState(settings.announcement_text || '');
  const [bannerCtaText, setBannerCtaText] = useState(settings.announcement_cta_text || 'Explore Courses');
  const [bannerCtaLink, setBannerCtaLink] = useState(settings.announcement_cta_link || '/courses');
  const [popupEnabled, setPopupEnabled] = useState(Boolean(settings.popup_enabled));
  const [popupImage, setPopupImage] = useState(settings.popup_image || '');
  const [popupTitle, setPopupTitle] = useState(settings.popup_title || '');
  const [popupCaption, setPopupCaption] = useState(settings.popup_caption || '');
  const [popupDuration, setPopupDuration] = useState(settings.popup_duration_seconds || 5);
  const [popupLink, setPopupLink] = useState(settings.popup_link || '/courses');
  const [certSigText, setCertSigText] = useState(settings.certificate_signature_text || 'Girish Pandey');
  const [certSigImage, setCertSigImage] = useState(settings.certificate_signature_image || '');
  const [certSignatoryTitle, setCertSignatoryTitle] = useState(settings.certificate_signatory_title || 'Founder & Public Speaking Coach');
  const [gaMeasurementId, setGaMeasurementId] = useState(settings.ga_measurement_id || '');
  const [whatsappFloatEnabled, setWhatsappFloatEnabled] = useState(settings.whatsapp_float_enabled !== false);
  const [whatsappFloatNumber, setWhatsappFloatNumber] = useState(settings.whatsapp_float_number || '');
  const [whatsappFloatLabel, setWhatsappFloatLabel] = useState(settings.whatsapp_float_label || '');
  const [whatsappFloatMessage, setWhatsappFloatMessage] = useState(settings.whatsapp_float_message || '');
  const [heroHighlights, setHeroHighlights] = useState(settings.hero_highlights || []);
  const [socialLinks, setSocialLinks] = useState(settings.social_links || []);

  // Email Settings & Logs
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [emailLogs, setEmailLogs] = useState([]);

  // Lists
  const [coupons, setCoupons] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [adminBlogs, setAdminBlogs] = useState([]);

  // Purchases Search & Filter
  const [purchaseSearch, setPurchaseSearch] = useState('');
  const [purchaseCourseFilter, setPurchaseCourseFilter] = useState('All');
  const [purchaseTypeFilter, setPurchaseTypeFilter] = useState('all');

  // Course Create/Edit state
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState('Spoken English');
  const [courseLevel, setCourseLevel] = useState('All Levels');
  const [courseDuration, setCourseDuration] = useState('6 Weeks');
  const [courseIsFree, setCourseIsFree] = useState(false);
  const [courseIsComingSoon, setCourseIsComingSoon] = useState(false);
  const [coursePrice, setCoursePrice] = useState(2999);
  const [courseLink, setCourseLink] = useState('');
  const [courseLinkLabel, setCourseLinkLabel] = useState('Open Course / Join Class');
  const [courseLinks, setCourseLinks] = useState([]);
  const [courseImages, setCourseImages] = useState([]);
  const [courseVideos, setCourseVideos] = useState([]);
  const [courseDesc, setCourseDesc] = useState('');

  // Payment Gateway Settings
  const [pgProvider, setPgProvider] = useState('razorpay');
  const [pgCustomLabel, setPgCustomLabel] = useState('');
  const [pgEndpointUrl, setPgEndpointUrl] = useState('');
  const [pgEnabled, setPgEnabled] = useState(true);
  const [pgSandbox, setPgSandbox] = useState(true);
  const [pgKeyId, setPgKeyId] = useState('');
  const [pgSecretKey, setPgSecretKey] = useState('');
  const [pgWebhookSecret, setPgWebhookSecret] = useState('');

  // Coupons
  const [couponCode, setCouponCode] = useState('');
  const [discountPct, setDiscountPct] = useState(15);

  // Mentors (Add + Edit)
  const [mentorEdits, setMentorEdits] = useState({});
  const [newMentorName, setNewMentorName] = useState('');
  const [newMentorRole, setNewMentorRole] = useState('');
  const [newMentorExp, setNewMentorExp] = useState(5);
  const [newMentorSig, setNewMentorSig] = useState('');
  const [newMentorPhoto, setNewMentorPhoto] = useState('/mentors/girish.jpg');
  const [newMentorBio, setNewMentorBio] = useState('');

  // Videos (Add + Edit)
  const [editingVideoId, setEditingVideoId] = useState(null);
  const [vidStudent, setVidStudent] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidCourse, setVidCourse] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidCaption, setVidCaption] = useState('');

  // Gallery (Add + Edit + Delete)
  const [editingGalleryId, setEditingGalleryId] = useState(null);
  const [galTitle, setGalTitle] = useState('');
  const [galTag, setGalTag] = useState('Live Workshop');
  const [galCaption, setGalCaption] = useState('');
  const [galUrl, setGalUrl] = useState('');

  // Vocabulary (Add + Edit + Categories + Excel/CSV Bulk Upload)
  const [vocabCategories, setVocabCategories] = useState([]);
  const [editingVocabCatId, setEditingVocabCatId] = useState(null);
  const [vocabCatInput, setVocabCatInput] = useState('');
  const [editingVocabId, setEditingVocabId] = useState(null);
  const [vocCardType, setVocCardType] = useState('vocabulary');
  const [vocBulkUploading, setVocBulkUploading] = useState(false);
  const [selectedVocabIds, setSelectedVocabIds] = useState([]);
  const [vocAdminSearch, setVocAdminSearch] = useState('');
  const [vocBulkCategory, setVocBulkCategory] = useState('Word Power Made Easy');
  const [vocWord, setVocWord] = useState('');
  const [vocCategory, setVocCategory] = useState('General');
  const [vocPos, setVocPos] = useState('Adjective');
  const [vocPhonetic, setVocPhonetic] = useState('');
  const [vocMeaning, setVocMeaning] = useState('');
  const [vocMeaningHi, setVocMeaningHi] = useState('');
  const [vocExample, setVocExample] = useState('');
  const [vocExampleHi, setVocExampleHi] = useState('');

  // Blog (Add + Edit) & Blog Categories
  const [blogCategories, setBlogCategories] = useState([]);
  const [editingBlogCatId, setEditingBlogCatId] = useState(null);
  const [blogCatInput, setBlogCatInput] = useState('');
  const [editingBlogId, setEditingBlogId] = useState(null);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogTitleHi, setBlogTitleHi] = useState('');
  const [blogCategory, setBlogCategory] = useState('Spoken English');
  const [blogTags, setBlogTags] = useState('');
  const [blogAuthor, setBlogAuthor] = useState('Girish Pandey');
  const [blogReadTime, setBlogReadTime] = useState('4 min read');
  const [blogCover, setBlogCover] = useState('');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogExcerptHi, setBlogExcerptHi] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogContentHi, setBlogContentHi] = useState('');
  const [blogPublished, setBlogPublished] = useState(true);

  useEffect(() => {
    setLogoUrl(settings.logo_url || '/logo.jpg');
    setTagline(settings.tagline || '');
    setSupportEmail(settings.support_email || 'support@fluentpersonality.com');
    setTrainedCount(settings.trained_students_count || 18500);
    setBannerActive(Boolean(settings.announcement_active));
    setBannerText(settings.announcement_text || '');
    setBannerCtaText(settings.announcement_cta_text || 'Explore Courses');
    setBannerCtaLink(settings.announcement_cta_link || '/courses');
    setPopupEnabled(Boolean(settings.popup_enabled));
    setPopupImage(settings.popup_image || '');
    setPopupTitle(settings.popup_title || '');
    setPopupCaption(settings.popup_caption || '');
    setPopupDuration(settings.popup_duration_seconds || 5);
    setPopupLink(settings.popup_link || '/courses');
    setCertSigText(settings.certificate_signature_text || 'Girish Pandey');
    setCertSigImage(settings.certificate_signature_image || '');
    setCertSignatoryTitle(settings.certificate_signatory_title || 'Founder & Public Speaking Coach');
    setGaMeasurementId(settings.ga_measurement_id || '');
    setWhatsappFloatEnabled(settings.whatsapp_float_enabled !== false);
    setWhatsappFloatNumber(settings.whatsapp_float_number || '');
    setWhatsappFloatLabel(settings.whatsapp_float_label || '');
    setWhatsappFloatMessage(settings.whatsapp_float_message || '');
    setHeroHighlights(settings.hero_highlights || []);
    setSocialLinks(settings.social_links || []);
  }, [settings]);

  useEffect(() => {
    const map = {};
    for (const m of mentors) {
      map[m.id] = { ...m };
    }
    setMentorEdits(map);
  }, [mentors]);

  const loadAdminLists = () => {
    if (user?.role !== 'admin') return;
    api.getCoupons().then((r) => setCoupons(r.coupons || [])).catch(() => {});
    api.getAllOrders().then((r) => setOrders(r.orders || [])).catch(() => {});
    api.getInquiries().then((r) => setInquiries(r.inquiries || [])).catch(() => {});
    api.getBlogs(true).then((r) => setAdminBlogs(r.blogs || [])).catch(() => {});
    api.getBlogCategories().then((r) => setBlogCategories(r.categories || [])).catch(() => {});
    api.getVocabCategories().then((r) => setVocabCategories(r.categories || [])).catch(() => {});
    api.getPaymentSettings().then((r) => {
      const p = r.paymentSettings;
      if (!p) return;
      setPgProvider(p.provider || 'razorpay');
      setPgCustomLabel(p.custom_label || '');
      setPgEndpointUrl(p.endpoint_url || '');
      setPgEnabled(Boolean(p.enabled));
      setPgSandbox(Boolean(p.sandbox_mode));
      setPgKeyId(p.key_id || '');
      setPgSecretKey(p.secret_key || '');
      setPgWebhookSecret(p.webhook_secret || '');
    }).catch(() => {});
    api.getEmailSettings().then((r) => {
      const em = r.emailSettings;
      if (em) {
        setEmailEnabled(Boolean(em.email_enabled));
        setSmtpHost(em.smtp_host || '');
        setSmtpPort(em.smtp_port || '587');
        setSmtpUser(em.smtp_user || '');
        setSmtpPass(em.smtp_pass || '');
        setSmtpFrom(em.smtp_from || '');
      }
      setEmailLogs(r.logs || []);
    }).catch(() => {});
  };

  useEffect(() => {
    loadAdminLists();
  }, [user]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const isFree = Number(o.total_inr) === 0 || o.payment_method === 'free_enrollment';
      if (purchaseTypeFilter === 'free' && !isFree) return false;
      if (purchaseTypeFilter === 'paid' && isFree) return false;
      if (purchaseCourseFilter !== 'All') {
        const hasCourse = (o.items || []).some((i) => i.title === purchaseCourseFilter);
        if (!hasCourse) return false;
      }
      if (purchaseSearch.trim()) {
        const q = purchaseSearch.trim().toLowerCase();
        const itemTitles = (o.items || []).map((i) => i.title).join(' ').toLowerCase();
        const match =
          (o.order_number || '').toLowerCase().includes(q) ||
          (o.student_name || '').toLowerCase().includes(q) ||
          (o.student_email || '').toLowerCase().includes(q) ||
          (o.student_phone || '').toLowerCase().includes(q) ||
          itemTitles.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [orders, purchaseSearch, purchaseCourseFilter, purchaseTypeFilter]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);
    try {
      const res = await api.login({ email: adminEmail, password: adminPassword });
      if (res.user?.role !== 'admin') {
        setAuthError('This account does not have Admin privileges.');
        return;
      }
      localStorage.setItem('fp_token', res.token);
      setAdminPassword('');
      if (onLoginSuccess) onLoginSuccess(res.user);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setDevOtpHint('');
    setAuthLoading(true);
    try {
      const res = await api.forgotPassword(adminEmail);
      setAuthSuccess(res.message);
      if (res.devOtp) setDevOtpHint(res.devOtp);
      setAuthMode('reset');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (newPassword.length < 6) {
      setAuthError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthError('New password and confirmation do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await api.resetPassword({
        email: adminEmail,
        otp: resetOtp,
        newPassword
      });
      setAuthSuccess(res.message);
      setResetOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setDevOtpHint('');
      setAuthMode('login');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <section className="section">
        <div className="container">
          <div className="card animate-fade-up" style={{ maxWidth: 480, margin: '0 auto', padding: 32 }}>
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: '#0B2545',
                  color: 'var(--amber)',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 12px'
                }}
              >
                <Shield size={26} />
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.55rem' }}>
                {authMode === 'login'
                  ? 'Admin Panel Login'
                  : authMode === 'forgot'
                  ? 'Forgot Admin Password'
                  : 'Reset Admin Password'}
              </h2>
              <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.9rem' }}>
                {authMode === 'login'
                  ? 'Sign in with your administrator email and password.'
                  : authMode === 'forgot'
                  ? 'Enter your admin email to receive a 6-digit password reset OTP.'
                  : 'Enter the 6-digit OTP and choose your new admin password.'}
              </p>
            </div>

            {user && user.role !== 'admin' && (
              <div style={{ background: '#FFE4E6', color: '#9F1239', padding: 10, borderRadius: 10, fontSize: '0.84rem', marginBottom: 14 }}>
                Currently signed in as Student ({user.email}). Please log in with an Admin account below.
              </div>
            )}

            {authSuccess && (
              <div style={{ background: '#ECFDF5', color: '#065F46', padding: 10, borderRadius: 10, fontSize: '0.84rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} /> {authSuccess}
              </div>
            )}

            {devOtpHint && (
              <div style={{ background: '#FEF3C7', color: '#92400E', padding: 10, borderRadius: 10, fontSize: '0.84rem', marginBottom: 14 }}>
                <strong>Sandbox OTP:</strong> <code>{devOtpHint}</code> (enter this below)
              </div>
            )}

            {authMode === 'login' && (
              <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="label">Admin Email</label>
                  <input
                    className="input"
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="Enter admin email"
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label className="label" style={{ marginBottom: 0 }}>Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('forgot');
                        setAuthError('');
                        setAuthSuccess('');
                      }}
                      style={{ background: 'none', border: 'none', color: 'var(--amber-hover)', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', padding: 0 }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <input
                    className="input"
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter admin password"
                  />
                </div>

                {authError && <div style={{ color: 'var(--rose)', fontSize: '0.86rem', fontWeight: 600 }}>{authError}</div>}

                <button type="submit" className="btn btn-primary" disabled={authLoading}>
                  <LogIn size={16} /> {authLoading ? 'Signing in...' : 'Sign In to Admin Panel'}
                </button>
              </form>
            )}

            {authMode === 'forgot' && (
              <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="label">Admin Email Address</label>
                  <input
                    className="input"
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="Enter admin email"
                  />
                </div>
                {authError && <div style={{ color: 'var(--rose)', fontSize: '0.86rem', fontWeight: 600 }}>{authError}</div>}
                <button type="submit" className="btn btn-primary" disabled={authLoading}>
                  <KeyRound size={16} /> {authLoading ? 'Sending OTP...' : 'Request Reset OTP'}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAuthMode('login'); setAuthError(''); }}>
                  <ArrowLeft size={14} /> Back to Admin Login
                </button>
              </form>
            )}

            {authMode === 'reset' && (
              <form onSubmit={handleResetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="label">6-Digit OTP</label>
                  <input className="input" required value={resetOtp} onChange={(e) => setResetOtp(e.target.value)} placeholder="Enter 6-digit OTP" />
                </div>
                <div>
                  <label className="label">New Password</label>
                  <input className="input" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimum 6 characters" />
                </div>
                <div>
                  <label className="label">Confirm New Password</label>
                  <input className="input" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" />
                </div>
                {authError && <div style={{ color: 'var(--rose)', fontSize: '0.86rem', fontWeight: 600 }}>{authError}</div>}
                <button type="submit" className="btn btn-primary" disabled={authLoading}>
                  {authLoading ? 'Updating Password...' : 'Reset Admin Password'}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAuthMode('login'); setAuthError(''); }}>
                  <ArrowLeft size={14} /> Back to Admin Login
                </button>
              </form>
            )}

            <div style={{ marginTop: 18, textAlign: 'center' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onBackHome}>
                Return to Website
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const notify = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.updateSettings({
        logo_url: logoUrl,
        tagline,
        support_email: supportEmail,
        trained_students_count: Number(trainedCount),
        announcement_active: bannerActive,
        announcement_text: bannerText,
        announcement_cta_text: bannerCtaText,
        announcement_cta_link: bannerCtaLink,
        popup_enabled: popupEnabled,
        popup_image: popupImage,
        popup_title: popupTitle,
        popup_caption: popupCaption,
        popup_duration_seconds: Number(popupDuration),
        popup_link: popupLink,
        certificate_signature_text: certSigText,
        certificate_signature_image: certSigImage,
        certificate_signatory_title: certSignatoryTitle,
        ga_measurement_id: gaMeasurementId.trim(),
        whatsapp_float_enabled: whatsappFloatEnabled,
        whatsapp_float_number: whatsappFloatNumber.trim(),
        whatsapp_float_label: whatsappFloatLabel.trim(),
        whatsapp_float_message: whatsappFloatMessage.trim(),
        hero_highlights: heroHighlights,
        social_links: socialLinks
      });
      notify('Settings, Announcement Banner, Popup, Hero Highlights & Social Links saved!');
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCourseTitle('');
    setCourseCategory((categories[0]?.name) || 'Spoken English');
    setCourseLevel('All Levels');
    setCourseDuration('6 Weeks');
    setCourseIsFree(false);
    setCourseIsComingSoon(false);
    setCoursePrice(2999);
    setCourseLink('');
    setCourseLinkLabel('Open Course / Join Class');
    setCourseLinks([]);
    setCourseImages([]);
    setCourseVideos([]);
    setCourseDesc('');
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: courseTitle,
        category: courseCategory,
        level: courseLevel,
        duration: courseDuration,
        is_free: courseIsFree,
        is_coming_soon: courseIsComingSoon,
        price_inr: courseIsFree ? 0 : Number(coursePrice),
        original_price_inr: courseIsFree ? 999 : Math.round(Number(coursePrice) * 1.4),
        course_link: courseLink,
        course_link_label: courseLinkLabel,
        course_links: courseLinks,
        course_images: courseImages,
        course_videos: courseVideos,
        short_desc: courseDesc
      };
      if (editingCourseId) {
        const res = await api.updateCourse(editingCourseId, payload);
        const saved = res?.course;
        notify(
          saved?.is_coming_soon
            ? 'Course updated (Coming Soon active)!'
            : 'Course updated successfully!'
        );
      } else {
        const res = await api.createCourse({
          ...payload,
          highlights: ['Live weekly practice', 'Downloadable templates', 'Certificate included'],
          syllabus: [
            {
              moduleId: 'm-1',
              title: 'Module 1: Core Foundations',
              lessons: [{ id: 'l-1', title: 'Introduction & Fluency Blueprint', duration: '25 min' }]
            }
          ]
        });
        const saved = res?.course;
        notify(saved?.is_coming_soon ? 'New Coming Soon course created!' : 'New course created!');
      }
      resetCourseForm();
      await onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleAddMentor = async (e) => {
    e.preventDefault();
    try {
      await api.addMentor({
        name: newMentorName,
        role: newMentorRole,
        experience_years: Number(newMentorExp),
        signature_text: newMentorSig || newMentorName,
        photo_url: newMentorPhoto,
        bio: newMentorBio
      });
      setNewMentorName('');
      setNewMentorRole('');
      setNewMentorExp(5);
      setNewMentorSig('');
      setNewMentorBio('');
      notify('New mentor added!');
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveMentor = async (id) => {
    try {
      await api.updateMentor(id, mentorEdits[id]);
      notify('Mentor profile updated!');
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteMentor = async (id) => {
    if (!window.confirm('Delete this mentor profile?')) return;
    try {
      await api.deleteMentor(id);
      notify('Mentor removed.');
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const resetVideoForm = () => {
    setEditingVideoId(null);
    setVidStudent('');
    setVidTitle('');
    setVidCourse('');
    setVidUrl('');
    setVidCaption('');
  };

  const handleSaveVideo = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        student_name: vidStudent,
        title: vidTitle,
        course_name: vidCourse,
        video_url: vidUrl,
        caption: vidCaption
      };
      if (editingVideoId) {
        await api.updateStudentVideo(editingVideoId, payload);
        notify('Student video updated!');
      } else {
        await api.addStudentVideo(payload);
        notify('Student video added!');
      }
      resetVideoForm();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setGalTitle('');
    setGalTag('Live Workshop');
    setGalCaption('');
    setGalUrl('');
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: galTitle,
        tag: galTag,
        caption: galCaption,
        image_url: galUrl
      };
      if (editingGalleryId) {
        await api.updateGalleryPhoto(editingGalleryId, payload);
        notify('Gallery photo updated!');
      } else {
        await api.addGalleryPhoto(payload);
        notify('Gallery photo added!');
      }
      resetGalleryForm();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const resetVocabForm = (targetType = vocCardType) => {
    setEditingVocabId(null);
    setVocWord('');
    setVocCategory(vocabCategories[0]?.name || 'General');
    setVocPos(targetType === 'idiom' ? 'Idiom' : targetType === 'phrase' ? 'Phrase' : 'Adjective');
    setVocPhonetic('');
    setVocMeaning('');
    setVocMeaningHi('');
    setVocExample('');
    setVocExampleHi('');
  };

  const handleSaveVocabCategory = async (e) => {
    e.preventDefault();
    const clean = vocabCatInput.trim();
    if (!clean) return;
    try {
      if (editingVocabCatId) {
        await api.updateVocabCategory(editingVocabCatId, clean);
        notify('Vocabulary category updated.');
      } else {
        await api.addVocabCategory(clean);
        notify('Vocabulary category added.');
      }
      setEditingVocabCatId(null);
      setVocabCatInput('');
      const r = await api.getVocabCategories();
      setVocabCategories(r.categories || []);
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteVocabCategory = async (cat) => {
    if (!window.confirm(`Delete vocabulary category "${cat.name}"? Words in it will move to General.`)) return;
    try {
      await api.deleteVocabCategory(cat.id);
      notify(`Deleted category "${cat.name}".`);
      const r = await api.getVocabCategories();
      setVocabCategories(r.categories || []);
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveVocab = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        word: vocWord,
        category: vocCategory || 'General',
        pos: vocPos || (vocCardType === 'idiom' ? 'Idiom' : vocCardType === 'phrase' ? 'Phrase' : 'General'),
        phonetic: vocPhonetic,
        meaning: vocMeaning,
        meaning_hi: vocMeaningHi,
        example: vocExample,
        example_hi: vocExampleHi,
        card_type: vocCardType
      };
      const label = vocCardType === 'idiom' ? 'Idiom' : vocCardType === 'phrase' ? 'Phrase' : 'Vocabulary';
      if (editingVocabId) {
        await api.updateVocabulary(editingVocabId, payload);
        notify(`${label} card updated!`);
      } else {
        await api.addVocabulary(payload);
        notify(`${label} card added!`);
      }
      resetVocabForm(vocCardType);
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveBlogCategory = async (e) => {
    e.preventDefault();
    const clean = blogCatInput.trim();
    if (!clean) return;
    try {
      if (editingBlogCatId) {
        await api.updateBlogCategory(editingBlogCatId, { name: clean });
        notify('Blog category updated.');
      } else {
        await api.addBlogCategory({ name: clean });
        notify('Blog category added.');
      }
      setEditingBlogCatId(null);
      setBlogCatInput('');
      const [cRes, bRes] = await Promise.all([api.getBlogCategories(), api.getBlogs(true)]);
      setBlogCategories(cRes.categories || []);
      setAdminBlogs(bRes.blogs || []);
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteBlogCategory = async (cat) => {
    if (!window.confirm(`Delete blog category "${cat.name}"? Articles in this category will move to "General".`)) return;
    try {
      await api.deleteBlogCategory(cat.id);
      notify(`Blog category "${cat.name}" deleted.`);
      if (editingBlogCatId === cat.id) {
        setEditingBlogCatId(null);
        setBlogCatInput('');
      }
      const [cRes, bRes] = await Promise.all([api.getBlogCategories(), api.getBlogs(true)]);
      setBlogCategories(cRes.categories || []);
      setAdminBlogs(bRes.blogs || []);
      if (onRefreshAll) onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const resetBlogForm = () => {
    setEditingBlogId(null);
    setBlogTitle('');
    setBlogCategory('Spoken English');
    setBlogTags('');
    setBlogAuthor('Girish Pandey');
    setBlogReadTime('4 min read');
    setBlogCover('');
    setBlogTitleHi('');
    setBlogExcerpt('');
    setBlogExcerptHi('');
    setBlogContent('');
    setBlogContentHi('');
    setBlogPublished(true);
  };

  const handleSaveBlog = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: blogTitle,
        title_hi: blogTitleHi,
        category: blogCategory,
        tags: blogTags,
        author: blogAuthor,
        read_time: blogReadTime,
        cover_image: blogCover,
        excerpt: blogExcerpt,
        excerpt_hi: blogExcerptHi,
        content: blogContent,
        content_hi: blogContentHi,
        is_published: blogPublished
      };
      if (editingBlogId) {
        await api.updateBlog(editingBlogId, payload);
        notify('Blog post updated!');
      } else {
        await api.createBlog(payload);
        notify('Blog post published!');
      }
      resetBlogForm();
      loadAdminLists();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
          <div>
            <div className="section-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Shield size={14} /> Admin Control Studio
            </div>
            <h2 className="section-title">Manage Fluent Personality</h2>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={onBackHome}>
              Back to Website
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#FFE4E6', color: '#9F1239', borderColor: '#FECDD3' }}
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
                setAuthSuccess('You have been logged out safely.');
                if (onLogout) onLogout();
              }}
            >
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="card" style={{ marginBottom: 18, background: '#ECFDF5', borderColor: 'var(--emerald)', color: '#065F46', padding: 14, fontWeight: 700 }}>
            {statusMsg}
          </div>
        )}

        <div className="tabs-bar">
          <button type="button" className={`tab-btn ${tab === 'purchases' ? 'active' : ''}`} onClick={() => setTab('purchases')}>
            <GraduationCap size={15} /> Purchases ({orders.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
            <Megaphone size={15} /> Banner, Splash & Socials
          </button>
          <button type="button" className={`tab-btn ${tab === 'courses' ? 'active' : ''}`} onClick={() => setTab('courses')}>
            <BookOpen size={15} /> Courses & Coupons
          </button>
          <button type="button" className={`tab-btn ${tab === 'payment' ? 'active' : ''}`} onClick={() => setTab('payment')}>
            <CreditCard size={15} /> Payment Gateway
          </button>
          <button type="button" className={`tab-btn ${tab === 'email' ? 'active' : ''}`} onClick={() => setTab('email')}>
            <Mail size={15} /> Email Settings
          </button>
          <button type="button" className={`tab-btn ${tab === 'mentors' ? 'active' : ''}`} onClick={() => setTab('mentors')}>
            <Users size={15} /> Mentors
          </button>
          <button type="button" className={`tab-btn ${tab === 'showcase' ? 'active' : ''}`} onClick={() => setTab('showcase')}>
            <Video size={15} /> Videos & Gallery
          </button>
          <button type="button" className={`tab-btn ${tab === 'vocabulary' ? 'active' : ''}`} onClick={() => setTab('vocabulary')}>
            <BookMarked size={15} /> Vocab / Idioms / Phrases ({vocabulary.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'blogs' ? 'active' : ''}`} onClick={() => setTab('blogs')}>
            <FileText size={15} /> Blog ({adminBlogs.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'inquiries' ? 'active' : ''}`} onClick={() => setTab('inquiries')}>
            <PhoneCall size={15} /> Inquiries ({inquiries.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
            <Star size={15} /> Reviews
          </button>
          <button type="button" className={`tab-btn ${tab === 'speaking_partner' ? 'active' : ''}`} onClick={() => setTab('speaking_partner')}>
            <Mic size={15} /> AI Speaking Partner
          </button>
          <button type="button" className={`tab-btn ${tab === 'topics' ? 'active' : ''}`} onClick={() => setTab('topics')}>
            <Mic size={15} /> Fluency Topics
          </button>
          <button type="button" className={`tab-btn ${tab === 'categories' ? 'active' : ''}`} onClick={() => setTab('categories')}>
            <Tag size={15} /> Categories
          </button>
          <button type="button" className={`tab-btn ${tab === 'quiz' ? 'active' : ''}`} onClick={() => setTab('quiz')}>
            <HelpCircle size={15} /> Quiz Questions
          </button>
          <button type="button" className={`tab-btn ${tab === 'materials' ? 'active' : ''}`} onClick={() => setTab('materials')}>
            <FileText size={15} /> Speaking PDFs
          </button>
          <button type="button" className={`tab-btn ${tab === 'ghostchat' ? 'active' : ''}`} onClick={() => setTab('ghostchat')}>
            <MessageCircle size={15} /> English Room Ads
          </button>
          <button type="button" className={`tab-btn ${tab === 'challenges' ? 'active' : ''}`} onClick={() => setTab('challenges')}>
            <Trophy size={15} /> Joined Challenges
          </button>
          <button type="button" className={`tab-btn ${tab === 'filler_words' ? 'active' : ''}`} onClick={() => setTab('filler_words')}>
            <Mic size={15} /> Filler Words
          </button>
          <button type="button" className={`tab-btn ${tab === 'complaints' ? 'active' : ''}`} onClick={() => setTab('complaints')}>
            <MessageCircle size={15} /> Complaints
          </button>
          <button type="button" className={`tab-btn ${tab === 'pages' ? 'active' : ''}`} onClick={() => setTab('pages')}>
            <FileText size={15} /> Pages / Legal CMS
          </button>
          <button type="button" className={`tab-btn ${tab === 'bin' ? 'active' : ''}`} onClick={() => setTab('bin')}>
            <Trash2 size={15} /> Bin (Trash)
          </button>
        </div>

        {/* 1. PURCHASES / ENROLLMENTS WITH DELETE */}
        {tab === 'purchases' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: '0 0 4px' }}>Student Course Purchases & Enrollments</h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>
                  View or delete Paid orders and Free enrollments.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', minWidth: 210 }}>
                  <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--slate)' }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 34 }}
                    value={purchaseSearch}
                    onChange={(e) => setPurchaseSearch(e.target.value)}
                    placeholder="Search student, email, order..."
                  />
                </div>
                <select className="input" style={{ width: 'auto' }} value={purchaseCourseFilter} onChange={(e) => setPurchaseCourseFilter(e.target.value)}>
                  <option value="All">All Courses</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.title}>{c.title.split(':')[0]}</option>
                  ))}
                </select>
                <div className="lang-toggle">
                  <button type="button" className={purchaseTypeFilter === 'all' ? 'active' : ''} onClick={() => setPurchaseTypeFilter('all')}>All</button>
                  <button type="button" className={purchaseTypeFilter === 'paid' ? 'active' : ''} onClick={() => setPurchaseTypeFilter('paid')}>Paid</button>
                  <button type="button" className={purchaseTypeFilter === 'free' ? 'active' : ''} onClick={() => setPurchaseTypeFilter('free')}>Free</button>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    const headers = ['Order Number', 'Student Name', 'Email', 'Phone', 'Courses', 'Type', 'Amount (INR)', 'Certificate Allowed', 'Date'];
                    const rows = filteredOrders.map((o) => [
                      o.order_number,
                      o.student_name,
                      o.student_email,
                      o.student_phone || '',
                      (o.items || []).map((i) => i.title).join(' | '),
                      o.total_inr === 0 ? 'Free' : 'Paid',
                      o.total_inr,
                      o.certificate_allowed ? 'Yes' : 'No',
                      new Date(o.created_at).toLocaleDateString('en-IN')
                    ]);
                    const csv = [headers, ...rows]
                      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
                      .join('\r\n');
                    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `fluent-personality-enrollments-${new Date().toISOString().slice(0, 10)}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                    notify('Excel-compatible CSV exported.');
                  }}
                >
                  <Download size={14} /> Export Excel
                </button>
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  onClick={() => {
                    const win = window.open('', '_blank', 'width=960,height=700');
                    if (!win) {
                      notify('Please allow popups to export PDF.');
                      return;
                    }
                    const rowsHtml = filteredOrders
                      .map(
                        (o) => `<tr>
                          <td>${o.order_number}</td>
                          <td>${o.student_name}</td>
                          <td>${o.student_email}</td>
                          <td>${o.student_phone || ''}</td>
                          <td>${(o.items || []).map((i) => i.title).join(', ')}</td>
                          <td>${o.total_inr === 0 ? 'FREE' : '₹' + o.total_inr}</td>
                          <td>${o.certificate_allowed ? 'Allowed' : 'Pending'}</td>
                        </tr>`
                      )
                      .join('');
                    win.document.write(`<!doctype html><html><head><title>Enrolled Students Report</title>
                      <style>body{font-family:Arial,sans-serif;padding:24px;color:#0B2545}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px}th,td{border:1px solid #CBD5E1;padding:8px;text-align:left}th{background:#0B2545;color:#fff}</style>
                      </head><body><h2>Fluent Personality — Enrolled Students Report</h2>
                      <p>Generated: ${new Date().toLocaleString()} • Total Records: ${filteredOrders.length}</p>
                      <table><thead><tr><th>Order</th><th>Student</th><th>Email</th><th>Phone</th><th>Courses</th><th>Amount</th><th>Certificate</th></tr></thead>
                      <tbody>${rowsHtml}</tbody></table></body></html>`);
                    win.document.close();
                    win.focus();
                    win.print();
                  }}
                >
                  <FileText size={14} /> Export PDF
                </button>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 32, color: 'var(--slate)' }}>
                No matching student enrollments found.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Student</th>
                      <th>Contact</th>
                      <th>Course / Bundle</th>
                      <th>Amount Paid</th>
                      <th>Status</th>
                      <th>Certificate</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => {
                      const isFree = Number(o.total_inr) === 0 || o.payment_method === 'free_enrollment';
                      return (
                        <tr key={o.id}>
                          <td><strong>{o.order_number}</strong></td>
                          <td>{o.student_name}</td>
                          <td>
                            <div style={{ fontSize: '0.85rem' }}>{o.student_email}</div>
                            {o.student_phone && <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>{o.student_phone}</div>}
                          </td>
                          <td>
                            {(o.items || []).map((i, idx) => (
                              <div key={idx} style={{ fontSize: '0.86rem', fontWeight: 600 }}>• {i.title}</div>
                            ))}
                          </td>
                          <td>
                            <strong>{isFree ? 'FREE (₹0)' : `₹${Number(o.total_inr).toLocaleString('en-IN')}`}</strong>
                            {o.coupon_code && (
                              <div style={{ fontSize: '0.76rem', color: 'var(--emerald)', fontWeight: 700 }}>
                                {o.coupon_code} (-₹{Number(o.discount_inr).toLocaleString('en-IN')})
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={`badge ${isFree ? 'badge-navy' : 'badge-emerald'}`}>
                              {isFree ? 'FREE ENROLLED' : (o.payment_status || 'PAID').toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`btn btn-sm ${o.certificate_allowed ? 'btn-primary' : 'btn-outline'}`}
                              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                              onClick={async () => {
                                const next = !o.certificate_allowed;
                                await api.toggleOrderCertificate(o.id, next);
                                notify(next ? `Certificate unlocked for ${o.student_name}` : `Certificate locked for ${o.student_name}`);
                                loadAdminLists();
                              }}
                            >
                              <Award size={13} /> {o.certificate_allowed ? 'Approved' : 'Allow'}
                            </button>
                          </td>
                          <td style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>
                            {new Date(o.created_at).toLocaleDateString('en-IN')}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              title="Delete order & enrollment"
                              onClick={async () => {
                                if (!window.confirm(`Delete order ${o.order_number} and its enrollment?`)) return;
                                await api.deleteOrder(o.id);
                                notify(`Deleted order ${o.order_number}`);
                                loadAdminLists();
                                onRefreshAll();
                              }}
                            >
                              <Trash2 size={15} color="var(--rose)" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 2. SETTINGS, ANNOUNCEMENT BANNER, TOP AUTO-HIDE SPLASH & SOCIALS */}
        {tab === 'settings' && (
          <form className="card" onSubmit={handleSaveSettings} style={{ display: 'grid', gap: 22 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              <div>
                <label className="label">Students Trained Counter</label>
                <input className="input" type="number" value={trainedCount} onChange={(e) => setTrainedCount(e.target.value)} />
              </div>
              <div>
                <label className="label">Brand Tagline</label>
                <input className="input" value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </div>
              <div>
                <label className="label">Footer Support Email</label>
                <input
                  className="input"
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  placeholder="support@fluentpersonality.com"
                />
              </div>
              <div>
                <label className="label">Logo Image URL or Upload</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    Upload
                    <input type="file" accept="image/*" hidden onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setLogoUrl)} />
                  </label>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>Dynamic Announcement Banner (Below Header)</h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                  <input type="checkbox" checked={bannerActive} onChange={(e) => setBannerActive(e.target.checked)} />
                  Banner Active
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                <input className="input" value={bannerText} onChange={(e) => setBannerText(e.target.value)} placeholder="Announcement text..." />
                <input className="input" value={bannerCtaText} onChange={(e) => setBannerCtaText(e.target.value)} placeholder="Button label" />
                <input className="input" value={bannerCtaLink} onChange={(e) => setBannerCtaLink(e.target.value)} placeholder="/courses" />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>Auto-Dismissing Popup Modal</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                    <input type="checkbox" checked={popupEnabled} onChange={(e) => setPopupEnabled(e.target.checked)} />
                    Popup Active
                  </label>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setPopupEnabled(false);
                      setPopupImage('');
                      setPopupTitle('');
                      setPopupCaption('');
                    }}
                  >
                    Clear / Disable Popup
                  </button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input" value={popupImage} onChange={(e) => setPopupImage(e.target.value)} placeholder="Popup Image URL or Upload" />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    Upload
                    <input type="file" accept="image/*" hidden onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setPopupImage)} />
                  </label>
                </div>
                <input className="input" value={popupTitle} onChange={(e) => setPopupTitle(e.target.value)} placeholder="Popup Heading" />
                <input className="input" value={popupCaption} onChange={(e) => setPopupCaption(e.target.value)} placeholder="Popup Caption / Offer Text" />
                <input className="input" type="number" min={2} max={30} value={popupDuration} onChange={(e) => setPopupDuration(e.target.value)} placeholder="Auto-close seconds (e.g. 5)" />
                <input className="input" value={popupLink} onChange={(e) => setPopupLink(e.target.value)} placeholder="CTA Link (/courses)" />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <h4 style={{ margin: '0 0 10px' }}>Certificate Authorized Signature</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <input
                  className="input"
                  value={certSigText}
                  onChange={(e) => setCertSigText(e.target.value)}
                  placeholder="Cursive Signature Text (e.g. Girish Pandey)"
                />
                <input
                  className="input"
                  value={certSignatoryTitle}
                  onChange={(e) => setCertSignatoryTitle(e.target.value)}
                  placeholder="Signatory Title (e.g. Founder & Coach)"
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    value={certSigImage}
                    onChange={(e) => setCertSigImage(e.target.value)}
                    placeholder="Optional Signature Image URL / Upload"
                  />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    Upload
                    <input type="file" accept="image/*" hidden onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setCertSigImage)} />
                  </label>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                <div>
                  <h4 style={{ margin: '0 0 4px' }}>Floating WhatsApp Button (Add / Edit / Disable / Delete)</h4>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--slate)' }}>
                    Manage the floating WhatsApp icon shown on the bottom-right corner of the website.
                  </p>
                </div>
                <span className={`badge ${whatsappFloatEnabled ? 'badge-emerald' : 'badge-amber'}`}>
                  {whatsappFloatEnabled ? 'Enabled (Live)' : 'Disabled (Hidden)'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 12 }}>
                <input
                  className="input"
                  value={whatsappFloatNumber}
                  onChange={(e) => setWhatsappFloatNumber(e.target.value)}
                  placeholder="WhatsApp Number or Link (e.g. 919876543210)"
                />
                <input
                  className="input"
                  value={whatsappFloatLabel}
                  onChange={(e) => setWhatsappFloatLabel(e.target.value)}
                  placeholder="Button Text (e.g. Chat on WhatsApp / Free Demo)"
                />
                <input
                  className="input"
                  value={whatsappFloatMessage}
                  onChange={(e) => setWhatsappFloatMessage(e.target.value)}
                  placeholder="Optional Pre-filled Message"
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={async () => {
                    try {
                      await api.adminUpdateSettings({
                        whatsapp_float_enabled: whatsappFloatEnabled,
                        whatsapp_float_number: whatsappFloatNumber.trim(),
                        whatsapp_float_label: whatsappFloatLabel.trim(),
                        whatsapp_float_message: whatsappFloatMessage.trim()
                      });
                      notify('Floating WhatsApp button saved!');
                      onRefreshAll();
                    } catch (err) {
                      notify(err.message);
                    }
                  }}
                >
                  Save / Update WhatsApp
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={async () => {
                    const next = !whatsappFloatEnabled;
                    setWhatsappFloatEnabled(next);
                    try {
                      await api.adminUpdateSettings({ whatsapp_float_enabled: next });
                      notify(next ? 'Floating WhatsApp enabled!' : 'Floating WhatsApp disabled!');
                      onRefreshAll();
                    } catch (err) {
                      notify(err.message);
                    }
                  }}
                >
                  {whatsappFloatEnabled ? 'Disable WhatsApp Button' : 'Enable WhatsApp Button'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ color: 'var(--rose)', borderColor: 'rgba(225, 29, 72, 0.35)' }}
                  onClick={async () => {
                    if (!window.confirm('Delete floating WhatsApp config and hide the button?')) return;
                    setWhatsappFloatNumber('');
                    setWhatsappFloatLabel('');
                    setWhatsappFloatMessage('');
                    setWhatsappFloatEnabled(false);
                    try {
                      await api.adminUpdateSettings({
                        whatsapp_float_enabled: false,
                        whatsapp_float_number: '',
                        whatsapp_float_label: '',
                        whatsapp_float_message: ''
                      });
                      notify('Floating WhatsApp deleted & hidden!');
                      onRefreshAll();
                    } catch (err) {
                      notify(err.message);
                    }
                  }}
                >
                  Delete WhatsApp Button
                </button>
              </div>

              <h4 style={{ margin: '0 0 6px' }}>Google Analytics 4 (GA4)</h4>
              <p style={{ margin: '0 0 10px', fontSize: '0.82rem', color: 'var(--slate)' }}>
                Paste your Google Analytics 4 Measurement ID (e.g. G-XXXXXXXXXX) to track daily visitors and conversions.
              </p>
              <input
                className="input"
                style={{ maxWidth: 360 }}
                value={gaMeasurementId}
                onChange={(e) => setGaMeasurementId(e.target.value)}
                placeholder="Google Analytics ID (e.g. G-XXXXXXXXXX)"
              />
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div>
                  <h4 style={{ margin: '0 0 2px' }}>Hero Section Highlights (Edit or Delete)</h4>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--slate)' }}>
                    Controls Students Trained, Free + Paid, Years, and Offer Code badges on the Home Hero.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    setHeroHighlights((prev) => [
                      ...prev,
                      { id: `hl-${Date.now()}`, value: 'New Highlight', label: 'Description', type: 'metric', visible: true }
                    ])
                  }
                >
                  <Plus size={14} /> Add Highlight
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {heroHighlights.map((hl, idx) => (
                  <div
                    key={hl.id || idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'auto 1.2fr 1.2fr 110px auto',
                      gap: 8,
                      alignItems: 'center',
                      padding: 10,
                      borderRadius: 10,
                      background: 'var(--cream)'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={hl.visible !== false}
                      title="Show on Hero"
                      onChange={(e) => {
                        const next = [...heroHighlights];
                        next[idx] = { ...hl, visible: e.target.checked };
                        setHeroHighlights(next);
                      }}
                    />
                    <input
                      className="input"
                      value={hl.value}
                      placeholder="Value (e.g. 18,500+)"
                      onChange={(e) => {
                        const next = [...heroHighlights];
                        next[idx] = { ...hl, value: e.target.value };
                        setHeroHighlights(next);
                      }}
                    />
                    <input
                      className="input"
                      value={hl.label}
                      placeholder="Label (e.g. Students Trained)"
                      onChange={(e) => {
                        const next = [...heroHighlights];
                        next[idx] = { ...hl, label: e.target.value };
                        setHeroHighlights(next);
                      }}
                    />
                    <select
                      className="input"
                      value={hl.type || 'metric'}
                      onChange={(e) => {
                        const next = [...heroHighlights];
                        next[idx] = { ...hl, type: e.target.value };
                        setHeroHighlights(next);
                      }}
                    >
                      <option value="metric">Metric</option>
                      <option value="offer">Offer Pill</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      title="Delete highlight"
                      onClick={() => setHeroHighlights((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={15} color="var(--rose)" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <h4 style={{ margin: '0 0 12px' }}>Social Media Links</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                {socialLinks.map((s, idx) => (
                  <div key={s.platform} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, background: 'var(--cream)' }}>
                    <input
                      type="checkbox"
                      checked={s.enabled}
                      onChange={(e) => {
                        const next = [...socialLinks];
                        next[idx] = { ...s, enabled: e.target.checked };
                        setSocialLinks(next);
                      }}
                    />
                    <strong style={{ minWidth: 80, fontSize: '0.85rem' }}>{s.platform}</strong>
                    <input
                      className="input"
                      value={s.url}
                      onChange={(e) => {
                        const next = [...socialLinks];
                        next[idx] = { ...s, url: e.target.value };
                        setSocialLinks(next);
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                <Save size={16} /> Save All Settings
              </button>
            </div>
          </form>
        )}

        {/* 3. COURSES (CREATE + EDIT + DELETE) & COUPONS */}
        {tab === 'courses' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            <form className="card" onSubmit={handleSaveCourse}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>
                  {editingCourseId ? <><Edit3 size={18} /> Edit Course</> : <><Plus size={18} /> Add Paid or Free Course</>}
                </h3>
                {editingCourseId && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetCourseForm}>Cancel</button>
                )}
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                <input className="input" required value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} placeholder="Course Title" />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <select className="input" value={courseCategory} onChange={(e) => setCourseCategory(e.target.value)}>
                    {(categories.length > 0
                      ? categories.map((c) => c.name)
                      : ['Spoken English', 'English Writing', 'Communication & Personality', 'Value Combos']
                    ).map((catName) => (
                      <option key={catName} value={catName}>{catName}</option>
                    ))}
                  </select>
                  <input className="input" value={courseDuration} onChange={(e) => setCourseDuration(e.target.value)} placeholder="Duration" />
                </div>
                <input className="input" value={courseLevel} onChange={(e) => setCourseLevel(e.target.value)} placeholder="Level (e.g. All Levels)" />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                    <input type="checkbox" checked={courseIsFree} onChange={(e) => setCourseIsFree(e.target.checked)} />
                    Mark as FREE Course
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer', color: 'var(--amber-hover)' }}>
                    <input type="checkbox" checked={courseIsComingSoon} onChange={(e) => setCourseIsComingSoon(e.target.checked)} />
                    Coming Soon (Disable Enrollment)
                  </label>
                  {!courseIsFree && (
                    <input className="input" style={{ maxWidth: 140 }} type="number" value={coursePrice} onChange={(e) => setCoursePrice(e.target.value)} placeholder="Price ₹" />
                  )}
                </div>
                <input className="input" value={courseLink} onChange={(e) => setCourseLink(e.target.value)} placeholder="Primary Course Access Link / Meet / Drive URL (https://...)" />
                <input className="input" value={courseLinkLabel} onChange={(e) => setCourseLinkLabel(e.target.value)} placeholder="Link Button Label (e.g. Join Live Cohort & Drive)" />

                {/* Additional Course Links */}
                <div style={{ padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Additional Course Links ({courseLinks.length})</span>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setCourseLinks((p) => [...p, { label: '', url: '' }])}>
                      + Add Link
                    </button>
                  </div>
                  {courseLinks.map((lnk, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6, marginTop: 6 }}>
                      <input className="input" placeholder="Label" value={lnk.label} onChange={(e) => setCourseLinks((p) => p.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))} />
                      <input className="input" placeholder="https://..." value={lnk.url} onChange={(e) => setCourseLinks((p) => p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))} />
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setCourseLinks((p) => p.filter((_, i) => i !== idx))}>×</button>
                    </div>
                  ))}
                </div>

                {/* Course Images */}
                <div style={{ padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Course Images ({courseImages.length})</span>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setCourseImages((p) => [...p, { url: '', caption: '' }])}>
                      + Add Image
                    </button>
                  </div>
                  {courseImages.map((img, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6, marginTop: 6 }}>
                      <input className="input" placeholder="Image URL" value={img.url} onChange={(e) => setCourseImages((p) => p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))} />
                      <input className="input" placeholder="Caption" value={img.caption} onChange={(e) => setCourseImages((p) => p.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x)))} />
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setCourseImages((p) => p.filter((_, i) => i !== idx))}>×</button>
                    </div>
                  ))}
                </div>

                {/* Course Videos */}
                <div style={{ padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Course Videos ({courseVideos.length})</span>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setCourseVideos((p) => [...p, { title: '', url: '' }])}>
                      + Add Video
                    </button>
                  </div>
                  {courseVideos.map((vid, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6, marginTop: 6 }}>
                      <input className="input" placeholder="Video Title" value={vid.title} onChange={(e) => setCourseVideos((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                      <input className="input" placeholder="Video URL" value={vid.url} onChange={(e) => setCourseVideos((p) => p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))} />
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setCourseVideos((p) => p.filter((_, i) => i !== idx))}>×</button>
                    </div>
                  ))}
                </div>

                <textarea className="input" required rows={3} value={courseDesc} onChange={(e) => setCourseDesc(e.target.value)} placeholder="Short description..." />
                <button type="submit" className="btn btn-navy btn-sm">
                  {editingCourseId ? 'Update Course' : 'Create Course'}
                </button>
              </div>
            </form>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Existing Courses ({courses.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                {courses.map((c) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, background: 'var(--cream)' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>{c.title}</span>
                        {c.is_coming_soon && <span className="badge badge-amber">Coming Soon</span>}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>
                        {c.category} • {c.is_free || c.price_inr === 0 ? 'FREE' : `₹${c.price_inr}`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${c.is_coming_soon ? 'btn-primary' : 'btn-outline'}`}
                        title="Toggle Coming Soon status"
                        onClick={async () => {
                          try {
                            const res = await api.updateCourse(c.id, { is_coming_soon: !c.is_coming_soon });
                            const nextState = Boolean(res?.course?.is_coming_soon);
                            if (editingCourseId === c.id) {
                              setCourseIsComingSoon(nextState);
                            }
                            notify(nextState ? `"${c.title}" marked as Coming Soon.` : `"${c.title}" is now Live for enrollment.`);
                            await onRefreshAll();
                          } catch (err) {
                            notify(err.message);
                          }
                        }}
                      >
                        {c.is_coming_soon ? 'Make Live' : 'Coming Soon'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Edit course"
                        onClick={() => {
                          setEditingCourseId(c.id);
                          setCourseTitle(c.title);
                          setCourseCategory(c.category);
                          setCourseLevel(c.level);
                          setCourseDuration(c.duration);
                          setCourseIsFree(Boolean(c.is_free || c.price_inr === 0));
                          setCourseIsComingSoon(Boolean(c.is_coming_soon));
                          setCoursePrice(c.price_inr || 2999);
                          setCourseLink(c.course_link || '');
                          setCourseLinkLabel(c.course_link_label || 'Open Course / Join Class');
                          setCourseLinks(Array.isArray(c.course_links) ? c.course_links : []);
                          setCourseImages(Array.isArray(c.course_images) ? c.course_images : []);
                          setCourseVideos(Array.isArray(c.course_videos) ? c.course_videos : []);
                          setCourseDesc(c.short_desc);
                        }}
                      >
                        <Edit3 size={15} color="var(--navy)" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Delete course"
                        onClick={async () => {
                          if (!window.confirm('Delete this course?')) return;
                          await api.deleteCourse(c.id);
                          onRefreshAll();
                        }}
                      >
                        <Trash2 size={15} color="var(--rose)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}><Tag size={18} /> Promo Coupons</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!couponCode.trim()) return;
                  await api.createCoupon({
                    code: couponCode.trim().toUpperCase(),
                    discount_percent: Number(discountPct),
                    max_discount_inr: 3000,
                    min_order_inr: 500
                  });
                  setCouponCode('');
                  loadAdminLists();
                }}
                style={{ display: 'flex', gap: 8, marginBottom: 12 }}
              >
                <input className="input" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="CODE" />
                <input className="input" style={{ maxWidth: 85 }} type="number" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} />
                <button type="submit" className="btn btn-primary btn-sm">Add</button>
              </form>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {coupons.map((cp) => (
                  <div key={cp.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 8, borderRadius: 8, background: 'var(--cream)' }}>
                    <span><strong>{cp.code}</strong> ({cp.discount_percent}% off)</span>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={async () => { await api.deleteCoupon(cp.id); loadAdminLists(); }}>
                      <Trash2 size={14} color="var(--rose)" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PAYMENT GATEWAY SETTINGS */}
        {tab === 'payment' && (
          <form
            className="card"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.updatePaymentSettings({
                  provider: pgProvider,
                  custom_label: pgCustomLabel,
                  endpoint_url: pgEndpointUrl,
                  enabled: pgEnabled,
                  sandbox_mode: pgSandbox,
                  key_id: pgKeyId,
                  secret_key: pgSecretKey,
                  webhook_secret: pgWebhookSecret
                });
                notify('Payment Gateway API settings saved & persisted to database!');
                onRefreshAll();
              } catch (err) {
                notify(err.message);
              }
            }}
            style={{ maxWidth: 680, display: 'grid', gap: 16 }}
          >
            <div>
              <h3 style={{ margin: '0 0 4px' }}>Payment Gateway API Configuration</h3>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>
                Configure Razorpay, Stripe, Cashfree, PhonePe, PayU, or any custom payment gateway. Paid course checkout is blocked unless Gateway Enabled is ON and API Key ID + Secret Key are saved. Free courses always enroll directly without payment.
              </p>
            </div>

            <div>
              {pgEnabled && pgKeyId.trim() && pgSecretKey.trim() ? (
                <span className="badge badge-emerald">Active & Configured — Paid Course Checkout Enabled</span>
              ) : (
                <span className="badge badge-amber">Not Configured — Paid Course Checkout Blocked</span>
              )}
            </div>

            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                <input type="checkbox" checked={pgEnabled} onChange={(e) => setPgEnabled(e.target.checked)} />
                Gateway Enabled
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                <input type="checkbox" checked={pgSandbox} onChange={(e) => setPgSandbox(e.target.checked)} />
                Sandbox / Test Mode
              </label>
            </div>

            <div>
              <label className="label">Payment Provider</label>
              <select
                className="input"
                value={['razorpay', 'stripe', 'cashfree', 'phonepe', 'payu'].includes(pgProvider) ? pgProvider : 'custom'}
                onChange={(e) => setPgProvider(e.target.value)}
              >
                <option value="razorpay">Razorpay (INR UPI / Cards / NetBanking)</option>
                <option value="stripe">Stripe (Global Cards)</option>
                <option value="cashfree">Cashfree Payments</option>
                <option value="phonepe">PhonePe Business</option>
                <option value="payu">PayU</option>
                <option value="custom">Custom / New Gateway Provider</option>
              </select>
            </div>

            {!['razorpay', 'stripe', 'cashfree', 'phonepe', 'payu'].includes(pgProvider) && (
              <div>
                <label className="label">Custom Gateway Provider ID / Name</label>
                <input
                  className="input"
                  value={pgProvider === 'custom' ? '' : pgProvider}
                  onChange={(e) => setPgProvider(e.target.value || 'custom')}
                  placeholder="e.g. instamojo, paypal, mollie"
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="label">Display Label (Optional)</label>
                <input
                  className="input"
                  value={pgCustomLabel}
                  onChange={(e) => setPgCustomLabel(e.target.value)}
                  placeholder="e.g. UPI & Cards Checkout"
                />
              </div>
              <div>
                <label className="label">Custom Checkout / API Endpoint URL (Optional)</label>
                <input
                  className="input"
                  value={pgEndpointUrl}
                  onChange={(e) => setPgEndpointUrl(e.target.value)}
                  placeholder="https://gateway.example.com/checkout"
                />
              </div>
            </div>

            <div>
              <label className="label">API Key ID / Public Key</label>
              <input
                className="input"
                value={pgKeyId}
                onChange={(e) => setPgKeyId(e.target.value)}
                placeholder="e.g. rzp_test_... or pk_test_..."
              />
            </div>

            <div>
              <label className="label">API Secret Key (Stored securely on backend only)</label>
              <input
                className="input"
                type="password"
                value={pgSecretKey}
                onChange={(e) => setPgSecretKey(e.target.value)}
                placeholder="Enter secret key"
              />
            </div>

            <div>
              <label className="label">Webhook Secret (Optional)</label>
              <input
                className="input"
                type="password"
                value={pgWebhookSecret}
                onChange={(e) => setPgWebhookSecret(e.target.value)}
                placeholder="Enter webhook secret"
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                <Save size={16} /> Save Payment Gateway Settings
              </button>
            </div>
          </form>
        )}

        {/* EMAIL SETTINGS & LOGS */}
        {tab === 'email' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            <form
              className="card"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api.updateEmailSettings({
                    email_enabled: emailEnabled,
                    smtp_host: smtpHost,
                    smtp_port: smtpPort,
                    smtp_user: smtpUser,
                    smtp_pass: smtpPass,
                    smtp_from: smtpFrom
                  });
                  notify('Email & SMTP settings saved!');
                  loadAdminLists();
                } catch (err) {
                  notify(err.message);
                }
              }}
              style={{ display: 'grid', gap: 12 }}
            >
              <h3 style={{ margin: 0 }}>Automated Purchase Email (SMTP)</h3>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                <input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} />
                Send Confirmation Email Automatically on Enrollment
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
                <input className="input" value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="SMTP Host (e.g. smtp.gmail.com)" />
                <input className="input" value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} placeholder="Port (587)" />
              </div>
              <input className="input" value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} placeholder="SMTP Username / Email" />
              <input className="input" type="password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder="SMTP Password / App Password" />
              <input className="input" value={smtpFrom} onChange={(e) => setSmtpFrom(e.target.value)} placeholder="From Header" />
              <button type="submit" className="btn btn-primary btn-sm">
                <Save size={15} /> Save Email Settings
              </button>
            </form>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Recent Email Delivery Logs ({emailLogs.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                {emailLogs.length === 0 ? (
                  <p style={{ color: 'var(--slate)', fontSize: '0.88rem' }}>No emails triggered yet.</p>
                ) : (
                  emailLogs.map((log) => (
                    <div key={log.id} style={{ padding: 10, borderRadius: 10, background: 'var(--cream)', fontSize: '0.84rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong>{log.to_email}</strong>
                        <span className={`badge ${log.status === 'smtp_sent' ? 'badge-emerald' : 'badge-amber'}`}>
                          {log.status}
                        </span>
                      </div>
                      <div style={{ color: 'var(--slate)' }}>{log.subject}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* 4. MENTORS (ADD + EDIT + DELETE + IMAGE UPLOAD) */}
        {tab === 'mentors' && (
          <div style={{ display: 'grid', gap: 24 }}>
            <form className="card" onSubmit={handleAddMentor}>
              <h3 style={{ marginTop: 0 }}><Plus size={18} /> Add New Mentor</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <input className="input" required value={newMentorName} onChange={(e) => setNewMentorName(e.target.value)} placeholder="Mentor Name" />
                <input className="input" required value={newMentorRole} onChange={(e) => setNewMentorRole(e.target.value)} placeholder="Role / Title" />
                <input className="input" type="number" value={newMentorExp} onChange={(e) => setNewMentorExp(e.target.value)} placeholder="Years Experience" />
                <input className="input" value={newMentorSig} onChange={(e) => setNewMentorSig(e.target.value)} placeholder="Cursive Signature Text" />
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input" value={newMentorPhoto} onChange={(e) => setNewMentorPhoto(e.target.value)} placeholder="Photo URL or Upload" />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    Upload
                    <input type="file" accept="image/*" hidden onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setNewMentorPhoto)} />
                  </label>
                </div>
                <input className="input" value={newMentorBio} onChange={(e) => setNewMentorBio(e.target.value)} placeholder="Short bio..." />
              </div>
              <button type="submit" className="btn btn-navy btn-sm" style={{ marginTop: 12 }}>
                <Plus size={14} /> Add Mentor
              </button>
            </form>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
              {mentors.map((m) => {
                const edit = mentorEdits[m.id] || m;
                const setField = (k, val) =>
                  setMentorEdits((prev) => ({ ...prev, [m.id]: { ...edit, [k]: val } }));

                return (
                  <div key={m.id} className="card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <img src={edit.photo_url} alt={edit.name} style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover', objectPosition: 'top' }} />
                        <div>
                          <div style={{ fontWeight: 800 }}>{edit.name}</div>
                          <div className="mentor-signature" style={{ fontSize: '1.35rem' }}>{edit.signature_text}</div>
                        </div>
                      </div>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteMentor(m.id)} title="Delete mentor">
                        <Trash2 size={16} color="var(--rose)" />
                      </button>
                    </div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      <input className="input" value={edit.name} onChange={(e) => setField('name', e.target.value)} placeholder="Name" />
                      <input className="input" value={edit.role} onChange={(e) => setField('role', e.target.value)} placeholder="Role / Title" />
                      <input className="input" type="number" value={edit.experience_years} onChange={(e) => setField('experience_years', e.target.value)} placeholder="Years Experience" />
                      <input className="input" value={edit.signature_text} onChange={(e) => setField('signature_text', e.target.value)} placeholder="Cursive Signature Text" />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input className="input" value={edit.photo_url} onChange={(e) => setField('photo_url', e.target.value)} placeholder="Photo URL" />
                        <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                          Upload
                          <input type="file" accept="image/*" hidden onChange={(e) => readFileAsDataUrl(e.target.files?.[0], (url) => setField('photo_url', url))} />
                        </label>
                      </div>
                      <textarea className="input" rows={2} value={edit.bio} onChange={(e) => setField('bio', e.target.value)} placeholder="Short bio" />
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveMentor(m.id)}>
                        <Save size={14} /> Update Mentor
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. STUDENT VIDEOS (ADD + EDIT + DELETE) & PHOTO GALLERY */}
        {tab === 'showcase' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0 }}><Video size={18} /> {editingVideoId ? 'Edit Student Video' : 'Add Student Video'}</h3>
                {editingVideoId && <button type="button" className="btn btn-ghost btn-sm" onClick={resetVideoForm}>Cancel</button>}
              </div>
              <form onSubmit={handleSaveVideo} style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
                <input className="input" required value={vidStudent} onChange={(e) => setVidStudent(e.target.value)} placeholder="Student Name" />
                <input className="input" required value={vidTitle} onChange={(e) => setVidTitle(e.target.value)} placeholder="Video Title" />
                <input className="input" value={vidCourse} onChange={(e) => setVidCourse(e.target.value)} placeholder="Course Name (optional)" />
                <input className="input" required value={vidUrl} onChange={(e) => setVidUrl(e.target.value)} placeholder="YouTube or MP4 Video URL" />
                <input className="input" value={vidCaption} onChange={(e) => setVidCaption(e.target.value)} placeholder="Short caption" />
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingVideoId ? 'Update Student Video' : 'Add Student Video'}
                </button>
              </form>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {videos.map((v) => (
                  <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 8, borderRadius: 8, background: 'var(--cream)' }}>
                    <span style={{ fontSize: '0.86rem' }}><strong>{v.student_name}</strong>: {v.title}</span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingVideoId(v.id);
                          setVidStudent(v.student_name);
                          setVidTitle(v.title);
                          setVidCourse(v.course_name || '');
                          setVidUrl(v.video_url);
                          setVidCaption(v.caption || '');
                        }}
                      >
                        <Edit3 size={14} color="var(--navy)" />
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={async () => { await api.deleteStudentVideo(v.id); onRefreshAll(); }}>
                        <Trash2 size={14} color="var(--rose)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Image size={18} /> {editingGalleryId ? 'Edit Gallery Photo' : `Homepage Photo Gallery (${gallery.length})`}
                </h3>
                {editingGalleryId && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetGalleryForm}>
                    Cancel
                  </button>
                )}
              </div>
              <form onSubmit={handleAddPhoto} style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
                <input className="input" required value={galTitle} onChange={(e) => setGalTitle(e.target.value)} placeholder="Photo Title" />
                <input className="input" value={galTag} onChange={(e) => setGalTag(e.target.value)} placeholder="Tag (e.g. Workshop)" />
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input" required value={galUrl} onChange={(e) => setGalUrl(e.target.value)} placeholder="Image URL or Upload" />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    Upload
                    <input type="file" accept="image/*" hidden onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setGalUrl)} />
                  </label>
                </div>
                {galUrl && (
                  <img
                    src={galUrl}
                    alt="Preview"
                    style={{ width: '100%', maxHeight: 120, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
                  />
                )}
                <input className="input" value={galCaption} onChange={(e) => setGalCaption(e.target.value)} placeholder="Caption" />
                <button type="submit" className="btn btn-navy btn-sm">
                  {editingGalleryId ? 'Update Gallery Photo' : 'Add Photo to Gallery'}
                </button>
              </form>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
                {gallery.map((g) => (
                  <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 8, borderRadius: 8, background: 'var(--cream)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      {g.image_url && (
                        <img
                          src={g.image_url}
                          alt={g.title}
                          style={{ width: 44, height: 34, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                        />
                      )}
                      <span style={{ fontSize: '0.86rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <strong>{g.title}</strong> ({g.tag || 'Gallery'})
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Edit photo"
                        onClick={() => {
                          setEditingGalleryId(g.id);
                          setGalTitle(g.title || '');
                          setGalTag(g.tag || 'Live Workshop');
                          setGalCaption(g.caption || '');
                          setGalUrl(g.image_url || '');
                        }}
                      >
                        <Edit3 size={14} color="var(--navy)" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Delete photo"
                        onClick={async () => {
                          await api.deleteGalleryPhoto(g.id);
                          if (editingGalleryId === g.id) resetGalleryForm();
                          onRefreshAll();
                        }}
                      >
                        <Trash2 size={14} color="var(--rose)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. VOCABULARY / IDIOMS / PHRASES CRUD + CATEGORIES + SMART EXCEL/CSV UPLOAD */}
        {tab === 'vocabulary' && (() => {
          const vocabOnly = vocabulary.filter((v) => !v.card_type || v.card_type === 'vocabulary');
          const idiomsOnly = vocabulary.filter((v) => v.card_type === 'idiom');
          const phrasesOnly = vocabulary.filter((v) => v.card_type === 'phrase');
          const activeList =
            vocCardType === 'idiom' ? idiomsOnly : vocCardType === 'phrase' ? phrasesOnly : vocabOnly;
          const typeMeta =
            vocCardType === 'idiom'
              ? {
                  label: 'Idioms',
                  singular: 'Idiom',
                  wordPlaceholder: 'Idiom (e.g. Break the ice)',
                  posPlaceholder: 'Type (e.g. Idiom)',
                  sampleFile: 'idioms-sample.xlsx',
                  sheetName: 'Idioms',
                  sampleRow: {
                    Idiom: 'Break the ice',
                    'Part of Speech': 'Idiom',
                    Phonetic: '',
                    'English Meaning': 'To do or say something to relieve tension and start a friendly conversation.',
                    'Hindi Meaning': 'चुप्पी तोड़ना और बातचीत की सहज शुरुआत करना।',
                    'English Example 1': 'She told a light joke to break the ice before the client meeting.',
                    'Hindi Example 1': 'क्लाइंट मीटिंग से पहले माहौल हल्का करने के लिए उन्होंने एक हल्का मजाक किया।',
                    Category: vocBulkCategory || 'Daily Use'
                  }
                }
              : vocCardType === 'phrase'
              ? {
                  label: 'Phrases',
                  singular: 'Phrase',
                  wordPlaceholder: 'Phrase (e.g. In a nutshell)',
                  posPlaceholder: 'Type (e.g. Phrase)',
                  sampleFile: 'phrases-sample.xlsx',
                  sheetName: 'Phrases',
                  sampleRow: {
                    Phrase: 'In a nutshell',
                    'Part of Speech': 'Phrase',
                    Phonetic: '',
                    'English Meaning': 'In the fewest possible words; briefly and clearly summarized.',
                    'Hindi Meaning': 'संक्षेप में; कम से कम शब्दों में सार बताना।',
                    'English Example 1': 'In a nutshell, daily 10-minute speaking practice builds lasting fluency.',
                    'Hindi Example 1': 'संक्षेप में कहें तो रोज़ 10 मिनट बोलने का अभ्यास स्थायी फ्लुएंसी बनाता है।',
                    Category: vocBulkCategory || 'Daily Use'
                  }
                }
              : {
                  label: 'Vocabulary',
                  singular: 'Word',
                  wordPlaceholder: 'Word (e.g. Eloquent)',
                  posPlaceholder: 'Part of Speech',
                  sampleFile: 'vocabulary-sample.xlsx',
                  sheetName: 'Vocabulary',
                  sampleRow: {
                    Word: 'Egoist',
                    'Part of Speech': 'Noun',
                    Phonetic: "EE'-gō-ist",
                    'English Meaning': "A self-centered person who thinks only of their own welfare ('me first').",
                    'Hindi Meaning': 'स्वार्थी व्यक्ति',
                    'English Example 1': 'As a true egoist, he never donates to charity unless it benefits him.',
                    'Hindi Example 1': 'वह एक पक्का स्वार्थी (egoist) है, उसे केवल अपने फायदे की चिंता रहती है।',
                    Category: vocBulkCategory || 'Word Power Made Easy'
                  }
                };

          const switchCardType = (nextType) => {
            setVocCardType(nextType);
            setSelectedVocabIds([]);
            setVocAdminSearch('');
            resetVocabForm(nextType);
          };

          return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Card Type Switcher: Vocabulary | Idioms | Phrases */}
            <div className="card" style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--navy)' }}>
                  Select Practice Lab Card Deck to Manage &amp; Upload:
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${vocCardType === 'vocabulary' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => switchCardType('vocabulary')}
                  >
                    Vocabulary Cards ({vocabOnly.length})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${vocCardType === 'idiom' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => switchCardType('idiom')}
                  >
                    Idioms Cards ({idiomsOnly.length})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${vocCardType === 'phrase' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => switchCardType('phrase')}
                  >
                    Phrases Cards ({phrasesOnly.length})
                  </button>
                </div>
              </div>
            </div>

            {/* Manage Categories (Add / Edit / Delete) */}
            <div className="card">
              <h3 style={{ margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tag size={18} color="var(--amber-hover)" /> Card Categories (Add / Edit / Delete)
              </h3>
              <form onSubmit={handleSaveVocabCategory} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                <input
                  className="input"
                  style={{ flex: '1 1 220px' }}
                  value={vocabCatInput}
                  onChange={(e) => setVocabCatInput(e.target.value)}
                  placeholder="New category name (e.g. Word Power Made Easy, Daily Use)"
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingVocabCatId ? 'Update Category' : 'Add Category'}
                </button>
                {editingVocabCatId && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setEditingVocabCatId(null);
                      setVocabCatInput('');
                    }}
                  >
                    Cancel
                  </button>
                )}
              </form>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {vocabCategories.map((cat) => (
                  <div
                    key={cat.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '5px 10px',
                      borderRadius: 999,
                      background: 'var(--cream)',
                      border: '1px solid var(--border)',
                      fontSize: '0.82rem',
                      fontWeight: 600
                    }}
                  >
                    <span>{cat.name}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 2 }}
                      title="Edit category"
                      onClick={() => {
                        setEditingVocabCatId(cat.id);
                        setVocabCatInput(cat.name);
                      }}
                    >
                      <Edit3 size={12} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 2 }}
                      title="Delete category"
                      onClick={() => handleDeleteVocabCategory(cat)}
                    >
                      <Trash2 size={12} color="var(--rose)" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            <form className="card" onSubmit={handleSaveVocab}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>{editingVocabId ? `Edit ${typeMeta.singular}` : `Add ${typeMeta.singular}`}</h3>
                {editingVocabId && <button type="button" className="btn btn-ghost btn-sm" onClick={() => resetVocabForm(vocCardType)}>Cancel</button>}
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input className="input" required value={vocWord} onChange={(e) => setVocWord(e.target.value)} placeholder={typeMeta.wordPlaceholder} />
                  <select className="input" value={vocCategory} onChange={(e) => setVocCategory(e.target.value)}>
                    {(vocabCategories.length > 0 ? vocabCategories : [{ id: 0, name: 'General' }]).map((c) => (
                      <option key={c.id || c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input className="input" required value={vocPos} onChange={(e) => setVocPos(e.target.value)} placeholder={typeMeta.posPlaceholder} />
                  <input className="input" value={vocPhonetic} onChange={(e) => setVocPhonetic(e.target.value)} placeholder="Phonetic (optional)" />
                </div>
                <textarea className="input" required rows={2} value={vocMeaning} onChange={(e) => setVocMeaning(e.target.value)} placeholder="English Meaning..." />
                <textarea className="input" rows={2} value={vocMeaningHi} onChange={(e) => setVocMeaningHi(e.target.value)} placeholder="Hindi Meaning (optional)..." />
                <textarea className="input" rows={2} value={vocExample} onChange={(e) => setVocExample(e.target.value)} placeholder="English Example sentence..." />
                <textarea className="input" rows={2} value={vocExampleHi} onChange={(e) => setVocExampleHi(e.target.value)} placeholder="Hindi Example sentence (optional)..." />
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingVocabId ? `Update ${typeMeta.singular}` : `Add ${typeMeta.singular} to Practice Lab`}
                </button>
              </div>

              {/* Bulk Excel / CSV Upload */}
              <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 4 }}>
                  Bulk Upload {typeMeta.label} via Excel / CSV (English + Hindi Supported)
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: 'var(--slate)' }}>
                  Upload <code>.xlsx</code>, <code>.xls</code>, or <code>.csv</code> with columns: <strong>{typeMeta.singular}</strong> (or <strong>Word</strong>), <strong>Part of Speech</strong>, <strong>Phonetic</strong>, <strong>English Meaning</strong>, <strong>Hindi Meaning</strong>, <strong>English Example 1</strong>, <strong>Hindi Example 1</strong>. Auto-detects Hindi/English even if columns are swapped!
                </p>
                <div style={{ marginBottom: 10 }}>
                  <label className="label" style={{ fontSize: '0.78rem' }}>Assign Category to Uploaded {typeMeta.label}</label>
                  <select className="input" value={vocBulkCategory} onChange={(e) => setVocBulkCategory(e.target.value)}>
                    {(vocabCategories.length > 0 ? vocabCategories : [{ id: 0, name: 'General' }]).map((c) => (
                      <option key={c.id || c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <label className="btn btn-navy btn-sm" style={{ cursor: vocBulkUploading ? 'wait' : 'pointer', opacity: vocBulkUploading ? 0.7 : 1 }}>
                    <Upload size={14} /> {vocBulkUploading ? 'Uploading...' : `Upload ${typeMeta.label} Excel / CSV`}
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      hidden
                      disabled={vocBulkUploading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setVocBulkUploading(true);
                        try {
                          const XLSX = await import('xlsx');
                          const data = await file.arrayBuffer();
                          const workbook = XLSX.read(data, { type: 'array' });
                          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                          const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
                          if (!rows.length) {
                            notify('File is empty.');
                            return;
                          }
                          const hasDevanagari = (str) => /[\u0900-\u097F]/.test(String(str || ''));
                          const pick = (row, keys) => {
                            const foundKey = Object.keys(row).find((k) =>
                              keys.includes(String(k).trim().toLowerCase())
                            );
                            return foundKey ? String(row[foundKey] ?? '').trim() : '';
                          };
                          const defaultPos =
                            vocCardType === 'idiom' ? 'Idiom' : vocCardType === 'phrase' ? 'Phrase' : 'General';
                          const parsedWords = rows.map((row) => {
                            const word = pick(row, [
                              'word',
                              'vocabulary',
                              'vocab',
                              'term',
                              'words',
                              'idiom',
                              'idioms',
                              'phrase',
                              'phrases',
                              'expression',
                              'expressions',
                              'title'
                            ]);
                            const pos = pick(row, ['pos', 'part of speech', 'part_of_speech', 'type', 'grammar']) || defaultPos;
                            const phonetic = pick(row, ['phonetic', 'pronunciation', 'ipa', 'sound']);
                            const cat = pick(row, ['category', 'topic', 'group']) || vocBulkCategory || 'General';

                            let engM = pick(row, ['english meaning', 'meaning', 'definition', 'explanation', 'desc']);
                            let hiM = pick(row, ['hindi meaning', 'meaning_hi', 'meaning hi', 'hindi']);
                            // Smart auto-swap if CSV header swapped Hindi Meaning & English Meaning!
                            if (engM && hiM && hasDevanagari(engM) && !hasDevanagari(hiM)) {
                              const tmp = engM;
                              engM = hiM;
                              hiM = tmp;
                            } else if (!engM && hiM && !hasDevanagari(hiM)) {
                              engM = hiM;
                              hiM = '';
                            }

                            let engEx = pick(row, ['english example 1', 'english example', 'example', 'example 1', 'example sentence', 'sentence', 'usage']);
                            let hiEx = pick(row, ['hindi example 1', 'hindi example', 'example_hi', 'example hi']);
                            if (engEx && hiEx && hasDevanagari(engEx) && !hasDevanagari(hiEx)) {
                              const tmp = engEx;
                              engEx = hiEx;
                              hiEx = tmp;
                            }

                            return {
                              word,
                              pos,
                              phonetic,
                              meaning: engM || hiM,
                              meaning_hi: hiM,
                              example: engEx,
                              example_hi: hiEx,
                              category: cat,
                              card_type: vocCardType
                            };
                          }).filter((item) => item.word && (item.meaning || item.meaning_hi));

                          if (parsedWords.length === 0) {
                            notify(`No valid rows found. Make sure your file has "${typeMeta.singular}" (or "Word") and "Meaning" columns.`);
                            return;
                          }
                          const res = await api.bulkAddVocabulary(parsedWords, vocBulkCategory || 'General', vocCardType);
                          notify(
                            `Imported ${res.inserted} new ${typeMeta.label.toLowerCase()}${res.updated ? ` & updated ${res.updated} existing` : ''} into "${vocBulkCategory || 'General'}"!`
                          );
                          onRefreshAll();
                        } catch (err) {
                          notify(err.message || 'Failed to import Excel/CSV file.');
                        } finally {
                          setVocBulkUploading(false);
                        }
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      try {
                        const XLSX = await import('xlsx');
                        const ws = XLSX.utils.json_to_sheet([typeMeta.sampleRow]);
                        const wb = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(wb, ws, typeMeta.sheetName);
                        XLSX.writeFile(wb, typeMeta.sampleFile);
                      } catch (err) {
                        notify(err.message || 'Failed to generate sample file.');
                      }
                    }}
                  >
                    Download Sample Excel
                  </button>
                </div>
              </div>
            </form>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <h3 style={{ margin: 0 }}>Practice Lab {typeMeta.label} ({activeList.length})</h3>
                {activeList.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: 'var(--rose)', borderColor: 'rgba(225, 29, 72, 0.35)' }}
                    onClick={async () => {
                      if (!window.confirm(`Delete ALL ${activeList.length} ${typeMeta.label.toLowerCase()}? This cannot be undone.`)) return;
                      try {
                        const res = await api.bulkDeleteVocabulary({ deleteAll: true, card_type: vocCardType });
                        setSelectedVocabIds([]);
                        notify(`Deleted all ${res.deletedCount} ${typeMeta.label.toLowerCase()}.`);
                        onRefreshAll();
                      } catch (err) {
                        notify(err.message);
                      }
                    }}
                  >
                    <Trash2 size={13} /> Delete All ({activeList.length})
                  </button>
                )}
              </div>

              {(() => {
                const q = vocAdminSearch.trim().toLowerCase();
                const visibleAdminVocab = q
                  ? activeList.filter((v) =>
                      `${v.word || ''} ${v.category || ''} ${v.meaning || ''} ${v.meaning_hi || ''}`.toLowerCase().includes(q)
                    )
                  : activeList;
                const visibleIds = visibleAdminVocab.map((v) => v.id);
                const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedVocabIds.includes(id));

                return (
                  <>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
                      <input
                        type="search"
                        className="input"
                        style={{ flex: '1 1 180px', padding: '7px 10px', fontSize: '0.84rem' }}
                        value={vocAdminSearch}
                        onChange={(e) => setVocAdminSearch(e.target.value)}
                        placeholder="Search vocabulary..."
                      />
                      {visibleAdminVocab.length > 0 && (
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedVocabIds(Array.from(new Set([...selectedVocabIds, ...visibleIds])));
                              } else {
                                setSelectedVocabIds(selectedVocabIds.filter((id) => !visibleIds.includes(id)));
                              }
                            }}
                          />
                          Select All ({visibleAdminVocab.length})
                        </label>
                      )}
                      {selectedVocabIds.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ background: 'var(--rose)', color: '#fff', borderColor: 'var(--rose)' }}
                          onClick={async () => {
                            if (!window.confirm(`Delete ${selectedVocabIds.length} selected vocabulary words?`)) return;
                            try {
                              const res = await api.bulkDeleteVocabulary({ ids: selectedVocabIds });
                              setSelectedVocabIds([]);
                              notify(`Deleted ${res.deletedCount} selected vocabulary words.`);
                              onRefreshAll();
                            } catch (err) {
                              notify(err.message);
                            }
                          }}
                        >
                          <Trash2 size={13} /> Delete Selected ({selectedVocabIds.length})
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 500, overflowY: 'auto' }}>
                      {visibleAdminVocab.map((v) => {
                        const isChecked = selectedVocabIds.includes(v.id);
                        return (
                          <div
                            key={v.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              padding: 10,
                              borderRadius: 10,
                              background: isChecked ? 'rgba(245, 158, 11, 0.12)' : 'var(--cream)',
                              border: isChecked ? '1px solid rgba(245, 158, 11, 0.5)' : '1px solid transparent'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, minWidth: 0 }}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                aria-label={`Select ${v.word}`}
                                style={{ marginTop: 4, flexShrink: 0 }}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedVocabIds((prev) => Array.from(new Set([...prev, v.id])));
                                  } else {
                                    setSelectedVocabIds((prev) => prev.filter((id) => id !== v.id));
                                  }
                                }}
                              />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <strong>{v.word}</strong>
                                  <span className="badge badge-navy" style={{ fontSize: '0.68rem', padding: '1px 7px' }}>{v.category || 'General'}</span>
                                  <span style={{ fontSize: '0.76rem', color: 'var(--amber-hover)' }}>{v.phonetic}</span>
                                </div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>{v.meaning}</div>
                                {v.meaning_hi && <div style={{ fontSize: '0.8rem', color: 'var(--amber-hover)', fontWeight: 600 }}>{v.meaning_hi}</div>}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => {
                                  setEditingVocabId(v.id);
                                  setVocWord(v.word);
                                  setVocCategory(v.category || 'General');
                                  setVocPos(v.pos);
                                  setVocPhonetic(v.phonetic || '');
                                  setVocMeaning(v.meaning || '');
                                  setVocMeaningHi(v.meaning_hi || '');
                                  setVocExample(v.example || '');
                                  setVocExampleHi(v.example_hi || '');
                                }}
                              >
                                <Edit3 size={14} color="var(--navy)" />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={async () => {
                                  await api.deleteVocabulary(v.id);
                                  setSelectedVocabIds((prev) => prev.filter((id) => id !== v.id));
                                  onRefreshAll();
                                }}
                              >
                                <Trash2 size={14} color="var(--rose)" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
            </div>
          </div>
          );
        })()}

        {/* 7. BLOG CRUD */}
        {tab === 'blogs' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            <form className="card" onSubmit={handleSaveBlog}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>{editingBlogId ? 'Edit Blog Article' : 'Publish New Blog Article'}</h3>
                {editingBlogId && <button type="button" className="btn btn-ghost btn-sm" onClick={resetBlogForm}>Cancel</button>}
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                <input className="input" required value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} placeholder="Article Title" />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <select className="input" value={blogCategory} onChange={(e) => setBlogCategory(e.target.value)}>
                    {(blogCategories.length > 0
                      ? blogCategories.map((c) => c.name)
                      : ['Spoken English', 'Grammar & Writing', 'Confidence & Mindset', 'Career & Interview', 'Public Speaking', 'General']
                    ).map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                  <input className="input" value={blogTags} onChange={(e) => setBlogTags(e.target.value)} placeholder="Tags (comma separated)" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input className="input" value={blogAuthor} onChange={(e) => setBlogAuthor(e.target.value)} placeholder="Author" />
                  <input className="input" value={blogReadTime} onChange={(e) => setBlogReadTime(e.target.value)} placeholder="Read Time (e.g. 5 min read)" />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="input" value={blogCover} onChange={(e) => setBlogCover(e.target.value)} placeholder="Cover Image URL or Upload" />
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    Upload
                    <input type="file" accept="image/*" hidden onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setBlogCover)} />
                  </label>
                </div>
                <textarea className="input" required rows={2} value={blogExcerpt} onChange={(e) => setBlogExcerpt(e.target.value)} placeholder="Short excerpt (English)..." />
                <textarea className="input" required rows={5} value={blogContent} onChange={(e) => setBlogContent(e.target.value)} placeholder="Full article body (English)..." />

                <div style={{ padding: 12, borderRadius: 12, background: 'var(--cream)', border: '1px solid rgba(245, 158, 11, 0.45)', display: 'grid', gap: 8 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--navy)' }}>
                    Hinglish Version (Works automatically when visitor switches EN / Hinglish)
                  </div>
                  <input className="input" value={blogTitleHi} onChange={(e) => setBlogTitleHi(e.target.value)} placeholder="Hinglish Title (Optional — falls back to English if blank)" />
                  <textarea className="input" rows={2} value={blogExcerptHi} onChange={(e) => setBlogExcerptHi(e.target.value)} placeholder="Hinglish short excerpt (Optional)..." />
                  <textarea className="input" rows={4} value={blogContentHi} onChange={(e) => setBlogContentHi(e.target.value)} placeholder="Hinglish full article body (Optional)..." />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                  <input type="checkbox" checked={blogPublished} onChange={(e) => setBlogPublished(e.target.checked)} />
                  Published (visible on website)
                </label>
                <button type="submit" className="btn btn-primary btn-sm">
                  {editingBlogId ? 'Update Article' : 'Publish Article'}
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Manage Blog Categories (Add / Edit / Delete) */}
              <div className="card">
                <h3 style={{ marginTop: 0 }}>Manage Blog Categories ({blogCategories.length})</h3>
                <form onSubmit={handleSaveBlogCategory} style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                  <input
                    className="input"
                    style={{ flex: '1 1 170px' }}
                    required
                    value={blogCatInput}
                    onChange={(e) => setBlogCatInput(e.target.value)}
                    placeholder="Enter blog category name..."
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={14} /> {editingBlogCatId ? 'Update' : 'Add'}
                  </button>
                  {editingBlogCatId && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingBlogCatId(null);
                        setBlogCatInput('');
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </form>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {blogCategories.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        padding: '7px 10px',
                        borderRadius: 9,
                        background: 'var(--cream)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: '0.86rem' }}>{c.name}</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setEditingBlogCatId(c.id);
                            setBlogCatInput(c.name);
                          }}
                          title="Edit Category"
                        >
                          <Edit3 size={14} />
                        </button>
                        {c.name.toLowerCase() !== 'general' && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteBlogCategory(c)}
                            title="Delete Category"
                          >
                            <Trash2 size={14} color="var(--rose)" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 style={{ marginTop: 0 }}>All Blog Articles ({adminBlogs.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 440, overflowY: 'auto' }}>
                {adminBlogs.map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, background: 'var(--cream)' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{b.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>
                        {b.category} • {b.is_published ? 'Published' : 'Draft'}
                        {(b.title_hi || b.content_hi) ? ' • EN + Hinglish' : ' • EN'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingBlogId(b.id);
                          setBlogTitle(b.title);
                          setBlogTitleHi(b.title_hi || '');
                          setBlogCategory(b.category);
                          setBlogTags(b.tags || '');
                          setBlogAuthor(b.author);
                          setBlogReadTime(b.read_time);
                          setBlogCover(b.cover_image || '');
                          setBlogExcerpt(b.excerpt);
                          setBlogExcerptHi(b.excerpt_hi || '');
                          setBlogContent(b.content);
                          setBlogContentHi(b.content_hi || '');
                          setBlogPublished(Boolean(b.is_published));
                        }}
                      >
                        <Edit3 size={14} color="var(--navy)" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={async () => {
                          await api.deleteBlog(b.id);
                          loadAdminLists();
                          onRefreshAll();
                        }}
                      >
                        <Trash2 size={14} color="var(--rose)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. INQUIRIES */}
        {tab === 'inquiries' && (
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Contact Inquiries & Phone Quick-Join Requests</h3>
            <InquiryForwardSettingsBox settings={settings} onRefreshAll={onRefreshAll} notify={notify} />
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Name & Phone</th>
                    <th>Course / Message</th>
                    <th>Email Forward</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inquiries.map((inq) => (
                    <tr key={inq.id}>
                      <td>
                        <span className={`badge ${inq.inquiry_type === 'quick_join' ? 'badge-amber' : 'badge-navy'}`}>
                          {inq.inquiry_type === 'quick_join' ? 'Phone Join' : 'Contact'}
                        </span>
                      </td>
                      <td>
                        <strong>{inq.name || 'Visitor'}</strong><br />
                        <span style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>{inq.phone} {inq.email ? `• ${inq.email}` : ''}</span>
                      </td>
                      <td style={{ fontSize: '0.85rem' }}>
                        <strong>{inq.course_interest || inq.subject || 'General'}</strong><br />
                        {inq.message}
                      </td>
                      <td style={{ fontSize: '0.78rem' }}>
                        {inq.forward_status ? (
                          <div>
                            <span
                              className={`badge ${
                                inq.forward_status === 'sent' ? 'badge-emerald' : 'badge-amber'
                              }`}
                            >
                              {inq.forward_status === 'sent'
                                ? 'Forwarded'
                                : inq.forward_status === 'smtp_not_configured'
                                ? 'Needs SMTP'
                                : inq.forward_status}
                            </span>
                            {inq.forwarded_to && (
                              <div style={{ color: 'var(--slate)', marginTop: 2 }}>{inq.forwarded_to}</div>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--slate)' }}>—</span>
                        )}
                      </td>
                      <td>
                        <select
                          className="input"
                          style={{ padding: '6px 8px', fontSize: '0.82rem' }}
                          value={inq.status}
                          onChange={async (e) => {
                            await api.updateInquiryStatus(inq.id, e.target.value);
                            loadAdminLists();
                          }}
                        >
                          <option value="New">New</option>
                          <option value="Called">Called</option>
                          <option value="Joined">Joined</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: '#DC2626', borderColor: 'rgba(220, 38, 38, 0.35)' }}
                          onClick={async () => {
                            if (!window.confirm(`Permanently delete inquiry from "${inq.name || inq.phone}"?`)) return;
                            try {
                              await api.deleteInquiry(inq.id);
                              setInquiries((prev) => prev.filter((item) => item.id !== inq.id));
                              notify('Inquiry deleted permanently.');
                            } catch (err) {
                              notify(err.message || 'Failed to delete inquiry.');
                            }
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REVIEWS MANAGEMENT */}
        {tab === 'reviews' && <AdminReviewsTab notify={notify} onRefreshAll={onRefreshAll} />}

        {/* AI SPEAKING PARTNER SETTINGS & ANALYTICS */}
        {tab === 'speaking_partner' && <AdminSpeakingPartnerTab notify={notify} onRefreshAll={onRefreshAll} />}

        <AdminExtraTabs tab={tab} onRefreshAll={onRefreshAll} notify={notify} />
        {tab === 'challenges' && <AdminChallengesTab onRefreshAll={onRefreshAll} notify={notify} />}
        <AdminNewFeatureTabs tab={tab} onRefreshAll={onRefreshAll} notify={notify} />
      </div>
    </section>
  );
}
