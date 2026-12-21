import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock,
  Lock,
  Sparkles,
  XCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { submitInquiry, fetchAppointmentAvailability, cancelAppointment } from '../services/api';
import TurnstileWidget from './TurnstileWidget';
import DynamicSchemaFields from './DynamicSchemaFields';
import {
  getSiteFeatures,
  subscribeToSiteFeatures,
  getSlotAvailability,
  bookTimeSlot,
  DEFAULT_FORM_SCHEMAS
} from '../services/siteFeaturesStore';
import { fetchAndApplyLiveSiteState } from '../services/liveSync';
import BookingCalendarPicker from './BookingCalendarPicker';
import {
  getTodayIso,
  isDateAllowedForHiv,
  getUpcomingHivClinicDates
} from '../utils/calendarBooking.js';

export default function AppointmentBookingPanel({ formRef = null, compact = false }) {
  const [features, setFeatures] = useState(getSiteFeatures);
  const initialClinicDate = useMemo(() => {
    const list = getUpcomingHivClinicDates(12, features?.hivScreening?.allowedDates, features?.hivScreening?.blockedDates);
    return list[0] || getTodayIso();
  }, [features]);

  const [selectedDate, setSelectedDate] = useState(initialClinicDate);
  const [includePrepNavigation, setIncludePrepNavigation] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [dbSlotCounts, setDbSlotCounts] = useState(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [fieldValues, setFieldValues] = useState({});
  const [confidentialityConsent, setConfidentialityConsent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [status, setStatus] = useState('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const [lastBookedInfo, setLastBookedInfo] = useState(null);

  // Self-service cancellation state
  const [panelMode, setPanelMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('cancel') || window.location.hash === '#cancel') return 'cancel';
    }
    return 'book';
  });
  const [cancelEmail, setCancelEmail] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('email') || '';
    }
    return '';
  });
  const [cancelReference, setCancelReference] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('cancel') || '';
    }
    return '';
  });
  const [cancelDate, setCancelDate] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('date') || '';
    }
    return '';
  });
  const [cancelReason, setCancelReason] = useState('');
  const [cancelTurnstileToken, setCancelTurnstileToken] = useState('');
  const [cancelStatus, setCancelStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [cancelMsg, setCancelMsg] = useState('');

  const refreshAvailability = useCallback(async (dateToCheck, { silent = false } = {}) => {
    if (!dateToCheck) return;
    if (!silent) setLoadingAvailability(true);
    try {
      const res = await fetchAppointmentAvailability(dateToCheck);
      if (res.success) {
        setDbSlotCounts(res.slotCounts || {});
      }
    } finally {
      if (!silent) setLoadingAvailability(false);
    }
  }, []);

  useEffect(() => {
    fetchAndApplyLiveSiteState({ force: true }).catch(() => {});
    return subscribeToSiteFeatures((next) => setFeatures(next));
  }, []);

  useEffect(() => {
    setDbSlotCounts(null);
    refreshAvailability(selectedDate);

    const onFocusOrVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        refreshAvailability(selectedDate, { silent: true });
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const intervalId = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        refreshAvailability(selectedDate, { silent: true });
      }
    }, 15000);

    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      clearInterval(intervalId);
    };
  }, [selectedDate, refreshAvailability]);

  const schema = features.formSchemas?.hiv_screening || DEFAULT_FORM_SCHEMAS.hiv_screening;
  const activeFields = useMemo(
    () => (schema?.fields || []).filter((f) => f && f.id !== 'service' && f.id !== 'preferredLanguage'),
    [schema]
  );
  const isBookingClosed = features.hivScreening?.bookingStatus === 'closed';
  const appointmentType = includePrepNavigation ? 'sti_prep' : 'sti';
  const serviceDisplayLabel = includePrepNavigation ? 'STI Screening + PrEP Navigation' : 'STI Screening';
  const allSlots = getSlotAvailability('hiv', selectedDate, features, dbSlotCounts, appointmentType);
  const slots = useMemo(() => allSlots.filter((s) => s.isAllowedForType), [allSlots]);

  // If a background refresh or appointment-type switch marks the selected slot as unavailable/ineligible, deselect it immediately
  useEffect(() => {
    if (!selectedSlot) return;
    const match = slots.find((s) => s.slot === selectedSlot);
    if (!match || match.isFull || match.isClosed) {
      setSelectedSlot('');
      if (match && status !== 'success') {
        setStatus('error');
        setStatusMsg('That time slot was just booked. Please select another available time.');
      }
    }
  }, [slots, selectedSlot, status]);

  const totalOpenSlots = slots.reduce((sum, s) => sum + s.remaining, 0);
  const totalCapacity = slots.reduce((sum, s) => sum + s.capacity, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const dateValidation = isDateAllowedForHiv(selectedDate, features?.hivScreening);
    if (!dateValidation.allowed) {
      setStatus('error');
      setStatusMsg(dateValidation.reason);
      return;
    }

    if (!selectedSlot) {
      setStatus('error');
      setStatusMsg('Please choose an available screening time slot.');
      return;
    }

    const currentSlotInfo = slots.find((s) => s.slot === selectedSlot);
    if (!currentSlotInfo || currentSlotInfo.isFull || currentSlotInfo.isClosed) {
      setStatus('error');
      setStatusMsg('This time slot is no longer available. Please select another available time.');
      setSelectedSlot('');
      return;
    }

    // Validate all required schema fields
    for (const f of activeFields) {
      if (f.required && !String(fieldValues[f.id] || '').trim()) {
        setStatus('error');
        setStatusMsg(`Please select or enter: ${f.label.replace('*', '').trim()}`);
        return;
      }
    }

    if (
      !['Yes', 'No'].includes(fieldValues.voicemailConsent) ||
      !['Yes', 'No'].includes(fieldValues.smsConsent) ||
      !['Yes', 'No'].includes(fieldValues.emailConsent)
    ) {
      setStatus('error');
      setStatusMsg('Please explicitly select Yes or No for voicemail, text message, and email contact preferences.');
      return;
    }

    if (!confidentialityConsent) {
      setStatus('error');
      setStatusMsg('Please confirm our confidential appointment agreement.');
      return;
    }

    setStatus('loading');
    const emailVal = String(fieldValues.email || '').trim();
    const phoneVal = String(fieldValues.phone || '').trim();
    const serviceLabel = serviceDisplayLabel;
    const bookingSubject = includePrepNavigation
      ? `STI Screening + PrEP Navigation Slot: ${selectedDate} (${selectedSlot})`
      : `STI Screening Slot: ${selectedDate} (${selectedSlot})`;

    const res = await submitInquiry({
      type: 'appointment',
      appointmentType,
      includePrepNavigation,
      service: serviceLabel,
      name: fieldValues.name || 'Confidential Client',
      email: emailVal,
      phone: phoneVal,
      date: selectedDate,
      slot: selectedSlot,
      voicemailConsent: fieldValues.voicemailConsent,
      smsConsent: fieldValues.smsConsent,
      emailConsent: fieldValues.emailConsent,
      subject: bookingSubject,
      message: [
        `Appointment Type: ${serviceLabel}`,
        `Service: ${serviceLabel}`,
        includePrepNavigation ? 'PrEP Navigation Requested: Yes' : '',
        `Preferred Name (Confidential): ${fieldValues.name || 'Confidential Client'}`,
        `Phone Number: ${phoneVal}`,
        `Can we leave you a voicemail?: ${fieldValues.voicemailConsent}`,
        `Can we send you text messages?: ${fieldValues.smsConsent}`,
        `Email Address: ${emailVal}`,
        `May we contact you by email?: ${fieldValues.emailConsent}`,
        fieldValues.notes ? `Confidential Note or Accommodations: ${fieldValues.notes}` : '',
        `Date: ${selectedDate}`,
        `Slot: ${selectedSlot}`
      ].filter(Boolean).join('\n'),
      turnstileToken
    });

    if (res.success) {
      bookTimeSlot('hiv', {
        date: selectedDate,
        slot: selectedSlot,
        appointmentType,
        name: fieldValues.name || 'Confidential Client',
        contact: emailVal || phoneVal,
        phone: phoneVal,
        email: emailVal,
        voicemailConsent: fieldValues.voicemailConsent,
        smsConsent: fieldValues.smsConsent,
        emailConsent: fieldValues.emailConsent,
        service: serviceLabel,
        notes: fieldValues.notes || ''
      });
      await refreshAvailability(selectedDate);
      setLastBookedInfo({
        reference: res.data?.reference || '',
        email: emailVal,
        date: selectedDate,
        slot: selectedSlot,
        appointmentType: serviceLabel
      });
      setStatus('success');
      setStatusMsg(`Your confidential ${serviceLabel} appointment for ${selectedDate} (${selectedSlot}) is confirmed.`);
      setSelectedSlot('');
      setIncludePrepNavigation(false);
      setFieldValues({});
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    } else {
      await refreshAvailability(selectedDate);
      if (res.status === 409) {
        setSelectedSlot('');
      }
      setStatus('error');
      setStatusMsg(res.error || 'Unable to confirm this appointment online. Please select another available time.');
    }
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    setCancelStatus('loading');
    setCancelMsg('');

    const res = await cancelAppointment({
      email: cancelEmail,
      reference: cancelReference,
      date: cancelDate,
      reason: cancelReason,
      turnstileToken: cancelTurnstileToken
    });

    if (res.success) {
      setCancelStatus('success');
      setCancelMsg(res.message || 'Your testing appointment has been cancelled and the time slot has been released.');
      setCancelReason('');
      setLastBookedInfo(null);
      await refreshAvailability(res.date || cancelDate || selectedDate);
    } else {
      setCancelStatus('error');
      setCancelMsg(res.error || 'Unable to cancel appointment. Please check your email and confirmation ID or date.');
    }
  };

  return (
    <div ref={formRef} className="space-y-6">
      <div className="p-4 rounded-2xl bg-purple-50/80 border border-purple-200 text-xs text-purple-950 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-[#5A1E65] flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-sm">Discreet, Protected Center · Limited Slot Booking</span>
            <p className="text-[11px] text-purple-900/90 leading-relaxed mt-0.5">
              We ask only essential details to hold your confidential HIV/STI screening slot at 2471 Portola Road, Suite 100, Ventura.
            </p>
          </div>
        </div>
        <span className={`px-3 py-1.5 rounded-full text-xs font-black border shadow-2xs ${
          isBookingClosed
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-white border-purple-200 text-[#5A1E65]'
        }`}>
          {isBookingClosed
            ? 'Online Slot Booking Currently Closed'
            : `${totalOpenSlots} of ${totalCapacity} slots open on ${selectedDate}`}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setPanelMode('book')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              panelMode === 'book'
                ? 'bg-[#5A1E65] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Book Screening Slot
          </button>
          <button
            type="button"
            onClick={() => {
              setPanelMode('cancel');
              setCancelStatus('idle');
              setCancelMsg('');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              panelMode === 'cancel'
                ? 'bg-rose-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel Appointment</span>
          </button>
        </div>
        <span className="text-[11px] text-slate-500 font-semibold">
          Self-service booking &amp; cancellation — no need to contact staff
        </span>
      </div>

      <div className={`${compact ? 'p-5 sm:p-8' : 'p-6 sm:p-10'} rounded-3xl bg-white border-2 border-slate-200 shadow-xl`}>
        {panelMode === 'cancel' ? (
          <div id="cancel" className="space-y-6">
            <div className="space-y-1.5 pb-4 border-b border-slate-100">
              <span className="text-[11px] font-black uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 inline-block">
                Self-Service Cancellation
              </span>
              <h3 className="font-display text-2xl font-black text-slate-950 pt-1">
                Cancel Your Testing Appointment
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                Enter the email address you used when booking along with your Confirmation ID (from your confirmation email) or your appointment date. Your slot will be released immediately without needing to contact DCVC staff.
              </p>
            </div>

            {cancelStatus === 'success' ? (
              <div role="status" aria-live="polite" className="p-6 rounded-2xl bg-emerald-50 border-2 border-emerald-200 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-display text-lg font-black text-emerald-950">Appointment Cancelled</h4>
                    <p className="text-xs sm:text-sm text-emerald-900 font-medium">{cancelMsg}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPanelMode('book');
                      setCancelStatus('idle');
                      setCancelMsg('');
                    }}
                    className="btn-primary py-2.5 px-5 text-xs font-bold cursor-pointer"
                  >
                    Book a Different Slot
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCancelSubmit} className="space-y-4">
                {cancelStatus === 'error' && cancelMsg && (
                  <div role="alert" aria-live="assertive" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{cancelMsg}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="cancel-appt-email" className="block text-xs font-bold text-slate-900 mb-1.5">
                    Email Address Used for Booking *
                  </label>
                  <input
                    id="cancel-appt-email"
                    type="email"
                    required
                    value={cancelEmail}
                    onChange={(e) => setCancelEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 bg-white focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cancel-appt-ref" className="block text-xs font-bold text-slate-900 mb-1.5">
                      Confirmation ID (from email)
                    </label>
                    <input
                      id="cancel-appt-ref"
                      type="text"
                      value={cancelReference}
                      onChange={(e) => setCancelReference(e.target.value)}
                      placeholder="e.g. 550e8400-e29b-41d4..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 bg-white focus:ring-2 focus:ring-purple-600 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cancel-appt-date" className="block text-xs font-bold text-slate-900 mb-1.5">
                      Or Appointment Date
                    </label>
                    <input
                      id="cancel-appt-date"
                      type="date"
                      value={cancelDate}
                      onChange={(e) => setCancelDate(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 bg-white focus:ring-2 focus:ring-purple-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cancel-appt-reason" className="block text-xs font-bold text-slate-900 mb-1.5">
                    Optional Note (Optional)
                  </label>
                  <input
                    id="cancel-appt-reason"
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Optional reason or rescheduling note"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 bg-white focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <TurnstileWidget onVerify={setCancelTurnstileToken} />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setPanelMode('book')}
                    className="btn-secondary py-2.5 px-5 text-xs font-bold cursor-pointer"
                  >
                    Back to Booking
                  </button>
                  <button
                    type="submit"
                    disabled={cancelStatus === 'loading'}
                    className="py-3 px-6 rounded-full bg-rose-700 hover:bg-rose-800 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{cancelStatus === 'loading' ? 'Cancelling...' : 'Confirm Appointment Cancellation'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : isBookingClosed ? (
          <div className="text-center py-10 space-y-4">
            <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <Lock className="w-8 h-8" />
            </div>
            <h3 className="font-display text-2xl font-black text-slate-900">
              Screening Slot Booking Temporarily Closed
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              {features.hivScreening?.closedMessage || 'Online HIV/STI screening bookings are currently closed by clinic administration. Please call (805) 644-5428 for assistance.'}
            </p>
            <div className="pt-2">
              <Link to="/programs" className="btn-primary py-2.5 px-6 text-xs font-bold inline-flex items-center gap-2">
                Explore Other Programs
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {status === 'error' && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {/* Real Interactive Calendar Picker & Live Slot Selector */}
            <div className="space-y-4">
              {/* Step 1: STI Screening Selection Box with Highlighted PrEP Navigation Checkbox */}
              <div>
                <span className="block text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                  1. Screening Service &amp; Optional PrEP Navigation
                </span>
                <div className="rounded-2xl border-2 border-[#5A1E65] bg-gradient-to-br from-[#5A1E65] via-purple-900 to-indigo-950 p-4 sm:p-5 text-white shadow-lg space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-black text-base sm:text-lg text-white">
                          STI &amp; HIV Screening
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-black uppercase tracking-wider">
                          Included · Free
                        </span>
                      </div>
                      <p className="text-xs text-purple-100 mt-1 font-medium leading-relaxed">
                        Free confidential HIV &amp; STI testing with certified counselors at Diversity SHINES.
                      </p>
                    </div>
                    <span className="w-6 h-6 rounded-full bg-amber-300 text-slate-950 flex items-center justify-center shrink-0 mt-0.5 shadow-xs" aria-hidden="true">
                      <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                    </span>
                  </div>

                  {/* Highlighted PrEP Navigation Checkbox Inside the STI Selection Box */}
                  <label
                    htmlFor="prep-navigation-checkbox"
                    className={`block rounded-xl p-3.5 sm:p-4 cursor-pointer transition-all border-2 ${
                      includePrepNavigation
                        ? 'bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-100 border-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/80'
                        : 'bg-gradient-to-r from-amber-50 via-white to-purple-50 border-amber-300 text-slate-950 hover:border-amber-400 hover:shadow-md shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        id="prep-navigation-checkbox"
                        type="checkbox"
                        checked={includePrepNavigation}
                        onChange={(e) => {
                          setIncludePrepNavigation(e.target.checked);
                          setStatus('idle');
                          setStatusMsg('');
                        }}
                        className="mt-0.5 w-5 h-5 rounded accent-[#5A1E65] cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5A1E65] text-amber-300 text-[10px] font-black uppercase tracking-wider shadow-2xs">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span>{includePrepNavigation ? 'Added to Your Visit' : 'Optional Free Add-On'}</span>
                          </span>
                        </div>
                        <span className="block font-display font-black text-sm sm:text-base text-slate-950 leading-snug">
                          Would you like to receive PrEP Navigation?
                        </span>
                        <p className="text-[11px] sm:text-xs text-slate-700 font-semibold leading-relaxed">
                          Add confidential PrEP education, counseling, and care linkage to your screening appointment at no cost.
                        </p>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#5A1E65]" /> 2. Select Official DCVC Clinic Date *
                </label>
                <BookingCalendarPicker
                  selectedDate={selectedDate}
                  onSelectDate={(newDate) => {
                    setSelectedDate(newDate);
                    setSelectedSlot('');
                  }}
                  mode="hiv"
                  config={features.hivScreening}
                />
              </div>

              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#5A1E65]" /> 3. Select {serviceDisplayLabel} Time Slot *
                  </span>
                  <span className="text-[11px] text-purple-900 font-semibold lowercase">
                    (Clinic runs 3:00 PM – 7:00 PM)
                  </span>
                </label>
                {slots.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold">
                    No time slots are currently configured for <strong>{serviceDisplayLabel}</strong>. Please uncheck PrEP Navigation or call (805) 644-5428 for assistance.
                  </div>
                ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {slots.map((s) => (
                    <button
                      key={s.slot}
                      type="button"
                      disabled={loadingAvailability || s.isFull || s.isClosed}
                      onClick={() => setSelectedSlot(s.slot)}
                      className={`p-3 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selectedSlot === s.slot
                          ? 'bg-[#5A1E65] text-white border-[#5A1E65] shadow-sm'
                          : (s.isFull || s.isClosed)
                            ? 'bg-slate-100 text-slate-400 border-slate-200'
                            : 'bg-white text-slate-800 border-slate-300 hover:border-purple-400'
                      }`}
                    >
                      <div className="font-extrabold text-sm">{s.slot}</div>
                      <div className={`text-[11px] font-semibold mt-0.5 ${selectedSlot === s.slot ? 'text-amber-200' : (s.isFull || s.isClosed) ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {s.isClosed ? 'Slot Closed' : s.isFull ? 'Booked (Unavailable)' : loadingAvailability ? 'Checking...' : 'Available (30 min)'}
                      </div>
                    </button>
                  ))}
                </div>
                )}
              </div>
            </div>

            {/* Dynamic Minimal Necessary Fields (Editable from Admin Form Builder) */}
            <DynamicSchemaFields
              formId="hiv_screening"
              fields={activeFields.map((field) => {
                if (field.id === 'voicemailConsent' || field.id === 'smsConsent' || field.id === 'emailConsent') {
                  return { ...field, type: 'radio', required: true, options: ['Yes', 'No'] };
                }
                if ((field.type === 'select' || field.type === 'checkbox_group' || field.type === 'radio') && (!Array.isArray(field.options) || field.options.length === 0)) {
                  const fb = DEFAULT_FORM_SCHEMAS.hiv_screening?.fields?.find((f) => f.id === field.id);
                  const defaultFallback = field.type === 'radio' ? ['Yes', 'No'] : [];
                  return { ...field, options: (Array.isArray(fb?.options) && fb.options.length > 0) ? fb.options : defaultFallback };
                }
                return field;
              })}
              values={fieldValues}
              onChange={(id, val) => setFieldValues((p) => ({ ...p, [id]: val }))}
              inputClassName="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 bg-white focus:ring-2 focus:ring-purple-600 outline-none"
            />

            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={confidentialityConsent}
                onChange={(e) => setConfidentialityConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#5A1E65]"
              />
              <span className="text-xs text-slate-700 font-medium leading-relaxed">
                {schema?.consentText || 'I understand this screening reservation is confidential and free of charge through Diversity SHINES.'}
              </span>
            </label>

            <TurnstileWidget onVerify={setTurnstileToken} />

            {/* Inline Error Message near Submit Button so validation/API errors are always visible */}
            {status === 'error' && (
              <div
                role="alert"
                aria-live="assertive"
                className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {/* Inline Success Message near Submit Button (prevents scroll jump) */}
            {status === 'success' && (
              <div
                role="status"
                aria-live="polite"
                className="p-5 sm:p-6 rounded-2xl bg-emerald-50 border-2 border-emerald-300 space-y-3 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-black text-emerald-950">Appointment Confirmed!</h3>
                    <p className="text-xs sm:text-sm text-emerald-900 font-medium leading-relaxed">{statusMsg}</p>
                    {lastBookedInfo?.reference && (
                      <p className="text-[11px] text-emerald-800 font-bold">
                        Confirmation ID: <code className="bg-white/80 px-1.5 py-0.5 rounded border border-emerald-200">{lastBookedInfo.reference}</code>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link to="/programs" className="btn-primary py-2 px-5 text-xs font-bold">
                    Explore Free Programs
                  </Link>
                  {lastBookedInfo && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelEmail(lastBookedInfo.email || '');
                        setCancelReference(lastBookedInfo.reference || '');
                        setCancelDate(lastBookedInfo.date || '');
                        setCancelStatus('idle');
                        setCancelMsg('');
                        setPanelMode('cancel');
                      }}
                      className="py-2 px-4 rounded-full border border-rose-300 bg-white text-xs font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      Cancel This Appointment
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setStatus('idle');
                      setStatusMsg('');
                    }}
                    className="py-2 px-4 rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Book Another Slot
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full py-4 rounded-full bg-gradient-to-r from-[#5A1E65] to-purple-800 hover:from-purple-900 hover:to-purple-950 text-white font-extrabold text-sm shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {status === 'loading' ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Reserving Confidential Slot...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{schema?.submitLabel || 'Confirm Screening Slot'}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
