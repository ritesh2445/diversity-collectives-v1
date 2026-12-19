import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, ArrowRight, AlertTriangle } from 'lucide-react';
import { parseEventDate, classifyCalendarListing, CALENDAR_LISTING_META, getLocalizedMonthName, getLocalizedMonthAbbr, getLocalizedWeekdays } from '../utils/eventDates';
import { translationService } from '../services/translationService';
import { cmsStore } from '../services/cmsStore';
import { mergeCmsEventsWith2027Calendar } from '../utils/annualCalendar2027';

/**
 * Section #7: Dedicated Interactive Calendar Section on Homepage
 * Distinct from Programs and Signature Events — displays scheduled dates cleanly.
 */
export default function HomeCalendarSection({ events = [], props = {}, style = {}, onSelectDate = null }) {
  const [currentLang, setCurrentLang] = useState(() => translationService.getLanguage?.() || 'en');
  const [weeklySchedule, setWeeklySchedule] = useState(() => cmsStore.getWeeklySchedule?.() || []);

  useEffect(() => {
    return translationService.subscribe((lang) => setCurrentLang(lang));
  }, []);

  useEffect(() => {
    return cmsStore.subscribe(() => {
      setWeeklySchedule(cmsStore.getWeeklySchedule?.() || []);
    });
  }, []);

  const now = new Date();
  const [viewYear, setViewYear] = useState(() => props.initialYear || now.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (typeof props.initialMonth === 'number' ? props.initialMonth : now.getMonth()));
  const [selectedDay, setSelectedDay] = useState(now.getDate());

  const mergedEvents = useMemo(
    () => mergeCmsEventsWith2027Calendar(events, weeklySchedule, viewYear),
    [events, weeklySchedule, viewYear]
  );

  const eventMap = useMemo(() => {
    const map = new Map();
    (mergedEvents || []).forEach((evt) => {
      const parsed = parseEventDate(evt);
      if (!parsed) return;
      const y = parsed.dateObj ? parsed.dateObj.getFullYear() : Number(evt.year || viewYear);
      const m = parsed.dateObj ? parsed.dateObj.getMonth() : parsed.monthIndex;
      const d = parsed.dateObj ? parsed.dateObj.getDate() : Number(evt.day);
      if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
        const key = `${y}-${m}-${d}`;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(evt);
      }
    });
    return map;
  }, [mergedEvents, viewYear]);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const selectedKey = `${viewYear}-${viewMonth}-${selectedDay}`;
  const selectedDayEvents = eventMap.get(selectedKey) || [];

  const monthEvents = useMemo(() => {
    const list = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const evts = eventMap.get(`${viewYear}-${viewMonth}-${d}`);
      if (evts) evts.forEach((e) => list.push({ day: d, evt: e }));
    }
    return list;
  }, [eventMap, viewYear, viewMonth, daysInMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  return (
    <section
      id="home-calendar"
      style={style}
      className="py-14 md:py-20 bg-gradient-to-br from-purple-100/70 via-indigo-50/80 to-rose-100/60 border-b border-purple-200/70 relative overflow-hidden"
    >
      {/* Subtle Ambient Glows */}
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-purple-300/25 blur-3xl pointer-events-none" aria-hidden="true" />
      <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-amber-300/20 blur-3xl pointer-events-none" aria-hidden="true" />

      <div className="container-clean relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="flex flex-col gap-3 max-w-xl">
            <span className="glass-pill">
              {props.eyebrow || 'COMMUNITY CALENDAR'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-slate-950">
              {props.headline || 'Interactive Schedule & Dates'}
            </h2>
            <p className="text-slate-800 text-sm font-semibold leading-relaxed">
              {props.description || 'Browse scheduled dates at a glance — distinct from our recurring Programs and Signature Events.'}
            </p>
          </div>
          {!props.hideCta && (
            <Link to="/events" className="btn-secondary w-full sm:w-auto shrink-0 max-w-full">
              <span>{props.ctaText || 'Open Full Calendar Page'}</span>
              <CalendarIcon className="w-4 h-4 text-[#5A1E65]" />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-4 items-start">
          {/* Calendar Grid */}
          <div className="lg:col-span-7 bg-white/90 backdrop-blur-xl rounded-3xl border border-purple-200/90 shadow-xl shadow-purple-900/5 p-3.5 sm:p-6 min-w-0 max-w-full">
            <div className="flex items-center justify-between mb-4 p-2.5 sm:p-3 rounded-2xl bg-gradient-to-r from-[#5A1E65] via-purple-700 to-indigo-700 text-white shadow-md">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="p-1.5 sm:p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3
                className="font-display text-base sm:text-xl font-black tracking-tight text-white notranslate"
                translate="no"
              >
                {getLocalizedMonthName(viewMonth, currentLang)} {viewYear}
              </h3>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="p-1.5 sm:p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div
              className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-purple-900 mb-2 notranslate"
              translate="no"
            >
              {getLocalizedWeekdays(currentLang, 3).map((w, idx) => <div key={idx} className="py-0.5 sm:py-1">{w}</div>)}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} className="h-9 sm:h-12" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const key = `${viewYear}-${viewMonth}-${day}`;
                const dayEvents = eventMap.get(key) || [];
                const hasEvents = dayEvents.length > 0;
                const dayListingTypes = Array.from(new Set(dayEvents.map((e) => classifyCalendarListing(e).type)));
                const isSelected = selectedDay === day;
                const isToday =
                  day === now.getDate() &&
                  viewMonth === now.getMonth() &&
                  viewYear === now.getFullYear();

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      setSelectedDay(day);
                      onSelectDate?.(day, viewMonth, viewYear);
                    }}
                    className={`h-9 sm:h-12 rounded-xl flex flex-col items-center justify-center text-xs sm:text-sm font-bold transition-all cursor-pointer relative min-w-0 ${
                      isSelected
                        ? 'bg-gradient-to-br from-[#5A1E65] via-purple-700 to-indigo-600 text-white shadow-md shadow-purple-500/30 scale-[1.04]'
                        : isToday
                          ? 'bg-gradient-to-br from-amber-100 to-rose-100 text-[#5A1E65] border border-purple-300 font-black'
                          : hasEvents
                            ? 'bg-purple-50/90 hover:bg-purple-100 text-slate-950 border border-purple-200/70'
                            : 'hover:bg-purple-50 text-slate-900 border border-transparent'
                    }`}
                  >
                    <span>{day}</span>
                    {hasEvents && (
                      <span className="flex items-center justify-center gap-0.5 mt-0.5">
                        {dayListingTypes.map((t) => {
                          const meta = CALENDAR_LISTING_META[t] || CALENDAR_LISTING_META.event;
                          return (
                            <span
                              key={t}
                              title={meta.label}
                              className={`w-1.5 h-1.5 rounded-full ${isSelected ? meta.selectedDotClass : meta.dotClass}`}
                            />
                          );
                        })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Calendar Listing Type Legend */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-5 text-[11px] font-bold text-slate-700">
              {Object.values(CALENDAR_LISTING_META).map((meta) => (
                <span key={meta.type} className="inline-flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${meta.dotClass}`} />
                  <span>{meta.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Selected Day & Month Highlights */}
          <div className="lg:col-span-5 bg-white/95 backdrop-blur-xl rounded-3xl border-2 border-purple-200/90 shadow-xl shadow-purple-900/10 overflow-hidden flex flex-col">
            {/* Vibrant Jewel-Toned Selected Date Banner */}
            <div className="relative bg-gradient-to-br from-[#350D4B] via-[#5A1E65] to-[#24205E] px-5 sm:px-6 py-5 text-white">
              <div
                className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#FF4D6D] via-[#FDB813] via-[#10B981] to-[#8B5CF6]"
                aria-hidden="true"
              />
              <div className="flex items-start justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                    <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Selected Date</span>
                  </span>
                  <h4
                    className="font-display text-xl sm:text-2xl font-black text-white leading-tight mt-1 break-words notranslate"
                    translate="no"
                  >
                    {getLocalizedMonthName(viewMonth, currentLang)} {selectedDay}, {viewYear}
                  </h4>
                </div>
                <span className="px-3 py-1.5 rounded-full text-xs font-black bg-[#FDB813] text-[#230B34] shadow-sm shrink-0">
                  {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'Event' : 'Events'}
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-3.5 flex-1 bg-gradient-to-b from-purple-50/40 via-white to-amber-50/25">
            {selectedDayEvents.length > 0 ? (
              <div className="space-y-3.5">
                {selectedDayEvents.map((evt, idx) => {
                  const meta = classifyCalendarListing(evt);
                  const accentThemes = [
                    {
                      border: 'border-purple-200/90 hover:border-purple-400 border-l-[#7C3AED]',
                      bg: 'bg-gradient-to-br from-purple-50/85 via-white to-fuchsia-50/50',
                      pill: 'bg-[#5A1E65] text-white',
                      cta: 'bg-[#5A1E65] group-hover:bg-fuchsia-700 !text-white',
                      icon: 'text-[#5A1E65]'
                    },
                    {
                      border: 'border-amber-200/90 hover:border-amber-400 border-l-amber-500',
                      bg: 'bg-gradient-to-br from-amber-50/85 via-white to-orange-50/50',
                      pill: 'bg-amber-600 text-white',
                      cta: 'bg-amber-600 group-hover:bg-amber-700 !text-white',
                      icon: 'text-amber-700'
                    },
                    {
                      border: 'border-teal-200/90 hover:border-teal-400 border-l-teal-500',
                      bg: 'bg-gradient-to-br from-teal-50/85 via-white to-cyan-50/50',
                      pill: 'bg-teal-700 text-white',
                      cta: 'bg-teal-700 group-hover:bg-teal-800 !text-white',
                      icon: 'text-teal-700'
                    }
                  ];
                  const cardTheme = accentThemes[idx % accentThemes.length];

                  return (
                    <Link
                      key={evt.id}
                      to={evt.isGenerated2027 && evt.link ? evt.link : `/events/${evt.slug}`}
                      className={`block p-4 rounded-2xl border-2 border-l-4 transition-all duration-200 space-y-2.5 group cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 ${cardTheme.border} ${cardTheme.bg}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-2xs ${cardTheme.pill}`}>
                            {evt.calendarType || evt.classification || meta.label}
                          </span>
                          {evt.isRecurring && evt.recurrenceLabel && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                              ↻ {evt.recurrenceLabel}
                            </span>
                          )}
                          {evt.isCancelled && (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-600 text-white shadow-2xs">
                              Cancelled
                            </span>
                          )}
                        </div>
                        <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0 inline-flex items-center gap-1 transition-colors ${cardTheme.cta}`}>
                          <span>Details</span>
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>

                      <h5 className="font-display font-extrabold text-slate-950 text-base leading-snug group-hover:text-[#5A1E65] transition-colors break-words">
                        {evt.title}
                      </h5>

                      {evt.isCancelled && evt.cancellationNotice && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                          <span className="break-words leading-snug">{evt.cancellationNotice}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-0.5">
                        {evt.time && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 border border-slate-200/80 text-xs text-slate-800 font-semibold">
                            <Clock className={`w-3.5 h-3.5 shrink-0 ${cardTheme.icon}`} />
                            <span>{evt.time}</span>
                          </span>
                        )}
                        {evt.location && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 border border-slate-200/80 text-xs text-slate-800 font-semibold min-w-0">
                            <MapPin className={`w-3.5 h-3.5 shrink-0 ${cardTheme.icon}`} />
                            <span className="truncate max-w-[220px] sm:max-w-none">{evt.location}</span>
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-purple-50/80 via-white to-amber-50/50 border-2 border-purple-100 text-xs text-slate-700 font-medium space-y-3">
                <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                  No calendar events, special engagements, or holidays listed on this specific day.
                </p>
                {monthEvents.length > 0 && (
                  <div className="pt-3 border-t border-purple-100 space-y-2">
                    <p className="text-[11px] font-black uppercase tracking-wider text-[#5A1E65]">
                      Scheduled This Month
                    </p>
                    {monthEvents.slice(0, 3).map(({ day, evt }) => {
                      const meta = classifyCalendarListing(evt);
                      return (
                        <button
                          key={evt.id + day}
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          className="w-full text-left px-3 py-2.5 rounded-xl bg-white border border-purple-200/80 hover:border-[#5A1E65] hover:shadow-sm flex items-center justify-between gap-2 cursor-pointer transition-all"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dotClass}`} title={meta.label} />
                            <span className="font-bold text-slate-900 truncate">{evt.title}</span>
                          </div>
                          <span
                            className="text-[11px] font-black px-2 py-0.5 rounded-full bg-purple-100 text-[#5A1E65] shrink-0 ml-2 notranslate"
                            translate="no"
                          >
                            {getLocalizedMonthAbbr(viewMonth, currentLang)} {day}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

