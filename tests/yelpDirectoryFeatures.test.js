import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { directoryService } from '../src/services/directoryService.js';

const originalFetch = globalThis.fetch;

describe('Yelp-Style Business Directory Features, Auto-Ratings & AirDrop Hype Engine', () => {
  beforeEach(() => {
    // Default to offline/unreachable API so unit tests 1-2 stay isolated from production
    globalThis.fetch = async () => {
      throw new Error('Network disabled in unit test');
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('1. Calculates overall rating automatically without displaying public review text', async () => {
    const testBizId = 'biz-test-rating-1';
    const initialStats = directoryService.getBusinessStats({ id: testBizId });
    const initialCount = initialStats.ratingCount;
    const initialRating = initialStats.rating;

    // Submit a 5-star rating
    const result = await directoryService.rateBusiness(testBizId, 5);
    assert.equal(result.ratingCount, initialCount + 1, 'Rating count must increment by 1');
    assert.ok(result.rating >= 1 && result.rating <= 5, 'Rating must remain between 1 and 5');

    const refreshedStats = directoryService.getBusinessStats({ id: testBizId });
    assert.equal(refreshedStats.ratingCount, initialCount + 1);
    assert.equal(refreshedStats.rating, result.rating);
  });

  it('2. Hype engine enforces 1 tap per client/IP and updates live hype score', async () => {
    const testBizId = 'biz-test-hype-1';
    const initialStats = directoryService.getBusinessStats({ id: testBizId });
    const initialHypes = initialStats.hypes;

    // First hype tap should succeed
    const firstHype = await directoryService.hypeBusiness(testBizId);
    assert.equal(firstHype.success, true);
    assert.equal(firstHype.alreadyHyped, false);
    assert.equal(firstHype.hypes, initialHypes + 1);

    // Second hype tap from the same user/IP must be prevented
    const secondHype = await directoryService.hypeBusiness(testBizId);
    assert.equal(secondHype.success, false);
    assert.equal(secondHype.alreadyHyped, true);
    assert.equal(secondHype.hypes, initialHypes + 1, 'Hype count must not increment again');
  });

  it('3. Operating hours evaluator accurately determines open/closed status', () => {
    const sampleBiz = {
      category: 'Dining & Coffee',
      weeklyHours: {
        mon: '8:00 AM – 8:00 PM',
        tue: '8:00 AM – 8:00 PM',
        wed: '8:00 AM – 8:00 PM',
        thu: '8:00 AM – 8:00 PM',
        fri: '8:00 AM – 9:00 PM',
        sat: '8:00 AM – 9:00 PM',
        sun: '9:00 AM – 6:00 PM'
      }
    };

    const status = directoryService.getOpenStatus(sampleBiz);
    assert.ok(typeof status.isOpen === 'boolean');
    assert.ok(status.statusText === 'Open Now' || status.statusText === 'Closed' || status.statusText === 'Open Today');
    assert.ok(status.detailText);
  });

  it('4. Bookmarks and favorites toggles save state reliably', () => {
    const testBizId = 'biz-test-fav-1';
    
    // Toggle on
    const isSaved = directoryService.toggleFavorite(testBizId);
    assert.equal(isSaved, true);
    assert.ok(directoryService.getSavedBusinesses().includes(testBizId));

    // Toggle off
    const isUnsaved = directoryService.toggleFavorite(testBizId);
    assert.equal(isUnsaved, false);
    assert.ok(!directoryService.getSavedBusinesses().includes(testBizId));
  });

  it('5. Generates valid Google Maps directions links', () => {
    const biz = {
      name: 'Beacon Coffee Company',
      address: '5777 Valentine Rd, Ventura, CA 93003',
      city: 'Ventura'
    };
    const url = directoryService.getDirectionsUrl(biz);
    assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query='));
    assert.match(url, /Valentine/i);
  });

  it('6. Displays server-provided ratings & hypes from other users and syncs live API responses', async () => {
    const serverBiz = {
      id: 'biz-shared-1',
      slug: 'shared-cafe',
      rating: 4.5,
      ratingCount: 8,
      hypes: 14,
      isHyped: false
    };

    const stats = directoryService.getBusinessStats(serverBiz);
    assert.equal(stats.rating, 4.5);
    assert.equal(stats.ratingCount, 8);
    assert.equal(stats.hypes, 14);
    assert.equal(stats.isHyped, false);

    globalThis.fetch = async (url) => {
      if (String(url).endsWith('/rate')) {
        return new Response(JSON.stringify({ success: true, rating: 4.6, ratingCount: 9 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      if (String(url).endsWith('/hype')) {
        return new Response(JSON.stringify({ success: true, hypes: 15 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('{}', { status: 404 });
    };

    const rateRes = await directoryService.rateBusiness('biz-shared-1', 5);
    assert.equal(rateRes.rating, 4.6);
    assert.equal(rateRes.ratingCount, 9);

    const hypeRes = await directoryService.hypeBusiness('biz-shared-1');
    assert.equal(hypeRes.success, true);
    assert.equal(hypeRes.hypes, 15);
  });

  it('7. Trusts server isHyped=false over stale localStorage lock-in', async () => {
    const bizId = 'biz-stale-lock-1';
    // Simulate a previous failed offline attempt that left a stale localStorage flag
    await directoryService.hypeBusiness(bizId);
    const localStats = directoryService.getBusinessStats({ id: bizId });
    assert.equal(localStats.isHyped, true);

    // When server payload explicitly reports isHyped: false, it must override & clear stale lock
    const serverStats = directoryService.getBusinessStats({
      id: bizId,
      hypes: 0,
      isHyped: false,
      rating: 0,
      ratingCount: 0
    });
    assert.equal(serverStats.isHyped, false);
    assert.equal(serverStats.hypes, 0);
  });
});
