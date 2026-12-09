import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { communityDetailsData, getCommunityGroupData } from '../src/data/communityData.js';
import { communityGroups, programsList } from '../src/data/dcvcData.js';
import { classifyCalendarListing } from '../src/utils/eventDates.js';
import { templateInquiryAcknowledgment, templateAppointmentCancellationConfirmation } from '../worker/src/emailTemplates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

describe('Requested Website Updates Verification', () => {
  it('1. Group Contact Information uses designated emails only and removes generic info@ fallbacks', () => {
    assert.strictEqual(communityDetailsData['rainbow-umbrella'].contact, 'rainbowumbrella@diversitycollective.org');
    assert.strictEqual(communityDetailsData['little-unicorns'].contact, 'littleunicorns@diversitycollective.org');
    assert.strictEqual(communityDetailsData['transverse'].contact, 'info@thetransverse.net');

    for (const slug of ['queer-adulting', 'silver-collective', 'diversity-toastmasters', 'pflag-ventura', 'narcotics-anonymous']) {
      assert.strictEqual(communityDetailsData[slug].contact, '', `${slug} should not use generic info@`);
      const prog = programsList.find((p) => p.slug === slug);
      assert.ok(prog, `${slug} exists in programsList`);
      assert.strictEqual(prog.contactEmail, '', `${slug} in programsList should not use generic info@`);
    }

    for (const grp of communityGroups) {
      assert.notStrictEqual(grp.contact, 'info@diversitycollective.org', `${grp.name} should not use generic info@`);
    }

    const fallback = getCommunityGroupData('Custom Unlisted Group');
    assert.strictEqual(fallback.category, 'Affirming Community Group');
    assert.strictEqual(fallback.contact, '');
  });

  it('2. Community, Programs, and ProgramDetail remove Facilitated By, Affirming Community Circle, and missing-email contact links', () => {
    const communitySrc = fs.readFileSync(path.join(ROOT, 'src/pages/Community.jsx'), 'utf8');
    const programsSrc = fs.readFileSync(path.join(ROOT, 'src/pages/Programs.jsx'), 'utf8');
    const programDetailSrc = fs.readFileSync(path.join(ROOT, 'src/pages/ProgramDetail.jsx'), 'utf8');

    assert.ok(!communitySrc.includes('Facilitated By:'), 'Community.jsx removes Facilitated By section');
    assert.ok(!/affirming community circle/i.test(communitySrc), 'Community.jsx replaces Affirming Community Circle');
    assert.ok(communitySrc.includes('AFFIRMING COMMUNITY GROUP'), 'Community.jsx uses AFFIRMING COMMUNITY GROUP');
    assert.ok(!communitySrc.includes("group.contact || 'info@diversitycollective.org'"), 'Community.jsx removes info@ fallback');

    assert.ok(programsSrc.includes('prog.contactEmail'), 'Programs.jsx uses prog.contactEmail for Connect links');
    assert.ok(!programsSrc.includes('to="/contact"'), 'Programs.jsx Connect links no longer point to generic /contact');

    assert.ok(!programDetailSrc.includes('comm.contact || "info@diversitycollective.org"'), 'ProgramDetail.jsx removes info@ fallback');
    assert.ok(programDetailSrc.includes('{program.contactEmail && ('), 'ProgramDetail.jsx conditionally renders contact email and Contact Program Lead');
  });

  it('3. Events Calendar removes Direct Registration and RSVP labels/buttons/links', () => {
    const eventsSrc = fs.readFileSync(path.join(ROOT, 'src/pages/Events.jsx'), 'utf8');
    assert.ok(!eventsSrc.includes('Direct Registration'), 'Events.jsx removes Direct Registration');
    assert.ok(!eventsSrc.includes('External Registration'), 'Events.jsx removes External Registration');
    assert.ok(!eventsSrc.includes('Details & RSVP'), 'Events.jsx removes Details & RSVP');
    assert.ok(eventsSrc.includes('No registration or RSVP required'), 'Events.jsx states no registration or RSVP required');
  });

  it('4. Diversity Shines Program removes bilingual counselor claim and states English only', () => {
    const shines = programsList.find((p) => p.slug === 'diversity-shines');
    assert.ok(shines, 'Diversity SHINES exists in programsList');
    assert.ok(!shines.amenities.some((a) => /bilingual/i.test(a)), 'Diversity SHINES amenities do not claim bilingual counselors');
    assert.match(shines.description, /English only/i, 'Diversity SHINES description states services are offered in English only');

    const programDetailSrc = fs.readFileSync(path.join(ROOT, 'src/pages/ProgramDetail.jsx'), 'utf8');
    assert.match(programDetailSrc, /Services are offered in English only/i, 'ProgramDetail Diversity SHINES section states English only');
  });

  it('5. Safer Sex Kit Form removes Monday.com link and routes submissions to shines@diversitycollective.org', () => {
    const programDetailSrc = fs.readFileSync(path.join(ROOT, 'src/pages/ProgramDetail.jsx'), 'utf8');
    const workerSrc = fs.readFileSync(path.join(ROOT, 'worker/src/index.js'), 'utf8');

    assert.ok(!programDetailSrc.includes('wkf.ms'), 'ProgramDetail.jsx removes Monday.com wkf.ms link');
    assert.ok(!programDetailSrc.includes('monday.com'), 'ProgramDetail.jsx has no Monday.com reference');
    assert.ok(programDetailSrc.includes("type: 'safer_sex_kit'"), 'ProgramDetail.jsx submits safer_sex_kit via submitInquiry');
    assert.ok(workerSrc.includes("inquiryType === 'safer_sex_kit'"), 'worker routes safer_sex_kit inquiries');
    assert.ok(workerSrc.includes("'shines@diversitycollective.org'"), 'worker routes safer_sex_kit to shines@diversitycollective.org');

    const ack = templateInquiryAcknowledgment({
      type: 'safer_sex_kit',
      name: 'Jordan Lee',
      subject: 'Safer Sex Kit Mail Order'
    });
    assert.match(ack.subject, /Safer Sex Kit Mail Order Request/i);
  });

  it('6. Admin community resource submissions provide Approve, Reject, Edit, and Delete options', () => {
    const adminSrc = fs.readFileSync(path.join(ROOT, 'src/pages/Admin.jsx'), 'utf8');
    assert.ok(adminSrc.includes('handleApproveResourceInquiry'), 'Admin.jsx defines handleApproveResourceInquiry');
    assert.ok(adminSrc.includes('handleRejectResourceInquiry'), 'Admin.jsx defines handleRejectResourceInquiry');
    assert.ok(adminSrc.includes('handleSaveInquiryEdit'), 'Admin.jsx defines handleSaveInquiryEdit');
    assert.ok(adminSrc.includes('handleDeleteInquiry'), 'Admin.jsx defines handleDeleteInquiry');
    assert.ok(adminSrc.includes('<option value="approved">Approved</option>'), 'Admin.jsx includes approved status option for resource submissions');
    assert.ok(adminSrc.includes('<option value="rejected">Rejected</option>'), 'Admin.jsx includes rejected status option for resource submissions');
  });

  it('7. Calendar distinguishes Calendar Events, Special Engagements, and Holidays / Closures', () => {
    const standardEvt = classifyCalendarListing({ title: 'Pride Kickoff', category: 'Community' });
    const specialEng = classifyCalendarListing({ title: 'Amplify Arts', category: 'Special Engagement · Hosted Youth Arts' });
    const holidayEvt = classifyCalendarListing({ title: 'Thanksgiving Holiday', category: 'Holiday', isCancelled: true });

    assert.strictEqual(standardEvt.type, 'event');
    assert.strictEqual(standardEvt.label, 'Calendar Event');
    assert.strictEqual(specialEng.type, 'special_engagement');
    assert.strictEqual(specialEng.label, 'Special Engagement');
    assert.strictEqual(holidayEvt.type, 'holiday');
    assert.strictEqual(holidayEvt.label, 'Holiday / Closure');

    const calSrc = fs.readFileSync(path.join(ROOT, 'src/components/HomeCalendarSection.jsx'), 'utf8');
    assert.ok(calSrc.includes('CALENDAR_LISTING_META'), 'HomeCalendarSection renders listing type legend');
    assert.ok(calSrc.includes('classifyCalendarListing'), 'HomeCalendarSection classifies each calendar entry');
  });

  it('8. Self-service testing appointment cancellation works without contacting staff', () => {
    const ack = templateInquiryAcknowledgment({
      type: 'appointment',
      name: 'Alex Rivera',
      subject: 'STI and HIV Screening Slot: 2026-12-07 (3:00 PM – 3:30 PM)',
      date: '2026-12-07',
      slot: '3:00 PM – 3:30 PM',
      reference: 'appt-ref-123',
      email: 'alex@example.com'
    });
    assert.ok(ack.html.includes('Cancel Appointment Online'), 'Appointment confirmation email includes online cancel button');
    assert.ok(ack.html.includes('cancel=appt-ref-123'), 'Appointment confirmation email includes reference in cancel link');
    assert.ok(!ack.text.includes('call (805) 644-LGBT (5428) or email info@diversitycollective.org'), 'Appointment confirmation does not tell users to contact staff to cancel');

    const cancelEmail = templateAppointmentCancellationConfirmation({
      name: 'Alex Rivera',
      date: '2026-12-07',
      slot: '3:00 PM – 3:30 PM',
      reference: 'appt-ref-123'
    });
    assert.match(cancelEmail.subject, /Appointment Cancelled/i);

    const workerSrc = fs.readFileSync(path.join(ROOT, 'worker/src/index.js'), 'utf8');
    const panelSrc = fs.readFileSync(path.join(ROOT, 'src/components/AppointmentBookingPanel.jsx'), 'utf8');
    assert.ok(workerSrc.includes("pathname === '/api/appointments/cancel'"), 'Worker exposes POST /api/appointments/cancel');
    assert.ok(panelSrc.includes('cancelAppointment'), 'AppointmentBookingPanel calls cancelAppointment');
    assert.ok(panelSrc.includes('Cancel Appointment'), 'AppointmentBookingPanel renders Cancel Appointment tab');
  });
});
