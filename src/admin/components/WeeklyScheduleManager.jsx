import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Calendar, 
  Plus, 
  Edit, 
  Trash2, 
  Check, 
  X, 
  Sparkles, 
  MapPin, 
  RotateCcw,
  ExternalLink,
  Eye,
  EyeOff,
  FileText
} from 'lucide-react';
import { cmsStore } from '../../services/cmsStore';
import { DEFAULT_WEEKLY_SCHEDULE } from '../../utils/recurringSchedule';
import {
  getSiteFeatures,
  saveSiteFeatures,
  subscribeToSiteFeatures,
  DEFAULT_FORM_SCHEMAS
} from '../../services/siteFeaturesStore';
import ImagePicker from './ImagePicker.jsx';

const DAY_OPTIONS = [
  { name: 'Monday', dayOfWeek: 1 },
  { name: 'Tuesday', dayOfWeek: 2 },
  { name: 'Wednesday', dayOfWeek: 3 },
  { name: 'Thursday', dayOfWeek: 4 },
  { name: 'Friday', dayOfWeek: 5 },
  { name: 'Saturday', dayOfWeek: 6 },
  { name: 'Sunday', dayOfWeek: 0 },
];

const RECURRENCE_PRESETS = [
  { id: 'every', label: 'Every Week', value: 'every', labelTpl: 'Every {Day}' },
  { id: 'first_third', label: '1st & 3rd of Month', value: [1, 3], labelTpl: '1st & 3rd {Day} of the Month' },
  { id: 'second', label: '2nd of Month', value: [2], labelTpl: '2nd {Day} of the Month' },
  { id: 'first', label: '1st of Month', value: [1], labelTpl: '1st {Day} of the Month' },
  { id: 'third', label: '3rd of Month', value: [3], labelTpl: '3rd {Day} of the Month' },
  { id: 'custom', label: 'Custom Recurrence', value: 'custom', labelTpl: '{Custom}' }
];

export default function WeeklyScheduleManager({ onToast }) {
  const [schedule, setSchedule] = useState(() => cmsStore.getWeeklySchedule?.() || DEFAULT_WEEKLY_SCHEDULE);
  const [editingItem, setEditingItem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({});
  const [availableForms, setAvailableForms] = useState(() => getSiteFeatures()?.formSchemas || DEFAULT_FORM_SCHEMAS);
  const [showCreateCustomForm, setShowCreateCustomForm] = useState(false);
  const [customFormDraft, setCustomFormDraft] = useState({
    title: '',
    description: '',
    submitLabel: 'Submit Registration',
    fields: [
      { id: 'name', label: 'Full Name', type: 'text', required: true, placeholder: 'Your full name' },
      { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'you@example.org' },
      { id: 'phone', label: 'Phone Number', type: 'tel', required: false, placeholder: '(805) 555-0199' },
      { id: 'notes', label: 'Notes or Accommodations', type: 'textarea', required: false, placeholder: 'Any questions or accessibility needs...' }
    ]
  });
  const [newCustomFieldLabel, setNewCustomFieldLabel] = useState('');
  const [newCustomFieldType, setNewCustomFieldType] = useState('text');

  useEffect(() => {
    const unsubCms = cmsStore.subscribe(() => {
      setSchedule(cmsStore.getWeeklySchedule?.() || DEFAULT_WEEKLY_SCHEDULE);
    });
    const unsubFeat = subscribeToSiteFeatures((next) => {
      setAvailableForms(next?.formSchemas || getSiteFeatures()?.formSchemas || DEFAULT_FORM_SCHEMAS);
    });
    return () => {
      unsubCms?.();
      unsubFeat?.();
    };
  }, []);

  const handleOpenInlineCustomForm = () => {
    setCustomFormDraft({
      title: `${formData.name || 'Weekly Program'} Registration Form`,
      description: `Registration form for ${formData.name || 'this DCVC weekly program'}.`,
      submitLabel: 'Submit Registration',
      fields: [
        { id: 'name', label: 'Full Name', type: 'text', required: true, placeholder: 'Your full name' },
        { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'you@example.org' },
        { id: 'phone', label: 'Phone Number', type: 'tel', required: false, placeholder: '(805) 555-0199' },
        { id: 'notes', label: 'Notes or Accommodations', type: 'textarea', required: false, placeholder: 'Any questions or accessibility needs...' }
      ]
    });
    setNewCustomFieldLabel('');
    setNewCustomFieldType('text');
    setShowCreateCustomForm(true);
  };

  const handleSaveInlineCustomForm = () => {
    const cleanTitle = (customFormDraft.title || '').trim();
    if (!cleanTitle) {
      alert('Please enter a name for the custom form.');
      return;
    }
    const newId = `custom_${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}_${Date.now().toString(36).slice(-4)}`;
    const newSchema = {
      id: newId,
      schemaVersion: 3,
      title: cleanTitle,
      description: (customFormDraft.description || '').trim() || `Registration form for ${cleanTitle}.`,
      submitLabel: (customFormDraft.submitLabel || '').trim() || 'Submit Registration',
      fields: Array.isArray(customFormDraft.fields) && customFormDraft.fields.length > 0
        ? customFormDraft.fields
        : [{ id: 'name', label: 'Full Name', type: 'text', required: true, placeholder: 'Your name' }]
    };
    const nextFeatures = saveSiteFeatures((prev) => ({
      ...prev,
      formSchemas: {
        ...(prev.formSchemas || DEFAULT_FORM_SCHEMAS),
        [newId]: newSchema
      }
    }));
    setAvailableForms(nextFeatures?.formSchemas || { ...availableForms, [newId]: newSchema });
    setFormData((prev) => ({
      ...prev,
      formEnabled: true,
      formId: newId,
      formTitle: cleanTitle,
      formDescription: newSchema.description
    }));
    setShowCreateCustomForm(false);
    onToast?.(`Created & connected custom form "${cleanTitle}"!`);
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      id: `prog-${Date.now()}`,
      name: '',
      dayName: 'Monday',
      dayOfWeek: 1,
      recurrenceType: 'every',
      recurrence: 'every',
      recurrenceLabel: 'Every Monday',
      time: '',
      category: 'Peer Support',
      location: 'DCVC Community Resource Center',
      address: '2471 Portola Road, Suite 100, Ventura, CA 93003',
      description: '',
      link: '/programs',
      ctaText: 'Details',
      image: '',
      hideImage: false,
      showOnHomepage: true,
      formEnabled: false,
      formId: '',
      formTitle: '',
      formDescription: '',
      rescheduledOccurrences: []
    });
    setIsModalOpen(true);
  };

  const openEditModal = (prog) => {
    setEditingItem(prog);
    let recurrenceType = 'every';
    if (Array.isArray(prog.recurrence)) {
      if (prog.recurrence.length === 2 && prog.recurrence[0] === 1 && prog.recurrence[1] === 3) {
        recurrenceType = 'first_third';
      } else if (prog.recurrence.length === 1 && prog.recurrence[0] === 2) {
        recurrenceType = 'second';
      } else if (prog.recurrence.length === 1 && prog.recurrence[0] === 1) {
        recurrenceType = 'first';
      } else if (prog.recurrence.length === 1 && prog.recurrence[0] === 3) {
        recurrenceType = 'third';
      } else {
        recurrenceType = 'custom';
      }
    }

    setFormData({
      ...prog,
      recurrenceType
    });
    setIsModalOpen(true);
  };

  const handleDayChange = (dayName) => {
    const found = DAY_OPTIONS.find(d => d.name === dayName);
    const dayOfWeek = found ? found.dayOfWeek : 1;
    let label = formData.recurrenceLabel;
    if (formData.recurrenceType === 'every') {
      label = `Every ${dayName}`;
    } else if (formData.recurrenceType === 'first_third') {
      label = `1st & 3rd ${dayName} of the Month`;
    } else if (formData.recurrenceType === 'second') {
      label = `2nd ${dayName} of the Month`;
    }
    setFormData(prev => ({
      ...prev,
      dayName,
      dayOfWeek,
      recurrenceLabel: label
    }));
  };

  const handleRecurrenceTypeChange = (recurrenceType) => {
    let recurrence = 'every';
    let recurrenceLabel = `Every ${formData.dayName}`;
    if (recurrenceType === 'first_third') {
      recurrence = [1, 3];
      recurrenceLabel = `1st & 3rd ${formData.dayName} of the Month`;
    } else if (recurrenceType === 'second') {
      recurrence = [2];
      recurrenceLabel = `2nd ${formData.dayName} of the Month`;
    } else if (recurrenceType === 'first') {
      recurrence = [1];
      recurrenceLabel = `1st ${formData.dayName} of the Month`;
    } else if (recurrenceType === 'third') {
      recurrence = [3];
      recurrenceLabel = `3rd ${formData.dayName} of the Month`;
    } else if (recurrenceType === 'custom') {
      recurrence = 'every';
    }

    setFormData(prev => ({
      ...prev,
      recurrenceType,
      recurrence,
      recurrenceLabel
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      alert('Program name is required.');
      return;
    }

    const savedName = formData.name;
    const updated = cmsStore.saveWeeklyProgram(formData);
    setSchedule(updated);
    setIsModalOpen(false);
    const syncRes = await cmsStore.waitForLastPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      onToast?.(`Saved locally, but server sync failed (${syncRes.error || 'please sign in again'}). Live site not updated yet.`, 'error');
    } else {
      onToast?.(`Weekly program "${savedName}" saved & synced live.`);
    }
  };

  const handleToggleHomepage = async (prog) => {
    const nextVisible = prog.showOnHomepage === false;
    const updated = cmsStore.saveWeeklyProgram({
      ...prog,
      showOnHomepage: nextVisible
    });
    setSchedule(updated);
    const syncRes = await cmsStore.waitForLastPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      onToast?.(`Updated locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
    } else {
      onToast?.(
        nextVisible
          ? `"${prog.name}" will now appear on the Homepage (synced live).`
          : `"${prog.name}" hidden from the Homepage Upcoming section (synced live).`
      );
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove "${name}" from the weekly recurring schedule?`)) {
      return;
    }
    const updated = cmsStore.deleteWeeklyProgram(id);
    setSchedule(updated);
    const syncRes = await cmsStore.waitForLastPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      onToast?.(`Removed locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
    } else {
      onToast?.(`Weekly program "${name}" removed & synced live.`);
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset the weekly schedule back to the verified default timetable?')) {
      return;
    }
    const updated = cmsStore.saveWeeklySchedule(DEFAULT_WEEKLY_SCHEDULE);
    setSchedule(updated);
    const syncRes = await cmsStore.waitForLastPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      onToast?.(`Reset locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
    } else {
      onToast?.('Weekly programs calendar reset to official verified schedule & synced live.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white border border-purple-100 shadow-xs">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
            DETERMINISTIC OCCURRENCE ENGINE
          </span>
          <h3 className="font-display text-xl font-bold text-slate-950 mt-1">
            Weekly Recurring Programs Schedule ({schedule.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Manages recurring programs displayed on the public Weekly Calendar and Homepage "Upcoming This Week" section.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Weekly Program</span>
          </button>
        </div>
      </div>

      {/* Program Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {schedule.map((prog) => (
          <div
            key={prog.id}
            className="p-5 rounded-3xl bg-white border-2 border-slate-200/90 hover:border-purple-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              {prog.image && !prog.hideImage && (
                <div className="relative h-24 w-full rounded-2xl overflow-hidden border border-purple-100 bg-slate-100">
                  <img
                    src={prog.image}
                    alt={prog.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-[#5A1E65] border border-purple-200">
                  {prog.dayName}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleHomepage(prog)}
                  title="Toggle visibility in Homepage Upcoming Programs & Events section"
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    prog.showOnHomepage === false
                      ? 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-emerald-50 hover:text-emerald-800'
                      : 'bg-emerald-100 text-emerald-900 border-emerald-300 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  {prog.showOnHomepage === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{prog.showOnHomepage === false ? 'Hidden on Home' : 'Visible on Home'}</span>
                </button>
              </div>

              <div>
                <h4 className="font-display font-extrabold text-slate-950 text-base leading-snug">
                  {prog.name}
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                    {prog.recurrenceLabel}
                  </span>
                  {prog.time && (
                    <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#5A1E65]" />
                      <span>{prog.time}</span>
                    </span>
                  )}
                </div>
              </div>

              {prog.description && (
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {prog.description}
                </p>
              )}

              <div className="text-[11px] text-slate-400 flex items-center gap-1 pt-1">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{prog.location || 'DCVC CRC'}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400 font-mono">
                {prog.id}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(prog)}
                  className="p-2 rounded-xl text-sky-700 bg-sky-50 hover:bg-sky-100 transition-colors cursor-pointer"
                  title="Edit Program"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(prog.id, prog.name)}
                  className="p-2 rounded-xl text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer"
                  title="Delete Program"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit / Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6 my-8 animate-fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#5A1E65] flex items-center justify-center font-bold">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-lg text-slate-950">
                    {editingItem ? 'Edit Weekly Program' : 'Add New Weekly Program'}
                  </h3>
                  <span className="text-[10px] text-slate-400 uppercase font-mono">
                    {formData.id}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-slate-700">
                  Program Name <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Narcotics Anonymous"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] focus:ring-2 focus:ring-purple-200 outline-none text-sm"
                />
              </div>

              <div className="space-y-2">
                <ImagePicker
                  label="Card & Calendar Feature Photo (Optional)"
                  value={formData.hideImage ? '' : (formData.image || '')}
                  onChange={(url) => setFormData((prev) => ({ ...prev, image: url, hideImage: !url }))}
                  category="weekly-schedule"
                  aspectRatio="16:10"
                />
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.showOnHomepage !== false}
                      onChange={(e) => setFormData((prev) => ({ ...prev, showOnHomepage: e.target.checked }))}
                      className="w-4 h-4 accent-[#5A1E65] rounded cursor-pointer"
                    />
                    <span>Show on Homepage ("Upcoming This Week")</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.hideImage)}
                      onChange={(e) => setFormData((prev) => ({
                        ...prev,
                        hideImage: e.target.checked,
                        ...(e.target.checked ? { image: '' } : {})
                      }))}
                      className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
                    />
                    <span>No photo on card (hide image)</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Day of the Week
                  </label>
                  <select
                    value={formData.dayName || 'Monday'}
                    onChange={(e) => handleDayChange(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm bg-white"
                  >
                    {DAY_OPTIONS.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Meeting Time (Leave empty if unannounced)
                  </label>
                  <input
                    type="text"
                    value={formData.time || ''}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    placeholder="e.g. 6:00 PM"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Recurrence Pattern
                  </label>
                  <select
                    value={formData.recurrenceType || 'every'}
                    onChange={(e) => handleRecurrenceTypeChange(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm bg-white"
                  >
                    {RECURRENCE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Recurrence Display Label
                  </label>
                  <input
                    type="text"
                    value={formData.recurrenceLabel || ''}
                    onChange={(e) => setFormData({ ...formData, recurrenceLabel: e.target.value })}
                    placeholder="e.g. 1st & 3rd Tuesday of the Month"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formData.category || ''}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g. Adult Peer Support"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Website Learn More Link
                  </label>
                  <input
                    type="text"
                    value={formData.link || ''}
                    onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                    placeholder="e.g. /community or /programs/rainbow-umbrella"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Location &amp; Address
                  </label>
                  <input
                    type="text"
                    value={formData.location || ''}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="DCVC Community Resource Center"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Card Button Label
                  </label>
                  <input
                    type="text"
                    value={formData.ctaText || ''}
                    onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                    placeholder="e.g. Details, Learn More, Join Us"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold uppercase tracking-wider text-slate-700">
                  Description / Purpose
                </label>
                <textarea
                  rows={3}
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the peer group, attendees, and activities..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#5A1E65] outline-none text-sm"
                />
              </div>

              {/* Connect a Registration / RSVP Form */}
              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.formEnabled)}
                    onChange={(e) => setFormData({
                      ...formData,
                      formEnabled: e.target.checked,
                      formTitle: formData.formTitle || `${formData.name || 'Program'} Registration & RSVP`
                    })}
                    className="accent-[#5A1E65]"
                  />
                  <span className="text-xs font-extrabold text-[#5A1E65] flex items-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    <span>Connect a Form to this Weekly Program</span>
                  </span>
                </label>

                {formData.formEnabled && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="block text-[11px] font-bold text-slate-700">
                            Choose Form
                          </label>
                          <button
                            type="button"
                            onClick={() => (showCreateCustomForm ? setShowCreateCustomForm(false) : handleOpenInlineCustomForm())}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5A1E65] hover:bg-[#43144A] text-white text-[10px] font-extrabold cursor-pointer transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{showCreateCustomForm ? 'Close Creator' : 'Create Custom Form'}</span>
                          </button>
                        </div>
                        <select
                          value={formData.formId || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '__create_custom__') {
                              handleOpenInlineCustomForm();
                              return;
                            }
                            const chosen = availableForms[val];
                            setFormData({
                              ...formData,
                              formId: val,
                              formTitle: chosen?.title || formData.formTitle || `${formData.name || 'Program'} Registration & RSVP`
                            });
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-semibold text-slate-900"
                        >
                          <option value="">Built-In Program RSVP Form</option>
                          {Object.entries(availableForms || DEFAULT_FORM_SCHEMAS).map(([fid, schema]) => (
                            <option key={fid} value={fid}>
                              {fid.startsWith('custom_') ? 'Custom Form: ' : 'Form Builder: '}{schema?.title || fid}
                            </option>
                          ))}
                          <option value="__create_custom__">+ Create a New Custom Form...</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Form Heading
                        </label>
                        <input
                          type="text"
                          value={formData.formTitle || ''}
                          onChange={(e) => setFormData({ ...formData, formTitle: e.target.value })}
                          placeholder="e.g. Register for this Session"
                          className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs text-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Form Intro / Note (Optional)
                        </label>
                        <input
                          type="text"
                          value={formData.formDescription || ''}
                          onChange={(e) => setFormData({ ...formData, formDescription: e.target.value })}
                          placeholder="e.g. Let us know you're coming or share any accommodations."
                          className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs text-slate-900"
                        />
                      </div>
                    </div>

                    {/* Inline Quick Custom Form Creator */}
                    {showCreateCustomForm && (
                      <div className="p-3.5 rounded-2xl bg-white border-2 border-[#5A1E65]/30 shadow-sm space-y-3">
                        <div className="flex items-center justify-between gap-2 border-b border-purple-100 pb-2">
                          <span className="text-xs font-black text-[#5A1E65] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            <span>Create a New Custom Form</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowCreateCustomForm(false)}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Custom Form Name *</label>
                            <input
                              type="text"
                              value={customFormDraft.title}
                              onChange={(e) => setCustomFormDraft((prev) => ({ ...prev, title: e.target.value }))}
                              placeholder="e.g. Rainbow Umbrella Sign-Up"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Submit Button Label</label>
                            <input
                              type="text"
                              value={customFormDraft.submitLabel}
                              onChange={(e) => setCustomFormDraft((prev) => ({ ...prev, submitLabel: e.target.value }))}
                              placeholder="Submit Registration"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Form Description</label>
                            <input
                              type="text"
                              value={customFormDraft.description}
                              onChange={(e) => setCustomFormDraft((prev) => ({ ...prev, description: e.target.value }))}
                              placeholder="Brief instructions shown above the form..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900"
                            />
                          </div>
                        </div>

                        {/* Fields Preview & Quick Add */}
                        <div className="space-y-1.5">
                          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
                            Form Fields ({customFormDraft.fields.length})
                          </span>
                          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                            {customFormDraft.fields.map((fld, fIdx) => (
                              <div key={fld.id || fIdx} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-bold text-slate-800 truncate">{fld.label}</span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-[#5A1E65] font-bold uppercase shrink-0">{fld.type}</span>
                                  {fld.required && <span className="text-[10px] text-rose-600 font-bold shrink-0">Required</span>}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCustomFormDraft((prev) => ({
                                      ...prev,
                                      fields: prev.fields.filter((_, i) => i !== fIdx)
                                    }))
                                  }
                                  className="text-rose-600 hover:text-rose-800 p-0.5 cursor-pointer shrink-0"
                                  aria-label={`Remove field ${fld.label}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <input
                              type="text"
                              value={newCustomFieldLabel}
                              onChange={(e) => setNewCustomFieldLabel(e.target.value)}
                              placeholder="New field label (e.g. Pronouns, Age Group)"
                              className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                            />
                            <select
                              value={newCustomFieldType}
                              onChange={(e) => setNewCustomFieldType(e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                            >
                              <option value="text">Text</option>
                              <option value="email">Email</option>
                              <option value="tel">Phone</option>
                              <option value="textarea">Long Text</option>
                              <option value="checkbox">Checkbox</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const lbl = newCustomFieldLabel.trim();
                                if (!lbl) return;
                                const fid = `${lbl.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}_${Date.now().toString(36).slice(-3)}`;
                                setCustomFormDraft((prev) => ({
                                  ...prev,
                                  fields: [...prev.fields, { id: fid, label: lbl, type: newCustomFieldType, required: false, placeholder: '' }]
                                }));
                                setNewCustomFieldLabel('');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Add Field
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-100">
                          <button
                            type="button"
                            onClick={() => setShowCreateCustomForm(false)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveInlineCustomForm}
                            className="px-3.5 py-1.5 rounded-lg bg-[#5A1E65] hover:bg-[#43144A] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Create &amp; Connect Form</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* One-Time Holiday Reschedule Overrides */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-amber-700" />
                      <span>One-Time Holiday Reschedules ({Array.isArray(formData.rescheduledOccurrences) ? formData.rescheduledOccurrences.length : 0})</span>
                    </span>
                    <p className="text-[11px] text-amber-900/80 mt-0.5">
                      Move a single date (e.g. for a holiday) without changing the rest of the recurring weekly schedule.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        rescheduledOccurrences: [
                          ...(Array.isArray(formData.rescheduledOccurrences) ? formData.rescheduledOccurrences : []),
                          { fromDate: '', toDate: '', time: formData.time || '', reason: 'Rescheduled due to Holiday' }
                        ]
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Reschedule Once
                  </button>
                </div>

                {(Array.isArray(formData.rescheduledOccurrences) ? formData.rescheduledOccurrences : []).map((ov, ovIdx) => (
                  <div key={ovIdx} className="p-3 rounded-xl bg-white border border-amber-200 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Original Date (Skip)</label>
                        <input
                          type="date"
                          value={ov.fromDate || ''}
                          onChange={(e) => {
                            const next = [...(formData.rescheduledOccurrences || [])];
                            next[ovIdx] = { ...next[ovIdx], fromDate: e.target.value };
                            setFormData({ ...formData, rescheduledOccurrences: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5">New Date (One-Time)</label>
                        <input
                          type="date"
                          value={ov.toDate || ''}
                          onChange={(e) => {
                            const next = [...(formData.rescheduledOccurrences || [])];
                            next[ovIdx] = { ...next[ovIdx], toDate: e.target.value };
                            setFormData({ ...formData, rescheduledOccurrences: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Time (Optional)</label>
                        <input
                          type="text"
                          value={ov.time || ''}
                          onChange={(e) => {
                            const next = [...(formData.rescheduledOccurrences || [])];
                            next[ovIdx] = { ...next[ovIdx], time: e.target.value };
                            setFormData({ ...formData, rescheduledOccurrences: next });
                          }}
                          placeholder={formData.time || 'e.g. 6:00 PM – 7:30 PM'}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={ov.reason || ''}
                        onChange={(e) => {
                          const next = [...(formData.rescheduledOccurrences || [])];
                          next[ovIdx] = { ...next[ovIdx], reason: e.target.value };
                          setFormData({ ...formData, rescheduledOccurrences: next });
                        }}
                        placeholder="Reason (e.g. Rescheduled due to Thanksgiving Holiday)"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            rescheduledOccurrences: (formData.rescheduledOccurrences || []).filter((_, i) => i !== ovIdx)
                          })
                        }
                        aria-label="Remove one-time reschedule"
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary py-2.5 px-6 text-xs font-bold shadow-md cursor-pointer"
                >
                  Save Weekly Program
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
