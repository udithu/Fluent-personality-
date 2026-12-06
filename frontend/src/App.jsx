import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { COPY } from './i18n';
import Header from './components/Header';
import AutoPopupModal from './components/AutoPopupModal';
import Hero from './components/Hero';
import CourseCatalog from './components/CourseCatalog';
import SyllabusModal from './components/SyllabusModal';
import PracticeLab from './components/PracticeLab';
import FluencyQuiz from './components/FluencyQuiz';
import MentorsSection from './components/MentorsSection';
import ShowcaseSection from './components/ShowcaseSection';
import BlogSection from './components/BlogSection';
import ContactSection from './components/ContactSection';
import CartDrawer from './components/CartDrawer';
import AuthModal from './components/AuthModal';
import Footer from './components/Footer';
import GhostChatBanner from './components/GhostChatBanner';
import SpeakingPartnerBanner from './components/SpeakingPartnerBanner';
import ChallengesSection from './components/ChallengesSection';
import AnonymousComplaintSection from './components/AnonymousComplaintSection';
import ReviewsSection from './components/ReviewsSection';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import WordOfTheDayCard from './components/WordOfTheDayCard';

const StudentPortal = lazy(() => import('./components/StudentPortal'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const GhostChatRoom = lazy(() => import('./components/GhostChatRoom'));
const SpeakingMaterialPage = lazy(() => import('./components/SpeakingMaterialPage'));
const ChallengesLeaderboardPage = lazy(() => import('./components/ChallengesLeaderboardPage'));
const ReviewsPage = lazy(() => import('./components/ReviewsPage'));
const SpeakingPartnerPage = lazy(() => import('./components/SpeakingPartnerPage'));
const AnonymousComplaintPage = lazy(() => import('./components/AnonymousComplaintPage'));
const AboutPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.AboutPage })));
const PrivacyPolicyPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const CookiePolicyPage = lazy(() => import('./components/StaticPages').then((m) => ({ default: m.CookiePolicyPage })));
import SeoHead, {
  buildBlogPostingSchema,
  buildBreadcrumbSchema,
  buildCoursesSchema,
  buildFaqSchema,
  buildOrganizationSchema
} from './components/SeoHead';

const VALID_ROUTES = [
  '/',
  '/courses',
  '/practice',
  '/quiz',
  '/mentors',
  '/showcase',
  '/blog',
  '/speaking-material',
  '/chat',
  '/challenges-leaderboard',
  '/reviews',
  '/speaking-partner',
  '/contact',
  '/complaint',
  '/about',
  '/privacy-policy',
  '/cookie-policy',
  '/my-learning',
  '/admin'
];

const ROUTE_ALIASES = {
  '/practice-lab': '/practice',
  '/challenges': '/challenges-leaderboard',
  '/ai-speaking-partner': '/speaking-partner',
  '/anonymous-complaint': '/complaint'
};

function normalizeRoute(pathname) {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (clean.startsWith('/blog/') && clean.length > '/blog/'.length) {
    return clean;
  }
  const resolved = ROUTE_ALIASES[clean] || clean;
  return VALID_ROUTES.includes(resolved) ? resolved : '/';
}

function readSessionCache(key, fallback) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialPublicCache = readSessionCache('fp_public_cache', {});
  const [lang, setLang] = useState(() => localStorage.getItem('fp_lang') || 'en');
  const [theme, setTheme] = useState(() => localStorage.getItem('fp_theme') || 'light');
  const [currentRoute, setCurrentRoute] = useState(() => normalizeRoute(window.location.pathname));

  const [courses, setCourses] = useState(() => (Array.isArray(initialPublicCache.courses) ? initialPublicCache.courses : []));
  const [publicLoading, setPublicLoading] = useState(() => !(Array.isArray(initialPublicCache.courses) && initialPublicCache.courses.length > 0));
  const [categories, setCategories] = useState(() => (Array.isArray(initialPublicCache.categories) ? initialPublicCache.categories : []));
  const [speakingTopics, setSpeakingTopics] = useState([]);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [videos, setVideos] = useState(() => (Array.isArray(initialPublicCache.videos) ? initialPublicCache.videos : []));
  const [gallery, setGallery] = useState([]);
  const [vocabulary, setVocabulary] = useState([]);
  const [blogs, setBlogs] = useState(() => (Array.isArray(initialPublicCache.blogs) ? initialPublicCache.blogs : []));
  const [challengeLeaderboard, setChallengeLeaderboard] = useState(() => initialPublicCache.challengeLeaderboard || null);
  const [reviews, setReviews] = useState([]);
  const [reviewsStats, setReviewsStats] = useState({ count: 0, averageRating: 0 });
  const [fillerWords, setFillerWords] = useState([]);
  const [settings, setSettings] = useState(() => {
    let cachedAnn = {};
    try {
      cachedAnn = JSON.parse(sessionStorage.getItem('fp_announcement_cache') || '{}');
    } catch {
      cachedAnn = {};
    }
    return {
      brand_name: 'Fluent Personality',
      tagline: 'Think Better, Speak Better, Become Better.',
      logo_url: '/logo.jpg',
      trained_students_count: 18500,
      announcement_active: cachedAnn.announcement_active ?? false,
      announcement_text: cachedAnn.announcement_text || '',
      announcement_cta_text: cachedAnn.announcement_cta_text || 'Explore Courses',
      announcement_cta_link: cachedAnn.announcement_cta_link || '/courses',
      popup_enabled: false,
      popup_image: '',
      popup_title: '',
      popup_caption: '',
      popup_duration_seconds: 5,
      popup_link: '/courses',
      hero_highlights: Array.isArray(cachedAnn.hero_highlights) ? cachedAnn.hero_highlights : [],
      social_links: Array.isArray(cachedAnn.social_links) ? cachedAnn.social_links : []
    };
  });

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [syllabusCourse, setSyllabusCourse] = useState(null);

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('fp_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const [user, setUser] = useState(null);
  const [progress, setProgress] = useState(null);
  const [practiceLogs, setPracticeLogs] = useState([]);
  const [practiceTrash, setPracticeTrash] = useState([]);
  const [orders, setOrders] = useState([]);
  const [toast, setToast] = useState('');
  const [activeBlogArticle, setActiveBlogArticle] = useState(null);
  const [practiceTab, setPracticeTab] = useState(() => {
    try {
      const qTab = new URLSearchParams(window.location.search).get('tab');
      if (['speaking', 'writing', 'vocab', 'idioms', 'phrases'].includes(qTab)) {
        return qTab;
      }
    } catch {
      // ignore
    }
    return '';
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3400);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fp_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('fp_lang', lang);
    document.documentElement.lang = lang === 'hi' ? 'hi-Latn' : 'en';
  }, [lang]);

  // Dynamic Google Analytics 4 (GA4) loader & SPA pageview tracker
  useEffect(() => {
    const gaId = String(settings.ga_measurement_id || '').trim();
    if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId)) return;
    if (!window.__fpGaLoadedId) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', gaId, { send_page_view: false });
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(script);
      window.__fpGaLoadedId = gaId;
    }
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: currentRoute,
        page_location: window.location.href,
        page_title: document.title
      });
    }
  }, [settings.ga_measurement_id, currentRoute]);

  useEffect(() => {
    const onPop = () => setCurrentRoute(normalizeRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    localStorage.setItem('fp_cart', JSON.stringify(cart));
  }, [cart]);

  const loadPublicData = useCallback(async () => {
    try {
      const [cRes, sRes, mRes, vRes, gRes, vocRes, bRes, catRes, topRes, quizRes, chalRes, fwRes, revRes] = await Promise.all([
        api.getCourses(),
        api.getSettings(),
        api.getMentors(),
        api.getStudentVideos(),
        api.getGallery(),
        api.getVocabulary(),
        api.getBlogs(false),
        api.getCategories().catch(() => ({ categories: [] })),
        api.getTopics().catch(() => ({ topics: [] })),
        api.getQuizQuestions().catch(() => ({ questions: [] })),
        api.getChallengeLeaderboard().catch(() => null),
        api.getFillerWords(false).catch(() => ({ fillerWords: [] })),
        api.getReviews().catch(() => ({ reviews: [], stats: { count: 0, averageRating: 0 } }))
      ]);
      setCourses(cRes.courses || []);
      if (sRes.settings) {
        setSettings((prev) => ({ ...prev, ...sRes.settings }));
        try {
          sessionStorage.setItem(
            'fp_announcement_cache',
            JSON.stringify({
              announcement_active: sRes.settings.announcement_active,
              announcement_text: sRes.settings.announcement_text,
              announcement_cta_text: sRes.settings.announcement_cta_text,
              announcement_cta_link: sRes.settings.announcement_cta_link,
              hero_highlights: Array.isArray(sRes.settings.hero_highlights) ? sRes.settings.hero_highlights : [],
              social_links: Array.isArray(sRes.settings.social_links) ? sRes.settings.social_links : []
            })
          );
        } catch {
          // ignore storage errors
        }
      }
      setMentors(mRes.mentors || []);
      setVideos(vRes.videos || []);
      setGallery(gRes.photos || []);
      setVocabulary(vocRes.words || []);
      setBlogs(bRes.blogs || []);
      setCategories(catRes.categories || []);
      setSpeakingTopics(topRes.topics || []);
      setQuizQuestions(quizRes.questions || []);
      setChallengeLeaderboard(chalRes);
      setReviews(revRes?.reviews || []);
      setReviewsStats(revRes?.stats || { count: 0, averageRating: 0 });
      setFillerWords(fwRes?.fillerWords || []);
      try {
        sessionStorage.setItem(
          'fp_public_cache',
          JSON.stringify({
            courses: cRes.courses || [],
            categories: catRes.categories || [],
            videos: vRes.videos || [],
            blogs: (bRes.blogs || []).map((b) => ({
              ...b,
              cover_image: b.cover_image && b.cover_image.length < 4000 ? b.cover_image : ''
            })),
            challengeLeaderboard: chalRes
          })
        );
      } catch {
        // ignore quota errors
      }
    } catch (err) {
      console.error('Failed to load site data:', err);
    } finally {
      setPublicLoading(false);
    }
  }, []);

  const loadUserData = useCallback(async () => {
    const token = localStorage.getItem('fp_token');
    if (!token) return;
    try {
      const meRes = await api.me();
      setUser(meRes.user);
      const [progRes, pracRes, ordRes] = await Promise.all([
        api.getProgress(),
        api.getPracticeLogs(),
        api.getMyOrders()
      ]);
      setProgress(progRes);
      setPracticeLogs(pracRes.logs || []);
      setPracticeTrash(pracRes.trash || []);
      setOrders(ordRes.orders || []);
    } catch {
      localStorage.removeItem('fp_token');
      setUser(null);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
    loadUserData();
  }, [loadPublicData, loadUserData]);

  const handleNavigate = (path) => {
    const target = normalizeRoute(path);
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setActiveBlogArticle(null);
    setCurrentRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (course) => {
    if (course.is_coming_soon) {
      showToast('This course is coming soon and enrollment is not open yet.');
      return;
    }
    if (course.is_free || course.price_inr === 0) {
      handleEnrollFree(course);
      return;
    }
    if (!settings.payment_gateway?.configured) {
      showToast('Payment gateway is not configured yet. Please add an active gateway in Admin settings.');
      return;
    }
    setCart((prev) => {
      if (prev.find((item) => item.id === course.id)) return prev;
      return [...prev, { id: course.id, title: course.title, price_inr: course.price_inr, qty: 1 }];
    });
    showToast(`Added "${course.title.split(':')[0]}" to cart`);
    setCartOpen(true);
  };

  const handleEnrollFree = async (course) => {
    if (course.is_coming_soon) {
      showToast('This course is coming soon and enrollment is not open yet.');
      return;
    }
    if (!user) {
      showToast('Please login or register quickly to unlock your Free course!');
      setAuthOpen(true);
      return;
    }
    try {
      const res = await api.createOrder({
        items: [{ courseId: course.id, qty: 1 }],
        paymentMethod: 'free_enrollment'
      });
      await loadUserData();
      if (res?.alreadyEnrolled) {
        showToast(`You are already enrolled in "${course.title.split(':')[0]}"!`);
      } else {
        showToast(`Enrolled FREE in "${course.title.split(':')[0]}"! Confirmation email sent.`);
      }
      handleNavigate('/my-learning');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleUpdateQty = (id, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setCart((prev) => prev.map((item) => (item.id === id ? { ...item, qty: nextQty } : item)));
  };

  const handleRemoveCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLogout = (redirectPath = '/') => {
    localStorage.removeItem('fp_token');
    setUser(null);
    setProgress(null);
    setPracticeLogs([]);
    setOrders([]);
    if (redirectPath) handleNavigate(redirectPath);
    showToast('Logged out successfully.');
  };

  const copy = COPY[lang] || COPY.en;
  const enrolledIds = (progress?.enrolledCourses || []).map((c) => c.courseId);
  const masteredWords = progress?.masteredWords || [];

  const renderPage = () => {
    if (currentRoute === '/blog' || currentRoute.startsWith('/blog/')) {
      const activeSlug = currentRoute.startsWith('/blog/')
        ? decodeURIComponent(currentRoute.slice('/blog/'.length))
        : '';
      return (
        <BlogSection
          copy={copy}
          lang={lang}
          onToggleLang={setLang}
          blogs={blogs}
          loading={publicLoading}
          previewMode={false}
          activeSlug={activeSlug}
          onOpenArticle={(post) => handleNavigate(`/blog/${encodeURIComponent(post.slug || post.id)}`)}
          onBackToBlog={() => handleNavigate('/blog')}
          onBack={() => handleNavigate('/')}
          onActiveArticleChange={setActiveBlogArticle}
          standalone={true}
        />
      );
    }

    switch (currentRoute) {
      case '/courses':
        return (
          <CourseCatalog
            copy={copy}
            lang={lang}
            courses={courses}
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onViewSyllabus={setSyllabusCourse}
            onAddToCart={handleAddToCart}
            onEnrollFree={handleEnrollFree}
            enrolledIds={enrolledIds}
            paymentGateway={settings.payment_gateway}
            loading={publicLoading}
            standalone={true}
          />
        );
      case '/practice':
        return (
          <PracticeLab
            copy={copy}
            user={user}
            vocabCards={vocabulary}
            speakingTopics={speakingTopics}
            fillerWords={fillerWords}
            masteredWords={masteredWords}
            onMasteredChange={() => loadUserData()}
            onRequireAuth={() => setAuthOpen(true)}
            onLogSaved={() => loadUserData()}
            standalone={true}
            initialTab={practiceTab}
            onBack={() => handleNavigate('/')}
          />
        );
      case '/quiz':
        return <FluencyQuiz copy={copy} questions={quizQuestions} onAddToCart={handleAddToCart} standalone={true} />;
      case '/speaking-material':
        return <SpeakingMaterialPage copy={copy} />;
      case '/chat':
        return <GhostChatRoom copy={copy} onNavigate={handleNavigate} />;
      case '/challenges-leaderboard':
        return (
          <ChallengesLeaderboardPage
            leaderboard={challengeLeaderboard}
            copy={copy}
            onNavigate={handleNavigate}
          />
        );
      case '/reviews':
        return (
          <ReviewsPage
            copy={copy}
            reviews={reviews}
            stats={reviewsStats}
            courses={courses}
            onNavigate={handleNavigate}
            onShowToast={showToast}
          />
        );
      case '/speaking-partner':
        return (
          <SpeakingPartnerPage
            copy={copy}
            user={user}
            onRequireAuth={() => setAuthOpen(true)}
            onNavigate={handleNavigate}
            onShowToast={showToast}
          />
        );
      case '/mentors':
        return <MentorsSection copy={copy} mentors={mentors} standalone={true} />;
      case '/showcase':
        return <ShowcaseSection copy={copy} videos={videos} photos={gallery} loading={publicLoading} standalone={true} />;
      case '/blog':
        return (
          <BlogSection
            copy={copy}
            lang={lang}
            onToggleLang={setLang}
            blogs={blogs}
            loading={publicLoading}
            previewMode={false}
            onOpenArticle={(post) => handleNavigate(`/blog/${encodeURIComponent(post.slug || post.id)}`)}
            onActiveArticleChange={setActiveBlogArticle}
            onBack={() => handleNavigate('/')}
            standalone={true}
          />
        );
      case '/contact':
        return <ContactSection copy={copy} courses={courses} standalone={true} />;
      case '/complaint':
        return <AnonymousComplaintPage copy={copy} lang={lang} onNavigate={handleNavigate} />;
      case '/about':
        return <AboutPage settings={settings} onNavigate={handleNavigate} />;
      case '/privacy-policy':
        return <PrivacyPolicyPage settings={settings} onNavigate={handleNavigate} />;
      case '/cookie-policy':
        return <CookiePolicyPage settings={settings} onNavigate={handleNavigate} />;
      case '/my-learning':
        return (
          <StudentPortal
            copy={copy}
            user={user}
            progress={progress}
            practiceLogs={practiceLogs}
            practiceTrash={practiceTrash}
            orders={orders}
            settings={settings}
            onOpenAuth={() => setAuthOpen(true)}
            onLogout={() => handleLogout('/')}
            onRefreshProgress={loadUserData}
            onNavigateCourses={() => handleNavigate('/courses')}
          />
        );
      case '/admin':
        return (
          <AdminPanel
            user={user}
            courses={courses}
            categories={categories}
            mentors={mentors}
            videos={videos}
            gallery={gallery}
            vocabulary={vocabulary}
            settings={settings}
            onRefreshAll={() => {
              loadPublicData();
              loadUserData();
            }}
            onLoginSuccess={(loggedInUser) => {
              setUser(loggedInUser);
              loadUserData();
              showToast(`Welcome, ${loggedInUser.name}!`);
            }}
            onLogout={() => handleLogout(null)}
            onBackHome={() => handleNavigate('/')}
          />
        );
      case '/':
      default:
        return (
          <>
            <Hero copy={copy} settings={settings} onNavigate={handleNavigate} />
            <SpeakingPartnerBanner copy={copy} onOpen={() => handleNavigate('/speaking-partner')} />
            <GhostChatBanner copy={copy} onOpenChat={() => handleNavigate('/chat')} />
            <WordOfTheDayCard
              vocabulary={vocabulary}
              lang={lang}
              onExploreVocab={() => {
                setPracticeTab('vocab');
                handleNavigate('/practice');
              }}
            />
            <ChallengesSection leaderboard={challengeLeaderboard} copy={copy} onShowMore={() => handleNavigate('/challenges-leaderboard')} />
            <CourseCatalog
              copy={copy}
              lang={lang}
              courses={courses}
              categories={categories}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onViewSyllabus={setSyllabusCourse}
              onAddToCart={handleAddToCart}
              onEnrollFree={handleEnrollFree}
              enrolledIds={enrolledIds}
              paymentGateway={settings.payment_gateway}
              loading={publicLoading}
            />
            <AnonymousComplaintSection copy={copy} onOpenComplaint={() => handleNavigate('/complaint')} />
            <MentorsSection copy={copy} mentors={mentors} />
            <ShowcaseSection copy={copy} videos={videos} photos={gallery} loading={publicLoading} />
            <ReviewsSection
              copy={copy}
              reviews={reviews}
              stats={reviewsStats}
              onOpenReviews={() => handleNavigate('/reviews')}
              onWriteReview={() => {
                handleNavigate('/reviews');
                setTimeout(() => {
                  const el = document.getElementById('submit-review-form');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 220);
              }}
            />
            <PracticeLab
              copy={copy}
              user={user}
              vocabCards={vocabulary}
              speakingTopics={speakingTopics}
              fillerWords={fillerWords}
              masteredWords={masteredWords}
              onMasteredChange={() => loadUserData()}
              onRequireAuth={() => setAuthOpen(true)}
              onLogSaved={() => loadUserData()}
              onOpenVocabPage={(targetTab = 'vocab') => {
                setPracticeTab(targetTab || 'vocab');
                handleNavigate('/practice');
              }}
            />
            <BlogSection
              copy={copy}
              lang={lang}
              onToggleLang={setLang}
              blogs={blogs}
              loading={publicLoading}
              previewMode={true}
              onExploreMore={() => handleNavigate('/blog')}
              onOpenArticle={(post) => handleNavigate(`/blog/${encodeURIComponent(post.slug || post.id)}`)}
              onActiveArticleChange={setActiveBlogArticle}
            />
            <FluencyQuiz copy={copy} questions={quizQuestions} onAddToCart={handleAddToCart} />
            <ContactSection copy={copy} courses={courses} />
          </>
        );
    }
  };

  const isPrivateRoute = currentRoute === '/admin' || currentRoute === '/my-learning';
  const orgSchema = buildOrganizationSchema(settings);
  const breadcrumbSchema = buildBreadcrumbSchema(currentRoute);
  let seoProps = {
    route: currentRoute,
    structuredData: isPrivateRoute
      ? null
      : currentRoute === '/'
      ? [orgSchema, breadcrumbSchema, buildFaqSchema()]
      : [orgSchema, breadcrumbSchema]
  };

  if (activeBlogArticle) {
    const blogSchema = buildBlogPostingSchema(activeBlogArticle, settings);
    seoProps = {
      route: '/blog',
      title: `${activeBlogArticle.title} | Fluent Personality Blog`,
      description: activeBlogArticle.excerpt || activeBlogArticle.title,
      canonicalPath: `/blog${activeBlogArticle.slug ? `/${activeBlogArticle.slug}` : ''}`,
      ogType: 'article',
      ogImage: activeBlogArticle.cover_image,
      structuredData: blogSchema ? [orgSchema, blogSchema] : orgSchema
    };
  } else if (currentRoute === '/courses') {
    const coursesSchema = buildCoursesSchema(courses, settings);
    seoProps = {
      route: '/courses',
      structuredData: coursesSchema ? [orgSchema, coursesSchema] : orgSchema
    };
  }

  const isDedicatedFullPage =
    currentRoute === '/chat' ||
    currentRoute === '/speaking-partner' ||
    currentRoute === '/practice' ||
    currentRoute === '/blog' ||
    currentRoute.startsWith('/blog/');

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <SeoHead {...seoProps} />
      {!isDedicatedFullPage && (
        <Header
          copy={copy}
          lang={lang}
          setLang={setLang}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          cartCount={cart.reduce((a, b) => a + b.qty, 0)}
          onOpenCart={() => setCartOpen(true)}
          user={user}
          paymentGateway={settings.payment_gateway}
          onOpenAuth={() => setAuthOpen(true)}
          currentRoute={currentRoute}
          onNavigate={handleNavigate}
          settings={settings}
        />
      )}

      <main style={{ flex: 1, minHeight: '100dvh' }}>
        <Suspense
          fallback={
            <div className="container" style={{ padding: '48px 16px' }} aria-busy="true">
              <div className="skeleton-box" style={{ height: 220, width: '100%' }} />
            </div>
          }
        >
          {renderPage()}
        </Suspense>
      </main>

      {currentRoute !== '/admin' && !isDedicatedFullPage && (
        <AutoPopupModal settings={settings} onNavigate={handleNavigate} />
      )}

      {!isDedicatedFullPage && (
        <Footer copy={copy} settings={settings} onNavigate={handleNavigate} />
      )}

      <SyllabusModal
        copy={copy}
        course={syllabusCourse}
        isEnrolled={syllabusCourse ? enrolledIds.includes(syllabusCourse.id) : false}
        onOpenPortal={() => {
          setSyllabusCourse(null);
          handleNavigate('/my-learning');
        }}
        onClose={() => setSyllabusCourse(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        copy={copy}
        isOpen={cartOpen}
        onClose={() => {
          setCartOpen(false);
          if (user) loadUserData();
        }}
        cart={cart}
        courses={courses}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCart}
        onClearCart={() => setCart([])}
        user={user}
        paymentGateway={settings.payment_gateway}
        onOpenAuth={() => setAuthOpen(true)}
        onOrderSuccess={() => {
          loadUserData();
          handleNavigate('/my-learning');
        }}
      />

      <AuthModal
        copy={copy}
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          loadUserData();
          showToast(`Welcome, ${loggedInUser.name}!`);
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 120,
            maxWidth: 'min(420px, calc(100vw - 32px))',
            background: '#07172E',
            color: '#F8FAFC',
            padding: '13px 18px',
            borderRadius: 12,
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
            border: '1px solid rgba(245, 158, 11, 0.5)',
            borderLeft: '4px solid #F59E0B',
            fontWeight: 600,
            fontSize: '0.9rem',
            lineHeight: 1.45
          }}
        >
          {toast}
        </div>
      )}

      <FloatingWhatsApp settings={settings} currentRoute={currentRoute} lang={lang} />
    </div>
  );
}
