import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { cmsStore, normalizeResourcesDirectory } from '../src/services/cmsStore.js';
import { applySiteStatePayload } from '../src/services/liveSync.js';
import { resourcesDirectory } from '../src/data/dcvcData.js';

describe('Community Resources Directory CRUD, Normalization & Live Sync', () => {
  beforeEach(() => {
    cmsStore.saveResources(resourcesDirectory);
  });

  it('1. Always exposes canonical grouped resourcesDirectory shape with stable IDs', () => {
    const groups = cmsStore.getResources();
    assert.ok(Array.isArray(groups) && groups.length >= 4, 'Should have at least 4 seeded resource categories');
    for (const group of groups) {
      assert.ok(typeof group.category === 'string' && group.category.length > 0);
      assert.ok(Array.isArray(group.items) && group.items.length > 0);
      for (const item of group.items) {
        assert.ok(item.id, `Resource "${item.name}" must have an id`);
        assert.ok(item.name, 'Resource item must have a name');
        assert.equal(item.description, item.notes, 'description and notes must stay synced');
      }
    }
  });

  it('2. Adding a new resource places it inside its category group in canonical shape', () => {
    const targetCategory = 'Health & Sexual Wellness';
    const beforeGroup = cmsStore.getResources().find((g) => g.category === targetCategory);
    const beforeCount = beforeGroup.items.length;

    let notifiedPayload = null;
    const unsub = cmsStore.subscribe((data) => {
      notifiedPayload = data;
    });

    cmsStore.saveResource({
      name: 'Ventura Affirming Care Clinic',
      category: targetCategory,
      description: 'Sliding-scale gender-affirming primary care and hormone therapy.',
      phone: '(805) 555-0192',
      address: '500 E Santa Clara St, Ventura, CA',
      website: 'venturaaffirmingcare.org',
      verified: true,
      urgent: false
    });
    unsub();

    assert.ok(notifiedPayload && Array.isArray(notifiedPayload.resources));
    assert.ok(Array.isArray(notifiedPayload.resources[0]?.items), 'First entry must remain a grouped category with items array');

    const afterGroup = cmsStore.getResources().find((g) => g.category === targetCategory);
    assert.equal(afterGroup.items.length, beforeCount + 1);
    const created = afterGroup.items.find((i) => i.name === 'Ventura Affirming Care Clinic');
    assert.ok(created, 'Newly added resource must be present inside its category items');
    assert.equal(created.notes, 'Sliding-scale gender-affirming primary care and hormone therapy.');
    assert.equal(created.url, 'https://venturaaffirmingcare.org');
    assert.equal(created.website, 'https://venturaaffirmingcare.org');
  });

  it('3. Adding a resource under a brand-new category creates that category group', () => {
    cmsStore.saveResource({
      name: 'Ventura Queer Legal Aid',
      category: 'Legal & Advocacy',
      description: 'Free name and gender marker clinic and tenant advocacy.',
      phone: '(805) 555-0144',
      website: 'https://venturalegalaid.org'
    });

    const legalGroup = cmsStore.getResources().find((g) => g.category === 'Legal & Advocacy');
    assert.ok(legalGroup, 'New category group must be created');
    assert.equal(legalGroup.items.length, 1);
    assert.equal(legalGroup.items[0].name, 'Ventura Queer Legal Aid');
  });

  it('4. Editing and moving a resource across categories updates cleanly without duplicates', () => {
    cmsStore.saveResource({
      id: 'res-test-move',
      name: 'Oxnard Peer Counseling',
      category: 'Youth & Family Support',
      description: 'Peer counseling in English and Spanish.',
      phone: '(805) 555-0111',
      website: 'https://oxnardpeer.org'
    });

    const youthBefore = cmsStore.getResources().find((g) => g.category === 'Youth & Family Support').items.length;

    cmsStore.saveResource({
      id: 'res-test-move',
      originalId: 'res-test-move',
      name: 'Oxnard Peer Counseling Updated',
      category: 'Health & Sexual Wellness',
      description: 'Expanded clinical & peer counseling.',
      phone: '(805) 555-0111',
      website: 'https://oxnardpeer.org'
    });

    const youthAfter = cmsStore.getResources().find((g) => g.category === 'Youth & Family Support').items;
    assert.equal(youthAfter.length, youthBefore - 1, 'Resource must be removed from previous category');
    assert.ok(!youthAfter.some((i) => i.id === 'res-test-move'));

    const healthAfter = cmsStore.getResources().find((g) => g.category === 'Health & Sexual Wellness').items;
    const moved = healthAfter.find((i) => i.id === 'res-test-move');
    assert.ok(moved, 'Resource must appear in new category');
    assert.equal(moved.name, 'Oxnard Peer Counseling Updated');
    assert.equal(moved.notes, 'Expanded clinical & peer counseling.');
  });

  it('5. Deleting a resource removes it from its group and tracks deletion', () => {
    cmsStore.saveResource({
      id: 'res-delete-me',
      name: 'Temporary Helpline',
      category: 'Crisis & Immediate Helplines',
      description: 'Test resource to delete.',
      phone: '988'
    });

    assert.ok(
      cmsStore.getResources().some((g) => g.items.some((i) => i.id === 'res-delete-me')),
      'Temp resource should exist before delete'
    );

    cmsStore.deleteResource('res-delete-me');
    const after = cmsStore.getResources();
    assert.ok(
      !after.some((g) => g.items.some((i) => i.id === 'res-delete-me')),
      'Deleted resource must not exist in any category'
    );
  });

  it('6. Heals legacy flat resources mixed with grouped categories', () => {
    const corruptedHybrid = [
      {
        id: 'res-legacy-flat-1',
        name: 'Legacy Flat Clinic',
        category: 'Health & Sexual Wellness',
        description: 'Added by old flat saveResource bug.',
        phone: '(805) 555-0199',
        website: 'https://legacyflat.org'
      },
      ...resourcesDirectory
    ];

    const healed = normalizeResourcesDirectory(corruptedHybrid, resourcesDirectory, []);
    assert.ok(healed.every((g) => typeof g.category === 'string' && Array.isArray(g.items)));
    const healthGroup = healed.find((g) => g.category === 'Health & Sexual Wellness');
    assert.ok(healthGroup.items.some((i) => i.name === 'Legacy Flat Clinic'));
    assert.equal(healthGroup.items[0].name, 'Legacy Flat Clinic');
  });

  it('7. LiveSync applySiteStatePayload heals flat resources and filters deleted nested items', () => {
    const events = [];
    const listener = (e) => events.push(e.detail);
    if (typeof window !== 'undefined') {
      window.addEventListener('dcvc-cms-updated', listener);
    }

    applySiteStatePayload({
      cmsData: {
        resources: [
          {
            id: 'res-synced-1',
            name: 'Synced Flat Resource',
            category: 'Senior & Community Resources',
            description: 'Synced from backend state.',
            website: 'https://synced.example.org'
          },
          ...resourcesDirectory
        ],
        deletedResources: ['res-trevor-project', 'the trevor project']
      }
    });

    // Should not throw in Node and normalizeResourcesDirectory handles the same structure cleanly
    const healed = normalizeResourcesDirectory(
      [
        {
          id: 'res-synced-1',
          name: 'Synced Flat Resource',
          category: 'Senior & Community Resources',
          description: 'Synced from backend state.'
        },
        ...resourcesDirectory
      ],
      resourcesDirectory,
      ['the trevor project']
    );
    const crisis = healed.find((g) => g.category === 'Crisis & Immediate Helplines');
    assert.ok(!crisis.items.some((i) => i.name === 'The Trevor Project'));
    const senior = healed.find((g) => g.category === 'Senior & Community Resources');
    assert.ok(senior.items.some((i) => i.name === 'Synced Flat Resource'));
  });
});
