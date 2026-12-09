import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { annualSignatureEvents, liveEvents } from '../src/data/dcvcData.js';
import { annualSignatureEvents as adminAnnualSignatureEvents } from '../admin/src/data/dcvcData.js';
import { cmsStore } from '../src/services/cmsStore.js';
import { TIER_CONFIGS } from '../src/data/appreciationTiers.js';
import { sanitizeSiteStatePatch } from '../worker/src/siteStateService.js';
import { assertUserCanPublishSiteState } from '../worker/src/sectionPermissions.js';

describe('DCVC Changes Version 4 Verification', () => {
  it('links AIDS Walk Ventura to its dedicated page and preserves removal of outdated mini-walk image', () => {
    const sig = annualSignatureEvents.find((e) => e.id === 'aids-walk-ventura');
    assert.ok(sig, 'AIDS Walk Ventura signature event should exist');
    assert.equal(sig.link, '/events/mini-aids-walk-ventura-2026');
    assert.equal(sig.image, '');
    assert.equal(sig.hideImage, true);

    const adminSig = adminAnnualSignatureEvents.find((e) => e.id === 'aids-walk-ventura');
    assert.ok(adminSig, 'Admin AIDS Walk Ventura signature event should exist');
    assert.equal(adminSig.link, '/events/mini-aids-walk-ventura-2026');
    assert.equal(adminSig.image, '');

    const liveWalk = liveEvents.find((e) => e.id === 'historical-mini-aids-walk-2026');
    assert.ok(liveWalk, 'AIDS Walk live event should exist');
    assert.equal(liveWalk.registrationUrl, null);
    assert.equal(liveWalk.image, '');
    assert.equal(liveWalk.hideImage, true);

    // Ensure EventDetail and SignatureEventSections include AIDS Walk Ventura
    const eventDetailSrc = fs.readFileSync(path.resolve('src/pages/EventDetail.jsx'), 'utf8');
    assert.ok(eventDetailSrc.includes("'aids-walk-ventura'"));
    assert.ok(eventDetailSrc.includes("'mini-aids-walk-ventura-2026'"));

    const sigSectionsSrc = fs.readFileSync(path.resolve('src/components/SignatureEventSections.jsx'), 'utf8');
    assert.ok(sigSectionsSrc.includes("slug === 'aids-walk-ventura' || slug === 'mini-aids-walk-ventura-2026'"));
  });

  it('normalizes stale /events links on AIDS Walk Ventura in cmsStore', () => {
    const testId = `aids-walk-ventura`;
    cmsStore.saveEvent({
      id: testId,
      slug: 'mini-aids-walk-ventura-2026',
      title: 'AIDS Walk Ventura',
      category: 'Signature Event',
      featured: true,
      link: '/events',
      signatureLink: '/events',
      image: '/images/botanical-flyer.jpg',
      status: 'published'
    });

    const sigs = cmsStore.getSignatureEvents();
    const walk = sigs.find((e) => e.id === testId || e.slug === 'mini-aids-walk-ventura-2026');
    assert.ok(walk, 'AIDS Walk should be in signature events');
    assert.equal(walk.link, '/events/mini-aids-walk-ventura-2026');
    assert.equal(walk.image, '');
    assert.equal(walk.hideImage, true);

    // Restore clean state
    cmsStore.saveData({
      ...cmsStore.data,
      events: (cmsStore.data.events || []).filter((e) => e.id !== testId)
    });
  });

  it('corrects venue text to "Oxnard Performing Arts" for Pride Prom and Transgender Day of Remembrance only', () => {
    const byId = Object.fromEntries(annualSignatureEvents.map((e) => [e.id, e]));
    assert.equal(byId['pride-prom'].location, 'Oxnard Performing Arts');
    assert.equal(byId['transgender-day-of-remembrance'].location, 'Oxnard Performing Arts');

    // Unrelated signature events must not be changed to Oxnard Performing Arts
    assert.notEqual(byId['diversity-gala'].location, 'Oxnard Performing Arts');
    assert.notEqual(byId['ventura-county-pride'].location, 'Oxnard Performing Arts');
    assert.notEqual(byId['world-aids-day'].location, 'Oxnard Performing Arts');
    assert.notEqual(byId['aids-walk-ventura'].location, 'Oxnard Performing Arts');

    const adminById = Object.fromEntries(adminAnnualSignatureEvents.map((e) => [e.id, e]));
    assert.equal(adminById['pride-prom'].location, 'Oxnard Performing Arts');
    assert.equal(adminById['transgender-day-of-remembrance'].location, 'Oxnard Performing Arts');

    const tdorLive = liveEvents.find((e) => e.id === 'historical-tdor-2026');
    assert.ok(tdorLive);
    assert.equal(tdorLive.location, 'Oxnard Performing Arts');

    const sigSectionsSrc = fs.readFileSync(path.resolve('src/components/SignatureEventSections.jsx'), 'utf8');
    assert.equal(sigSectionsSrc.includes('Palomino'), false);
  });

  it('preserves all 4 DCVC Appreciation Circles tiers and applies the updated lavender/purple styling', () => {
    const tiers = Object.values(TIER_CONFIGS);
    assert.equal(tiers.length, 4);
    assert.deepEqual(
      tiers.map((t) => [t.title, t.minAmount]),
      [
        ['Community Ally', 1],
        ['Pride Advocate', 50],
        ['Rainbow Champion', 150],
        ['Visionary Benefactor', 500]
      ]
    );

    const donateSrc = fs.readFileSync(path.resolve('src/pages/Donate.jsx'), 'utf8');
    assert.ok(donateSrc.includes('DCVC Appreciation Circles'));
    assert.ok(donateSrc.includes('Explore Interactive Card Preview'));
    assert.ok(donateSrc.includes('from-[#F4ECFA]'));
    assert.ok(donateSrc.includes('border-[#E4CCF2]'));
    assert.ok(donateSrc.includes('bg-[#5A1E65]'));
  });

  it('synchronizes updated Program and Community Group images into matching Events with legacy fallback images', () => {
    const customCdnUrl = 'https://cdn.jsdelivr.net/gh/ritesh2445/diversity-collectives-v1@main/public/images/media/test-sync-shines.webp';
    const customGroupUrl = 'https://cdn.jsdelivr.net/gh/ritesh2445/diversity-collectives-v1@main/public/images/media/test-sync-silver.webp';

    const prevPrograms = cmsStore.data.programs;
    const prevGroups = cmsStore.data.communityGroups;
    const prevEvents = cmsStore.data.events;

    try {
      cmsStore.saveProgram({
        id: 'prog-diversity-shines',
        slug: 'diversity-shines',
        title: 'Diversity SHINES',
        heroImage: customCdnUrl,
        images: [customCdnUrl]
      });

      cmsStore.saveCommunityGroup({
        id: 'cg-silver-collective',
        slug: 'silver-collective',
        name: 'Silver Collective',
        image: customGroupUrl,
        images: [customGroupUrl]
      });

      const events = cmsStore.getEvents();
      const screeningEvt = events.find((e) => e.slug === 'free-hiv-sti-screening-oct-2026');
      assert.ok(screeningEvt, 'Screening event should exist');
      assert.equal(screeningEvt.image, customCdnUrl);

      const silverEvt = events.find((e) => e.title === 'Silver Collective');
      assert.ok(silverEvt, 'Silver Collective event should exist');
      assert.equal(silverEvt.image, customGroupUrl);
    } finally {
      cmsStore.saveData({
        ...cmsStore.data,
        programs: prevPrograms,
        communityGroups: prevGroups,
        events: prevEvents
      });
    }
  });

  it('supports full CRUD for Special Engagements (Amplify Arts) in cmsStore', () => {
    const prevSpecial = cmsStore.data.specialEngagements;
    const prevDeleted = cmsStore.data.deletedSpecialEngagements;
    try {
      const initial = cmsStore.getSpecialEngagements();
      const amplify = initial.find((se) => se.id === 'amplify-arts');
      assert.ok(amplify, 'Amplify Arts should exist in default special engagements');

      cmsStore.saveSpecialEngagement({
        ...amplify,
        title: 'Amplify Arts Updated',
        host: 'Updated Partner Host',
        ctaText: 'Join Workshop'
      });

      const afterSave = cmsStore.getSpecialEngagements();
      const updated = afterSave.find((se) => se.id === 'amplify-arts');
      assert.equal(updated.title, 'Amplify Arts Updated');
      assert.equal(updated.host, 'Updated Partner Host');
      assert.equal(updated.ctaText, 'Join Workshop');
    } finally {
      cmsStore.saveData({
        ...cmsStore.data,
        specialEngagements: prevSpecial,
        deletedSpecialEngagements: prevDeleted
      });
    }
  });

  it('persists specialEngagements and deletedSpecialEngagements through worker site-state sanitization and RBAC', () => {
    const patch = {
      cmsData: {
        specialEngagements: [
          {
            id: 'amplify-arts',
            slug: 'amplify-arts',
            title: 'Amplify Arts Mobile Sync Test',
            host: 'DCVC Youth Arts',
            schedule: 'Fridays 5–8 PM',
            audience: 'Ages 13–24',
            description: 'Synced across desktop and mobile devices.',
            image: '/images/youth-umbrella.jpg',
            link: '/programs',
            ctaText: 'Join Collective'
          }
        ],
        deletedSpecialEngagements: ['old-collective']
      }
    };

    const rbacRes = assertUserCanPublishSiteState({ role: 'editor', allowedSections: ['programs'] }, patch);
    assert.equal(rbacRes.allowed, true, 'Editor with programs section access must be allowed to publish specialEngagements');

    const sanitized = sanitizeSiteStatePatch(patch, {});
    assert.ok(Array.isArray(sanitized.cmsData?.specialEngagements), 'Worker sanitizeCmsData must preserve specialEngagements');
    assert.equal(sanitized.cmsData.specialEngagements[0].title, 'Amplify Arts Mobile Sync Test');
    assert.deepEqual(sanitized.cmsData.deletedSpecialEngagements, ['old-collective']);
  });

  it('includes static OpenGraph image meta tags in index.html and normalizes relative ogImage paths', () => {
    const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
    assert.ok(html.includes('property="og:image" content="https://diversitycollective.org/images/hero-community.jpg"'));
    assert.ok(html.includes('name="twitter:image" content="https://diversitycollective.org/images/hero-community.jpg"'));

    const seoSrc = fs.readFileSync(path.resolve('src/utils/seo.js'), 'utf8');
    assert.ok(seoSrc.includes("rawOgImage.startsWith('/')"));
    assert.ok(seoSrc.includes("'og:image:secure_url'"));

    const cardSrc = fs.readFileSync(path.resolve('src/pages/AppreciationCard.jsx'), 'utf8');
    assert.ok(cardSrc.includes('renderCardToPngDataUrl'));
    assert.ok(cardSrc.includes('isPngDataUrlBlank'));
    assert.ok(cardSrc.includes('html2canvas'));

    const middlewareSrc = fs.readFileSync(path.resolve('functions/_middleware.js'), 'utf8');
    assert.ok(middlewareSrc.includes('HTMLRewriter'));
    assert.ok(middlewareSrc.includes("path.startsWith('/events/')"));
    assert.ok(middlewareSrc.includes("path === '/gallery'"));
    assert.ok(middlewareSrc.includes('og:image'));
  });
});
