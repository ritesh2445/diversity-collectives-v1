/**
 * Cloudflare Pages Middleware: Dynamic OpenGraph / Social Meta Injection
 *
 * Social crawlers (Facebook, iMessage, Twitter/X, WhatsApp, Slack) do not execute
 * client-side React. This middleware injects route-specific og:title, og:description,
 * og:url, and og:image (plus twitter:* equivalents) into HTML responses for shared
 * Event cards, Gallery photos, Memory Lane milestones, News articles, and Programs.
 */

const WORKER_SITE_STATE_URL = 'https://dcvc-api.diversity-collective-vc.workers.dev/api/site-state';
const AIDS_WALK_REDIRECT_URL = 'https://diversitycollective.org/events/mini-aids-walk-ventura-2026';
const DEFAULT_TITLE = 'Diversity Collective Ventura County | You Are Welcome Here';
const DEFAULT_DESC = 'Diversity Collective Ventura County is a 501(c)(3) nonprofit providing advocacy, visibility, safety, and wellness for the LGBTQ+ community throughout Ventura County.';
const DEFAULT_IMAGE_PATH = '/images/logo-square.png';

function isAidsWalkVenturaHost(hostname = '') {
  return /(^|\.)aidswalkventura\.[a-z0-9.-]+$/i.test(String(hostname || '').trim());
}

function toFacebookSafeImageUrl(absUrl) {
  if (!absUrl) return absUrl;
  if (absUrl.includes('cdn.sanity.io')) {
    const sep = absUrl.includes('?') ? '&' : '?';
    return absUrl.includes('fm=') ? absUrl : `${absUrl}${sep}fm=jpg&q=80&w=800`;
  }
  // Facebook, WhatsApp & iOS sharer frequently drop .webp or oversized og:image previews; serve as JPEG <=800px
  if (/\.webp(\?.*)?$/i.test(absUrl)) {
    return `https://wsrv.nl/?url=${encodeURIComponent(absUrl)}&output=jpg&w=800&q=80`;
  }
  return absUrl;
}

function toAbsolutePublicImageUrl(rawUrl, origin) {
  const clean = String(rawUrl || '').trim();
  if (!clean || clean.startsWith('data:')) {
    return `${origin}${DEFAULT_IMAGE_PATH}`;
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return toFacebookSafeImageUrl(clean);
  }
  if (clean.startsWith('/')) {
    return toFacebookSafeImageUrl(`${origin}${clean}`);
  }
  return toFacebookSafeImageUrl(`${origin}/${clean}`);
}

async function fetchLiveCmsData() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(WORKER_SITE_STATE_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 120, cacheEverything: true }
    });
    if (!res.ok) return null;
    const json = await res.json();
    const state = json?.data || json?.state || json;
    return state?.cmsData || state || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function resolveRouteMeta(url, cmsData) {
  const origin = url.origin.startsWith('http://127.0.0.1') || url.origin.startsWith('http://localhost')
    ? 'https://diversitycollective.org'
    : url.origin;
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const meta = {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESC,
    image: `${origin}${DEFAULT_IMAGE_PATH}`,
    url: `${origin}${url.pathname}${url.search}`
  };

  if (!cmsData || typeof cmsData !== 'object') return meta;

  if (pathname.startsWith('/events/')) {
    const slug = decodeURIComponent(pathname.slice('/events/'.length)).toLowerCase().trim();
    const events = Array.isArray(cmsData.events) ? cmsData.events : [];
    const match = events.find(
      (e) =>
        String(e?.slug || '').toLowerCase().trim() === slug ||
        String(e?.id || '').toLowerCase().trim() === slug ||
        String(e?.link || '').toLowerCase().trim() === `/events/${slug}`
    );
    if (match) {
      meta.title = `${match.title} | Diversity Collective Ventura County`;
      meta.description = match.description || match.tagline || DEFAULT_DESC;
      if (!match.hideImage) {
        const img = match.image || (Array.isArray(match.images) && match.images[0]);
        if (img) meta.image = toAbsolutePublicImageUrl(img, origin);
      }
    }
    return meta;
  }

  if (pathname === '/gallery') {
    const photoParam = (url.searchParams.get('photo') || '').toLowerCase().trim();
    if (photoParam) {
      const gallery = Array.isArray(cmsData.gallery) ? cmsData.gallery : [];
      const match = gallery.find(
        (p) =>
          String(p?.id || '').toLowerCase().trim() === photoParam ||
          String(p?.slug || '').toLowerCase().trim() === photoParam
      );
      if (match) {
        meta.title = `${match.title || 'Photo Archive'} | Diversity Collective Ventura County`;
        meta.description = match.description || DEFAULT_DESC;
        const img = match.imageUrl || match.image;
        if (img) meta.image = toAbsolutePublicImageUrl(img, origin);
      }
    }
    return meta;
  }

  if (pathname === '/about') {
    const milestoneParam = (url.searchParams.get('milestone') || '').toLowerCase().trim();
    if (milestoneParam) {
      const milestones = Array.isArray(cmsData.memoryLane) ? cmsData.memoryLane : [];
      const match = milestones.find(
        (m) =>
          String(m?.year || '').toLowerCase().trim() === milestoneParam ||
          String(m?.id || '').toLowerCase().trim() === milestoneParam
      );
      if (match) {
        meta.title = `${match.title || `Memory Lane (${match.year})`} | Diversity Collective Ventura County`;
        meta.description = match.description || DEFAULT_DESC;
        const img = match.image || match.imageUrl || (Array.isArray(match.images) && match.images[0]);
        if (img) meta.image = toAbsolutePublicImageUrl(img, origin);
      }
    }
    return meta;
  }

  if (pathname.startsWith('/news/')) {
    const slug = decodeURIComponent(pathname.slice('/news/'.length)).toLowerCase().trim();
    const news = Array.isArray(cmsData.news) ? cmsData.news : [];
    const match = news.find(
      (a) =>
        String(a?.slug || '').toLowerCase().trim() === slug ||
        String(a?.id || '').toLowerCase().trim() === slug
    );
    if (match) {
      meta.title = `${match.title} | Diversity Collective Ventura County`;
      meta.description = match.excerpt || match.description || DEFAULT_DESC;
      const img = match.image || (Array.isArray(match.images) && match.images[0]);
      if (img) meta.image = toAbsolutePublicImageUrl(img, origin);
    }
    return meta;
  }

  if (pathname.startsWith('/programs/')) {
    const slug = decodeURIComponent(pathname.slice('/programs/'.length)).toLowerCase().trim();
    const programs = Array.isArray(cmsData.programs) ? cmsData.programs : [];
    const match = programs.find(
      (p) =>
        String(p?.slug || '').toLowerCase().trim() === slug ||
        String(p?.id || '').toLowerCase().trim() === slug
    );
    if (match) {
      meta.title = `${match.title} | Diversity Collective Ventura County`;
      meta.description = match.summary || match.description || DEFAULT_DESC;
      const img = match.heroImage || match.image || (Array.isArray(match.images) && match.images[0]);
      if (img) meta.image = toAbsolutePublicImageUrl(img, origin);
    }
    return meta;
  }

  return meta;
}

export async function onRequest(context) {
  const { request } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') return context.next();

  const url = new URL(request.url);
  const path = url.pathname;
  if (
    path.startsWith('/api/') ||
    path.startsWith('/assets/') ||
    path.startsWith('/images/') ||
    /\.[a-zA-Z0-9]{2,6}$/.test(path)
  ) {
    return context.next();
  }

  if (isAidsWalkVenturaHost(url.hostname)) {
    return Response.redirect(AIDS_WALK_REDIRECT_URL, 302);
  }

  if (request.method !== 'GET') return context.next();

  const isDynamicShareRoute =
    path.startsWith('/events/') ||
    (path === '/gallery' && url.searchParams.has('photo')) ||
    (path === '/about' && url.searchParams.has('milestone')) ||
    path.startsWith('/news/') ||
    path.startsWith('/programs/');

  if (!isDynamicShareRoute) {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  const cmsData = await fetchLiveCmsData();
  const meta = resolveRouteMeta(url, cmsData);

  return new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(meta.title);
      }
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      }
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', meta.title);
      }
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      }
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', meta.url);
      }
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute('content', meta.image);
      }
    })
    .on('meta[property="og:image:secure_url"]', {
      element(el) {
        el.setAttribute('content', meta.image);
      }
    })
    .on('meta[property="og:image:width"]', {
      element(el) {
        el.remove();
      }
    })
    .on('meta[property="og:image:height"]', {
      element(el) {
        el.remove();
      }
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', meta.title);
      }
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', meta.description);
      }
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute('content', meta.image);
      }
    })
    .transform(response);
}
