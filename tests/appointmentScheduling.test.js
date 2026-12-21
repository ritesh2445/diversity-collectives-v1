import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_HIV_SCREENING_SLOTS,
  DEFAULT_FORM_SCHEMAS,
  getSlotAvailability,
  saveSiteFeatures,
  getSiteFeatures,
  getActiveBroadcastPopup
} from '../src/services/siteFeaturesStore.js';
import {
  DEFAULT_PAGE_BLOCKS,
  upgradeOrNormalizePageLayout
} from '../src/data/siteDefaults.js';
import { templateInquiryAcknowledgment } from '../worker/src/emailTemplates.js';

const ROOT = process.cwd();

describe('STI and HIV Screening Appointment Scheduling', () => {
  it('1. provides exactly 8 consecutive 30-minute slots from 3:00 PM to 7:00 PM', () => {
    assert.strictEqual(DEFAULT_HIV_SCREENING_SLOTS.length, 8);
    assert.deepStrictEqual(DEFAULT_HIV_SCREENING_SLOTS, [
      '3:00 PM – 3:30 PM',
      '3:30 PM – 4:00 PM',
      '4:00 PM – 4:30 PM',
      '4:30 PM – 5:00 PM',
      '5:00 PM – 5:30 PM',
      '5:30 PM – 6:00 PM',
      '6:00 PM – 6:30 PM',
      '6:30 PM – 7:00 PM'
    ]);
  });

  it('2. upgrades legacy 4-slot hourly config, strips removed fields, and enforces new form fields without assumed consent', () => {
    const updated = saveSiteFeatures({
      hivScreening: {
        bookingStatus: 'open',
        slotCapacity: 4,
        slots: [
          '3:00 PM – 4:00 PM',
          '4:00 PM – 5:00 PM',
          '5:00 PM – 6:00 PM',
          '6:00 PM – 7:00 PM'
        ]
      },
      formSchemas: {
        hiv_screening: {
          id: 'hiv_screening',
          fields: [
            { id: 'name', label: 'Name or Preferred Alias (Confidential)', type: 'text', required: true },
            { id: 'service', label: 'Screening / Consultation Requested', type: 'select', required: true, options: ['A'] },
            { id: 'preferredLanguage', label: 'Preferred Language for Counselor', type: 'select', required: false, options: ['English'] }
          ]
        }
      }
    });

    assert.deepStrictEqual(updated.hivScreening.slots, DEFAULT_HIV_SCREENING_SLOTS);
    assert.strictEqual(updated.hivScreening.slotCapacity, 1);
    const current = getSiteFeatures();
    const fields = current.formSchemas.hiv_screening.fields;
    assert.strictEqual(fields.some((f) => f.id === 'service'), false, 'Legacy service selector must be stripped');
    assert.strictEqual(fields.some((f) => f.id === 'preferredLanguage'), false, 'Preferred Language for Counselor must be stripped');

    const nameField = fields.find((f) => f.id === 'name');
    assert.strictEqual(nameField?.label, 'Preferred Name (Confidential)');

    const defaultFields = DEFAULT_FORM_SCHEMAS.hiv_screening.fields;
    for (const expectedId of ['phone', 'voicemailConsent', 'smsConsent', 'email', 'emailConsent']) {
      const f = defaultFields.find((item) => item.id === expectedId);
      assert.ok(f, `Expected field ${expectedId} in hiv_screening schema`);
      assert.strictEqual(f.required, true, `${expectedId} must be required`);
      if (expectedId.endsWith('Consent')) {
        assert.strictEqual(f.type, 'radio');
        assert.deepStrictEqual(f.options, ['Yes', 'No']);
        assert.strictEqual(f.defaultValue, undefined, `${expectedId} must not assume consent`);
      }
    }
  });

  it('3. marks database-booked slots as unavailable across page refreshes', () => {
    const avail = getSlotAvailability('hiv', '2026-12-07', getSiteFeatures(), {
      '3:30 PM – 4:00 PM': 1,
      '5:00 PM – 5:30 PM': 1
    });

    const slot330 = avail.find((s) => s.slot === '3:30 PM – 4:00 PM');
    const slot400 = avail.find((s) => s.slot === '4:00 PM – 4:30 PM');
    const slot500 = avail.find((s) => s.slot === '5:00 PM – 5:30 PM');

    assert.strictEqual(slot330.isFull, true);
    assert.strictEqual(slot330.remaining, 0);
    assert.strictEqual(slot500.isFull, true);
    assert.strictEqual(slot500.remaining, 0);
    assert.strictEqual(slot400.isFull, false);
    assert.strictEqual(slot400.remaining, 1);
  });

  it('4. confirmation email uses exact new subject and confirmed appointment copy', () => {
    const email = templateInquiryAcknowledgment({
      type: 'appointment',
      name: 'Jordan Rivera',
      subject: 'STI and HIV Screening Slot: 2026-12-07 (4:00 PM – 4:30 PM)',
      date: '2026-12-07',
      slot: '4:00 PM – 4:30 PM'
    });

    assert.strictEqual(email.subject, 'Confidential STI and HIV Screening Appointment Confirmation');
    assert.match(email.html, /successfully scheduled and confirmed/i);
    assert.match(email.html, /2026-12-07/);
    assert.match(email.html, /4:00 PM – 4:30 PM/);
    assert.match(email.html, /STI and HIV Screenings/);
    assert.match(email.html, /Privacy Notice:/);
    assert.match(email.html, /\(805\) 644-LGBT \(5428\)/);
    assert.doesNotMatch(email.html, /request received|pending approval|respond promptly/i);
    assert.doesNotMatch(email.text, /request received|pending approval|follow up shortly/i);
  });

  it('5. backend worker enforces atomic slot booking, GET availability, and no email on failed bookings', () => {
    const workerSrc = fs.readFileSync(path.join(ROOT, 'worker/src/index.js'), 'utf8');
    const apiSrc = fs.readFileSync(path.join(ROOT, 'src/services/api.js'), 'utf8');
    const panelSrc = fs.readFileSync(path.join(ROOT, 'src/components/AppointmentBookingPanel.jsx'), 'utf8');
    const pageSrc = fs.readFileSync(path.join(ROOT, 'src/pages/AppointmentBooking.jsx'), 'utf8');

    assert.ok(workerSrc.includes("pathname === '/api/inquiries' && request.method === 'GET'"), 'GET /api/inquiries availability route exists');
    assert.ok(workerSrc.includes('WHERE NOT EXISTS'), 'Atomic conditional INSERT prevents simultaneous double-booking');
    assert.ok(workerSrc.includes("Number(insertRes?.rowsAffected ?? 0) === 0"), 'Rejects concurrent conflict with 409 before sending email');
    assert.ok(apiSrc.includes('date,') && apiSrc.includes('slot,') && apiSrc.includes('subject,'), 'submitInquiry forwards date and slot to backend');
    assert.ok(apiSrc.includes('fetchAppointmentAvailability'), 'API client exposes fetchAppointmentAvailability');
    assert.ok(panelSrc.includes('fetchAppointmentAvailability'), 'AppointmentBookingPanel fetches live DB availability');
    assert.ok(pageSrc.includes('AppointmentBookingPanel'), 'AppointmentBooking page reuses AppointmentBookingPanel');
    assert.ok(!panelSrc.includes('Screening / Consultation Requested'), 'Removed Screening / Consultation Requested panel');
    assert.ok(!panelSrc.includes('Preferred Language for Counselor'), 'Removed Preferred Language for Counselor');
    assert.ok(workerSrc.includes('voicemailConsent') && workerSrc.includes('smsConsent') && workerSrc.includes('emailConsent'), 'Backend validates and stores communication preferences');
  });

  it('6. EventDetail testing experience uses Schedule an Appointment, SHINES@DiversityCollective.org, and removes Confirm RSVP & Email Ticket', () => {
    const eventDetailSrc = fs.readFileSync(path.join(ROOT, 'src/pages/EventDetail.jsx'), 'utf8');
    assert.ok(eventDetailSrc.includes('isTestingEvent'), 'Detects all testing/screening event slugs and /appointments links');
    assert.ok(eventDetailSrc.includes('Schedule an Appointment'), 'Main testing button says Schedule an Appointment');
    assert.ok(eventDetailSrc.includes('SHINES@DiversityCollective.org'), 'Contact Organizer links to SHINES@DiversityCollective.org for testing events');
    assert.ok(!eventDetailSrc.includes('Confirm RSVP & Email Ticket') && !eventDetailSrc.includes('Confidential Slot Booking System'), 'Testing events do not render duplicate booking boxes or RSVP & Email Ticket form');
  });

  it('7. Homepage places STI and HIV Screening immediately above Community Calendar and is editable/rearrangeable in Admin', () => {
    const homeSrc = fs.readFileSync(path.join(ROOT, 'src/pages/Home.jsx'), 'utf8');
    const sectionSrc = fs.readFileSync(path.join(ROOT, 'src/components/HivScreeningBookingSection.jsx'), 'utf8');
    const designEditorSrc = fs.readFileSync(path.join(ROOT, 'src/admin/components/DesignEditor.jsx'), 'utf8');

    const hivIdxInHome = homeSrc.indexOf('<HivScreeningBookingSection');
    const calIdxInHome = homeSrc.indexOf('<HomeCalendarSection');
    assert.ok(hivIdxInHome > 0 && calIdxInHome > hivIdxInHome, 'HivScreeningBookingSection appears immediately above HomeCalendarSection in Home.jsx');

    assert.ok(sectionSrc.includes('STI and HIV Screening'), 'Homepage section uses clear heading STI and HIV Screening');
    assert.ok(sectionSrc.includes('Schedule an Appointment'), 'Homepage section includes Schedule an Appointment button');
    assert.ok(sectionSrc.includes('to="/appointments"'), 'Homepage section CTA links to /appointments');
    assert.ok(!sectionSrc.includes('AppointmentBookingPanel'), 'Homepage section shows info + CTA only without inline form');
    assert.ok(sectionSrc.includes('data-block-id="block-hiv-screening"'), 'Homepage section supports Admin click-to-inspect & layout ordering');

    const hivBlockIdx = DEFAULT_PAGE_BLOCKS.findIndex((b) => b.type === 'hiv_screening');
    const calBlockIdx = DEFAULT_PAGE_BLOCKS.findIndex((b) => b.type === 'calendar_section');
    assert.ok(hivBlockIdx >= 0 && calBlockIdx === hivBlockIdx + 1, 'DEFAULT_PAGE_BLOCKS places hiv_screening immediately before calendar_section');

    // Legacy layout upgrade also inserts hiv_screening immediately before calendar_section
    const legacyWithoutHiv = DEFAULT_PAGE_BLOCKS.filter((b) => b.type !== 'hiv_screening');
    const upgraded = upgradeOrNormalizePageLayout(legacyWithoutHiv);
    const upHivIdx = upgraded.findIndex((b) => b.type === 'hiv_screening');
    const upCalIdx = upgraded.findIndex((b) => b.type === 'calendar_section');
    assert.ok(upHivIdx >= 0 && upCalIdx === upHivIdx + 1, 'upgradeOrNormalizePageLayout inserts hiv_screening before calendar_section');

    assert.ok(designEditorSrc.includes("selectedBlock?.type === 'hiv_screening'"), 'DesignEditor provides quick edit controls for hiv_screening block');
  });

  it('8. EventDetail and Community remove all RSVP/registration prompts while preserving calendar and info', () => {
    const eventDetailSrc = fs.readFileSync(path.join(ROOT, 'src/pages/EventDetail.jsx'), 'utf8');
    const communitySrc = fs.readFileSync(path.join(ROOT, 'src/pages/Community.jsx'), 'utf8');

    assert.ok(!eventDetailSrc.includes('Official Registration / RSVP'), 'Removed Official Registration / RSVP button from EventDetail');
    assert.ok(!eventDetailSrc.includes('Confirm RSVP & Email Ticket'), 'Removed Confirm RSVP & Email Ticket button from EventDetail');
    assert.ok(!eventDetailSrc.includes('RSVP for {event.title}'), 'Removed Event RSVP form from EventDetail');
    assert.ok(eventDetailSrc.includes('downloadIcsFile') && eventDetailSrc.includes('getGoogleCalendarUrl'), 'Preserved calendar functionality');

    assert.ok(!communitySrc.includes('Join Circle Online'), 'Removed Join Circle Online RSVP button from Community');
    assert.ok(!communitySrc.includes('Join This Community'), 'Removed Join This Community RSVP button from Community modal');
    assert.ok(!communitySrc.includes('Confirm & Join Community'), 'Removed Join Community RSVP modal');
    assert.ok(communitySrc.includes('No registration or RSVP required'), 'Community groups clearly indicate no RSVP required');
  });

  it('9. Custom CTA Management supports enable/disable, custom destinations, and promotes STI and HIV Screening on homepage', () => {
    const features = getSiteFeatures();
    const homepagePopup = getActiveBroadcastPopup([], features, new Date(), '/');
    assert.ok(homepagePopup, 'Default STI & HIV Screening CTA is active on homepage');
    assert.strictEqual(homepagePopup.ctaUrl, '/#sti-hiv-screening');
    assert.match(homepagePopup.title, /STI.*HIV Screening/i);

    const otherPagePopup = getActiveBroadcastPopup([], features, new Date(), '/events');
    assert.strictEqual(otherPagePopup, null, 'Homepage-only STI/HIV CTA does not override non-homepage routes');

    const disabledFeatures = {
      ...features,
      broadcastPopup: {
        ...features.broadcastPopup,
        customCtas: [
          {
            id: 'cta-disabled',
            enabled: false,
            heading: 'Disabled CTA',
            description: 'Should not show',
            buttonText: 'Go',
            destination: '/programs#shines',
            homepageOnly: false
          },
          {
            id: 'cta-external',
            enabled: true,
            heading: 'External Partner',
            description: 'Visit partner portal',
            buttonText: 'Open',
            destination: 'https://example.org/care',
            homepageOnly: false
          }
        ]
      }
    };
    const activeExternal = getActiveBroadcastPopup([], disabledFeatures, new Date(), '/programs');
    assert.strictEqual(activeExternal?.title, 'External Partner');
    assert.strictEqual(activeExternal?.ctaUrl, 'https://example.org/care');

    const studioSrc = fs.readFileSync(path.join(ROOT, 'src/admin/components/SiteFeaturesStudio.jsx'), 'utf8');
    assert.ok(studioSrc.includes('Custom Website CTAs &amp; Popups'), 'Admin Panel includes Custom CTA Management');
    assert.ok(studioSrc.includes('Add Custom CTA'), 'Admin Panel allows creating new CTAs');
  });

  it('10. supports PrEP Navigation appointment type, per-slot restrictions (both/sti/prep), and dynamic confirmation email', () => {
    const customFeatures = saveSiteFeatures({
      hivScreening: {
        slots: [...DEFAULT_HIV_SCREENING_SLOTS],
        slotCapacity: 1,
        slotTypes: {
          '3:00 PM – 3:30 PM': 'sti',
          '3:30 PM – 4:00 PM': 'prep',
          '4:00 PM – 4:30 PM': 'both'
        }
      }
    });

    // Default unspecified slots must default to 'both'
    assert.strictEqual(customFeatures.hivScreening.slotTypes['4:30 PM – 5:00 PM'], 'both');

    const stiSlots = getSlotAvailability('hiv', '2027-01-04', customFeatures, {}, 'sti');
    const prepSlots = getSlotAvailability('hiv', '2027-01-04', customFeatures, {}, 'prep');

    assert.strictEqual(stiSlots.find((s) => s.slot === '3:00 PM – 3:30 PM')?.isAllowedForType, true);
    assert.strictEqual(stiSlots.find((s) => s.slot === '3:30 PM – 4:00 PM')?.isAllowedForType, false);
    assert.strictEqual(stiSlots.find((s) => s.slot === '4:00 PM – 4:30 PM')?.isAllowedForType, true);

    assert.strictEqual(prepSlots.find((s) => s.slot === '3:00 PM – 3:30 PM')?.isAllowedForType, false);
    assert.strictEqual(prepSlots.find((s) => s.slot === '3:30 PM – 4:00 PM')?.isAllowedForType, true);
    assert.strictEqual(prepSlots.find((s) => s.slot === '4:00 PM – 4:30 PM')?.isAllowedForType, true);

    // Dynamic PrEP Navigation confirmation email
    const prepEmail = templateInquiryAcknowledgment({
      type: 'appointment',
      appointmentType: 'prep',
      service: 'PrEP Navigation',
      name: 'Taylor Cruz',
      subject: 'PrEP Navigation Slot: 2027-01-04 (3:30 PM – 4:00 PM)',
      date: '2027-01-04',
      slot: '3:30 PM – 4:00 PM'
    });
    assert.strictEqual(prepEmail.subject, 'Confidential PrEP Navigation Appointment Confirmation');
    assert.match(prepEmail.html, /PrEP Navigation/);
    assert.match(prepEmail.text, /Appointment Type: PrEP Navigation/);

    // Combined STI Screening + PrEP Navigation checkbox add-on
    const combinedSlots = getSlotAvailability('hiv', '2027-01-04', customFeatures, {}, 'sti_prep');
    assert.strictEqual(combinedSlots.find((s) => s.slot === '3:00 PM – 3:30 PM')?.isAllowedForType, false, 'STI-only slot excluded when PrEP add-on checked');
    assert.strictEqual(combinedSlots.find((s) => s.slot === '4:00 PM – 4:30 PM')?.isAllowedForType, true, 'Both slot allowed when PrEP add-on checked');

    const combinedEmail = templateInquiryAcknowledgment({
      type: 'appointment',
      appointmentType: 'sti_prep',
      service: 'STI Screening + PrEP Navigation',
      name: 'Taylor Cruz',
      subject: 'STI Screening + PrEP Navigation Slot: 2027-01-04 (4:00 PM – 4:30 PM)',
      date: '2027-01-04',
      slot: '4:00 PM – 4:30 PM'
    });
    assert.strictEqual(combinedEmail.subject, 'Confidential STI Screening & PrEP Navigation Appointment Confirmation');
    assert.match(combinedEmail.html, /STI Screening \+ PrEP Navigation/);
    assert.match(combinedEmail.text, /Appointment Type: STI Screening \+ PrEP Navigation/);

    const panelSrc = fs.readFileSync(path.join(ROOT, 'src/components/AppointmentBookingPanel.jsx'), 'utf8');
    assert.ok(panelSrc.includes('Would you like to receive PrEP Navigation?'), 'STI box includes highlighted PrEP Navigation checkbox');
    assert.ok(!panelSrc.includes('role="radiogroup" aria-label="Appointment Type"'), 'Separate PrEP radio selector removed');
  });
});
