/**
 * Diversity Collective Ventura County — Recurring Programs & Weekly Calendar Engine
 * Implements deterministic monthly occurrence logic (1st, 2nd, 3rd occurrence of weekdays)
 * and chronological week aggregation for public calendars and homepage spotlights.
 */

export const DEFAULT_WEEKLY_SCHEDULE = [
  {
    id: 'prog-na-monday',
    name: 'Narcotics Anonymous',
    dayOfWeek: 1, // Monday
    dayName: 'Monday',
    recurrence: 'every',
    recurrenceLabel: 'Every Monday',
    time: '6:00 PM',
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Recovery & Peer Support',
    description: 'LGBTQ+ welcoming recovery meeting providing fellowship, mutual support, and hope for individuals on the journey of recovery.',
    link: '/programs/narcotics-anonymous',
    showOnHomepage: true
  },
  {
    id: 'prog-toastmasters-tuesday',
    name: 'Diversity Toastmasters',
    dayOfWeek: 2, // Tuesday
    dayName: 'Tuesday',
    recurrence: [1, 3], // 1st & 3rd Tuesday
    recurrenceLabel: '1st & 3rd Tuesday of the Month',
    time: '6:15 PM',
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Professional & Personal Growth',
    description: 'LGBTQ+ friendly club to practice public speaking, presentation skills, and leadership development in a safe, affirming environment.',
    link: '/programs/diversity-toastmasters',
    showOnHomepage: true
  },
  {
    id: 'prog-pflag-tuesday',
    name: 'PFLAG Ventura Chapter',
    dayOfWeek: 2, // Tuesday
    dayName: 'Tuesday',
    recurrence: [2], // 2nd Tuesday
    recurrenceLabel: '2nd Tuesday of the Month',
    time: '6:30 PM',
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Family & Ally Support',
    description: 'The nation\'s largest organization dedicated to supporting, educating, and advocating for LGBTQ+ people and their families.',
    link: '/programs/pflag-ventura',
    showOnHomepage: true
  },
  {
    id: 'prog-queer-adulting-wednesday',
    name: 'Queer Adulting Support Group',
    dayOfWeek: 3, // Wednesday
    dayName: 'Wednesday',
    recurrence: [1, 3], // 1st & 3rd Wednesday
    recurrenceLabel: '1st & 3rd Wednesday of the Month',
    time: '', // No time supplied in prompt; do not invent times
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Adult Peer Support',
    description: 'An all-inclusive LGBTQAI+ meeting for adults 18+ to socialize, discuss career, relationships, identity, and life milestones.',
    link: '/programs/queer-adulting',
    showOnHomepage: true
  },
  {
    id: 'prog-silver-collective-thursday',
    name: 'Silver Collective',
    dayOfWeek: 4, // Thursday
    dayName: 'Thursday',
    recurrence: [2], // 2nd Thursday of every month
    recurrenceLabel: '2nd Thursday of Every Month',
    time: '', // No time supplied in prompt; do not invent times
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Seniors / 55+',
    description: 'Creating welcoming spaces for LGBTQ+ adults 55+ to connect, reminisce, learn, and feel celebrated across Ventura County.',
    link: '/programs/silver-collective',
    showOnHomepage: true
  },
  {
    id: 'prog-rainbow-umbrella-friday',
    name: 'Rainbow Umbrella',
    dayOfWeek: 5, // Friday
    dayName: 'Friday',
    recurrence: 'every', // Every Friday
    recurrenceLabel: 'Every Friday',
    time: '', // No time supplied in prompt; do not invent times
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Youth Peer Support (Ages 13–23)',
    description: 'Affirming, safe peer support space for LGBTQ+ and questioning youth ages 13–23 to connect and build community.',
    link: '/programs/rainbow-umbrella',
    showOnHomepage: true
  },
  {
    id: 'prog-little-unicorns-saturday',
    name: 'Little Unicorns',
    dayOfWeek: 6, // Saturday
    dayName: 'Saturday',
    recurrence: 'last', // Last Saturday of every month
    recurrenceLabel: 'Last Saturday of Every Month',
    time: '', // No time supplied in prompt; do not invent times
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Kids & Family Circle',
    description: 'Safe, playful connection for young LGBTQ+, questioning, and ally kids and their affirming parents.',
    link: '/programs/little-unicorns',
    showOnHomepage: true
  },
  {
    id: 'prog-transverse-sunday',
    name: 'Transverse',
    dayOfWeek: 0, // Sunday
    dayName: 'Sunday',
    recurrence: 'every', // Sunday program
    recurrenceLabel: 'Sundays',
    time: '', // No time supplied in prompt; do not invent times
    location: 'DCVC Community Resource Center',
    address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
    category: 'Trans & Non-Binary Support',
    description: 'Trans peer support group for transgender and gender-expansive individuals.',
    link: '/programs/transverse',
    showOnHomepage: true
  }
];

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Returns the 1-indexed occurrence count of this weekday in the given month (1st, 2nd, 3rd, 4th, 5th).
 * Day 1–7 = 1st, Day 8–14 = 2nd, Day 15–21 = 3rd, Day 22–28 = 4th, Day 29–31 = 5th.
 */
export function getWeekdayOccurrenceInMonth(date) {
  const d = date instanceof Date ? date : new Date(date);
  return Math.ceil(d.getDate() / 7);
}

export function getRescheduledOccurrenceForDate(program, dateIso) {
  const list = Array.isArray(program?.rescheduledOccurrences) ? program.rescheduledOccurrences : [];
  if (list.length === 0 || !dateIso) return null;
  const movedToHere = list.find((ov) => ov && String(ov.toDate || '').trim() === dateIso);
  if (movedToHere) return { type: 'moved_to', ...movedToHere };
  const movedFromHere = list.find((ov) => ov && String(ov.fromDate || '').trim() === dateIso);
  if (movedFromHere) return { type: 'moved_from', ...movedFromHere };
  return null;
}

/**
 * Checks if a specific program is scheduled on the given date based on recurring logic
 * and one-time holiday reschedule overrides.
 */
export function isProgramScheduledOnDate(program, date) {
  if (!program) return false;
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return false;

  const dateIso = toLocalDateIso(d);
  const override = getRescheduledOccurrenceForDate(program, dateIso);
  if (override?.type === 'moved_to') return true;
  if (override?.type === 'moved_from') return false;

  const dayOfWeek = d.getDay();
  if (Number(program.dayOfWeek) !== dayOfWeek) {
    return false;
  }

  const occurrence = getWeekdayOccurrenceInMonth(d);

  if (program.recurrence === 'every') {
    return true;
  }
  if (program.recurrence === 'last') {
    const nextWeek = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7);
    return nextWeek.getMonth() !== d.getMonth();
  }
  if (Array.isArray(program.recurrence)) {
    return program.recurrence.includes(occurrence);
  }
  if (typeof program.recurrence === 'number') {
    return program.recurrence === occurrence;
  }
  return false;
}

/**
 * Returns all programs from the schedule that are active on the specified date.
 */
export function getProgramsForDate(date, schedule = DEFAULT_WEEKLY_SCHEDULE) {
  const d = date instanceof Date ? date : new Date(date);
  const list = Array.isArray(schedule) && schedule.length > 0 ? schedule : DEFAULT_WEEKLY_SCHEDULE;
  return list.filter((p) => isProgramScheduledOnDate(p, d));
}

/**
 * Helper to produce ISO string YYYY-MM-DD in local time
 */
export function toLocalDateIso(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Generates an array of Date objects for the current calendar week starting Monday and ending Sunday.
 */
export function getCurrentWeekDays(referenceDate = new Date()) {
  const ref = referenceDate instanceof Date ? new Date(referenceDate.getTime()) : new Date(referenceDate);
  // In JavaScript getDay(): 0 is Sunday, 1 is Monday, ..., 6 is Saturday
  const currentDay = ref.getDay();
  // Distance back to Monday (if Sunday (0), distance is 6 days back)
  const distanceToMonday = (currentDay + 6) % 7;
  
  const monday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - distanceToMonday, 0, 0, 0);

  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 0, 0, 0));
  }
  return days;
}

/**
 * Canonical title/slug normalizer used to prevent duplicate display of the same
 * gathering across recurring weekly programs and calendar events (e.g. Silver Collective).
 */
export function normalizeScheduleTitleKey(value) {
  const raw = String(value || '').toLowerCase().trim();
  // Strip parenthetical qualifiers like "(55+)" or "(Ages 13-23)" only when text exists outside parentheses
  const strippedParens = raw.replace(/\([^)]*\)/g, ' ').trim();
  const base = strippedParens.length > 0 ? strippedParens : raw;
  return base
    .replace(/\b(support group|peer support group|peer group|youth group|ventura chapter|ventura county|monthly|weekly|meeting|gathering|circle|group|chapter|the)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Aggregates upcoming programs and events for the current week in strict chronological order.
 * - Does NOT display past events.
 * - Respects Admin `showOnHomepage` toggles when `homepageOnly: true`.
 * - Deduplicates recurring programs vs calendar events so no gathering appears twice
 *   (e.g., Silver Collective will never appear both as a weekly program AND a Special Gathering).
 * - Preserves Admin-uploaded images, CTA labels, and hideImage flags.
 */
export function getUpcomingWeeklySchedule(
  referenceDate = new Date(),
  schedule = DEFAULT_WEEKLY_SCHEDULE,
  events = [],
  options = {}
) {
  const { homepageOnly = false, _depth = 0 } = options || {};
  const ref = referenceDate instanceof Date ? new Date(referenceDate.getTime()) : new Date(referenceDate);
  const weekDays = getCurrentWeekDays(ref);

  const todayStart = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 0, 0, 0).getTime();
  const todayIso = toLocalDateIso(ref);

  const activeSchedule = Array.isArray(schedule)
    ? schedule.filter((p) => {
        if (!p || typeof p !== 'object') return false;
        if (p.active === false) return false;
        if (homepageOnly && p.showOnHomepage === false) return false;
        return true;
      })
    : DEFAULT_WEEKLY_SCHEDULE;

  const activeEvents = Array.isArray(events)
    ? events.filter((e) => {
        if (!e || typeof e !== 'object') return false;
        if (e.status === 'draft' || e.published === false) return false;
        if (homepageOnly && e.showOnHomepage === false) return false;
        return true;
      })
    : [];

  const upcomingDays = [];

  for (const dayDate of weekDays) {
    const dayTimestamp = dayDate.getTime();
    const dayIso = toLocalDateIso(dayDate);

    // Skip past days in the week
    if (dayTimestamp < todayStart) {
      continue;
    }

    const dayName = WEEKDAY_NAMES[dayDate.getDay()];
    const occurrence = getWeekdayOccurrenceInMonth(dayDate);
    const formattedDate = `${dayName}, ${MONTH_NAMES[dayDate.getMonth()]} ${dayDate.getDate()}`;

    // 1. Get recurring programs scheduled for this specific date (only from activeSchedule!)
    const programsOnDate = activeSchedule.filter((p) => isProgramScheduledOnDate(p, dayDate));

    // 2. Get special calendar events on this date
    const eventsOnDate = activeEvents.filter((e) => {
      if (e.isoDate && e.isoDate === dayIso) return true;
      if (e.date && String(e.date).startsWith(dayIso)) return true;
      return false;
    });

    // 3. Deduplicate across recurring programs & calendar events on the same day
    const dedupedByKey = new Map();
    const items = [];

    for (const p of programsOnDate) {
      const pImages = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
      const pImg = p.hideImage ? '' : (p.image || pImages[0] || '');
      const override = getRescheduledOccurrenceForDate(p, dayIso);
      const isMovedHere = override?.type === 'moved_to';
      const mapped = {
        id: `${p.id}-${dayIso}`,
        sourceId: p.id,
        slug: p.slug || '',
        title: p.name,
        time: (isMovedHere && override.time) ? override.time : (p.time || ''),
        category: p.category,
        location: p.location,
        recurrenceLabel: isMovedHere
          ? `Rescheduled (One-Time${override.fromDate ? ` from ${override.fromDate}` : ''})`
          : p.recurrenceLabel,
        isRescheduled: isMovedHere,
        rescheduledFromDate: isMovedHere ? override.fromDate : '',
        rescheduleReason: isMovedHere ? (override.reason || '') : '',
        description: (isMovedHere && override.reason)
          ? `${override.reason}${p.description ? ` — ${p.description}` : ''}`
          : p.description,
        image: pImg,
        images: p.hideImage ? [] : (pImages.length > 0 ? pImages : (pImg ? [pImg] : [])),
        hideImage: Boolean(p.hideImage),
        ctaText: p.ctaText || '',
        formEnabled: Boolean(p.formEnabled),
        formId: p.formId || '',
        formTitle: p.formTitle || '',
        isProgram: true,
        link: p.link || '/programs'
      };
      const matchKey = normalizeScheduleTitleKey(p.name) || String(p.id || '').toLowerCase();
      if (!dedupedByKey.has(matchKey)) {
        dedupedByKey.set(matchKey, mapped);
        items.push(mapped);
      }
    }

    for (const e of eventsOnDate) {
      const eImages = Array.isArray(e.images) ? e.images.filter(Boolean) : [];
      const eImg = e.hideImage ? '' : (eImages[0] || e.image || '');
      const eventLink = e.slug ? `/events/${e.slug}` : '/events';
      const matchKey = normalizeScheduleTitleKey(e.title) || normalizeScheduleTitleKey(e.slug) || String(e.id || '').toLowerCase();

      if (matchKey && dedupedByKey.has(matchKey)) {
        // Merge richer Admin-uploaded details/image/time from the event into the existing program entry
        // WITHOUT rendering a duplicate "Special Gathering" card!
        const existingItem = dedupedByKey.get(matchKey);
        if (!existingItem.time && e.time) existingItem.time = e.time;
        if (!existingItem.image && !existingItem.hideImage && eImg) {
          existingItem.image = eImg;
          existingItem.images = eImages.length > 0 ? eImages : [eImg];
        }
        if (!existingItem.description && e.description) existingItem.description = e.description;
        if (!existingItem.ctaText && e.ctaText) existingItem.ctaText = e.ctaText;
        continue;
      }

      const mapped = {
        id: e.id || `evt-${dayIso}-${e.slug || items.length}`,
        sourceId: e.id || e.slug || '',
        slug: e.slug || '',
        title: e.title,
        time: e.time || '',
        category: e.category || 'Special Event',
        location: e.location || 'DCVC Community Resource Center',
        recurrenceLabel: e.recurrenceLabel || e.category || 'Special Gathering',
        description: e.description || '',
        image: eImg,
        images: e.hideImage ? [] : (eImages.length > 0 ? eImages : (eImg ? [eImg] : [])),
        hideImage: Boolean(e.hideImage),
        ctaText: e.ctaText || '',
        isEvent: true,
        link: eventLink
      };
      if (matchKey) dedupedByKey.set(matchKey, mapped);
      items.push(mapped);
    }

    if (items.length > 0) {
      upcomingDays.push({
        date: dayDate,
        dayIso,
        dayName,
        occurrence,
        formattedDate,
        isToday: dayIso === todayIso,
        items
      });
    }
  }

  // If the week is finished (e.g. late Sunday) and no upcoming days remain,
  // roll over ONCE to next week so the section is populated unless Admin toggled all items off.
  if (upcomingDays.length === 0 && _depth < 1 && (activeSchedule.length > 0 || activeEvents.length > 0)) {
    const nextMonday = new Date(weekDays[0].getTime() + 7 * 24 * 60 * 60 * 1000);
    return getUpcomingWeeklySchedule(nextMonday, schedule, events, { homepageOnly, _depth: _depth + 1 });
  }

  return upcomingDays;
}
