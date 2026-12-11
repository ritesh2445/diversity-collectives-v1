import React, { useEffect } from 'react';
import { X, Mic, PhoneCall } from 'lucide-react';
import VoicemailRecorder from './VoicemailRecorder';
import { useLiveOrgInfo } from '../hooks/useCmsLive';
import { orgInfo } from '../data/dcvcData';

const VANITY_KEYPAD = {
  A: '2', B: '2', C: '2',
  D: '3', E: '3', F: '3',
  G: '4', H: '4', I: '4',
  J: '5', K: '5', L: '5',
  M: '6', N: '6', O: '6',
  P: '7', Q: '7', R: '7', S: '7',
  T: '8', U: '8', V: '8',
  W: '9', X: '9', Y: '9', Z: '9'
};

export function toDialablePhoneHref(rawPhone) {
  const str = String(rawPhone || '').trim();
  if (!str) return '';
  const converted = str.toUpperCase().replace(/[A-Z]/g, (ch) => VANITY_KEYPAD[ch] || '');
  const hasPlus = converted.startsWith('+');
  const digits = converted.replace(/[^0-9]/g, '');
  if (!digits) return '';
  return `tel:${hasPlus ? '+' : ''}${digits}`;
}

export default function VoicemailModal({ isOpen, onClose, defaultSubject = '' }) {
  const liveOrg = useLiveOrgInfo();
  const displayVoiceNumber = (liveOrg.googleVoicePhone || liveOrg.phone || orgInfo.phone || '').trim();
  const dialHref = toDialablePhoneHref(displayVoiceNumber);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voicemail-modal-title"
    >
      <div className="bg-white text-slate-900 rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 sm:p-7 space-y-4 my-8 relative">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#5A1E65] flex items-center justify-center border border-purple-100">
              <Mic className="w-4 h-4 text-[#5A1E65]" />
            </div>
            <div>
              <h3 id="voicemail-modal-title" className="font-display font-black text-slate-900 text-base">
                Send Us a Voice Message
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 font-medium">
                Staff will listen to your recording and reply promptly.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close voice message modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <VoicemailRecorder
            defaultOpen={true}
            defaultSubject={defaultSubject}
            onSubmitted={() => {
              setTimeout(() => {
                if (typeof onClose === 'function') onClose();
              }, 2500);
            }}
          />
        </div>

        {dialHref && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">
              Prefer calling directly by phone?
            </p>
            <a
              href={dialHref}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#5A1E65] to-purple-800 hover:from-purple-900 hover:to-[#5A1E65] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all"
            >
              <PhoneCall className="w-4 h-4 shrink-0" />
              <span>Call &amp; Leave Voicemail · {displayVoiceNumber}</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
