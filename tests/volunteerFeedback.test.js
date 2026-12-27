import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_FORM_SCHEMAS, saveSiteFeatures } from '../src/services/siteFeaturesStore.js';
import { submitVolunteer } from '../src/services/api.js';
import {
  templateVolunteerAcknowledgment,
  templateVolunteerStaffNotification
} from '../worker/src/emailTemplates.js';

const ROOT = process.cwd();

describe('Volunteer Application — Elaine Ibarra Feedback Verification', () => {
  it('1. removes Full Legal Name, Areas of Interest, and General Availability from volunteer schema & legacy upgrades', () => {
    const schema = DEFAULT_FORM_SCHEMAS.volunteer;
    const ids = schema.fields.map((f) => f.id);

    assert.strictEqual(ids.includes('fullName'), false, 'Full Legal Name must be removed');
    assert.strictEqual(ids.includes('areasOfInterest'), false, 'Areas of Interest must be removed');
    assert.strictEqual(ids.includes('availability'), false, 'General Availability must be removed');
    assert.strictEqual(ids.includes('preferredName'), true, 'Preferred Name must remain');

    // Verify legacy v3 saved schema in CMS/localStorage upgrades cleanly and strips removed fields
    const upgraded = saveSiteFeatures({
      formSchemas: {
        volunteer: {
          id: 'volunteer',
          schemaVersion: 3,
          consentText: 'Old Code of Conduct text',
          fields: [
            { id: 'preferredName', label: 'Preferred Name', type: 'text', required: true },
            { id: 'pronouns', label: 'Pronouns', type: 'text', required: false, badge: 'Optional' },
            { id: 'fullName', label: 'Full Legal Name', type: 'text', required: true },
            { id: 'availability', label: 'General Availability', type: 'select', required: true },
            { id: 'areasOfInterest', label: 'Areas of Interest', type: 'checkbox_group', required: false },
            { id: 'email', label: 'Email Address', type: 'email', required: true }
          ]
        }
      }
    });
    const upgradedIds = upgraded.formSchemas.volunteer.fields.map((f) => f.id);
    assert.strictEqual(upgradedIds.includes('fullName'), false);
    assert.strictEqual(upgradedIds.includes('availability'), false);
    assert.strictEqual(upgradedIds.includes('areasOfInterest'), false);
    assert.strictEqual(upgradedIds.includes('opportunities'), true);
    assert.strictEqual(upgraded.formSchemas.volunteer.fields.find((f) => f.id === 'pronouns')?.badge, undefined);
  });

  it('2. replaces opportunity categories with AIDS Walk, Pride Prom, Pride, and Diversity Gala', () => {
    const oppField = DEFAULT_FORM_SCHEMAS.volunteer.fields.find((f) => f.id === 'opportunities');
    assert.ok(oppField, 'opportunities field must exist');
    assert.strictEqual(oppField.type, 'checkbox_group');
    assert.strictEqual(oppField.required, true);
    assert.deepStrictEqual(oppField.options, ['AIDS Walk', 'Pride Prom', 'Pride', 'Diversity Gala']);

    const volunteerSrc = fs.readFileSync(path.join(ROOT, 'src/pages/Volunteer.jsx'), 'utf8');
    assert.ok(!volunteerSrc.includes('Center Hospitality'), 'Old Center Hospitality card removed');
    assert.ok(!volunteerSrc.includes('Youth Mentorship'), 'Old Youth Mentorship card removed');
    assert.ok(!volunteerSrc.includes('Health & Outreach'), 'Old Health & Outreach card removed');
    for (const opt of ['AIDS Walk', 'Pride Prom', 'Pride', 'Diversity Gala']) {
      assert.ok(volunteerSrc.includes(opt), `Volunteer.jsx includes ${opt}`);
    }
  });

  it('3. keeps Pronouns non-mandatory and removes visible "Optional" label/badge', () => {
    const pronounsField = DEFAULT_FORM_SCHEMAS.volunteer.fields.find((f) => f.id === 'pronouns');
    assert.ok(pronounsField, 'pronouns field exists');
    assert.strictEqual(pronounsField.required, false, 'pronouns must remain non-mandatory');
    assert.strictEqual(pronounsField.badge, undefined, 'pronouns must not carry an Optional badge');
    assert.ok(!/optional/i.test(pronounsField.label), 'pronouns label must not contain Optional');
  });

  it('4. updates hero intro text without quotation marks or "youth peer circles" and links Privacy Policy without unverified Code of Conduct claim', () => {
    const volunteerSrc = fs.readFileSync(path.join(ROOT, 'src/pages/Volunteer.jsx'), 'utf8');
    assert.ok(!volunteerSrc.includes('"We do what we do, because of you."'), 'Quotation marks removed');
    assert.ok(volunteerSrc.includes('We do what we do, because of you.'), 'Sentiment preserved as ordinary copy');
    assert.ok(!volunteerSrc.includes('youth peer circles'), 'Removed "youth peer circles"');
    assert.ok(
      volunteerSrc.includes('Our volunteers are at the heart of our Community Resource Center, community programs, and festival events.'),
      'Exact replacement copy present'
    );
    assert.ok(volunteerSrc.includes('to="/privacy"'), 'Privacy Policy link present');
    assert.ok(!volunteerSrc.includes('Code of Conduct'), 'Does not claim applicants read an unverified Code of Conduct');
    assert.ok(volunteerSrc.includes('backgroundCheckConsent: false'), 'Consent checkbox unchecked by default');
  });

  it('5. validates submission (requires preferredName, valid email, consent; allows blank pronouns) and updates email templates cleanly', async () => {
    // Missing preferredName fails
    const badName = await submitVolunteer({
      preferredName: '',
      email: 'alex@example.com',
      opportunities: ['AIDS Walk'],
      backgroundCheckConsent: true
    });
    assert.strictEqual(badName.success, false);

    // Missing consent fails
    const badConsent = await submitVolunteer({
      preferredName: 'Alex',
      email: 'alex@example.com',
      opportunities: ['Pride'],
      backgroundCheckConsent: false
    });
    assert.strictEqual(badConsent.success, false);

    // Blank pronouns succeeds without legalName or availability
    const goodBlankPronouns = await submitVolunteer({
      preferredName: 'Alex',
      pronouns: '',
      email: 'alex@example.com',
      opportunities: ['AIDS Walk', 'Diversity Gala'],
      backgroundCheckConsent: true
    });
    assert.strictEqual(goodBlankPronouns.success, true);
    assert.strictEqual(goodBlankPronouns.data.preferredName, 'Alex');
    assert.strictEqual(goodBlankPronouns.data.pronouns, '');
    assert.deepStrictEqual(goodBlankPronouns.data.opportunities, ['AIDS Walk', 'Diversity Gala']);

    // Verify staff & applicant email templates contain Volunteer Opportunities and no Legal Name / Availability / Areas of Interest
    const staffMail = templateVolunteerStaffNotification({
      preferredName: 'Alex',
      pronouns: 'they/them',
      email: 'alex@example.com',
      phone: '(805) 555-0199',
      city: 'Ventura',
      opportunities: ['Pride Prom', 'Diversity Gala'],
      reference: 'vol-ref-123'
    });
    assert.match(staffMail.html, /Volunteer Opportunities:<\/strong> Pride Prom, Diversity Gala/);
    assert.ok(!staffMail.html.includes('Legal Name'), 'No Legal Name in staff email');
    assert.ok(!staffMail.html.includes('Availability:'), 'No Availability in staff email');
    assert.ok(!staffMail.html.includes('Areas of Interest:'), 'No Areas of Interest in staff email');

    const ackMail = templateVolunteerAcknowledgment({ preferredName: 'Alex' });
    assert.match(ackMail.html, /Community Resource Center, community programs, and festival events/);
    assert.ok(!ackMail.html.includes('Rainbow Umbrella & Little Unicorns'), 'No stale youth Live Scan callout in acknowledgment email');
  });
});
