import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generate2027CalendarData,
  mergeCmsEventsWith2027Calendar,
  MASTER_2027_REGULAR_PROGRAMS,
  MASTER_2027_SIGNATURE_EVENTS,
  MASTER_2027_SPECIAL_EVENTS
} from '../src/utils/annualCalendar2027.js';

describe('DCVC 2027 Annual Community Calendar Engine', () => {
  const data = generate2027CalendarData();

  it('generates exact 2027 occurrences for Little Unicorns (Last Saturday of every month, 1:00 PM – 3:00 PM)', () => {
    const lu = data.datedEvents.filter((e) => e.title === 'Little Unicorns');
    assert.strictEqual(lu.length, 12);
    assert.deepStrictEqual(
      lu.map((e) => e.isoDate),
      [
        '2027-01-30', '2027-02-27', '2027-03-27', '2027-04-24',
        '2027-05-29', '2027-06-26', '2027-07-31', '2027-08-28',
        '2027-09-25', '2027-10-30', '2027-11-27', '2027-12-25'
      ]
    );
    assert.strictEqual(lu[0].time, '1:00 PM – 3:00 PM');
    assert.strictEqual(lu[0].recurrenceLabel, 'Last Saturday of every month');
    assert.strictEqual(lu[0].classification, 'DCVC Program');
  });

  it('generates all 53 Fridays in 2027 for Rainbow Umbrella with website-filled 5:30 PM – 7:30 PM time', () => {
    const ru = data.datedEvents.filter((e) => e.title === 'Rainbow Umbrella');
    assert.strictEqual(ru.length, 53); // 2027 starts & ends on Friday (Jan 1 & Dec 31)
    assert.strictEqual(ru[0].isoDate, '2027-01-01');
    assert.strictEqual(ru[ru.length - 1].isoDate, '2027-12-31');
    assert.strictEqual(ru[0].time, '5:30 PM – 7:30 PM');
  });

  it('generates 12 First Mondays for Diversity SHINES and 12 Second Thursdays for Silver Collective', () => {
    const shines = data.datedEvents.filter((e) => e.title === 'Diversity SHINES');
    assert.strictEqual(shines.length, 12);
    assert.strictEqual(shines[0].isoDate, '2027-01-04');
    assert.strictEqual(shines[0].time, '3:00 PM – 7:00 PM');

    const silver = data.datedEvents.filter((e) => e.title === 'Silver Collective');
    assert.strictEqual(silver.length, 12);
    assert.strictEqual(silver[0].isoDate, '2027-01-14');
    assert.strictEqual(silver[0].time, '6:00 PM – 8:00 PM');
  });

  it('generates 24 occurrences for 1st & 3rd Wed (Queer Adulting) & 1st & 3rd Tue (Toastmasters), 12 for 2nd Tue (PFLAG), 52 Mondays (NA), and 26 biweekly Sundays (Trans Peer Group)', () => {
    const qa = data.datedEvents.filter((e) => e.title === 'Queer Adulting Group');
    assert.strictEqual(qa.length, 24);
    assert.strictEqual(qa[0].isoDate, '2027-01-06');
    assert.strictEqual(qa[1].isoDate, '2027-01-20');
    assert.strictEqual(qa[0].time, '7:00 PM – 9:00 PM');

    const tm = data.datedEvents.filter((e) => e.title === 'Diversity Toastmasters');
    assert.strictEqual(tm.length, 24);
    assert.strictEqual(tm[0].isoDate, '2027-01-05');
    assert.strictEqual(tm[1].isoDate, '2027-01-19');
    assert.strictEqual(tm[0].time, '6:30 PM – 8:00 PM');

    const pflag = data.datedEvents.filter((e) => e.title === 'PFLAG Ventura Chapter');
    assert.strictEqual(pflag.length, 12);
    assert.strictEqual(pflag[0].isoDate, '2027-01-12');
    assert.strictEqual(pflag[0].time, '6:30 PM – 8:00 PM');

    const na = data.datedEvents.filter((e) => e.title === 'Narcotics Anonymous');
    assert.strictEqual(na.length, 52);
    assert.strictEqual(na[0].time, '7:00 PM – 8:30 PM');

    const tp = data.datedEvents.filter((e) => e.title === 'Trans Peer Group');
    assert.strictEqual(tp.length, 26);
    assert.strictEqual(tp[0].isoDate, '2027-01-10'); // 14 days after 2026-12-27
    assert.strictEqual(tp[1].isoDate, '2027-01-24');
    assert.strictEqual(tp[0].time, '4:00 PM');
  });

  it('never invents dates for Coming Soon (Mens Collective), month-only Signature Events, or Special Events', () => {
    const mensDated = data.datedEvents.filter((e) => e.title === "Men's Collective");
    assert.strictEqual(mensDated.length, 0);
    assert.strictEqual(data.comingSoonPrograms.length, 1);
    assert.strictEqual(data.comingSoonPrograms[0].title, "Men's Collective");

    // Month-only Signature Events remain undated in May (4) and July (6)
    assert.strictEqual(data.undatedByMonth[4].length, 3); // Diversity Gala, Pride Prom, AIDS Walk Ventura
    assert.strictEqual(data.undatedByMonth[6].length, 1); // Ventura County Pride
    assert.strictEqual(data.datedEvents.some((e) => e.title === 'Diversity Gala'), false);
    assert.strictEqual(data.datedEvents.some((e) => e.title === 'Ventura County Pride'), false);

    // Confirmed Signature Events are placed on their exact dates
    const tdor = data.datedEvents.find((e) => e.title === 'Transgender Day of Remembrance');
    assert.strictEqual(tdor?.isoDate, '2027-11-20');
    assert.strictEqual(tdor?.time, '7:00 PM – 9:00 PM');

    const wad = data.datedEvents.find((e) => e.title === 'World AIDS Day');
    assert.strictEqual(wad?.isoDate, '2027-12-01');
    assert.strictEqual(wad?.time, '6:00 PM – 8:00 PM');

    // Special events remain undated
    assert.deepStrictEqual(MASTER_2027_SPECIAL_EVENTS.map((s) => s.title), ['Comedy Night', 'Monthly Mixers']);
  });

  it('prevents duplicate occurrences when merged with Admin CMS events and preserves Admin overrides', () => {
    const adminOverride = {
      id: 'admin-custom-lu',
      title: 'Little Unicorns',
      isoDate: '2027-01-30',
      time: '2:00 PM – 4:00 PM',
      recurrenceLabel: 'Last Thursday of every month',
      isCancelled: true,
      cancellationNotice: 'Moved for special event'
    };
    const mergedOnce = mergeCmsEventsWith2027Calendar([adminOverride]);
    const mergedTwice = mergeCmsEventsWith2027Calendar(mergedOnce);

    const jan30Lu = mergedOnce.filter((e) => e.title === 'Little Unicorns' && e.isoDate === '2027-01-30');
    assert.strictEqual(jan30Lu.length, 1, 'Must never duplicate matching date+title');
    assert.strictEqual(jan30Lu[0].id, 'admin-custom-lu', 'Admin CMS record takes precedence');
    assert.strictEqual(jan30Lu[0].isCancelled, true);
    assert.strictEqual(jan30Lu[0].recurrenceLabel, 'Last Saturday of every month', 'Stale Last Thursday label normalized');
    assert.strictEqual(mergedTwice.length, mergedOnce.length, 'Repeated merges must be idempotent');
    assert.strictEqual(MASTER_2027_REGULAR_PROGRAMS.length, 10);
    assert.strictEqual(MASTER_2027_SIGNATURE_EVENTS.length, 6);
  });

  it('automatically repeats custom Admin recurring rules (e.g. 2nd Saturday every month) across all of 2027 until cancelled', () => {
    const customSaturdayRule = {
      id: 'admin-sat-club',
      name: 'Community Art Jam',
      dayOfWeek: 6, // Saturday
      recurrence: [2], // 2nd Saturday of every month
      recurrenceLabel: '2nd Saturday of Every Month',
      time: '2:00 PM – 4:00 PM',
      cancelledDates: ['2027-07-10']
    };
    const merged = mergeCmsEventsWith2027Calendar([], [customSaturdayRule]);
    const artJam = merged.filter((e) => e.title === 'Community Art Jam');
    assert.strictEqual(artJam.length, 11, 'Generates all 12 2nd Saturdays minus 1 cancelled date');
    assert.strictEqual(artJam[0].isoDate, '2027-01-09');
    assert.strictEqual(artJam.some((e) => e.isoDate === '2027-07-10'), false);

    // When cancelled completely, generates zero occurrences
    const mergedCancelled = mergeCmsEventsWith2027Calendar([], [{ ...customSaturdayRule, isCancelled: true }]);
    assert.strictEqual(mergedCancelled.filter((e) => e.title === 'Community Art Jam').length, 0);
  });

  it('never duplicates 2027 master-list programs when legacy weekly schedule or CMS screening events are merged', () => {
    const legacyWeekly = [
      { id: 'prog-little-unicorns-saturday', name: 'Little Unicorns', dayOfWeek: 6, recurrence: 'every', time: '' },
      { id: 'prog-transverse-sunday', name: 'Transverse', dayOfWeek: 0, recurrence: 'every', time: '' }
    ];
    const cmsOverlap = [
      { id: 'cms-shines-jan4', title: 'Free Confidential HIV & STI Screenings', isoDate: '2027-01-04', time: '3:00 PM — 7:00 PM' }
    ];
    const merged = mergeCmsEventsWith2027Calendar(cmsOverlap, legacyWeekly);
    // Little Unicorns must ONLY appear on the 12 Last Saturdays, never every Saturday
    const lu = merged.filter((e) => e.title === 'Little Unicorns');
    assert.strictEqual(lu.length, 12);
    // Transverse/Trans Peer Group must ONLY appear on the 26 biweekly Sundays, never every Sunday
    const tp = merged.filter((e) => /trans/i.test(e.title) && !/remembrance/i.test(e.title));
    assert.strictEqual(tp.length, 26);
    // Jan 4 must have only ONE SHINES/screening entry, not both
    const jan4Shines = merged.filter((e) => e.isoDate === '2027-01-04' && (/shines|hiv/i.test(e.title)));
    assert.strictEqual(jan4Shines.length, 1);
  });

  it('recurs indefinitely into 2028, 2029, and future years while supporting single-date cancel and single-date reschedule overrides', () => {
    const merged2028 = mergeCmsEventsWith2027Calendar(
      [
        // Single-date cancel on Jan 29, 2028 ONLY (Last Saturday of Jan 2028)
        { id: 'cancel-lu-jan28', title: 'Little Unicorns', isoDate: '2028-01-29', isCancelled: true, cancellationNotice: 'Holiday closure' },
        // Single-date reschedule of Feb 26, 2028 -> Feb 19, 2028 ONLY
        { id: 'move-lu-feb28', title: 'Little Unicorns', isoDate: '2028-02-19', rescheduledFromIso: '2028-02-26', isRescheduled: true, time: '1:00 PM – 3:00 PM' }
      ],
      [],
      2028
    );

    const lu2028 = merged2028.filter((e) => e.title === 'Little Unicorns');
    assert.strictEqual(lu2028.length, 12, 'All 12 months of 2028 populated');
    assert.strictEqual(lu2028.find((e) => e.isoDate === '2028-01-29')?.isCancelled, true, 'Only Jan 29 cancelled');
    assert.strictEqual(lu2028.some((e) => e.isoDate === '2028-02-26'), false, 'Original moved date Feb 26 suppressed');
    assert.strictEqual(lu2028.some((e) => e.isoDate === '2028-02-19'), true, 'Rescheduled date Feb 19 present');
    assert.strictEqual(lu2028.find((e) => e.isoDate === '2028-03-25')?.isCancelled, false, 'Future 2028 dates remain active');

    // Biweekly Trans Peer Group continues seamlessly from 2027-12-26 -> 2028-01-09
    const tp2028 = merged2028.filter((e) => e.title === 'Trans Peer Group');
    assert.strictEqual(tp2028[0].isoDate, '2028-01-09');
    assert.ok(tp2028.length >= 26);

    // 2029 also populates automatically without any separate year config
    const merged2029 = mergeCmsEventsWith2027Calendar([], [], 2029);
    assert.strictEqual(merged2029.filter((e) => e.title === 'Silver Collective').length, 12);
    assert.strictEqual(merged2029.find((e) => e.title === 'World AIDS Day')?.isoDate, '2029-12-01');
  });
});
