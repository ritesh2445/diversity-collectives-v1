import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cmsStore } from '../src/services/cmsStore.js';

describe('Special Engagement Separate Pages & Community Info Button Controls', () => {
  it('routes every Special Engagement to its own /special-engagements/:slug page by default', () => {
    const engagements = cmsStore.getSpecialEngagements();
    assert.ok(engagements.length >= 2, 'Expected default special engagements');

    for (const eng of engagements) {
      assert.ok(eng.slug, 'Special engagement must have a slug');
      assert.equal(
        eng.link,
        `/special-engagements/${eng.slug}`,
        `Expected ${eng.id} to link to /special-engagements/${eng.slug}`
      );
    }
  });

  it('normalizes legacy /programs or /community links on Special Engagements to dedicated pages', () => {
    const prevSpecial = cmsStore.data.specialEngagements;
    try {
      cmsStore.saveSpecialEngagement({
        id: 'legacy-se-test',
        slug: 'legacy-se-test',
        title: 'Legacy SE Test',
        link: '/programs'
      });
      const saved = cmsStore.getSpecialEngagements().find((se) => se.id === 'legacy-se-test');
      assert.equal(saved.link, '/special-engagements/legacy-se-test');
    } finally {
      cmsStore.saveData({ ...cmsStore.data, specialEngagements: prevSpecial });
    }
  });

  it('allows editing and removing the Info/Google Form button on Community Groups without seed fallback restoring it', () => {
    const prevGroups = cmsStore.data.communityGroups;
    try {
      const groups = cmsStore.getCommunityGroups();
      const transverse = groups.find((g) => g.name.includes('Trans Peer Group'));
      assert.ok(transverse, 'Expected Trans Peer Group by The Transverse');
      assert.ok(transverse.externalLink.includes('forms.gle'), 'Expected default Google Form link');
      assert.equal(transverse.showExternalLink, true);

      // Edit label & URL
      cmsStore.saveCommunityGroup({
        ...transverse,
        externalLink: 'https://diversitycollective.org/community',
        externalLinkLabel: 'Learn More',
        showExternalLink: true
      });
      const edited = cmsStore.getCommunityGroups().find((g) => g.name.includes('Trans Peer Group'));
      assert.equal(edited.externalLink, 'https://diversitycollective.org/community');
      assert.equal(edited.externalLinkLabel, 'Learn More');
      assert.equal(edited.showExternalLink, true);

      // Remove Info button
      cmsStore.saveCommunityGroup({
        ...edited,
        externalLink: '',
        showExternalLink: false
      });
      const removed = cmsStore.getCommunityGroups().find((g) => g.name.includes('Trans Peer Group'));
      assert.equal(removed.externalLink, '');
      assert.equal(removed.showExternalLink, false);
    } finally {
      cmsStore.saveData({ ...cmsStore.data, communityGroups: prevGroups });
    }
  });
});
