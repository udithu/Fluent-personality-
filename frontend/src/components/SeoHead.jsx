import { useEffect } from 'react';

export const SITE_URL = 'https://fluentpersonality.com';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-banner.jpg`;

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function resolveAbsoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized}`;
}

export function buildOrganizationSchema(settings) {
  const sameAs = (settings?.social_links || [])
    .filter((s) => s?.enabled && s?.url && /^https?:\/\//i.test(s.url))
    .map((s) => s.url);

  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: settings?.brand_name || 'Fluent Personality',
    url: SITE_URL,
    logo: resolveAbsoluteUrl('/icon-512.png'),
    description:
      settings?.tagline ||
      'Think Better, Speak Better, Become Better. Practical Spoken English, Professional Writing, and Personality Development cohorts.',
    ...(sameAs.length > 0 ? { sameAs } : {})
  };
}

export function buildCoursesSchema(courses = [], settings) {
  if (!Array.isArray(courses) || courses.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Fluent Personality Courses',
    itemListElement: courses.map((course, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Course',
        name: course.title,
        description: course.short_desc || course.title,
        provider: {
          '@type': 'EducationalOrganization',
          name: settings?.brand_name || 'Fluent Personality',
          sameAs: SITE_URL
        },
        offers: {
          '@type': 'Offer',
          category: course.is_free || course.price_inr === 0 ? 'Free' : 'Paid',
          price: Number(course.price_inr || 0),
          priceCurrency: 'INR',
          availability: course.is_coming_soon ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
          url: `${SITE_URL}/courses`
        }
      }
    }))
  };
}

export function buildBreadcrumbSchema(route = '/') {
  const items = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }
  ];
  if (route && route !== '/' && ROUTE_SEO[route]) {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: ROUTE_SEO[route].title.split('|')[0].trim(),
      item: `${SITE_URL}${route}`
    });
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items
  };
}

export function buildFaqSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Does Fluent Personality offer free Spoken English courses?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes! Fluent Personality offers 100% free starter Spoken English and writing workshops alongside structured paid cohorts.'
        }
      },
      {
        '@type': 'Question',
        name: 'How can I practice English speaking daily on Fluent Personality?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use our Interactive Practice Lab for 60-second fluency drills with live filler-word detection, Writing Studio templates, Vocabulary Flip Cards, and the live English Room.'
        }
      },
      {
        '@type': 'Question',
        name: 'Do I receive a certificate after completing a course?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, learners can unlock and download a verified single-page PDF certificate from My Learning Portal once approved.'
        }
      }
    ]
  };
}

export function buildBlogPostingSchema(article, settings) {
  if (!article) return null;
  const slugPart = article.slug ? `/${article.slug}` : '';

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.excerpt || article.title,
    image: resolveAbsoluteUrl(article.cover_image || '/icon-512.png'),
    author: {
      '@type': 'Person',
      name: article.author || 'Fluent Personality Team'
    },
    publisher: {
      '@type': 'EducationalOrganization',
      name: settings?.brand_name || 'Fluent Personality',
      logo: {
        '@type': 'ImageObject',
        url: resolveAbsoluteUrl('/icon-512.png')
      }
    },
    datePublished: article.published_at || article.created_at || new Date().toISOString(),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/blog${slugPart}`
    }
  };
}

export const ROUTE_SEO = {
  '/': {
    title: 'Fluent Personality — Spoken English, Writing & Personality Development',
    description:
      'Think Better, Speak Better, Become Better. Join Fluent Personality for practical Spoken English, professional writing, communication skills, and confidence-building cohorts.',
    canonicalPath: '/',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/courses': {
    title: 'Spoken English, Writing & Personality Courses | Fluent Personality',
    description:
      'Explore structured Spoken English, English Writing, Communication & Personality Development courses and value combos with free and paid cohorts.',
    canonicalPath: '/courses',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/practice': {
    title: 'Speaking Practice Lab & Vocabulary Studio | Fluent Personality',
    description:
      'Practice daily English speaking prompts, master high-impact vocabulary flashcards, and track your fluency streak in the Fluent Personality Practice Lab.',
    canonicalPath: '/practice',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/quiz': {
    title: '2-Minute English Fluency Quiz | Fluent Personality',
    description:
      'Take the 2-minute English Fluency Assessment to discover your current communication level and get personalized course recommendations.',
    canonicalPath: '/quiz',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/mentors': {
    title: 'Expert Communication & English Mentors | Fluent Personality',
    description:
      'Meet the experienced Spoken English, soft skills, and personality development mentors guiding 18,500+ learners at Fluent Personality.',
    canonicalPath: '/mentors',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/showcase': {
    title: 'Student Transformation Videos & Gallery | Fluent Personality',
    description:
      'Watch real student speaking transformations, confidence milestones, and workshop highlights from Fluent Personality cohorts.',
    canonicalPath: '/showcase',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/blog': {
    title: 'Fluency Journal & Communication Blog | Fluent Personality',
    description:
      'Read actionable guides on Spoken English fluency, overcoming hesitation, professional email writing, interview prep, and confident body language.',
    canonicalPath: '/blog',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/speaking-material': {
    title: 'English Speaking Material & Fluency PDFs | Fluent Personality',
    description:
      'Browse and read curated English Speaking Material PDFs, daily conversation scripts, and fluency guides on Fluent Personality.',
    canonicalPath: '/speaking-material',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/chat': {
    title: 'English Room — Live English Chat | Fluent Personality',
    description:
      'Join the moderated English Room live chat on Fluent Personality to practice speaking and writing in real time with fellow learners.',
    canonicalPath: '/chat',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/challenges-leaderboard': {
    title: 'Joined Challenges Leaderboard | Fluent Personality',
    description:
      'Track daily English speaking challenge consistency, completed days, and top learner rankings on the Fluent Personality Joined Challenges Leaderboard.',
    canonicalPath: '/challenges-leaderboard',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/reviews': {
    title: 'Learner Reviews & Testimonials | Fluent Personality',
    description:
      'Read verified learner reviews and share your Fluent Personality spoken English, writing, and personality development experience.',
    canonicalPath: '/reviews',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/speaking-partner': {
    title: 'AI English Speaking Partner — Live Fluency Coach | Fluent Personality',
    description:
      'Practice spoken English anytime with our AI Speaking Partner featuring instant Say It Like This corrections, Standard & Casual accent modes, and voice feedback.',
    canonicalPath: '/speaking-partner',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/about': {
    title: 'About Fluent Personality — Our Mission & Teaching Philosophy',
    description:
      'Learn how Fluent Personality helps students and professionals think clearly, speak confidently, and build an impactful personality.',
    canonicalPath: '/about',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Fluent Personality',
    description:
      'Read the Fluent Personality Privacy Policy covering learner data protection, payments, cookies, and communication preferences.',
    canonicalPath: '/privacy-policy',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/cookie-policy': {
    title: 'Cookie Policy | Fluent Personality',
    description:
      'Read the Fluent Personality Cookie Policy covering essential session cookies, local storage, and theme preferences.',
    canonicalPath: '/cookie-policy',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/contact': {
    title: 'Contact & Direct Course Enrollment | Fluent Personality',
    description:
      'Get in touch with Fluent Personality for course guidance, batch timings, corporate communication training, or direct enrollment support.',
    canonicalPath: '/contact',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/complaint': {
    title: 'Anonymous Complaint & Safe Concern Box | Fluent Personality',
    description:
      'Raise any course, class, or platform concern 100% anonymously without login. Our team reviews and resolves every submission.',
    canonicalPath: '/complaint',
    ogType: 'website',
    robots: 'index,follow'
  },
  '/my-learning': {
    title: 'My Learning Portal | Fluent Personality',
    description: 'Access your enrolled Fluent Personality courses, practice logs, and certificates.',
    canonicalPath: '/my-learning',
    ogType: 'website',
    robots: 'noindex,nofollow'
  },
  '/admin': {
    title: 'Admin Panel | Fluent Personality',
    description: 'Fluent Personality administration dashboard.',
    canonicalPath: '/admin',
    ogType: 'website',
    robots: 'noindex,nofollow'
  }
};

export default function SeoHead({
  route = '/',
  title,
  description,
  canonicalPath,
  ogType,
  ogImage,
  robots,
  structuredData = null
}) {
  const base = ROUTE_SEO[route] || ROUTE_SEO['/'];
  const finalTitle = title || base.title;
  const finalDescription = description || base.description;
  const finalCanonical = `${SITE_URL}${canonicalPath || base.canonicalPath}`;
  const finalOgType = ogType || base.ogType || 'website';
  const finalOgImage = resolveAbsoluteUrl(ogImage);
  const finalRobots = robots || base.robots || 'index,follow';

  useEffect(() => {
    document.title = finalTitle;
    upsertMeta('name', 'description', finalDescription);
    upsertMeta('name', 'robots', finalRobots);
    upsertLink('canonical', finalCanonical);

    upsertMeta('property', 'og:site_name', 'Fluent Personality');
    upsertMeta('property', 'og:locale', 'en_IN');
    upsertMeta('property', 'og:title', finalTitle);
    upsertMeta('property', 'og:description', finalDescription);
    upsertMeta('property', 'og:type', finalOgType);
    upsertMeta('property', 'og:url', finalCanonical);
    upsertMeta('property', 'og:image', finalOgImage);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', finalTitle);
    upsertMeta('name', 'twitter:description', finalDescription);
    upsertMeta('name', 'twitter:image', finalOgImage);
  }, [finalTitle, finalDescription, finalRobots, finalCanonical, finalOgType, finalOgImage]);

  useEffect(() => {
    const scriptId = 'fp-structured-data';
    const existing = document.getElementById(scriptId);
    if (!structuredData || (Array.isArray(structuredData) && structuredData.length === 0)) {
      if (existing) existing.remove();
      return;
    }

    const script = existing || document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(structuredData);
    if (!existing) {
      document.head.appendChild(script);
    }

    return () => {
      const node = document.getElementById(scriptId);
      if (node) node.remove();
    };
  }, [structuredData]);

  return null;
}
