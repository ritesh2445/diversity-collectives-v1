import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getStoredToken } from '../admin/services/adminClient';
import {
  Clock,
  Download,
  Trash2,
  Volume2,
  Play,
  Check,
  PhoneCall,
  Mail,
  CheckCircle2,
  Calendar,
  AlertCircle,
  FileEdit,
  Save,
  Archive,
  RotateCcw
} from 'lucide-react';

const MAX_CONCURRENT_AUDIO_FETCHES = 3;
const VOICEMAIL_CACHE_NAME = 'dcvc-voicemail-audio-v1';
let activeAudioFetches = 0;
const audioFetchWaiters = [];

function runWithAudioFetchSlot(fn) {
  return new Promise((resolve, reject) => {
    const start = () => {
      activeAudioFetches += 1;
      Promise.resolve()
        .then(fn)
        .then(resolve, reject)
        .finally(() => {
          activeAudioFetches = Math.max(0, activeAudioFetches - 1);
          const next = audioFetchWaiters.shift();
          if (next) next();
        });
    };
    if (activeAudioFetches < MAX_CONCURRENT_AUDIO_FETCHES) {
      start();
    } else {
      audioFetchWaiters.push(start);
    }
  });
}

export default function VoicemailItemRow({
  voicemail,
  apiBaseUrl,
  authToken,
  onStatusChange,
  onNotesChange,
  onDelete
}) {
  const v = voicemail;
  const [notes, setNotes] = useState(v.admin_notes || '');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Sync if external notes update
  useEffect(() => {
    setNotes(v.admin_notes || '');
  }, [v.admin_notes]);

  const inlineAudioSrc = v.audio_data
    ? (String(v.audio_data).startsWith('data:') ? v.audio_data : `data:${v.audio_mime_type || 'audio/webm'};base64,${v.audio_data}`)
    : null;
  const [blobAudioUrl, setBlobAudioUrl] = useState(null);
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioProgress, setAudioProgress] = useState(null);
  const [audioError, setAudioError] = useState('');
  const abortControllerRef = useRef(null);
  const createdUrlRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (createdUrlRef.current) {
        URL.revokeObjectURL(createdUrlRef.current);
        createdUrlRef.current = null;
      }
    };
  }, []);

  // Hydrate instantly from local CacheStorage if this recording was already played/cached (zero network calls)
  useEffect(() => {
    if (inlineAudioSrc || !v.id || typeof caches === 'undefined') return undefined;
    let active = true;
    const cacheKey = new Request(`${window.location.origin}/__vm_cache__/${encodeURIComponent(v.id)}`);
    (async () => {
      try {
        const cache = await caches.open(VOICEMAIL_CACHE_NAME);
        const cachedRes = await cache.match(cacheKey);
        if (!active || !cachedRes) return;
        const cachedBlob = await cachedRes.blob();
        if (!active || !cachedBlob || cachedBlob.size === 0) return;
        const url = URL.createObjectURL(cachedBlob);
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        if (createdUrlRef.current) URL.revokeObjectURL(createdUrlRef.current);
        createdUrlRef.current = url;
        setBlobAudioUrl(url);
      } catch {}
    })();
    return () => {
      active = false;
    };
  }, [inlineAudioSrc, v.id]);

  const loadAudioRecording = useCallback(async ({ autoPlay = false, skipCache = false } = {}) => {
    if (inlineAudioSrc) return inlineAudioSrc;
    if (createdUrlRef.current) {
      if (autoPlay) setShouldAutoPlay(true);
      return createdUrlRef.current;
    }
    if (!v.id || !apiBaseUrl || audioLoading) return null;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const resolvedToken = authToken || getStoredToken();
    const headers = resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {};
    const baseAudioUrl = `${apiBaseUrl}/admin/voicemails/${encodeURIComponent(v.id)}/audio`;

    const fetchWithTimeout = async (url, timeoutMs) => {
      const reqCtrl = new AbortController();
      let timedOut = false;
      const onParentAbort = () => reqCtrl.abort();
      controller.signal.addEventListener('abort', onParentAbort, { once: true });
      const tid = setTimeout(() => {
        timedOut = true;
        reqCtrl.abort();
      }, timeoutMs);
      try {
        return await fetch(url, {
          credentials: 'include',
          headers,
          signal: reqCtrl.signal
        });
      } catch (err) {
        if (timedOut) throw new Error('Recording took too long to load. Click Retry.');
        throw err;
      } finally {
        clearTimeout(tid);
        controller.signal.removeEventListener('abort', onParentAbort);
      }
    };

    setAudioLoading(true);
    setAudioProgress(null);
    setAudioError('');
    if (autoPlay) setShouldAutoPlay(true);

    try {
      const blob = await runWithAudioFetchSlot(async () => {
        if (!isMountedRef.current || controller.signal.aborted) return null;

        // 1. Instant local CacheStorage hit if already loaded in this browser
        const cacheKey = new Request(`${window.location.origin}/__vm_cache__/${encodeURIComponent(v.id)}`);
        if (typeof caches !== 'undefined' && !skipCache) {
          try {
            const cache = await caches.open(VOICEMAIL_CACHE_NAME);
            const cachedRes = await cache.match(cacheKey);
            if (cachedRes) {
              const cachedBlob = await cachedRes.blob();
              if (cachedBlob && cachedBlob.size > 0) return cachedBlob;
            }
          } catch {}
        }

        const saveToBrowserCache = async (b) => {
          if (!b || b.size === 0 || typeof caches === 'undefined') return;
          try {
            const cache = await caches.open(VOICEMAIL_CACHE_NAME);
            await cache.put(cacheKey, new Response(b, { headers: { 'Content-Type': b.type || 'audio/webm' } }));
          } catch {}
        };

        // 2. Fast-path: small voicemails (<= 250 KB binary) skip ?meta=1 and fetch in 1 request
        const knownBytes = Number(v.file_size_bytes || 0);
        if (knownBytes > 0 && knownBytes <= 250000) {
          const res = await fetchWithTimeout(baseAudioUrl, 25000);
          if (!res.ok) {
            throw new Error(res.status === 404 ? 'Recording file unavailable in storage.' : `Audio load failed (HTTP ${res.status})`);
          }
          const b = await res.blob();
          await saveToBrowserCache(b);
          return b;
        }

        const metaRes = await fetchWithTimeout(`${baseAudioUrl}?meta=1`, 35000);
        if (!metaRes.ok) {
          const msg = metaRes.status === 404
            ? 'Recording file unavailable in storage.'
            : `Audio load failed (HTTP ${metaRes.status})`;
          throw new Error(msg);
        }
        const meta = await metaRes.json();
        const totalLen = Number(meta?.audioLen || 0);
        const chunkSize = Math.min(65536, Math.max(16384, Number(meta?.chunkSize || 65536)));
        const mimeType = meta?.mimeType || v.audio_mime_type || 'audio/webm';

        if (meta?.hasR2 || meta?.inlineSmall || totalLen <= 393216) {
          const res = await fetchWithTimeout(baseAudioUrl, 25000);
          if (!res.ok) {
            throw new Error(res.status === 404 ? 'Recording file unavailable in storage.' : `Audio load failed (HTTP ${res.status})`);
          }
          const b = await res.blob();
          await saveToBrowserCache(b);
          return b;
        }

        if (totalLen <= 0) {
          throw new Error('Recording file is empty (0 bytes).');
        }

        const ranges = [];
        for (let off = 1; off <= totalLen; off += chunkSize) {
          ranges.push([off, Math.min(chunkSize, totalLen - off + 1)]);
        }
        const chunks = new Array(ranges.length);
        let completed = 0;

        for (let i = 0; i < ranges.length; i += 6) {
          if (!isMountedRef.current || controller.signal.aborted) return null;
          const wave = ranges.slice(i, i + 6);
          await Promise.all(
            wave.map(async ([off, len], wi) => {
              let text = '';
              for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                  const cRes = await fetchWithTimeout(`${baseAudioUrl}?offset=${off}&len=${len}`, 35000);
                  if (!cRes.ok) throw new Error(`Chunk failed (HTTP ${cRes.status})`);
                  text = await cRes.text();
                  break;
                } catch (err) {
                  if (attempt === 2 || controller.signal.aborted) throw err;
                }
              }
              chunks[i + wi] = text;
              completed += 1;
              if (isMountedRef.current) setAudioProgress(Math.round((completed / ranges.length) * 100));
            })
          );
        }

        const rawB64 = chunks.join('').replace(/^data:[^,]*;base64,/i, '').replace(/\s+/g, '');
        if (!rawB64) throw new Error('Recording file is empty (0 bytes).');
        const binary = atob(rawB64);
        const bytes = new Uint8Array(binary.length);
        for (let j = 0; j < binary.length; j++) {
          bytes[j] = binary.charCodeAt(j);
        }
        const b = new Blob([bytes], { type: mimeType });
        await saveToBrowserCache(b);
        return b;
      });

      if (!isMountedRef.current || !blob) return null;
      if (blob.size === 0) {
        throw new Error('Recording file is empty (0 bytes).');
      }
      const createdUrl = URL.createObjectURL(blob);
      if (createdUrlRef.current) URL.revokeObjectURL(createdUrlRef.current);
      createdUrlRef.current = createdUrl;
      setBlobAudioUrl(createdUrl);
      setAudioError('');
      setAudioProgress(null);
      setAudioLoading(false);
      return createdUrl;
    } catch (err) {
      if (!isMountedRef.current) return null;
      if (err?.name !== 'AbortError') {
        setAudioError(err?.message || 'Unable to load audio recording.');
        setAudioProgress(null);
        setAudioLoading(false);
      }
      return null;
    }
  }, [inlineAudioSrc, v.id, v.file_size_bytes, v.audio_mime_type, apiBaseUrl, authToken, audioLoading]);

  const handleDownloadClick = async () => {
    const url = audioSrc || (await loadAudioRecording({ autoPlay: false }));
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `voicemail_${v.id}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const audioSrc = inlineAudioSrc || blobAudioUrl || null;

  const durationFmt = v.duration_seconds
    ? `${Math.floor(v.duration_seconds / 60)}:${String(v.duration_seconds % 60).padStart(2, '0')}`
    : '0:00';

  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    try {
      await onNotesChange(v.id, notes);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch {
      // Handled in parent
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleInsertQuickNote = (snippet) => {
    const timestamp = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
    const prefix = `[${timestamp}] ${snippet}\n`;
    const newNotes = prefix + (notes ? notes.trim() : '');
    setNotes(newNotes);
  };

  const statusConfig = {
    new: {
      label: 'New',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 animate-pulse',
      btnActive: 'bg-amber-500 text-slate-950 shadow-xs'
    },
    reviewed: {
      label: 'Reviewed',
      badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
      btnActive: 'bg-sky-600 text-white shadow-xs'
    },
    responded: {
      label: 'Responded',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      btnActive: 'bg-emerald-600 text-white shadow-xs'
    },
    archived: {
      label: 'Archived',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
      btnActive: 'bg-slate-700 text-white shadow-xs'
    }
  };

  const currentStatus = v.status || 'new';

  return (
    <div className="p-5 rounded-3xl border border-slate-200 bg-white shadow-xs hover:border-purple-300 transition-all space-y-4">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-extrabold text-sm text-slate-950">
            {v.name || 'Anonymous Caller'}
          </span>
          <span
            className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
              statusConfig[currentStatus]?.badgeClass || 'bg-slate-100 text-slate-700'
            }`}
          >
            {statusConfig[currentStatus]?.label || currentStatus}
          </span>
          <span className="text-xs text-slate-600 flex items-center gap-1 font-mono font-medium">
            <Clock className="w-3.5 h-3.5 text-slate-600" />
            {v.created_at
              ? new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(String(v.created_at).trim()) ? `${String(v.created_at).trim().replace(' ', 'T')}Z` : v.created_at).toLocaleString()
              : 'Recently'}
          </span>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-900 border border-purple-200">
            Duration: {durationFmt}
          </span>
        </div>

        {/* Status Selection Buttons & Delete Action */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
            {(['new', 'reviewed', 'responded', 'archived']).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStatusChange(v.id, st)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  currentStatus === st
                    ? statusConfig[st].btnActive
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                {statusConfig[st].label}
              </button>
            ))}
          </div>

          {/* Delete Action with In-Place Confirmation */}
          {confirmDelete ? (
            <div className="flex items-center gap-1 bg-rose-50 p-1 rounded-xl border border-rose-300 animate-fadeIn">
              <span className="text-[10px] font-bold text-rose-900 px-1">Delete?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete(v.id);
                }}
                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-bold cursor-pointer"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
              title="Delete this voicemail and recording"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Caller Info & Subject */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50/60 p-3 rounded-2xl border border-slate-100">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
            Contact Email
          </span>
          {v.email ? (
            <a
              href={`mailto:${v.email}`}
              className="text-xs font-bold text-[#5A1E65] hover:underline flex items-center gap-1"
            >
              <Mail className="w-3 h-3 text-[#5A1E65]" />
              <span>{v.email}</span>
            </a>
          ) : (
            <span className="text-slate-400 italic">No email provided</span>
          )}
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
            Subject / Inquiry Reason
          </span>
          <span className="text-xs font-semibold text-slate-800">
            {v.subject || 'General Inquiry'}
          </span>
        </div>
      </div>

      {/* Audio Player and Download */}
      <div className="p-3.5 rounded-2xl bg-purple-50/40 border border-purple-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 w-full flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-100 text-[#5A1E65] shrink-0">
            <Volume2 className="w-4 h-4" />
          </div>
          {audioSrc ? (
            <audio
              key={audioSrc}
              controls
              autoPlay={shouldAutoPlay}
              preload="metadata"
              src={audioSrc}
              onError={() => setAudioError('Browser could not decode this audio recording. You can still download it.')}
              className="w-full h-9 rounded-lg"
            >
              Your browser does not support the audio element.
            </audio>
          ) : audioLoading ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 py-1.5">
              <span>
                {`Loading voicemail recording...${audioProgress !== null ? ` ${audioProgress}%` : ''}`}
              </span>
            </div>
          ) : audioError ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 py-1.5">
              <span>{audioError}</span>
              <button
                type="button"
                onClick={() => loadAudioRecording({ autoPlay: true, skipCache: true })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-purple-200 hover:bg-purple-50 text-[#5A1E65] text-[11px] font-bold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => loadAudioRecording({ autoPlay: true })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white text-xs font-bold transition-colors shadow-2xs cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Voicemail ({durationFmt})</span>
            </button>
          )}
        </div>
        {audioSrc ? (
          <a
            href={audioSrc}
            download={`voicemail_${v.id}.webm`}
            className="px-3.5 py-2 rounded-xl bg-white border border-purple-200 hover:bg-purple-50 text-[#5A1E65] font-bold text-xs flex items-center gap-1.5 shrink-0 transition-colors shadow-2xs cursor-pointer"
            title="Download audio recording to computer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Audio</span>
          </a>
        ) : (
          <button
            type="button"
            disabled={audioLoading}
            onClick={handleDownloadClick}
            className="px-3.5 py-2 rounded-xl bg-white border border-purple-200 hover:bg-purple-50 text-[#5A1E65] font-bold text-xs flex items-center gap-1.5 shrink-0 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
            title="Download audio recording to computer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Audio</span>
          </button>
        )}
      </div>

      {/* Follow-up Notes Workspace */}
      <div className="space-y-2 pt-1 border-t border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1">
              <FileEdit className="w-3.5 h-3.5 text-[#5A1E65]" />
              <span>Follow-up & Case Resolution Notes</span>
            </label>
            {v.notes_updated_at && (
              <span className="text-[10px] text-slate-400">
                Updated {new Date(v.notes_updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          {/* Quick Insert Chips */}
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] text-slate-400 font-bold hidden md:inline">Quick chips:</span>
            {[
              { label: '📞 Callback Left', text: 'Left phone callback message for caller.' },
              { label: '✉️ Sent Email', text: 'Sent email response with program information.' },
              { label: '🤝 Referred', text: 'Referred caller to appropriate DCVC peer support group.' },
              { label: '✅ Resolved', text: 'Inquiry addressed and fully resolved with visitor.' }
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleInsertQuickNote(chip.text)}
                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 hover:bg-purple-100 text-slate-700 hover:text-[#5A1E65] border border-slate-200 transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Record follow-up calls, emails sent, services referred, or resolution steps..."
          className="w-full p-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5A1E65] text-xs bg-slate-50/40 text-slate-900 font-medium leading-relaxed"
        />

        <div className="flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            {saveSuccess ? (
              <span className="text-emerald-700 font-bold flex items-center gap-1 animate-fadeIn">
                <Check className="w-3.5 h-3.5" /> Follow-up notes successfully saved!
              </span>
            ) : (
              <span>Notes are saved securely to DCVC Admin Records.</span>
            )}
          </div>

          <button
            type="button"
            disabled={isSavingNotes}
            onClick={handleSaveNotes}
            className="px-4 py-1.5 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSavingNotes ? 'Saving...' : 'Save Notes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
