import React, { useState, useEffect, useMemo } from 'react';
import { mergeCmsEventsWith2027Calendar } from '../../utils/annualCalendar2027';
import {
  Building2,
  Users,
  Mail,
  BookOpen,
  Calendar,
  FileText,
  Camera,
  Settings,
  Plus,
  Edit,
  Trash2,
  Eye,
  Check,
  X,
  AlertTriangle,
  Sparkles,
  Download,
  Upload,
  RotateCcw,
  Search,
  ExternalLink,
  Phone,
  MapPin,
  Clock,
  Award,
  ShieldAlert,
  Heart,
  Layers,
  ArrowRight,
  FolderOpen,
  Palette,
  Mic,
  Radio,
  Loader2,
  Send,
  Pin,
  Bell,
  FileSpreadsheet,
  CheckCircle,
  MessageSquare,
  Shield,
  Headphones,
  QrCode,
  Copy,
  Globe,
  EyeOff,
  Star,
  Link2
} from 'lucide-react';
import { getSiteFeatures, DEFAULT_FORM_SCHEMAS } from '../../services/siteFeaturesStore';
import {
  getCanonicalPublicEventUrl,
  generateEventQrPngDataUrl,
  generateEventQrSvg
} from '../../utils/eventQr';
import ImagePicker from './ImagePicker.jsx';
import MultiImagePicker from './MultiImagePicker.jsx';
import AutoSlideImage from '../../components/AutoSlideImage.jsx';
import { DEFAULT_NAV_LABELS } from '../../components/Header.jsx';
import PictureFolderManager from './PictureFolderManager.jsx';
import StyleCustomizer from './StyleCustomizer.jsx';
import NewsWritingPad from './NewsWritingPad.jsx';
import CardGradientStudio from './CardGradientStudio.jsx';
import SponsorshipManager from './SponsorshipManager.jsx';
import WeeklyScheduleManager from './WeeklyScheduleManager.jsx';
import { DEFAULT_WELCOME_KIT_ITEMS } from '../../components/training/ApprovedWelcomeKitShowcase.jsx';
import {
  getLiveCmsData,
  saveLiveCmsData,
  resetCmsToDefault,
  saveCmsProgram,
  deleteCmsProgram,
  saveCmsEvent,
  deleteCmsEvent,
  toggleCmsEventCancel,
  saveCmsArticle,
  deleteCmsArticle,
  deleteAllCmsArticles,
  saveCmsResource,
  deleteCmsResource,
  saveCmsStaff,
  deleteCmsStaff,
  saveCmsGalleryPhoto,
  deleteCmsGalleryPhoto,
  saveCmsMilestone,
  deleteCmsMilestone,
  saveCmsSponsor,
  deleteCmsSponsor,
  saveCmsTraining,
  deleteCmsTraining,
  getCmsTrainingPageContent,
  saveCmsTrainingPageContent,
  saveCmsPodcast,
  deleteCmsPodcast,
  deleteAllCmsPodcasts,
  saveCmsCommunityGroup,
  deleteCmsCommunityGroup,
  saveCmsSettings,
  waitForCmsPublish,
  DEFAULT_CMS_SEED
} from '../services/cmsClient.js';
import {
  getStoredUser,
  fetchCommunityGroupMembers,
  updateCommunityGroupMember,
  deleteCommunityGroupMember,
  broadcastCommunityGroupUpdate,
  fetchCommunityGroupBroadcasts
} from '../services/adminClient.js';
import { parseEventDate, normalizeCmsEvent } from '../../utils/eventDates.js';
import { orgInfo } from '../../data/dcvcData.js';
import { SYNC_EVENTS, fetchAndApplyLiveSiteState } from '../../services/liveSync.js';
import { cmsStore, DEFAULT_ABOUT_SECTION } from '../../services/cmsStore.js';
import {
  canAccessCmsSubTab,
  getFirstAllowedCmsSubTab,
  isSectionRestrictedUser,
  formatSectionLabels
} from '../permissions.js';

export default function CmsStudio({ currentUser: propUser = null } = {}) {
  const effectiveUser = propUser || getStoredUser();
  const [cmsData, setCmsData] = useState(getLiveCmsData());
  const [activeSubTab, setActiveSubTab] = useState(() => getFirstAllowedCmsSubTab(effectiveUser) || 'programs');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [hoursValidationError, setHoursValidationError] = useState('');
  const currentUser = effectiveUser;
  const isFullAdmin = !currentUser || !currentUser.role || currentUser.role === 'admin';
  const isRestrictedUser = isSectionRestrictedUser(currentUser);
  const isAuthorizedAdmin = isFullAdmin || (Array.isArray(currentUser?.allowedSections) && currentUser.allowedSections.includes('settings') && currentUser?.role !== 'read_only');

  // Modals state
  const [modalType, setModalType] = useState(null); // 'program' | 'event' | 'news' | 'resource' | 'staff' | 'gallery' | 'milestone' | null
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [isSavingModal, setIsSavingModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [cancelModalEvent, setCancelModalEvent] = useState(null);
  const [cancelNoticeText, setCancelNoticeText] = useState('');
  const [rescheduleModalEvent, setRescheduleModalEvent] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleOnce, setRescheduleOnce] = useState(true);
  const [recurringAdminYear, setRecurringAdminYear] = useState(2027);
  const [recurringAdminMonth, setRecurringAdminMonth] = useState(0);
  const [showImportEventsModal, setShowImportEventsModal] = useState(false);
  const [importEventsRawText, setImportEventsRawText] = useState('');
  const [importEventsMode, setImportEventsMode] = useState('file'); // 'file' | 'paste'
  const [importEventsMergeMode, setImportEventsMergeMode] = useState('append'); // 'append' | 'replace'
  const [importEventsParsed, setImportEventsParsed] = useState([]);
  const [importEventsError, setImportEventsError] = useState('');
  const [trainingViewMode, setTrainingViewMode] = useState('courses'); // 'courses' | 'pageContent'
  const [trainingPageData, setTrainingPageData] = useState(() => getCmsTrainingPageContent());
  const [staffFilter, setStaffFilter] = useState('all'); // 'all' | 'board' | 'staff'
  const [eventFilter, setEventFilter] = useState('all'); // 'all' | 'signature' | 'active' | 'cancelled'
  const [qrEventModal, setQrEventModal] = useState(null);
  const [qrPngDataUrl, setQrPngDataUrl] = useState('');
  const [qrSvgString, setQrSvgString] = useState('');
  const [qrCopied, setQrCopied] = useState(false);
  const [savedSettingsSection, setSavedSettingsSection] = useState(null);

  // Community Group Dedicated Sub-Managers State
  const [activeCommunityGroupManager, setActiveCommunityGroupManager] = useState(null); // { group, mode: 'announcements' | 'stories' | 'members' | 'broadcast' }
  const [groupAnnouncements, setGroupAnnouncements] = useState([]);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [announcementForm, setAnnouncementForm] = useState({ title: '', content: '', date: '', isPinned: false, published: true });

  const [groupStories, setGroupStories] = useState([]);
  const [editingStory, setEditingStory] = useState(null);
  const [storyForm, setStoryForm] = useState({ title: '', excerpt: '', content: '', author: '', date: '', coverImage: '', published: true });

  const [groupMembers, setGroupMembers] = useState([]);
  const [groupMemberStats, setGroupMemberStats] = useState({});
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState('all');

  const [broadcastForm, setBroadcastForm] = useState({ subject: '', content: '', testEmail: '', isSending: false, statusMsg: '' });
  const [pastBroadcasts, setPastBroadcasts] = useState([]);

  const boardList = useMemo(() => {
    return cmsStore.getBoardMembers();
  }, [cmsData]);

  const operationalStaffList = useMemo(() => {
    return cmsStore.getStaffMembers();
  }, [cmsData]);

  const signatureEventsList = useMemo(() => {
    return cmsStore.getSignatureEvents({ includeUnpublished: true });
  }, [cmsData]);

  const specialEngagementsList = useMemo(() => {
    return cmsStore.getSpecialEngagements();
  }, [cmsData]);

  const resourceGroupsList = useMemo(() => {
    return cmsStore.getResources();
  }, [cmsData]);

  const flatResourcesList = useMemo(() => {
    return resourceGroupsList.flatMap((group) =>
      (group.items || []).map((item) => ({
        ...item,
        category: group.category || item.category || 'Community Resources',
        description: item.description || item.notes || '',
        website: item.website || item.url || ''
      }))
    );
  }, [resourceGroupsList]);

  const resourceCategoryOptions = useMemo(() => {
    const base = [
      'Crisis & Immediate Helplines',
      'Health & Sexual Wellness',
      'Youth & Family Support',
      'Senior & Community Resources',
      'Legal & Advocacy',
      'Housing & Food Assistance'
    ];
    const fromLive = resourceGroupsList.map((g) => g.category).filter(Boolean);
    return Array.from(new Set([...fromLive, ...base]));
  }, [resourceGroupsList]);

  const openQrModal = async (sig) => {
    const publicUrl = getCanonicalPublicEventUrl(sig);
    setQrEventModal({ ...sig, publicUrl });
    setQrCopied(false);
    try {
      const [png, svg] = await Promise.all([
        generateEventQrPngDataUrl(publicUrl, 512),
        generateEventQrSvg(publicUrl)
      ]);
      setQrPngDataUrl(png);
      setQrSvgString(svg);
    } catch (err) {
      showToast(`Unable to generate QR code: ${err.message}`, 'error');
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrPngDataUrl || !qrEventModal) return;
    const link = document.createElement('a');
    link.href = qrPngDataUrl;
    link.download = `${qrEventModal.slug || qrEventModal.id || 'signature-event'}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadQrSvg = () => {
    if (!qrSvgString || !qrEventModal) return;
    const blob = new Blob([qrSvgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${qrEventModal.slug || qrEventModal.id || 'signature-event'}-qr.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleToggleSignaturePublish = (sig) => {
    const nextStatus = sig.status === 'draft' || sig.published === false ? 'published' : 'draft';
    saveCmsEvent({
      ...sig,
      originalId: sig.id,
      originalSlug: sig.slug,
      featured: true,
      category: sig.category || 'Signature Event',
      date: sig.date || sig.schedule || 'Signature Event',
      time: sig.time || sig.schedule || 'All Day',
      location: sig.location || sig.tagline || 'Ventura County, CA',
      status: nextStatus,
      published: nextStatus !== 'draft'
    });
    refreshData();
    showToast(
      nextStatus === 'published'
        ? `"${sig.title}" published live at /events/${sig.slug || sig.id}`
        : `"${sig.title}" unpublished (hidden from public site).`
    );
  };

  // Reload data
  const refreshData = () => {
    setCmsData({ ...getLiveCmsData() });
    setTrainingPageData(getCmsTrainingPageContent());
  };

  useEffect(() => {
    if (!canAccessCmsSubTab(effectiveUser, activeSubTab)) {
      const nextSub = getFirstAllowedCmsSubTab(effectiveUser);
      if (nextSub) setActiveSubTab(nextSub);
    }
  }, [effectiveUser, activeSubTab]);

  useEffect(() => {
    const onCmsUpdate = () => {
      setCmsData({ ...getLiveCmsData() });
      setTrainingPageData(getCmsTrainingPageContent());
    };
    const onSubTabNav = (e) => {
      if (e?.detail?.subTab && canAccessCmsSubTab(effectiveUser, e.detail.subTab)) {
        setActiveSubTab(e.detail.subTab);
      }
    };
    const onCreatePodcast = (e) => {
      if (!canAccessCmsSubTab(effectiveUser, 'podcasts')) return;
      setActiveSubTab('podcasts');
      openCreateModal('podcast');
      if (e?.detail) {
        setFormData(prev => ({
          ...prev,
          title: e.detail.title || prev.title,
          category: e.detail.category || prev.category,
          guests: e.detail.guests || prev.guests,
          link: e.detail.link || prev.link,
          summary: e.detail.description || prev.summary,
          description: e.detail.description || prev.description
        }));
      }
    };
    const unsubStore = cmsStore.subscribe(onCmsUpdate);
    window.addEventListener(SYNC_EVENTS.CMS_CHANGED, onCmsUpdate);
    window.addEventListener('dcvc-admin-cms-subtab', onSubTabNav);
    window.addEventListener('dcvc-admin-create-podcast', onCreatePodcast);
    fetchAndApplyLiveSiteState({ force: true })
      .then(() => {
        setCmsData({ ...getLiveCmsData() });
        setTrainingPageData(getCmsTrainingPageContent());
      })
      .catch(() => {});
    cmsStore.syncGalleryFromApi({ broadcast: false }).then(() => {
      setCmsData({ ...getLiveCmsData() });
    });
    return () => {
      unsubStore();
      window.removeEventListener(SYNC_EVENTS.CMS_CHANGED, onCmsUpdate);
      window.removeEventListener('dcvc-admin-cms-subtab', onSubTabNav);
      window.removeEventListener('dcvc-admin-create-podcast', onCreatePodcast);
    };
  }, []);

  const showToast = (msg) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 3500);
  };

  // --------------------------------------------------------------------------
  // Reset, Export & Import
  // --------------------------------------------------------------------------
  const downloadSampleEventsCsv = () => {
    const csvSample = `title,date,time,location,address,category,description,rsvpUrl,contactEmail,featured
"Oceanside Pride Sunset Gala","August 15, 2026","5:00 PM – 9:00 PM","Ventura Promenade","Ventura Beach Boardwalk, Ventura, CA","Community Celebration","Annual sunset gala celebrating community resilience and LGBTQ+ pride.","https://diversitycollective.org/events","events@diversitycollective.org",true
"Youth Creative Arts & Open Mic","September 12, 2026","4:00 PM – 6:30 PM","Community Resource Center","2471 Portola Road, Suite 100, Ventura, CA","Youth","An affirming creative space for LGBTQ+ youth and allies to share poetry, art, and music.","/events","youth@diversitycollective.org",false
"Trans & Nonbinary Wellness Circle","October 10, 2026","6:00 PM – 7:30 PM","Community Resource Center","2471 Portola Road, Suite 100, Ventura, CA","Health & Wellness","Monthly peer support, wellbeing resources, and guided discussion for trans and nonbinary community members.","/events","info@diversitycollective.org",false`;

    const blob = new Blob([csvSample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dcvc_events_import_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const parseImportedEventsText = (rawText) => {
    if (!rawText || !rawText.trim()) return [];
    const trimmed = rawText.trim();

    // JSON format
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : (parsed.events || [parsed]);
        return list.map(evt => formatImportedEvent(evt)).filter(Boolean);
      } catch (err) {
        throw new Error('Invalid JSON format: ' + err.message);
      }
    }

    // CSV format parsing with quotes and multiline support
    const lines = [];
    let curLine = [];
    let curVal = '';
    let insideQuote = false;

    for (let i = 0; i < trimmed.length; i++) {
      const char = trimmed[i];
      const next = trimmed[i + 1];

      if (char === '"') {
        if (insideQuote && next === '"') {
          curVal += '"';
          i++;
        } else {
          insideQuote = !insideQuote;
        }
      } else if (char === ',' && !insideQuote) {
        curLine.push(curVal.trim());
        curVal = '';
      } else if ((char === '\r' || char === '\n') && !insideQuote) {
        if (char === '\r' && next === '\n') i++;
        curLine.push(curVal.trim());
        if (curLine.some(c => c.length > 0)) lines.push(curLine);
        curLine = [];
        curVal = '';
      } else {
        curVal += char;
      }
    }
    if (curVal.length > 0 || curLine.length > 0) {
      curLine.push(curVal.trim());
      if (curLine.some(c => c.length > 0)) lines.push(curLine);
    }

    if (lines.length < 2) {
      throw new Error('CSV must contain a header row and at least one event row.');
    }

    const rawHeaders = lines[0].map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const headerMap = {};
    rawHeaders.forEach((h, idx) => {
      if (h.includes('title') || h.includes('name') || h.includes('event')) headerMap.title = idx;
      else if (h.includes('date') || h.includes('day')) headerMap.date = idx;
      else if (h.includes('time') || h.includes('hour')) headerMap.time = idx;
      else if (h.includes('address')) headerMap.address = idx;
      else if (h.includes('loc') || h.includes('venue')) headerMap.location = idx;
      else if (h.includes('cat') || h.includes('type')) headerMap.category = idx;
      else if (h.includes('desc') || h.includes('detail') || h.includes('about')) headerMap.description = idx;
      else if (h.includes('rsvp') || h.includes('link') || h.includes('reg') || h.includes('url')) headerMap.rsvpUrl = idx;
      else if (h.includes('email') || h.includes('contact')) headerMap.contactEmail = idx;
      else if (h.includes('feat') || h.includes('highlight')) headerMap.featured = idx;
    });

    const events = [];
    for (let i = 1; i < lines.length; i++) {
      const row = lines[i];
      const getCol = (key) => headerMap[key] !== undefined ? row[headerMap[key]] : '';
      
      const title = getCol('title') || row[0];
      if (!title) continue;

      const date = getCol('date') || 'August 15, 2026';
      const time = getCol('time') || '11:00 AM – 7:00 PM';
      const location = getCol('location') || 'Community Resource Center';
      const address = getCol('address') || (location.includes('Portola') ? location : '2471 Portola Road, Suite 100, Ventura, CA');
      const category = getCol('category') || 'Community Celebration';
      const description = getCol('description') || 'Join us for this community gathering.';
      const rsvpUrl = getCol('rsvpUrl') || '/events';
      const contactEmail = getCol('contactEmail') || 'info@diversitycollective.org';
      const featuredRaw = String(getCol('featured')).toLowerCase();
      const featured = featuredRaw === 'true' || featuredRaw === '1' || featuredRaw === 'yes';

      events.push(formatImportedEvent({
        title,
        date,
        time,
        location,
        address,
        category,
        description,
        rsvpUrl,
        contactEmail,
        featured
      }));
    }

    return events;
  };

  const formatImportedEvent = (raw) => {
    const slug = (raw.title || 'event')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = raw.id || `evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    
    return {
      id,
      slug,
      title: raw.title || 'Community Event',
      date: raw.date || raw.displayDate || 'August 15, 2026',
      isoDate: raw.isoDate || (raw.date && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : '2026-08-15'),
      time: raw.time || '11:00 AM – 7:00 PM',
      location: raw.location || 'Community Resource Center',
      address: raw.address || '2471 Portola Road, Suite 100, Ventura, CA',
      category: raw.category || 'Community Celebration',
      description: raw.description || '',
      image: '/images/community-gathering.jpg', // Images can be added by editing event
      rsvpUrl: raw.rsvpUrl || raw.registrationUrl || '/events',
      contactEmail: raw.contactEmail || 'info@diversitycollective.org',
      featured: Boolean(raw.featured),
      isCancelled: false,
      cancellationNotice: ''
    };
  };

  const handleEventsFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportEventsError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        setImportEventsRawText(text);
        const parsed = parseImportedEventsText(text);
        setImportEventsParsed(parsed);
      } catch (err) {
        setImportEventsError(err.message);
        setImportEventsParsed([]);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleEventsRawTextChange = (text) => {
    setImportEventsRawText(text);
    setImportEventsError('');
    if (!text.trim()) {
      setImportEventsParsed([]);
      return;
    }
    try {
      const parsed = parseImportedEventsText(text);
      setImportEventsParsed(parsed);
    } catch (err) {
      setImportEventsError(err.message);
      setImportEventsParsed([]);
    }
  };

  const handleExecuteEventsImport = () => {
    if (!importEventsParsed.length) return;

    const existing = cmsData.events || [];
    let merged;
    if (importEventsMergeMode === 'replace') {
      merged = importEventsParsed;
    } else {
      const existingSlugs = new Set(existing.map(e => e.slug || e.id));
      const newOnly = importEventsParsed.filter(e => !existingSlugs.has(e.slug));
      merged = [...existing, ...newOnly];
    }

    saveLiveCmsData({ events: merged });
    refreshData();
    setShowImportEventsModal(false);
    showToast(`Successfully imported ${importEventsParsed.length} event(s) into calendar.`);
    setImportEventsParsed([]);
    setImportEventsRawText('');
    setImportEventsError('');
  };

  const handleResetDefaults = () => {
    resetCmsToDefault();
    refreshData();
    setShowResetModal(false);
    showToast('All CMS content successfully restored to official DCVC seed data.');
  };

  const handleExportJson = () => {
    const data = getLiveCmsData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DCVC-CMS-Backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('CMS database export downloaded successfully.');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON structure');
        saveLiveCmsData(parsed);
        refreshData();
        showToast('CMS database successfully imported and applied.');
      } catch (err) {
        alert('Failed to import CMS file: ' + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --------------------------------------------------------------------------
  // Modal Handlers
  // --------------------------------------------------------------------------
  const openCreateModal = (type, overrides = {}) => {
    setModalType(type);
    setEditingItem(null);
    if (type === 'program') {
      const progCount = (cmsData.programs?.length || 0) + 1;
      const chapterStr = progCount < 10 ? `0${progCount}` : `${progCount}`;
      setFormData({
        id: `prog-${Date.now()}`,
        title: '',
        tagline: '',
        slug: '',
        chapter: chapterStr,
        heroImage: '',
        images: [],
        imageFit: 'contain',
        accent: '#5A1E65',
        fontSize: 'base',
        fontColor: '#5A1E65',
        audience: 'All LGBTQ+ community members and affirming allies',
        audienceColor: '#7E22CE',
        schedule: 'Monday – Friday, 1:00 PM – 5:00 PM',
        location: '2471 Portola Road, Suite 100, Ventura, CA 93003',
        summary: '',
        description: '',
        amenities: [],
        contactEmail: 'info@diversitycollective.org',
        contactPhone: '(805) 644-5428',
        active: true,
        ...overrides
      });
    } else if (type === 'event') {
      setFormData({
        title: '',
        slug: '',
        isoDate: '2026-08-15',
        date: 'August 15, 2026',
        time: '11:00 AM – 7:00 PM',
        location: 'Ventura County, CA',
        category: 'Community Celebration',
        description: '',
        image: '',
        images: [],
        fontSize: 'base',
        fontColor: '#0F172A',
        rsvpUrl: '/events',
        isCancelled: false,
        cancellationNotice: '',
        featured: false,
        ...overrides
      });
    } else if (type === 'specialEngagement') {
      setFormData({
        id: `se-${Date.now()}`,
        slug: '',
        title: '',
        host: 'Hosted Partner Collective at DCVC',
        schedule: 'Scheduled Weekly Sessions',
        audience: 'Middle & High School Youth',
        location: 'DCVC Community Resource Center · 2471 Portola Rd, Suite 100, Ventura',
        category: 'Special Engagement · Hosted Youth Arts',
        image: '/images/youth-umbrella.jpg',
        images: ['/images/youth-umbrella.jpg'],
        description: '',
        ctaText: 'Learn More',
        link: '',
        ...overrides
      });
    } else if (type === 'news') {
      const todayFormatted = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      setFormData({
        id: `news-${Date.now()}`,
        title: '',
        slug: '',
        category: 'Community & Advocacy',
        publishedAt: todayFormatted,
        publishDate: todayFormatted,
        date: todayFormatted,
        author: 'Diversity Collective Team',
        readingTime: '3 min read',
        readTime: '3 min read',
        image: '',
        images: [],
        fontSize: 'base',
        fontColor: '#0F172A',
        excerpt: '',
        tags: 'Advocacy, Community, Ventura',
        body: '',
        content: '',
        status: 'published'
      });
    } else if (type === 'resource') {
      setFormData({
        name: '',
        category: resourceCategoryOptions[1] || 'Health & Sexual Wellness',
        customCategory: '',
        description: '',
        phone: '',
        address: '',
        website: '',
        verified: true,
        urgent: false,
        voicemailOnly: false
      });
    } else if (type === 'staff') {
      const cat = overrides.category || 'staff';
      setFormData({
        id: overrides.id || `${cat}-${Date.now()}`,
        name: '',
        pronouns: '',
        title: cat === 'board' ? 'Board Member' : 'Staff Member',
        role: cat === 'board' ? 'Board Member' : 'Staff Member',
        category: cat,
        email: 'info@diversitycollective.org',
        city: 'Ventura County, CA',
        tenure: cat === 'board' ? 'Board of Directors' : '',
        committee: '',
        institution: '501(c)(3) Public Charity',
        quote: '',
        bio: '',
        extendedBioText: '',
        focusAreasText: '',
        photo: '',
        image: '',
        ...overrides
      });
    } else if (type === 'gallery') {
      setFormData({
        title: '',
        category: 'Festivals & Pride',
        year: '2026',
        image: '/images/community-gathering.jpg',
        images: ['/images/community-gathering.jpg'],
        description: '',
        quote: ''
      });
    } else if (type === 'milestone') {
      setFormData({
        year: '2026',
        title: '',
        subtitle: '',
        description: '',
        stat: '100% Community-Powered',
        badge: 'Center Era',
        image: '/images/community-gathering.jpg',
        pictureFolder: [],
        fontSize: 'base',
        fontColor: '#5A1E65',
        quote: '',
        details: ''
      });
    } else if (type === 'sponsor') {
      setFormData({
        name: '',
        shortName: '',
        role: 'Community Health & Center Partner',
        url: 'https://diversitycollective.org',
        logo: '/images/vcph-logo.png'
      });
    } else if (type === 'training') {
      setFormData({
        title: '',
        slug: '',
        badge: 'Cultural Competency Workshop',
        sector: 'business',
        isBusinessAccreditation: false,
        isFlagship: false,
        duration: '2.5 Hours',
        format: 'In-Person or Interactive Virtual',
        targetAudience: 'Storefront Retail, Hospitality & Service Providers',
        summary: '',
        feeStructure: 'Sliding scale for local small businesses; custom quote for corporate teams',
        contactEmail: 'training@diversitycollective.org',
        learningObjectives: ['Understand LGBTQ+ affirming practices, frontline customer dignity, and California SB 396 non-discrimination.'],
        materials: ['Official Storefront Vinyl Window Cling', 'Framed Certificate of Excellence', 'Frontline Ally & Pronoun Pins']
      });
    } else if (type === 'podcast') {
      setFormData({
        title: '',
        slug: '',
        episodeNumber: (cmsData.podcasts?.length || 0) + 1,
        season: 1,
        category: 'Community Stories',
        host: 'DCVC Team',
        guests: '',
        duration: '30 min',
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        link: '',
        audioUrl: '',
        coverImage: '',
        summary: '',
        description: '',
        featured: false
      });
    } else if (type === 'community') {
      setFormData({
        id: `cg-${Date.now()}`,
        name: '',
        slug: '',
        category: 'Adult Peer Support',
        ages: 'Ages 18+',
        frequency: 'Weekly · DCVC Community Resource Center',
        location: 'DCVC Community Resource Center, 2471 Portola Road, Suite 100, Ventura, CA 93003',
        description: '',
        overview: '',
        facilitator: 'DCVC Staff & Mentors',
        guidelines: 'Safe and affirming space for all identities.\nRespect confidentiality and personal lived experiences.\nUse respectful pronouns and agreed language.',
        image: '',
        images: [],
        contact: 'info@diversitycollective.org',
        link: '/community',
        externalLink: '',
        externalLinkLabel: 'Info',
        showExternalLink: false,
        active: true
      });
    }
  };

  const openEditModal = (type, item) => {
    setModalType(type);
    setEditingItem(item);
    if (type === 'podcast') {
      setFormData({
        ...item
      });
    } else if (type === 'specialEngagement') {
      const seImages = Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : (item.image ? [item.image] : ['/images/youth-umbrella.jpg']);
      const seSlug = item.slug || item.id || '';
      const defaultSeLink = seSlug ? `/special-engagements/${seSlug}` : '';
      const seLink = item.link && !['/programs', '/community'].includes(item.link) ? item.link : defaultSeLink;
      setFormData({
        ...item,
        images: seImages,
        image: item.image || seImages[0],
        ctaText: item.ctaText || 'Learn More',
        link: seLink,
        originalId: item.id || item.slug,
        originalSlug: item.slug
      });
    } else if (type === 'community') {
      const groupImages = Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : (item.image ? [item.image] : ['/images/community-gathering.jpg']);
      const rawGuidelines = item.guidelines;
      const formattedGuidelines = Array.isArray(rawGuidelines)
        ? rawGuidelines.join('\n')
        : (typeof rawGuidelines === 'string' ? rawGuidelines : '');
      setFormData({
        ...item,
        name: item.name || item.title || '',
        category: item.category || 'Adult Peer Support',
        ages: item.ages || 'Ages 18+',
        frequency: item.frequency || '',
        location: item.location || 'DCVC Community Resource Center',
        description: item.description || '',
        overview: item.overview || '',
        facilitator: item.facilitator || '',
        guidelines: formattedGuidelines,
        images: groupImages,
        image: item.image || groupImages[0],
        contact: item.contact || item.contactEmail || 'info@diversitycollective.org',
        link: item.link || '/community',
        externalLink: item.externalLink || '',
        externalLinkLabel: item.externalLinkLabel || 'Info',
        showExternalLink: item.showExternalLink !== false && Boolean(item.externalLink && item.externalLink.trim()),
        active: item.active !== false,
        originalId: item.id || item.slug,
        originalSlug: item.slug
      });
    } else if (type === 'news') {
      const newsImages = Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : (item.image ? [item.image] : ['/images/community-gathering.jpg']);
      const formattedDate = item.publishedAt || item.publishDate || item.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      const formattedReadTime = item.readingTime || item.readTime || '3 min read';
      setFormData({
        ...item,
        images: newsImages,
        image: item.image || newsImages[0],
        originalId: item.id || item.slug,
        originalSlug: item.slug,
        publishedAt: formattedDate,
        publishDate: formattedDate,
        date: formattedDate,
        readingTime: formattedReadTime,
        readTime: formattedReadTime,
        body: item.body || item.content || '',
        content: item.content || item.body || '',
        status: item.status || (item.isDraft ? 'draft' : 'published'),
        tags: Array.isArray(item.tags) ? item.tags.join(', ') : (item.tags || '')
      });
    } else if (type === 'gallery') {
      const galleryImages = Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : (item.image ? [item.image] : []);
      setFormData({
        ...item,
        images: galleryImages,
        image: item.image || galleryImages[0] || ''
      });
    } else if (type === 'milestone') {
      setFormData({
        ...item,
        pictureFolder: item.pictureFolder || []
      });
    } else if (type === 'event') {
      const parsed = parseEventDate(item);
      const eventImages = Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : (item.image ? [item.image] : ['/images/community-gathering.jpg']);
      setFormData({
        ...item,
        originalId: item.id || item.slug,
        originalSlug: item.slug,
        images: eventImages,
        image: item.image || eventImages[0],
        isoDate: parsed?.isoDate || item.isoDate || '',
        date: item.date || parsed?.displayDate || ''
      });
    } else if (type === 'program') {
      const rawImages = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
      const resolvedHero = item.heroImage || rawImages[0] || item.image || '/images/crc-building.jpg';
      const progImages = rawImages.length > 0
        ? [resolvedHero, ...rawImages.filter((u) => u !== resolvedHero)]
        : [resolvedHero];
      setFormData({
        ...item,
        images: progImages,
        heroImage: resolvedHero,
        image: resolvedHero,
        originalId: item.id || item.slug,
        originalSlug: item.slug
      });
    } else if (type === 'specialEngagement') {
      const rawSeImages = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
      const resolvedSeImage = item.image || rawSeImages[0] || '/images/youth-umbrella.jpg';
      const syncedSeImages = rawSeImages.length > 0
        ? [resolvedSeImage, ...rawSeImages.filter((u) => u !== resolvedSeImage)]
        : [resolvedSeImage];
      setFormData({
        ...item,
        image: resolvedSeImage,
        images: syncedSeImages,
        originalId: item.id || item.slug,
        originalSlug: item.slug
      });
    } else if (type === 'staff') {
      const portrait = item.photo || item.image || '';
      const existingBio = item.bio || (Array.isArray(item.extendedBio) ? item.extendedBio[0] || '' : '');
      const existingExtendedBioText = Array.isArray(item.extendedBio) && item.extendedBio.length > 0
        ? item.extendedBio.filter(Boolean).join('\n\n')
        : existingBio;
      const existingFocusAreasText = Array.isArray(item.focusAreas) && item.focusAreas.length > 0
        ? item.focusAreas.filter(Boolean).join('\n')
        : '';
      setFormData({
        ...item,
        bio: existingBio,
        extendedBioText: existingExtendedBioText,
        focusAreasText: existingFocusAreasText,
        city: item.city || 'Ventura County, CA',
        tenure: item.tenure || '',
        committee: item.committee || '',
        institution: item.institution || '501(c)(3) Public Charity',
        quote: item.quote || '',
        originalId: item.id || item.slug || item.name,
        originalName: item.name || '',
        originalSlug: item.slug || '',
        pronouns: item.pronouns || '',
        title: item.title || item.role || '',
        role: item.title || item.role || '',
        category: item.category || 'staff',
        photo: portrait,
        image: portrait
      });
    } else if (type === 'training') {
      setFormData({
        ...item,
        materials: Array.isArray(item.materials) ? item.materials : [],
        learningObjectives: Array.isArray(item.learningObjectives) ? item.learningObjectives : []
      });
    } else if (type === 'resource') {
      setFormData({
        ...item,
        name: item.name || '',
        category: item.category || 'Health & Sexual Wellness',
        customCategory: '',
        description: item.description || item.notes || '',
        notes: item.notes || item.description || '',
        phone: item.phone || '',
        address: item.address || '',
        website: item.website || item.url || '',
        url: item.url || item.website || '',
        verified: item.verified !== false,
        urgent: Boolean(item.urgent),
        voicemailOnly: Boolean(item.voicemailOnly),
        originalId: item.id || '',
        originalName: item.name || '',
        originalCategory: item.category || ''
      });
    } else {
      setFormData({ ...item });
    }
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    if (modalType === 'program') {
      const cleanTitle = (formData.title || '').trim();
      const fallbackSlug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const progSlug = (formData.slug || '').trim() || fallbackSlug || `program-${Date.now()}`;
      const hasExplicitImages = Array.isArray(formData.images);
      const cleanImages = hasExplicitImages ? formData.images.filter(Boolean) : [];
      const hideImg = Boolean(formData.hideImage) || (hasExplicitImages && cleanImages.length === 0 && !formData.heroImage);
      const heroImg = hideImg
        ? ''
        : (cleanImages.length > 0
            ? (formData.heroImage && cleanImages.includes(formData.heroImage) ? formData.heroImage : cleanImages[0])
            : (formData.heroImage || formData.image || ''));
      const syncedImages = hideImg
        ? []
        : (cleanImages.length > 0
            ? [heroImg, ...cleanImages.filter((u) => u !== heroImg)]
            : (heroImg ? [heroImg] : []));
      const payload = {
        ...formData,
        heroImage: heroImg,
        image: heroImg,
        images: syncedImages,
        hideImage: hideImg,
        showOnHomepage: formData.showOnHomepage !== false,
        slug: progSlug,
        originalId: editingItem?.id || editingItem?.slug,
        originalSlug: editingItem?.slug
      };
      setIsSavingModal(true);
      try {
        saveCmsProgram(payload);
        const syncRes = await waitForCmsPublish();
        if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
          showToast(`Saved locally, but server sync failed (${syncRes.error || 'please sign in again'}). Refresh may revert until saved to server.`, 'error');
        } else {
          showToast(`Program "${formData.title}" saved & synced live.`);
        }
        refreshData();
        setModalType(null);
        setEditingItem(null);
      } finally {
        setIsSavingModal(false);
      }
      return;
    } else if (modalType === 'event') {
      const cleanTitle = (formData.title || '').trim();
      if (!cleanTitle) {
        showToast('Please enter an event title.', 'error');
        return;
      }
      const uniqueSlug = cmsStore.generateUniqueEventSlug(
        formData.slug || cleanTitle,
        editingItem?.id || editingItem?.slug || formData.originalId || formData.originalSlug
      );
      const eventStatus = formData.status || (formData.published === false ? 'draft' : 'published');
      const hasExplicitEvtImages = Array.isArray(formData.images);
      const cleanEvtImages = hasExplicitEvtImages ? formData.images.filter(Boolean) : [];
      const hideEvtImg = Boolean(formData.hideImage) || (hasExplicitEvtImages && cleanEvtImages.length === 0 && !formData.image);
      const eventImg = hideEvtImg
        ? ''
        : (cleanEvtImages.length > 0
            ? (formData.image && cleanEvtImages.includes(formData.image) ? formData.image : cleanEvtImages[0])
            : (formData.image || ''));
      const eventPayload = {
        ...formData,
        title: cleanTitle,
        slug: uniqueSlug,
        status: eventStatus,
        published: eventStatus !== 'draft',
        featuredOnHomepage: Boolean(formData.featuredOnHomepage),
        showOnHomepage: formData.featuredOnHomepage ? true : formData.showOnHomepage !== false,
        hideImage: hideEvtImg,
        signatureLink: formData.signatureLink || (formData.featured ? `/events/${uniqueSlug}` : undefined),
        image: eventImg,
        images: hideEvtImg ? [] : (cleanEvtImages.length > 0 ? [eventImg, ...cleanEvtImages.filter((u) => u !== eventImg)] : (eventImg ? [eventImg] : []))
      };
      const normalizedEvent = normalizeCmsEvent(eventPayload);
      setIsSavingModal(true);
      try {
        saveCmsEvent(normalizedEvent);
        const syncRes = await waitForCmsPublish();
        if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
          showToast(`Saved locally, but server sync failed (${syncRes.error || 'please sign in again'}). Live site not updated yet.`, 'error');
        } else {
          showToast(`Event "${normalizedEvent.title}" saved & synced live (${eventStatus === 'draft' ? 'Draft' : 'Published'} at /events/${uniqueSlug}).`);
        }
        refreshData();
        setModalType(null);
        setEditingItem(null);
      } finally {
        setIsSavingModal(false);
      }
      return;
    } else if (modalType === 'specialEngagement') {
      const cleanTitle = (formData.title || '').trim();
      if (!cleanTitle) {
        showToast('Please enter a title for the Special Engagement.', 'error');
        return;
      }
      const hasExplicitSeImages = Array.isArray(formData.images);
      const cleanSeImages = hasExplicitSeImages ? formData.images.filter(Boolean) : [];
      const hideSeImg = Boolean(formData.hideImage) || (hasExplicitSeImages && cleanSeImages.length === 0 && !formData.image);
      const seImg = hideSeImg
        ? ''
        : (cleanSeImages.length > 0
            ? (formData.image && cleanSeImages.includes(formData.image) ? formData.image : cleanSeImages[0])
            : (formData.image || ''));
      const syncedSeImages = hideSeImg
        ? []
        : (cleanSeImages.length > 0
            ? [seImg, ...cleanSeImages.filter((u) => u !== seImg)]
            : (seImg ? [seImg] : []));
      setIsSavingModal(true);
      try {
        cmsStore.saveSpecialEngagement({
          ...formData,
          title: cleanTitle,
          image: seImg,
          images: syncedSeImages,
          hideImage: hideSeImg,
          showOnHomepage: formData.showOnHomepage !== false,
          originalId: editingItem?.id || formData.originalId,
          originalSlug: editingItem?.slug || formData.originalSlug
        });
        const syncRes = await waitForCmsPublish();
        if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
          showToast(`Saved locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
        } else {
          showToast(`Special Engagement "${cleanTitle}" saved & synced live.`);
        }
        refreshData();
        setModalType(null);
        setEditingItem(null);
      } finally {
        setIsSavingModal(false);
      }
      return;
    } else if (modalType === 'news') {
      const cleanTitle = (formData.title || '').trim();
      if (!cleanTitle) {
        showToast('Please provide an article headline.', 'error');
        return;
      }
      const fallbackSlug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const articleSlug = (formData.slug || '').trim() || fallbackSlug || `article-${Date.now()}`;
      const formattedTags = typeof formData.tags === 'string'
        ? formData.tags.split(',').map(t => t.trim()).filter(Boolean)
        : (Array.isArray(formData.tags) ? formData.tags : []);
      const articleImg = formData.images?.[0] || formData.image || '/images/community-gathering.jpg';
      const effectiveDate = formData.publishedAt || formData.publishDate || formData.date || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      const effectiveReadTime = formData.readingTime || formData.readTime || '3 min read';
      const effectiveBody = formData.body || formData.content || '';

      const articlePayload = {
        ...formData,
        id: formData.id || editingItem?.id || articleSlug,
        slug: articleSlug,
        title: cleanTitle,
        category: formData.category || 'Community & Advocacy',
        author: formData.author || 'Diversity Collective Team',
        publishedAt: effectiveDate,
        date: effectiveDate,
        publishDate: effectiveDate,
        readingTime: effectiveReadTime,
        readTime: effectiveReadTime,
        body: effectiveBody,
        content: effectiveBody,
        excerpt: formData.excerpt || (effectiveBody ? effectiveBody.replace(/<[^>]+>/g, '').slice(0, 160) : '') || '',
        image: articleImg,
        images: Array.isArray(formData.images) && formData.images.length > 0 ? formData.images : [articleImg],
        originalId: editingItem?.id || editingItem?.slug,
        originalSlug: editingItem?.slug,
        tags: formattedTags,
        status: formData.status || 'published'
      };

      setIsSavingModal(true);
      try {
        const res = await saveCmsArticle(articlePayload);
        if (res && res.success === false) {
          showToast(`Saved locally. Server notification: ${res.error || 'Server error'}`, 'warning');
        } else {
          showToast(`Article "${cleanTitle}" saved & published live.`);
        }
        refreshData();
        setModalType(null);
        setEditingItem(null);
      } catch (err) {
        showToast(`Failed to save article: ${err.message}`, 'error');
      } finally {
        setIsSavingModal(false);
      }
      return;
    } else if (modalType === 'resource') {
      const resolvedCategory = formData.category === '__custom__'
        ? (formData.customCategory || '').trim() || 'Community Resources'
        : (formData.category || 'Community Resources').trim();
      const desc = (formData.description || formData.notes || '').trim();
      const site = (formData.website || formData.url || '').trim();
      saveCmsResource({
        ...formData,
        category: resolvedCategory,
        description: desc,
        notes: desc,
        website: site,
        url: site
      });
      showToast(`Resource "${formData.name}" saved & published live to /resources.`);
    } else if (modalType === 'staff') {
      const effectivePhoto = formData.photo || formData.image || '';
      const cleanBio = (formData.bio || '').trim();
      const rawExtendedText = (formData.extendedBioText || '').trim();
      const bioParagraphs = rawExtendedText
        ? rawExtendedText.split(/\n\s*\n|\r\n\r\n|\n/).map(p => p.trim()).filter(Boolean)
        : (cleanBio ? cleanBio.split(/\n\s*\n|\r\n\r\n|\n/).map(p => p.trim()).filter(Boolean) : []);
      const focusAreas = String(formData.focusAreasText || '')
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);
      const { extendedBioText: _dropExt, focusAreasText: _dropFocus, ...restStaffForm } = formData;
      saveCmsStaff({
        ...restStaffForm,
        bio: cleanBio,
        extendedBio: bioParagraphs,
        city: (formData.city || '').trim(),
        tenure: (formData.tenure || '').trim(),
        committee: (formData.committee || '').trim(),
        institution: (formData.institution || '').trim(),
        quote: (formData.quote || '').trim(),
        focusAreas,
        originalId: editingItem?.id || formData.originalId,
        originalName: editingItem?.name || formData.originalName,
        originalSlug: editingItem?.slug || formData.originalSlug,
        pronouns: (formData.pronouns || '').trim(),
        photo: effectivePhoto,
        image: effectivePhoto,
        title: (formData.title ?? formData.role ?? '').trim(),
        role: (formData.title ?? formData.role ?? '').trim()
      });
      showToast(`${formData.category === 'board' ? 'Board Member' : 'Staff Member'} "${formData.name}" saved & synced.`);
    } else if (modalType === 'gallery') {
      const galleryImg = formData.image || formData.images?.[0] || '/images/community-gathering.jpg';
      saveCmsGalleryPhoto({
        ...formData,
        image: galleryImg,
        images: Array.isArray(formData.images) && formData.images.length > 0 ? formData.images : [galleryImg]
      });
      showToast(`Gallery photo "${formData.title}" saved.`);
    } else if (modalType === 'milestone') {
      saveCmsMilestone(formData);
      showToast(`Milestone "${formData.year}" saved.`);
    } else if (modalType === 'sponsor') {
      saveCmsSponsor(formData);
      showToast(`Sponsor "${formData.name}" published live.`);
    } else if (modalType === 'training') {
      const normalizedObjectives = Array.isArray(formData.learningObjectives)
        ? formData.learningObjectives
        : String(formData.learningObjectives || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const normalizedMaterials = Array.isArray(formData.materials)
        ? formData.materials
        : String(formData.materials || '').split('\n').map((s) => s.trim()).filter(Boolean);
      const normalizedImg = formData.image || formData.heroImage || '';
      saveCmsTraining({
        ...formData,
        image: normalizedImg,
        heroImage: normalizedImg,
        learningObjectives: normalizedObjectives,
        materials: normalizedMaterials
      });
      showToast(`Training "${formData.title}" published live.`);
    } else if (modalType === 'podcast') {
      saveCmsPodcast(formData);
      showToast(`Podcast episode "${formData.title}" saved.`);
    } else if (modalType === 'community') {
      const groupImg = formData.images?.[0] || formData.image || '/images/community-gathering.jpg';
      const cleanName = (formData.name || formData.title || '').trim();
      const fallbackSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const groupSlug = (formData.slug || '').trim() || fallbackSlug || `community-${Date.now()}`;
      const rawGuidelines = formData.guidelines;
      const formattedGuidelines = Array.isArray(rawGuidelines)
        ? rawGuidelines
        : (typeof rawGuidelines === 'string' && rawGuidelines.trim() ? rawGuidelines.split('\n').map(s => s.trim()).filter(Boolean) : []);
      saveCmsCommunityGroup({
        ...formData,
        name: cleanName,
        title: cleanName,
        slug: groupSlug,
        overview: (formData.overview || '').trim(),
        facilitator: (formData.facilitator || '').trim(),
        guidelines: formattedGuidelines,
        image: groupImg,
        images: Array.isArray(formData.images) && formData.images.length > 0 ? formData.images : [groupImg],
        originalId: editingItem?.id || editingItem?.slug,
        originalSlug: editingItem?.slug
      });
      showToast(`Community Circle "${cleanName}" saved & synced live.`);
    }
    setIsSavingModal(true);
    try {
      const syncRes = await waitForCmsPublish();
      if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
        showToast(`Saved locally, but server sync failed (${syncRes.error || 'please sign in again'}). Live site not updated yet.`, 'error');
      }
      refreshData();
      setModalType(null);
      setEditingItem(null);
    } finally {
      setIsSavingModal(false);
    }
  };

  const handleDeleteItem = async (type, idOrYear) => {
    if (!window.confirm('Are you sure you want to delete this content item? This action immediately updates the public website.')) return;
    if (type === 'program') deleteCmsProgram(idOrYear);
    else if (type === 'community') deleteCmsCommunityGroup(idOrYear);
    else if (type === 'event') deleteCmsEvent(idOrYear);
    else if (type === 'news') {
      setIsSavingModal(true);
      try {
        const res = await deleteCmsArticle(idOrYear);
        if (res && res.success === false) {
          showToast(`Deleted locally. Server notification: ${res.error}`, 'warning');
        } else {
          showToast('Article deleted successfully.');
        }
      } finally {
        setIsSavingModal(false);
      }
      refreshData();
      return;
    }
    else if (type === 'resource') deleteCmsResource(idOrYear);
    else if (type === 'staff') deleteCmsStaff(idOrYear);
    else if (type === 'gallery') deleteCmsGalleryPhoto(idOrYear);
    else if (type === 'milestone') deleteCmsMilestone(idOrYear);
    else if (type === 'sponsor') deleteCmsSponsor(idOrYear);
    else if (type === 'training') deleteCmsTraining(idOrYear);
    else if (type === 'podcast') deleteCmsPodcast(idOrYear);
    else if (type === 'specialEngagement') cmsStore.deleteSpecialEngagement(idOrYear);
    refreshData();
    const syncRes = await waitForCmsPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      showToast(`Deleted locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
    } else {
      showToast('Content item deleted & synced live.');
    }
  };

  const handleDeleteSignatureEvent = async (sig) => {
    if (!sig) return;
    if (!window.confirm(`Delete "${sig.title}" from Signature Annual Events & Calendar? This immediately updates the public website.`)) return;
    const primaryId = sig.id || sig.slug || sig.title;
    const extras = [sig.id, sig.slug].filter(Boolean);
    deleteCmsEvent(primaryId, extras);
    refreshData();
    const syncRes = await waitForCmsPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      showToast(`Deleted locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
    } else {
      showToast(`Signature event "${sig.title}" deleted & synced live.`);
    }
  };

  const handleUnfeatureSignatureEvent = async (sig) => {
    if (!sig || sig.isFallbackSignature) return;
    saveCmsEvent({ ...sig, featured: false });
    refreshData();
    const syncRes = await waitForCmsPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      showToast(`Updated locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
    } else {
      showToast(`Removed "${sig.title}" from Signature Annual Events spotlight (still on calendar).`);
    }
  };

  // --------------------------------------------------------------------------
  // Community Group Dedicated Sub-Managers (Announcements, Stories, Members, Broadcast)
  // --------------------------------------------------------------------------
  const openGroupSubManager = (group, mode) => {
    setActiveCommunityGroupManager({ group, mode });
    if (mode === 'announcements') {
      setGroupAnnouncements(Array.isArray(group.announcements) ? [...group.announcements] : []);
      setEditingAnnouncement(null);
      setAnnouncementForm({
        title: '',
        content: '',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        isPinned: false,
        published: true
      });
    } else if (mode === 'stories') {
      const existingStories = Array.isArray(group.stories || group.blogPosts) ? [...(group.stories || group.blogPosts)] : [];
      setGroupStories(existingStories);
      setEditingStory(null);
      setStoryForm({
        title: '',
        excerpt: '',
        content: '',
        author: 'DCVC Community Facilitator',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        coverImage: '',
        published: true
      });
    } else if (mode === 'members') {
      loadGroupMembers(group.slug || group.name);
    } else if (mode === 'broadcast') {
      loadGroupMembers(group.slug || group.name);
      loadPastBroadcasts(group.slug || group.name);
      setBroadcastForm({
        subject: `Upcoming Gathering & Updates: ${group.name}`,
        content: `Hello Circle Members,\n\nHere are the latest updates for our upcoming gathering at the DCVC Community Resource Center...\n\nWarmly,\nDiversity Collective Team`,
        testEmail: currentUser?.email || '',
        isSending: false,
        statusMsg: ''
      });
    }
  };

  const loadGroupMembers = async (slug) => {
    setIsLoadingMembers(true);
    try {
      const res = await fetchCommunityGroupMembers(slug, { status: memberStatusFilter, search: memberSearchTerm });
      setGroupMembers(res.members || []);
      setGroupMemberStats(res.stats || {});
    } catch (err) {
      console.warn('Failed to load group members:', err);
    } finally {
      setIsLoadingMembers(false);
    }
  };

  const loadPastBroadcasts = async (slug) => {
    try {
      const res = await fetchCommunityGroupBroadcasts(slug);
      setPastBroadcasts(res.broadcasts || []);
    } catch (err) {
      console.warn('Failed to load past broadcasts:', err);
    }
  };

  // Announcements CRUD for active group
  const handleSaveAnnouncement = (e) => {
    e.preventDefault();
    if (!activeCommunityGroupManager?.group) return;
    const group = activeCommunityGroupManager.group;
    const cleanTitle = announcementForm.title.trim();
    if (!cleanTitle) {
      showToast('Announcement title is required.', 'error');
      return;
    }
    const currentList = [...groupAnnouncements];
    const annId = editingAnnouncement?.id || `ann-${Date.now()}`;
    const payload = {
      id: annId,
      title: cleanTitle,
      content: announcementForm.content.trim(),
      date: announcementForm.date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      isPinned: Boolean(announcementForm.isPinned),
      pinned: Boolean(announcementForm.isPinned),
      published: announcementForm.published !== false,
      active: announcementForm.published !== false
    };

    const idx = currentList.findIndex(a => a.id === annId);
    if (idx >= 0) {
      currentList[idx] = payload;
    } else {
      currentList.unshift(payload);
    }

    setGroupAnnouncements(currentList);
    saveCmsCommunityGroup({
      ...group,
      announcements: currentList
    });
    refreshData();
    setEditingAnnouncement(null);
    setAnnouncementForm({
      title: '',
      content: '',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      isPinned: false,
      published: true
    });
    showToast(`Announcement "${cleanTitle}" saved for ${group.name}.`);
  };

  const handleDeleteAnnouncement = (annId) => {
    if (!window.confirm('Delete this announcement? It will be removed from the public website.')) return;
    const group = activeCommunityGroupManager.group;
    const currentList = groupAnnouncements.filter(a => a.id !== annId);
    setGroupAnnouncements(currentList);
    saveCmsCommunityGroup({
      ...group,
      announcements: currentList
    });
    refreshData();
    showToast('Announcement removed.');
  };

  const handleTogglePinAnnouncement = (annId) => {
    const group = activeCommunityGroupManager.group;
    const currentList = groupAnnouncements.map(a => {
      if (a.id === annId) {
        const next = !(a.isPinned || a.pinned);
        return { ...a, isPinned: next, pinned: next };
      }
      return a;
    });
    setGroupAnnouncements(currentList);
    saveCmsCommunityGroup({
      ...group,
      announcements: currentList
    });
    refreshData();
    showToast('Pinned status updated.');
  };

  const handleTogglePublishAnnouncement = (annId) => {
    const group = activeCommunityGroupManager.group;
    const currentList = groupAnnouncements.map(a => {
      if (a.id === annId) {
        const next = a.published === false ? true : false;
        return { ...a, published: next, active: next };
      }
      return a;
    });
    setGroupAnnouncements(currentList);
    saveCmsCommunityGroup({
      ...group,
      announcements: currentList
    });
    refreshData();
    showToast('Publication status updated.');
  };

  // Stories CRUD for active group
  const handleSaveStory = (e) => {
    e.preventDefault();
    if (!activeCommunityGroupManager?.group) return;
    const group = activeCommunityGroupManager.group;
    const cleanTitle = storyForm.title.trim();
    if (!cleanTitle) {
      showToast('Story title is required.', 'error');
      return;
    }
    const currentList = [...groupStories];
    const storyId = editingStory?.id || `story-${Date.now()}`;
    const payload = {
      id: storyId,
      title: cleanTitle,
      excerpt: (storyForm.excerpt || '').trim(),
      content: storyForm.content.trim(),
      author: storyForm.author.trim() || 'DCVC Community',
      date: storyForm.date || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      readTime: '3 min read',
      coverImage: storyForm.coverImage || '',
      published: storyForm.published !== false,
      active: storyForm.published !== false
    };

    const idx = currentList.findIndex(s => s.id === storyId);
    if (idx >= 0) {
      currentList[idx] = payload;
    } else {
      currentList.unshift(payload);
    }

    setGroupStories(currentList);
    saveCmsCommunityGroup({
      ...group,
      stories: currentList,
      blogPosts: currentList
    });
    refreshData();
    setEditingStory(null);
    setStoryForm({
      title: '',
      excerpt: '',
      content: '',
      author: 'DCVC Community Facilitator',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      coverImage: '',
      published: true
    });
    showToast(`Story "${cleanTitle}" saved for ${group.name}.`);
  };

  const handleDeleteStory = (storyId) => {
    if (!window.confirm('Delete this story reflection? It will be removed from the public website.')) return;
    const group = activeCommunityGroupManager.group;
    const currentList = groupStories.filter(s => s.id !== storyId);
    setGroupStories(currentList);
    saveCmsCommunityGroup({
      ...group,
      stories: currentList,
      blogPosts: currentList
    });
    refreshData();
    showToast('Story removed.');
  };

  const handleTogglePublishStory = (storyId) => {
    const group = activeCommunityGroupManager.group;
    const currentList = groupStories.map(s => {
      if (s.id === storyId) {
        const next = s.published === false ? true : false;
        return { ...s, published: next, active: next };
      }
      return s;
    });
    setGroupStories(currentList);
    saveCmsCommunityGroup({
      ...group,
      stories: currentList,
      blogPosts: currentList
    });
    refreshData();
    showToast('Story publication status updated.');
  };

  // Members status update
  const handleUpdateMemberStatus = async (memberId, nextStatus) => {
    if (!activeCommunityGroupManager?.group) return;
    const slug = activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name;
    const updated = groupMembers.map(m => m.id === memberId ? { ...m, status: nextStatus } : m);
    setGroupMembers(updated);
    try {
      await updateCommunityGroupMember(slug, memberId, { status: nextStatus });
      showToast(`Member status changed to ${nextStatus}.`);
    } catch (e) {
      showToast('Failed to update member status.', 'error');
    }
  };

  const handleDeleteMember = async (memberId) => {
    if (!window.confirm('Permanently remove this member join request?')) return;
    if (!activeCommunityGroupManager?.group) return;
    const slug = activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name;
    setGroupMembers(groupMembers.filter(m => m.id !== memberId));
    try {
      await deleteCommunityGroupMember(slug, memberId);
      showToast('Member record removed.');
    } catch (e) {
      showToast('Failed to delete member record.', 'error');
    }
  };

  const handleExportMembersCsv = (slug) => {
    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      return `"${String(val).replace(/"/g, '""')}"`;
    };
    const headers = ['ID', 'Group Slug', 'Group Name', 'Name', 'Preferred Name', 'Email', 'Pronouns', 'Status', 'Email Consent', 'Consent Timestamp', 'Created At', 'Accessibility Notes'];
    const lines = [headers.join(',')];
    groupMembers.forEach(m => {
      lines.push([
        escapeCsv(m.id),
        escapeCsv(m.group_slug || slug),
        escapeCsv(m.group_name || activeCommunityGroupManager?.group?.name),
        escapeCsv(m.name),
        escapeCsv(m.preferred_name),
        escapeCsv(m.email),
        escapeCsv(m.pronouns),
        escapeCsv(m.status),
        escapeCsv(m.email_consent ? 'Yes' : 'No'),
        escapeCsv(m.email_consent_timestamp || ''),
        escapeCsv(m.created_at || ''),
        escapeCsv(m.accessibility_notes || '')
      ].join(','));
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `community-members-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${groupMembers.length} member records to CSV.`);
  };

  // Broadcast dispatch
  const handleSendBroadcast = async (isTest = false) => {
    if (!activeCommunityGroupManager?.group) return;
    const group = activeCommunityGroupManager.group;
    const slug = group.slug || group.name;
    if (!broadcastForm.subject.trim() || !broadcastForm.content.trim()) {
      showToast('Subject and broadcast message are required.', 'error');
      return;
    }

    if (!isTest) {
      const consentedCount = groupMembers.filter(m => m.email_consent).length;
      if (!window.confirm(`Transmit broadcast to ${consentedCount} verified consented members of ${group.name}?`)) {
        return;
      }
    }

    setBroadcastForm(prev => ({ ...prev, isSending: true, statusMsg: isTest ? 'Sending test preview to your email...' : 'Dispatched broadcast to circle members...' }));

    try {
      const idempotencyKey = isTest ? '' : `bcast-${slug}-${Date.now()}`;
      const res = await broadcastCommunityGroupUpdate(slug, {
        subject: broadcastForm.subject.trim(),
        content: broadcastForm.content.trim(),
        groupName: group.name,
        isTest,
        testEmail: broadcastForm.testEmail,
        idempotencyKey
      });

      if (res.success) {
        showToast(res.message || (isTest ? 'Test email dispatched.' : 'Broadcast sent!'));
        if (!isTest) {
          loadPastBroadcasts(slug);
        }
      } else {
        showToast(res.error || 'Broadcast failed to dispatch.', 'error');
      }
    } catch (err) {
      showToast(`Broadcast dispatch error: ${err.message}`, 'error');
    } finally {
      setBroadcastForm(prev => ({ ...prev, isSending: false, statusMsg: '' }));
    }
  };

  const saveSettingsSection = async (sectionKey, { validateHours = false, successMessage = 'Site settings saved!' } = {}, settingsOverride = null) => {
    if (!isAuthorizedAdmin) {
      showToast('Unauthorized: Only administrators with the Admin role can update operating hours and site settings.', 'error');
      return;
    }
    const nextSettings = settingsOverride || cmsData.settings || {};
    if (validateHours) {
      const rawHours = nextSettings?.hours?.trim();
      if (!rawHours || rawHours.length < 4) {
        setHoursValidationError('Operating hours cannot be blank. Please enter operating hours or specify closed days.');
        showToast('Validation failed: Please specify valid operating hours.', 'error');
        return;
      }
      setHoursValidationError('');
    }
    try {
      saveCmsSettings(nextSettings);
      refreshData();
      const syncRes = await waitForCmsPublish();
      if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
        showToast(`Saved locally, but server sync failed (${syncRes.error || 'please sign in again'}). Live site not updated yet.`, 'error');
        return;
      }
      setSavedSettingsSection(sectionKey);
      setTimeout(() => {
        setSavedSettingsSection((prev) => (prev === sectionKey ? null : prev));
      }, 3000);
      showToast(successMessage);
    } catch (err) {
      showToast(err.message || 'Failed to update settings.', 'error');
    }
  };

  const handleSaveSettingsForm = (e) => {
    if (e?.preventDefault) e.preventDefault();
    saveSettingsSection('all', {
      validateHours: true,
      successMessage: 'Site-Wide Settings & CRC Operating Hours updated live.'
    });
  };

  // Cancellation Modal Trigger
  const openCancelModal = (event) => {
    setCancelModalEvent(event);
    setCancelNoticeText(event.cancellationNotice || 'This event has been rescheduled. Please check back shortly or email info@diversitycollective.org.');
  };

  const handleConfirmCancelToggle = async () => {
    if (!cancelModalEvent) return;
    const targetEvent = cancelModalEvent;
    const existsInCms = (cmsData.events || []).some((e) => e && e.id === targetEvent.id);
    if (!existsInCms && targetEvent.isGenerated2027) {
      // Create a single-date cancellation override for THIS date only — future recurring dates remain active
      cmsStore.saveEvent({
        ...targetEvent,
        isGenerated2027: false,
        isCancelled: true,
        cancellationNotice: cancelNoticeText
      });
    } else {
      toggleCmsEventCancel(targetEvent.id, cancelNoticeText);
    }
    refreshData();
    setCancelModalEvent(null);
    const syncRes = await waitForCmsPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      showToast(`Updated locally, but server sync failed (${syncRes.error || 'please sign in again'}). Live site not updated yet.`, 'error');
    } else {
      showToast(
        targetEvent.isCancelled
          ? `Event restored & synced live: ${targetEvent.title}`
          : `Event marked Cancelled & synced live: ${targetEvent.title}`
      );
    }
  };

  const openRescheduleModal = (event) => {
    setRescheduleModalEvent(event);
    setRescheduleDate(event.isoDate || '');
    setRescheduleTime(event.time || '');
    setRescheduleReason(event.rescheduleReason || 'Rescheduled due to Holiday');
    setRescheduleOnce(event.rescheduleOnce !== false);
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleModalEvent || !rescheduleDate) {
      alert('Please select the new date for this event.');
      return;
    }
    const targetEvent = rescheduleModalEvent;
    const [yrStr, moStr, dyStr] = rescheduleDate.split('-');
    const yr = Number(yrStr);
    const moIdx = Number(moStr) - 1;
    const dy = Number(dyStr);
    const MONTH_ABBRS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const originalDisplay = targetEvent.rescheduledFromDate || (
      targetEvent.month && targetEvent.day
        ? `${targetEvent.month} ${targetEvent.day}${targetEvent.year ? `, ${targetEvent.year}` : ''}`
        : (targetEvent.isoDate || targetEvent.date || '')
    );

    cmsStore.saveEvent({
      ...targetEvent,
      originalId: targetEvent.id,
      originalSlug: targetEvent.slug,
      isoDate: rescheduleDate,
      month: MONTH_ABBRS[moIdx] || targetEvent.month,
      day: String(dy).padStart(2, '0'),
      year: String(yr),
      date: `${MONTH_FULL[moIdx] || ''} ${dy}, ${yr}`.trim(),
      time: rescheduleTime.trim() || targetEvent.time,
      isCancelled: false,
      isRescheduled: true,
      rescheduleOnce: Boolean(rescheduleOnce),
      rescheduledFromDate: originalDisplay,
      rescheduledFromIso: targetEvent.rescheduledFromIso || targetEvent.isoDate || '',
      rescheduleReason: rescheduleReason.trim() || 'Rescheduled for this occurrence'
    });
    refreshData();
    setRescheduleModalEvent(null);
    const syncRes = await waitForCmsPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      showToast(`Rescheduled locally, but server sync failed (${syncRes.error || 'please sign in again'}). Live site not updated yet.`, 'error');
    } else {
      showToast(
        `Rescheduled "${targetEvent.title}" to ${MONTH_ABBRS[moIdx] || ''} ${dy}, ${yr}${rescheduleOnce ? ' (One-Time)' : ''} & synced live.`
      );
    }
  };

  const handleRestoreOriginalEventDate = async (evt) => {
    if (!evt?.rescheduledFromIso) {
      cmsStore.saveEvent({
        ...evt,
        originalId: evt.id,
        originalSlug: evt.slug,
        isRescheduled: false,
        rescheduleReason: '',
        rescheduledFromDate: '',
        rescheduledFromIso: ''
      });
      refreshData();
      const syncRes = await waitForCmsPublish();
      if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
        showToast(`Updated locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
      } else {
        showToast(`Cleared reschedule notice for "${evt.title}" & synced live.`);
      }
      return;
    }
    const [yrStr, moStr, dyStr] = evt.rescheduledFromIso.split('-');
    const yr = Number(yrStr);
    const moIdx = Number(moStr) - 1;
    const dy = Number(dyStr);
    const MONTH_ABBRS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    cmsStore.saveEvent({
      ...evt,
      originalId: evt.id,
      originalSlug: evt.slug,
      isoDate: evt.rescheduledFromIso,
      month: MONTH_ABBRS[moIdx] || evt.month,
      day: String(dy).padStart(2, '0'),
      year: String(yr),
      date: `${MONTH_FULL[moIdx] || ''} ${dy}, ${yr}`.trim(),
      isRescheduled: false,
      rescheduleOnce: false,
      rescheduleReason: '',
      rescheduledFromDate: '',
      rescheduledFromIso: ''
    });
    refreshData();
    const syncRes = await waitForCmsPublish();
    if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
      showToast(`Restored locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
    } else {
      showToast(`Restored original date for "${evt.title}" & synced live.`);
    }
  };

  // Sub-tab definitions
  const subTabs = [
    { id: 'programs', label: 'Programs & Clinical Care', count: cmsData.programs?.length || 0, icon: Sparkles },
    { id: 'community', label: 'Community Groups', count: cmsData.communityGroups?.length ?? 0, icon: Users },
    { id: 'events', label: 'Events & Calendar', count: cmsData.events?.length || 0, icon: Calendar },
    { id: 'signatureEvents', label: 'Signature Annual Events', count: signatureEventsList.length, icon: Sparkles },
    { id: 'specialEngagements', label: 'Special Engagements (Amplify Arts)', count: specialEngagementsList.length, icon: Palette },
    { id: 'weeklySchedule', label: 'Weekly Schedule', count: cmsData.weeklySchedule?.length ?? 0, icon: Clock },
    { id: 'trainings', label: 'P.R.I.D.E. Trainings', count: cmsData.trainings?.length ?? 0, icon: Award },
    { id: 'sponsors', label: 'Sponsors & Partners', count: cmsData.sponsors?.length ?? 0, icon: Heart },
    { id: 'sponsorshipDocs', label: 'Sponsorship Documents', count: cmsData.sponsorshipDocuments?.length ?? 0, icon: FileText },
    { id: 'podcasts', label: 'Podcasts & Media', count: cmsData.podcasts?.length ?? 0, icon: Mic },
    { id: 'news', label: 'News & Articles', count: cmsData.news?.length ?? 0, icon: FileText },
    { id: 'resources', label: 'Community Resources', count: flatResourcesList.length, icon: BookOpen },
    { id: 'cardThemes', label: 'Card Gradients & Themes', count: null, icon: Palette },
    { id: 'board', label: 'Board of Directors', count: boardList.length, icon: Award },
    { id: 'staff', label: 'Operational Staff', count: operationalStaffList.length, icon: Users },
    { id: 'gallery', label: 'Gallery & Memory Lane', count: (cmsData.gallery?.length || 0) + (cmsData.memoryLane?.length || 0), icon: Camera },
    { id: 'settings', label: 'Global Site Settings', count: null, icon: Settings }
  ].filter((t) => canAccessCmsSubTab(effectiveUser, t.id));

  return (
    <div className="space-y-6">

      {/* Toast Notification */}
      {feedbackMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button onClick={() => setFeedbackMsg('')} className="text-emerald-600 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Universal CMS Control Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-purple-950 via-[#5A1E65] to-indigo-950 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-purple-800/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
              REACTIVE SITE CONTENT MANAGEMENT ENGINE
            </span>
            <span className="text-[10px] bg-purple-800/80 text-purple-200 px-2 py-0.5 rounded-full font-mono border border-purple-700">
              Sync Active
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
            DCVC Live Content Studio
          </h2>
          <p className="text-xs sm:text-sm text-purple-200 mt-1 max-w-2xl leading-relaxed">
            Full administrative control over every public page, program, event cancellation notice, community resource, staff biography, and 3D gallery spotlight. Changes sync immediately across all tabs and public visitors.
          </p>
          {isRestrictedUser && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-300/40 text-amber-200 text-xs font-bold">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Section-Scoped Access: {formatSectionLabels(currentUser?.allowedSections)}</span>
            </div>
          )}
        </div>

        {/* Global CMS Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors border border-white/20"
          >
            <Eye className="w-4 h-4 text-amber-300" />
            <span>View Public Site</span>
            <ExternalLink className="w-3 h-3 text-purple-300" />
          </a>

          {isFullAdmin && (
            <>
              <button
                type="button"
                onClick={handleExportJson}
                className="px-4 py-2.5 rounded-xl bg-purple-900/60 hover:bg-purple-800 text-purple-100 text-xs font-bold flex items-center gap-1.5 transition-colors border border-purple-700"
                title="Download full JSON database snapshot"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON</span>
              </button>

              <label className="px-4 py-2.5 rounded-xl bg-purple-900/60 hover:bg-purple-800 !text-purple-100 text-xs font-bold flex items-center gap-1.5 transition-colors border border-purple-700 cursor-pointer">
                <Upload className="w-4 h-4 text-purple-100" />
                <span className="text-purple-100">Import JSON</span>
                <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
              </label>
            </>
          )}
        </div>
      </div>

      {/* Sub-Tab Navigation Bar (Wrapped so all CMS sections are directly accessible without scrolling right) */}
      <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-200">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveSubTab(tab.id);
                setSearchQuery('');
              }}
              className={`px-4 py-3 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap border ${isActive
                  ? 'bg-[#5A1E65] text-white border-purple-800 shadow-md shadow-purple-950/15 ring-2 ring-purple-400/30'
                  : 'bg-white text-slate-700 hover:text-slate-950 border-slate-200 hover:bg-slate-50'
                }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${isActive ? 'bg-purple-800 text-amber-300' : 'bg-slate-100 text-slate-600'
                  }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ======================================================================
          SUB-TAB 1: PROGRAMS & CLINICAL CARE
          ====================================================================== */}
      {activeSubTab === 'programs' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                Core Center Programs ({cmsData.programs?.length || 0})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage clinical services, youth circles, pre-teen programs, and physical center hours.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal('program')}
              className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Program</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cmsData.programs?.map((prog) => (
              <div
                key={prog.id || prog.slug}
                className="p-5 rounded-3xl bg-white border-2 border-slate-200/80 hover:border-purple-300 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase text-white shadow-2xs"
                      style={{ backgroundColor: prog.accent || '#5A1E65' }}
                    >
                      Chapter {prog.chapter || '01'}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${prog.active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                      {prog.active !== false ? '● Active' : '○ Draft'}
                    </span>
                  </div>

                  <AutoSlideImage
                    images={Array.isArray(prog.images) && prog.images.length > 0 ? prog.images : [prog.heroImage || '/images/crc-building.jpg']}
                    alt={prog.title}
                    aspectRatio="aspect-[16/9]"
                    className="rounded-2xl shadow-xs"
                    imageFit={prog.imageFit || 'cover'}
                    fallbackSrc="/images/crc-building.jpg"
                  />

                  <div>
                    {prog.audience && (
                      <span
                        className="inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border mb-1.5 shadow-2xs truncate max-w-full"
                        style={{
                          color: prog.audienceColor || prog.accent || '#7E22CE',
                          backgroundColor: `${prog.audienceColor || prog.accent || '#7E22CE'}15`,
                          borderColor: `${prog.audienceColor || prog.accent || '#7E22CE'}35`
                        }}
                      >
                        {prog.audience}
                      </span>
                    )}
                    <h4 className="font-display text-lg font-black text-slate-950 leading-tight">
                      {prog.title}
                    </h4>
                    <p className="text-xs font-semibold text-purple-700 mt-0.5 line-clamp-1">
                      {prog.tagline}
                    </p>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                      {prog.summary}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{prog.schedule}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{prog.location}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <a
                    href={`/programs/${prog.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 text-slate-500 hover:text-purple-700 rounded-lg hover:bg-slate-50 text-xs font-bold flex items-center gap-1"
                    title="Preview on Live Site"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Preview</span>
                  </a>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const nextVisible = prog.showOnHomepage === false;
                        saveCmsProgram({ ...prog, showOnHomepage: nextVisible });
                        refreshData();
                        showToast(nextVisible ? `"${prog.title}" visible on Homepage.` : `"${prog.title}" hidden from Homepage.`);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        prog.showOnHomepage === false
                          ? 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-emerald-50 hover:text-emerald-800'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-slate-100'
                      }`}
                      title="Toggle visibility on Homepage"
                    >
                      {prog.showOnHomepage === false ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{prog.showOnHomepage === false ? 'Home: Off' : 'Home: On'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal('program', prog)}
                      className="p-2 text-purple-700 hover:bg-purple-50 rounded-xl transition-colors cursor-pointer"
                      title="Edit Program"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem('program', prog.slug || prog.id)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Delete Program"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================
          SUB-TAB: COMMUNITY CIRCLES & PEER GROUPS
          ====================================================================== */}
      {activeSubTab === 'community' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                Community Circles & Peer Support Groups ({cmsData.communityGroups?.length || 0})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage weekly community circles, peer support groups, age categories, meeting schedules, locations, and cover pictures.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal('community')}
              className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Community Group</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(cmsData.communityGroups || []).map((group) => {
              const groupImg = group.image || (Array.isArray(group.images) && group.images[0]) || '/images/community-gathering.jpg';
              return (
                <div
                  key={group.id || group.slug || group.name}
                  className="p-5 rounded-3xl bg-white border-2 border-slate-200/80 hover:border-purple-300 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-900 border border-slate-100">
                      <img
                        src={groupImg}
                        alt={group.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = '/images/community-gathering.jpg'; }}
                      />
                      <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-[#5A1E65]/90 backdrop-blur-md text-[10px] font-extrabold uppercase text-white shadow-2xs">
                        {group.category || 'Peer Support'}
                      </div>
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 backdrop-blur-md text-slate-800 shadow-2xs">
                        {group.active !== false ? '● Active' : '○ Draft'}
                      </div>
                    </div>

                    <div>
                      {group.ages && (
                        <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border mb-1.5 shadow-2xs text-purple-700 bg-purple-50 border-purple-200">
                          {group.ages}
                        </span>
                      )}
                      <h4 className="font-display text-lg font-black text-slate-950 leading-tight">
                        {group.name}
                      </h4>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                        {group.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                        <span className="truncate">{group.frequency}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                        <span className="truncate">{group.location}</span>
                      </div>
                    </div>

                    {group.externalLink && group.externalLink.trim() && group.showExternalLink !== false && (
                      <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 block">
                            Info Button: {group.externalLinkLabel || 'Info'}
                          </span>
                          <span className="text-[11px] text-amber-800 truncate block">{group.externalLink}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal('community', group)}
                            className="px-2 py-1 rounded-lg bg-white hover:bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-bold cursor-pointer"
                            title="Edit Info Button"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              saveCmsCommunityGroup({
                                ...group,
                                externalLink: '',
                                showExternalLink: false
                              });
                              refreshData();
                              showToast(`Removed "${group.externalLinkLabel || 'Info'}" button from "${group.name}".`);
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold cursor-pointer"
                            title="Remove Info Button"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Community Group Sub-Actions */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => openGroupSubManager(group, 'announcements')}
                        className="py-1.5 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold flex items-center justify-between transition-colors border border-amber-200/70 cursor-pointer"
                        title="Manage Announcements"
                      >
                        <span className="flex items-center gap-1.5">
                          <Bell className="w-3.5 h-3.5 text-amber-700" />
                          <span>Announce</span>
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full bg-amber-200/80 text-[10px] font-extrabold text-amber-950">
                          {group.announcements?.length || 0}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openGroupSubManager(group, 'stories')}
                        className="py-1.5 px-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 text-[11px] font-bold flex items-center justify-between transition-colors border border-purple-200/70 cursor-pointer"
                        title="Manage Stories & Reflections"
                      >
                        <span className="flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#5A1E65]" />
                          <span>Stories</span>
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full bg-purple-200/80 text-[10px] font-extrabold text-[#5A1E65]">
                          {(group.stories || group.blogPosts)?.length || 0}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openGroupSubManager(group, 'members')}
                        className="py-1.5 px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 text-[11px] font-bold flex items-center justify-between transition-colors border border-blue-200/70 cursor-pointer"
                        title="Manage Join Requests & Circle Members"
                      >
                        <span className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-blue-700" />
                          <span>Members</span>
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full bg-blue-200/80 text-[10px] font-extrabold text-blue-950">
                          Join
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openGroupSubManager(group, 'broadcast')}
                        className="py-1.5 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[11px] font-bold flex items-center justify-between transition-colors border border-emerald-200/70 cursor-pointer"
                        title="Broadcast Email Update to Circle"
                      >
                        <span className="flex items-center gap-1.5">
                          <Send className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Broadcast</span>
                        </span>
                        <span className="text-[10px] font-black text-emerald-700">
                          ✉
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href="/community"
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 text-slate-500 hover:text-purple-700 rounded-lg hover:bg-slate-50 text-xs font-bold flex items-center gap-1"
                      title="Preview on Live Site"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Live Site</span>
                    </a>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal('community', group)}
                        className="p-2 text-purple-700 hover:bg-purple-50 rounded-xl transition-colors cursor-pointer"
                        title="Edit Community Group"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem('community', group.id || group.slug || group.name)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="Delete Community Group"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ====================================================================
              COMMUNITY GROUP DEDICATED SUB-MANAGER MODAL
              (Announcements, Stories & Reflections, Members & Joins, Broadcast)
              ==================================================================== */}
          {activeCommunityGroupManager && (
            <div className="fixed inset-0 z-[1000] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-hidden">
              <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-purple-100 overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Docked Sticky Header */}
                <div className="bg-white/95 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0 sticky top-0 z-20">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                        Community Circle Hub
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        {activeCommunityGroupManager.group.category || 'Peer Support'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-black text-slate-950">
                      {activeCommunityGroupManager.group.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveCommunityGroupManager(null)}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Sub-Manager Navigation Tabs */}
                <div className="flex border-b border-slate-200 bg-slate-50/80 px-6 gap-2 shrink-0 overflow-x-auto py-2">
                  <button
                    type="button"
                    onClick={() => setActiveCommunityGroupManager({ ...activeCommunityGroupManager, mode: 'announcements' })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeCommunityGroupManager.mode === 'announcements'
                        ? 'bg-[#5A1E65] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Announcements ({groupAnnouncements.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveCommunityGroupManager({ ...activeCommunityGroupManager, mode: 'stories' })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeCommunityGroupManager.mode === 'stories'
                        ? 'bg-[#5A1E65] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Stories & Reflections ({groupStories.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveCommunityGroupManager({ ...activeCommunityGroupManager, mode: 'members' });
                      loadGroupMembers(activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeCommunityGroupManager.mode === 'members'
                        ? 'bg-[#5A1E65] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Members & Join Requests</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveCommunityGroupManager({ ...activeCommunityGroupManager, mode: 'broadcast' });
                      loadGroupMembers(activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name);
                      loadPastBroadcasts(activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeCommunityGroupManager.mode === 'broadcast'
                        ? 'bg-[#5A1E65] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Email Broadcast</span>
                  </button>
                </div>

                {/* Scrollable Body */}
                <div className="overflow-y-auto flex-1 p-6 space-y-6 overscroll-contain">
                  
                  {/* MODE 1: ANNOUNCEMENTS */}
                  {activeCommunityGroupManager.mode === 'announcements' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-display font-bold text-slate-900 text-sm">
                            Circle Announcements & Gatherings
                          </h4>
                          <p className="text-xs text-slate-500">
                            Announcements appear live on the public group modal under Announcements & Gatherings.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAnnouncement({ id: '' });
                            setAnnouncementForm({
                              title: '',
                              content: '',
                              date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                              isPinned: false,
                              published: true
                            });
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors shadow-2xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New Announcement</span>
                        </button>
                      </div>

                      {/* Announcement Edit / Create Form */}
                      {editingAnnouncement && (
                        <form onSubmit={handleSaveAnnouncement} className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3.5">
                          <h5 className="font-display font-black text-amber-950 text-xs uppercase tracking-wide">
                            {editingAnnouncement.id ? 'Edit Announcement' : 'Post New Announcement'}
                          </h5>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="sm:col-span-2">
                              <label className="block text-xs font-bold text-slate-700 mb-1">Announcement Title *</label>
                              <input
                                type="text"
                                required
                                value={announcementForm.title}
                                onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                                placeholder="e.g. Next Gathering Meeting in Room B"
                                className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Date Display</label>
                              <input
                                type="text"
                                value={announcementForm.date}
                                onChange={(e) => setAnnouncementForm({ ...announcementForm, date: e.target.value })}
                                placeholder="e.g. Nov 28, 2026"
                                className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Announcement Content *</label>
                            <textarea
                              rows={3}
                              required
                              value={announcementForm.content}
                              onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })}
                              placeholder="Write announcement details for circle members..."
                              className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="flex items-center gap-4">
                              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={announcementForm.isPinned}
                                  onChange={(e) => setAnnouncementForm({ ...announcementForm, isPinned: e.target.checked })}
                                  className="rounded text-purple-600"
                                />
                                <span>📌 Pin to Top</span>
                              </label>
                              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={announcementForm.published}
                                  onChange={(e) => setAnnouncementForm({ ...announcementForm, published: e.target.checked })}
                                  className="rounded text-purple-600"
                                />
                                <span>Published (Visible publicly)</span>
                              </label>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingAnnouncement(null)}
                                className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="px-4 py-1.5 rounded-xl bg-[#5A1E65] text-white text-xs font-bold shadow-xs hover:bg-[#43144A]"
                              >
                                Save Announcement
                              </button>
                            </div>
                          </div>
                        </form>
                      )}

                      {/* Announcement List */}
                      {groupAnnouncements.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                          No announcements posted yet for this group. Click "+ New Announcement" above to publish one.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {groupAnnouncements.map((ann) => (
                            <div
                              key={ann.id}
                              className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                                ann.isPinned || ann.pinned
                                  ? 'bg-purple-50/60 border-purple-200'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2">
                                  {(ann.isPinned || ann.pinned) && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-[#5A1E65]">
                                      📌 Pinned
                                    </span>
                                  )}
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    ann.published !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                                  }`}>
                                    {ann.published !== false ? '● Published' : '○ Draft'}
                                  </span>
                                  <span className="text-[11px] text-slate-400 font-semibold">
                                    {ann.date || ''}
                                  </span>
                                </div>
                                <h5 className="font-display font-bold text-slate-900 text-sm">
                                  {ann.title}
                                </h5>
                                <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                                  {ann.content}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePinAnnouncement(ann.id)}
                                  className="p-1.5 text-purple-700 hover:bg-purple-100 rounded-lg transition-colors cursor-pointer"
                                  title="Toggle Pin"
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleTogglePublishAnnouncement(ann.id)}
                                  className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                  title="Toggle Published"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAnnouncement(ann);
                                    setAnnouncementForm({
                                      title: ann.title || '',
                                      content: ann.content || '',
                                      date: ann.date || '',
                                      isPinned: Boolean(ann.isPinned || ann.pinned),
                                      published: ann.published !== false
                                    });
                                  }}
                                  className="p-1.5 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                                  title="Edit Announcement"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAnnouncement(ann.id)}
                                  className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Announcement"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* MODE 2: STORIES & REFLECTIONS */}
                  {activeCommunityGroupManager.mode === 'stories' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-display font-bold text-slate-900 text-sm">
                            Circle Stories & Community Reflections
                          </h4>
                          <p className="text-xs text-slate-500">
                            Reflections and member testimonials appear live under the Stories & Blog Reflections tab.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStory({ id: '' });
                            setStoryForm({
                              title: '',
                              excerpt: '',
                              content: '',
                              author: 'DCVC Community Member',
                              date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                              coverImage: '',
                              published: true
                            });
                          }}
                          className="px-3 py-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs flex items-center gap-1 transition-colors shadow-2xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New Story</span>
                        </button>
                      </div>

                      {/* Story Edit / Create Form */}
                      {editingStory && (
                        <form onSubmit={handleSaveStory} className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3.5">
                          <h5 className="font-display font-black text-purple-950 text-xs uppercase tracking-wide">
                            {editingStory.id ? 'Edit Story / Reflection' : 'Author New Reflection'}
                          </h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Story Title *</label>
                              <input
                                type="text"
                                required
                                value={storyForm.title}
                                onChange={(e) => setStoryForm({ ...storyForm, title: e.target.value })}
                                placeholder="e.g. Finding Warmth in our Transverse Gathering"
                                className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Author Name / Attribution</label>
                              <input
                                type="text"
                                value={storyForm.author}
                                onChange={(e) => setStoryForm({ ...storyForm, author: e.target.value })}
                                placeholder="e.g. Jo R. or DCVC Peer Facilitator"
                                className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Publication Date</label>
                              <input
                                type="text"
                                value={storyForm.date}
                                onChange={(e) => setStoryForm({ ...storyForm, date: e.target.value })}
                                placeholder="e.g. November 2026"
                                className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Cover Image URL (Optional)</label>
                              <input
                                type="text"
                                value={storyForm.coverImage}
                                onChange={(e) => setStoryForm({ ...storyForm, coverImage: e.target.value })}
                                placeholder="https://... or /images/community-gathering.jpg"
                                className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Short Excerpt (Highlights key quote)</label>
                            <input
                              type="text"
                              value={storyForm.excerpt}
                              onChange={(e) => setStoryForm({ ...storyForm, excerpt: e.target.value })}
                              placeholder="Brief highlight or quote from the reflection..."
                              className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Story Content *</label>
                            <textarea
                              rows={4}
                              required
                              value={storyForm.content}
                              onChange={(e) => setStoryForm({ ...storyForm, content: e.target.value })}
                              placeholder="Full story or reflection text..."
                              className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={storyForm.published}
                                onChange={(e) => setStoryForm({ ...storyForm, published: e.target.checked })}
                                className="rounded text-purple-600"
                              />
                              <span>Published (Visible publicly on live site)</span>
                            </label>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingStory(null)}
                                className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="px-4 py-1.5 rounded-xl bg-[#5A1E65] text-white text-xs font-bold shadow-xs hover:bg-[#43144A]"
                              >
                                Save Story
                              </button>
                            </div>
                          </div>
                        </form>
                      )}

                      {/* Stories List */}
                      {groupStories.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                          No stories or reflections published yet for this group. Click "+ New Story" above to author one.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {groupStories.map((post) => (
                            <div
                              key={post.id}
                              className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                            >
                              <div className="flex items-start gap-3.5 flex-1">
                                {(post.coverImage || post.image) && (
                                  <div className="w-16 h-16 rounded-xl bg-slate-100 shrink-0 overflow-hidden border border-slate-200">
                                    <img
                                      src={post.coverImage || post.image}
                                      alt=""
                                      className="w-full h-full object-cover"
                                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                    />
                                  </div>
                                )}
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      post.published !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                      {post.published !== false ? '● Published' : '○ Draft'}
                                    </span>
                                    <span className="text-[11px] text-purple-700 font-bold">
                                      By {post.author || 'DCVC Community'}
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                      {post.date || ''}
                                    </span>
                                  </div>
                                  <h5 className="font-display font-bold text-slate-900 text-sm">
                                    {post.title}
                                  </h5>
                                  {post.excerpt && (
                                    <p className="text-xs font-semibold text-purple-900/80 italic line-clamp-1">
                                      "{post.excerpt}"
                                    </p>
                                  )}
                                  <p className="text-xs text-slate-600 line-clamp-2">
                                    {post.content?.replace(/<[^>]+>/g, '')}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePublishStory(post.id)}
                                  className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                  title="Toggle Published"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStory(post);
                                    setStoryForm({
                                      title: post.title || '',
                                      excerpt: post.excerpt || '',
                                      content: post.content || '',
                                      author: post.author || '',
                                      date: post.date || '',
                                      coverImage: post.coverImage || post.image || '',
                                      published: post.published !== false
                                    });
                                  }}
                                  className="p-1.5 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                                  title="Edit Story"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStory(post.id)}
                                  className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Story"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* MODE 3: MEMBERS & JOIN REQUESTS */}
                  {activeCommunityGroupManager.mode === 'members' && (
                    <div className="space-y-5">
                      {/* Stats Banner */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3 bg-purple-50/70 border border-purple-200/80 rounded-2xl">
                          <p className="text-[10px] font-black uppercase text-purple-900 tracking-wider">Total Joins</p>
                          <p className="text-xl font-black text-purple-950 mt-0.5">{groupMemberStats.total || groupMembers.length}</p>
                        </div>
                        <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl">
                          <p className="text-[10px] font-black uppercase text-amber-900 tracking-wider">Submitted (Pending)</p>
                          <p className="text-xl font-black text-amber-950 mt-0.5">{groupMemberStats.submitted || groupMembers.filter(m => (m.status || 'submitted') === 'submitted').length}</p>
                        </div>
                        <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
                          <p className="text-[10px] font-black uppercase text-emerald-900 tracking-wider">Active Members</p>
                          <p className="text-xl font-black text-emerald-950 mt-0.5">{groupMemberStats.active || groupMembers.filter(m => m.status === 'active').length}</p>
                        </div>
                        <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-2xl">
                          <p className="text-[10px] font-black uppercase text-blue-900 tracking-wider">Updates Consented</p>
                          <p className="text-xl font-black text-blue-950 mt-0.5">{groupMemberStats.consented || groupMembers.filter(m => m.email_consent).length}</p>
                        </div>
                      </div>

                      {/* Filter & Export Controls */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2 flex-1">
                          <div className="relative flex-1 max-w-xs">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={memberSearchTerm}
                              onChange={(e) => {
                                setMemberSearchTerm(e.target.value);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') loadGroupMembers(activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name);
                              }}
                              placeholder="Search name, preferred name, email..."
                              className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-xl bg-white"
                            />
                          </div>

                          <select
                            value={memberStatusFilter}
                            onChange={(e) => {
                              setMemberStatusFilter(e.target.value);
                            }}
                            className="px-3 py-1.5 text-xs border rounded-xl bg-white font-bold"
                          >
                            <option value="all">All Statuses</option>
                            <option value="submitted">Submitted Only</option>
                            <option value="active">Active Only</option>
                            <option value="inactive">Inactive Only</option>
                            <option value="archived">Archived Only</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => loadGroupMembers(activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name)}
                            className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                          >
                            Refresh
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportMembersCsv(activeCommunityGroupManager.group.slug || activeCommunityGroupManager.group.name)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Export CSV</span>
                          </button>
                        </div>
                      </div>

                      {/* Members List Table / Cards */}
                      {isLoadingMembers ? (
                        <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-purple-700" />
                          <span>Loading members...</span>
                        </div>
                      ) : groupMembers.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                          No member join requests recorded for this circle yet. Members who submit the Join Circle form on the live site will automatically appear here.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {groupMembers
                            .filter(m => {
                              if (memberStatusFilter !== 'all' && (m.status || 'submitted') !== memberStatusFilter) return false;
                              if (memberSearchTerm) {
                                const q = memberSearchTerm.toLowerCase();
                                const n = (m.name || '').toLowerCase();
                                const pn = (m.preferred_name || '').toLowerCase();
                                const em = (m.email || '').toLowerCase();
                                return n.includes(q) || pn.includes(q) || em.includes(q);
                              }
                              return true;
                            })
                            .map((member) => (
                              <div
                                key={member.id}
                                className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5 hover:border-purple-200 transition-colors shadow-2xs"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <h5 className="font-display font-black text-slate-950 text-sm">
                                        {member.preferred_name || member.name}
                                      </h5>
                                      {member.preferred_name && member.name && member.preferred_name !== member.name && (
                                        <span className="text-[10px] text-slate-500">
                                          (Legal: {member.name})
                                        </span>
                                      )}
                                      {member.pronouns && (
                                        <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                                          {member.pronouns}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                                      {member.email} · Submitted {member.created_at ? new Date(member.created_at).toLocaleDateString() : 'Recently'}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                      member.email_consent
                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                                    }`}>
                                      {member.email_consent ? '✓ Updates Consented' : 'No Update Consent'}
                                    </span>

                                    <select
                                      value={member.status || 'submitted'}
                                      onChange={(e) => handleUpdateMemberStatus(member.id, e.target.value)}
                                      className={`px-2.5 py-1 text-[11px] font-bold rounded-xl border cursor-pointer ${
                                        member.status === 'active'
                                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                          : member.status === 'inactive'
                                            ? 'bg-slate-100 text-slate-600 border-slate-300'
                                            : member.status === 'archived'
                                              ? 'bg-rose-50 text-rose-800 border-rose-300'
                                              : 'bg-amber-50 text-amber-900 border-amber-300'
                                      }`}
                                    >
                                      <option value="submitted">Submitted (Pending)</option>
                                      <option value="active">Active Member</option>
                                      <option value="inactive">Inactive</option>
                                      <option value="archived">Archived</option>
                                    </select>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteMember(member.id)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                                      title="Remove Join Record"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Confidential Accessibility Notes */}
                                {(member.accessibility_notes || member.notes) && (
                                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                                    <span className="font-bold text-slate-900 text-[11px] flex items-center gap-1 mb-0.5">
                                      <Shield className="w-3 h-3 text-[#5A1E65]" />
                                      <span>Confidential Facilitator / Accessibility Notes:</span>
                                    </span>
                                    <p className="font-medium text-slate-600 text-[11px] whitespace-pre-line">
                                      {member.accessibility_notes || member.notes}
                                    </p>
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* MODE 4: EMAIL BROADCAST */}
                  {activeCommunityGroupManager.mode === 'broadcast' && (
                    <div className="space-y-6">
                      <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-900 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                            Resend Email Infrastructure
                          </span>
                          <span className="text-xs font-bold text-emerald-950">
                            Verified Consented Recipients: {groupMembers.filter(m => m.email_consent).length}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-900 leading-relaxed font-medium">
                          Broadcast updates are delivered individually to verified opted-in members of <strong>{activeCommunityGroupManager.group.name}</strong>. Members who have not opted in or who clicked 1-click unsubscribe are automatically protected and excluded.
                        </p>
                      </div>

                      {/* Broadcast Form */}
                      <div className="space-y-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Broadcast Email Subject *</label>
                          <input
                            type="text"
                            value={broadcastForm.subject}
                            onChange={(e) => setBroadcastForm({ ...broadcastForm, subject: e.target.value })}
                            placeholder="e.g. Next Gathering Reminder & Room Change"
                            className="w-full px-3 py-2 text-xs border rounded-xl font-bold text-slate-900 bg-slate-50 focus:bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Message Content (Plain text or HTML) *</label>
                          <textarea
                            rows={6}
                            value={broadcastForm.content}
                            onChange={(e) => setBroadcastForm({ ...broadcastForm, content: e.target.value })}
                            placeholder="Write message to circle members. Double line-breaks become paragraphs automatically..."
                            className="w-full px-3 py-2 text-xs border rounded-xl font-mono text-slate-800 bg-slate-50 focus:bg-white leading-relaxed"
                          />
                          <p className="text-[11px] text-slate-400 mt-1">
                            An official DCVC header, greeting, physical address, and a certified 1-click unsubscribe link are automatically attached to every email.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 font-bold">Admin Preview:</span>
                            <input
                              type="email"
                              value={broadcastForm.testEmail}
                              onChange={(e) => setBroadcastForm({ ...broadcastForm, testEmail: e.target.value })}
                              placeholder="admin@diversitycollective.org"
                              className="px-2.5 py-1 text-xs border rounded-lg max-w-[200px]"
                            />
                            <button
                              type="button"
                              disabled={broadcastForm.isSending}
                              onClick={() => handleSendBroadcast(true)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Send Test to Me
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={broadcastForm.isSending || groupMembers.filter(m => m.email_consent).length === 0}
                            onClick={() => handleSendBroadcast(false)}
                            className="btn-primary py-2 px-5 text-xs font-bold shadow-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Send Broadcast to {groupMembers.filter(m => m.email_consent).length} Consented Members</span>
                          </button>
                        </div>
                      </div>

                      {/* Past Broadcast History */}
                      <div className="space-y-3">
                        <h4 className="font-display font-bold text-slate-900 text-sm">
                          Past Broadcast History
                        </h4>
                        {pastBroadcasts.length === 0 ? (
                          <div className="p-6 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                            No past broadcasts logged for this community group.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {pastBroadcasts.map((b) => (
                              <div key={b.id} className="p-3 bg-white rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                                <div>
                                  <p className="font-bold text-slate-900">{b.subject}</p>
                                  <p className="text-[11px] text-slate-500">
                                    Dispatched to {b.recipient_count} recipients on {b.sent_at ? new Date(b.sent_at).toLocaleString() : 'Recently'} by {b.sent_by_email}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  {b.delivery_status || 'Delivered'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                </div>

                {/* Docked Sticky Footer */}
                <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex items-center justify-between shrink-0 sticky bottom-0 z-20">
                  <span className="text-xs text-slate-500 font-medium">
                    All updates sync in real-time with the live public site and D1 database.
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCommunityGroupManager(null)}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Close Hub
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================================
          SUB-TAB 2: EVENTS & CALENDAR (WITH CANCELLATION TOGGLE)
          ====================================================================== */}
      {activeSubTab === 'signatureEvents' && (
        <div className="space-y-6">
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-purple-50 via-white to-amber-50/50 border-2 border-purple-200/80 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black text-[10px] uppercase tracking-wider">
                    ★ Homepage &amp; Events Spotlight
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-slate-950 mt-1">
                  Signature Annual Events ({signatureEventsList.length})
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pre-populated with the exact cards shown in &ldquo;Events That Unite Ventura County.&rdquo; on the Home &amp; Events pages. Editing or deleting one card only affects that card.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal('event', { featured: true, category: 'Signature Event' })}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Signature Event</span>
              </button>
            </div>

            {signatureEventsList.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white/80 border border-dashed border-purple-200 text-center text-xs text-slate-500">
                No Signature Annual Events active. Click &ldquo;Add Signature Event&rdquo; or mark any calendar event as a Signature Event.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {signatureEventsList.map((sig) => {
                  const isDraft = sig.status === 'draft' || sig.published === false;
                  const publicUrl = getCanonicalPublicEventUrl(sig);
                  const publicPath = sig.link || `/events/${sig.slug || sig.id}`;
                  return (
                  <div
                    key={`sig-admin-${sig.id || sig.slug || sig.title}`}
                    className={`rounded-2xl bg-white border overflow-hidden shadow-xs flex flex-col justify-between ${
                      isDraft ? 'border-amber-300 opacity-90' : 'border-purple-200/80'
                    }`}
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
                        {sig.hideImage ? (
                          <div className="w-full h-full bg-gradient-to-br from-[#5A1E65] via-purple-800 to-indigo-900 flex flex-col items-center justify-center p-4 text-center text-white">
                            <Sparkles className="w-6 h-6 text-amber-300 mb-1.5" />
                            <span className="font-display text-sm font-black">{sig.title}</span>
                            <span className="text-[10px] text-purple-200 mt-0.5">No promotional image displayed</span>
                          </div>
                        ) : (
                          <img
                            src={sig.image || sig.images?.[0] || '/images/community-gathering.jpg'}
                            alt={sig.title}
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#5A1E65] font-black text-[10px] uppercase shadow-xs">
                          {sig.schedule || sig.date || 'Signature Event'}
                        </span>
                        <span className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase shadow-xs ${
                          isDraft
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {isDraft ? 'Draft (Unpublished)' : 'Published'}
                        </span>
                      </div>
                      <div className="p-4 space-y-2">
                        <h4 className="font-display text-base font-black text-slate-950 line-clamp-1">
                          {sig.title}
                        </h4>
                        <p className="text-[11px] font-semibold text-purple-700 line-clamp-1">
                          {sig.tagline || sig.location || sig.category || 'Signature Event'}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {sig.description}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                          <span className="font-mono text-slate-700 truncate" title={publicUrl}>
                            {publicPath}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(publicUrl);
                                showToast(`Copied public URL: ${publicUrl}`);
                              }}
                              className="p-1 text-slate-500 hover:text-[#5A1E65] cursor-pointer"
                              title="Copy Public Event URL"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={publicPath}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-slate-500 hover:text-[#5A1E65]"
                              title="Open Public Event Page"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal('event', {
                          ...sig,
                          originalId: sig.id,
                          originalSlug: sig.slug,
                          featured: true,
                          category: sig.category || 'Signature Event',
                          date: sig.date || sig.schedule || 'Signature Event',
                          time: sig.time || sig.schedule || 'All Day',
                          location: sig.location || sig.tagline || 'Ventura County, CA',
                          signatureLink: sig.signatureLink || sig.link || `/events/${sig.slug || sig.id}`
                        })}
                        className="flex-1 px-3 py-2 rounded-xl text-xs font-bold text-purple-800 bg-purple-50 hover:bg-purple-100 border border-purple-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        title="Edit Signature Event & Pictures"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {!isDraft && (
                        <button
                          type="button"
                          onClick={() => openQrModal(sig)}
                          className="px-3 py-2 rounded-xl text-xs font-bold text-slate-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Generate & Download QR Code for Public Event Page"
                        >
                          <QrCode className="w-3.5 h-3.5 text-[#5A1E65]" />
                          <span>QR Code</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleSignaturePublish(sig)}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer flex items-center gap-1 ${
                          isDraft
                            ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                            : 'text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200'
                        }`}
                        title={isDraft ? 'Publish Signature Event Live' : 'Unpublish Signature Event'}
                      >
                        {isDraft ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{isDraft ? 'Publish' : 'Unpublish'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSignatureEvent(sig)}
                        className="p-2 rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                        title="Delete Signature Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'specialEngagements' && (
        <div className="space-y-6">
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-indigo-50 via-white to-purple-50/60 border-2 border-indigo-200/80 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 font-black text-[10px] uppercase tracking-wider">
                  Hosted at DCVC · Homepage Section
                </span>
                <h3 className="font-display text-xl font-bold text-slate-950 mt-1">
                  Special Engagements &amp; Amplify Arts ({specialEngagementsList.length})
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Edit the Amplify Arts (Amplify After Hours) and hosted collective cards displayed on the Homepage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal('specialEngagement')}
                className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Special Engagement</span>
              </button>
            </div>

            {specialEngagementsList.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white/80 border border-dashed border-indigo-200 text-center text-xs text-slate-500">
                No Special Engagement cards configured. Click &ldquo;Add Special Engagement&rdquo; to create one.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {specialEngagementsList.map((eng) => (
                  <div
                    key={`se-admin-${eng.id || eng.slug || eng.title}`}
                    className="rounded-2xl bg-white border border-indigo-200/80 overflow-hidden shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-100 relative overflow-hidden">
                        <img
                          key={eng.image || eng.images?.[0] || 'se-default'}
                          src={eng.image || (Array.isArray(eng.images) && eng.images[0]) || '/images/youth-umbrella.jpg'}
                          alt={eng.title}
                          decoding="async"
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.src = '/images/crc-building.jpg'; }}
                        />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-indigo-950 font-black text-[10px] uppercase shadow-xs">
                          {eng.host || 'Hosted Partner'}
                        </span>
                      </div>
                      <div className="p-4 space-y-2">
                        <h4 className="font-display text-base font-black text-slate-950 line-clamp-1">{eng.title}</h4>
                        <p className="text-[11px] font-semibold text-[#5A1E65] line-clamp-1">
                          {eng.schedule} {eng.audience ? `· ${eng.audience}` : ''}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{eng.description}</p>
                      </div>
                    </div>
                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal('specialEngagement', eng)}
                        className="flex-1 px-3 py-2 rounded-xl text-xs font-bold text-purple-800 bg-purple-50 hover:bg-purple-100 border border-purple-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit Card</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem('specialEngagement', eng.id || eng.slug || eng.title)}
                        className="p-2 rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                        title="Delete Special Engagement"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'events' && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-700">
              <strong className="text-[#5A1E65]">Looking for Homepage Signature Annual Events?</strong> Manage &ldquo;Events That Unite Ventura County.&rdquo; cards in their dedicated section.
            </div>
            <button
              type="button"
              onClick={() => setActiveSubTab('signatureEvents')}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-purple-100 text-[#5A1E65] border border-purple-200 font-bold text-xs shrink-0 transition-colors cursor-pointer"
            >
              Open Signature Annual Events ({signatureEventsList.length}) →
            </button>
          </div>

          {/* Simplified Upcoming Recurring Dates Panel — Cancel or Reschedule a Single Date Only */}
          {(() => {
            const monthNamesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const mergedForAdminYear = mergeCmsEventsWith2027Calendar(
              cmsData.events || [],
              cmsData.weeklySchedule || [],
              recurringAdminYear
            );
            const monthPrefix = `${recurringAdminYear}-${String(recurringAdminMonth + 1).padStart(2, '0')}-`;
            const monthRecurringList = mergedForAdminYear
              .filter((e) => e && String(e.isoDate || '').startsWith(monthPrefix))
              .sort((a, b) => String(a.isoDate || '').localeCompare(String(b.isoDate || '')));

            return (
              <div className="p-5 rounded-3xl bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/70 border-2 border-indigo-200/80 space-y-4 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-200 text-[10px] font-black uppercase tracking-wider">
                      Indefinite Recurring Calendar Control
                    </span>
                    <h4 className="font-display text-lg font-black text-slate-950 mt-1">
                      Upcoming Recurring Dates — Cancel or Reschedule a Single Date
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Recurring programs repeat automatically across 2027, 2028, and future years. Cancelling or rescheduling a date below affects <strong>only that specific date</strong> (deleting a series is managed separately in Weekly Schedule).
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <select
                      aria-label="Select recurring calendar year"
                      value={recurringAdminYear}
                      onChange={(e) => setRecurringAdminYear(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-extrabold text-slate-900 cursor-pointer"
                    >
                      {[2027, 2028, 2029, 2030, 2031].map((yr) => (
                        <option key={yr} value={yr}>{yr}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Select recurring calendar month"
                      value={recurringAdminMonth}
                      onChange={(e) => setRecurringAdminMonth(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-extrabold text-slate-900 cursor-pointer"
                    >
                      {monthNamesShort.map((m, idx) => (
                        <option key={m} value={idx}>{m} {recurringAdminYear}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {monthRecurringList.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center bg-white/80 rounded-2xl border border-slate-200">
                    No scheduled occurrences found for {monthNamesShort[recurringAdminMonth]} {recurringAdminYear}.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {monthRecurringList.map((occ) => (
                      <div
                        key={occ.id}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                          occ.isCancelled
                            ? 'bg-rose-50/80 border-rose-200'
                            : occ.isRescheduled
                              ? 'bg-amber-50/80 border-amber-200'
                              : 'bg-white border-slate-200 hover:border-purple-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-purple-100 text-[#5A1E65] text-[10px] font-black font-mono">
                              {occ.isoDate}
                            </span>
                            {occ.isCancelled && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black uppercase">
                                Cancelled (This Date)
                              </span>
                            )}
                            {occ.isRescheduled && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black uppercase">
                                Moved Date
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-extrabold text-slate-900 truncate mt-1">{occ.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">{occ.time || 'Time TBD'} · {occ.location || 'DCVC'}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openRescheduleModal(occ)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-bold cursor-pointer transition-colors"
                            title="Move only this specific date"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => openCancelModal(occ)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                              occ.isCancelled
                                ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900'
                                : 'bg-rose-100 hover:bg-rose-200 text-rose-900'
                            }`}
                            title={occ.isCancelled ? 'Restore this specific date' : 'Cancel only this specific date'}
                          >
                            {occ.isCancelled ? 'Restore' : 'Cancel Date'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                Community Events &amp; Festivals ({cmsData.events?.length || 0})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Schedule signature galas, oceanside Pride festivals, or post live cancellation/reschedule alerts.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'signature', label: 'Signature' },
                  { id: 'active', label: 'Active' },
                  { id: 'cancelled', label: 'Cancelled' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEventFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      eventFilter === f.id
                        ? 'bg-white text-[#5A1E65] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowImportEventsModal(true);
                  setImportEventsParsed([]);
                  setImportEventsRawText('');
                  setImportEventsError('');
                }}
                className="px-4 py-2.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-[#5A1E65] font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                title="Import events from CSV or JSON"
              >
                <Upload className="w-4 h-4" />
                <span>Import Events</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal('event')}
                className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Event</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {(cmsData.events || [])
              .filter((evt) => {
                if (eventFilter === 'signature') return evt.featured === true || evt.category === 'Signature Event';
                if (eventFilter === 'active') return !evt.isCancelled;
                if (eventFilter === 'cancelled') return !!evt.isCancelled;
                return true;
              })
              .map((evt) => (
              <div
                key={evt.id || evt.slug}
                className={`p-6 rounded-3xl bg-white border-2 transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs ${evt.isCancelled ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200/80 hover:border-purple-300'
                  }`}
              >
                <div className="w-full md:w-32 h-24 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  <img
                    src={evt.image || evt.images?.[0] || '/images/community-gathering.jpg'}
                    alt={evt.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-900 font-black text-[10px] uppercase">
                      {evt.category}
                    </span>
                    {evt.featured && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                        ★ Signature Event
                      </span>
                    )}
                    {evt.isCancelled && (
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-black text-[10px] uppercase animate-pulse">
                        ⚠️ Event Cancelled / Rescheduled
                      </span>
                    )}
                  </div>

                  <h4 className="font-display text-xl font-black text-slate-950">
                    {evt.title}
                  </h4>

                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                    <span className="flex items-center gap-1 text-purple-700">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{evt.date}</span>
                    </span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{evt.time}</span>
                    </span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{evt.location}</span>
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                    {evt.description}
                  </p>

                  {evt.isCancelled && evt.cancellationNotice && (
                    <div className="p-3 rounded-xl bg-rose-100/90 border border-rose-300 text-rose-900 text-xs font-semibold flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <strong className="block text-rose-950">Public Cancellation Alert:</strong>
                        <span>{evt.cancellationNotice}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextPinHome = !evt.featuredOnHomepage;
                      cmsStore.saveEvent({
                        ...evt,
                        originalId: evt.id,
                        originalSlug: evt.slug,
                        featuredOnHomepage: nextPinHome,
                        showOnHomepage: nextPinHome ? true : evt.showOnHomepage !== false,
                        highlightBadge: evt.highlightBadge || 'Featured Event'
                      });
                      refreshData();
                      const syncRes = await waitForCmsPublish();
                      if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
                        showToast(`Updated locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
                      } else {
                        showToast(
                          nextPinHome
                            ? `"${evt.title}" is now pinned #1 in the Homepage Events section & synced live!`
                            : `Unpinned "${evt.title}" from #1 on Homepage.`
                        );
                      }
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      evt.featuredOnHomepage
                        ? 'bg-[#5A1E65] text-white border-[#5A1E65] shadow-xs hover:bg-purple-900'
                        : 'bg-purple-50 text-[#5A1E65] border-purple-200 hover:bg-purple-100'
                    }`}
                    title="Pin this big event as the FIRST event card in the Homepage Events section"
                  >
                    <Pin className={`w-3.5 h-3.5 ${evt.featuredOnHomepage ? 'fill-amber-300 text-amber-300' : ''}`} />
                    <span>{evt.featuredOnHomepage ? 'Home #1 Pinned' : 'Feature on Home #1'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const nextVisible = evt.showOnHomepage === false;
                      saveCmsEvent({
                        ...evt,
                        showOnHomepage: nextVisible,
                        ...(nextVisible ? {} : { featuredOnHomepage: false })
                      });
                      refreshData();
                      const syncRes = await waitForCmsPublish();
                      if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
                        showToast(`Updated locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
                      } else {
                        showToast(nextVisible ? `"${evt.title}" visible on Homepage.` : `"${evt.title}" hidden from Homepage.`);
                      }
                    }}
                    className={`px-2.5 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      evt.showOnHomepage === false
                        ? 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-emerald-50 hover:text-emerald-800'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-slate-100'
                    }`}
                    title="Toggle visibility on Homepage (Upcoming Programs & Events)"
                  >
                    {evt.showOnHomepage === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{evt.showOnHomepage === false ? 'Home: Hidden' : 'Home: Visible'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const nextHighlighted = !evt.isHighlighted;
                      cmsStore.saveEvent({
                        ...evt,
                        originalId: evt.id,
                        originalSlug: evt.slug,
                        isHighlighted: nextHighlighted,
                        highlightBadge: evt.highlightBadge || 'Featured Event'
                      });
                      refreshData();
                      const syncRes = await waitForCmsPublish();
                      if (syncRes && syncRes.syncedToServer === false && !syncRes.localOnly) {
                        showToast(`Updated locally, but server sync failed (${syncRes.error || 'please sign in again'}).`, 'error');
                      } else {
                        showToast(
                          nextHighlighted
                            ? `"${evt.title}" is now a Featured / Highlighted Event & synced live!`
                            : `Removed Featured Highlight from "${evt.title}".`
                        );
                      }
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      evt.isHighlighted
                        ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs hover:bg-amber-300'
                        : 'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100'
                    }`}
                    title="Highlight this event in the Featured Event Spotlight on the Events page"
                  >
                    <Star className={`w-3.5 h-3.5 ${evt.isHighlighted ? 'fill-slate-950' : ''}`} />
                    <span>{evt.isHighlighted ? 'Featured' : 'Feature'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openRescheduleModal(evt)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      evt.isRescheduled
                        ? 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700'
                        : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                    }`}
                    title="Reschedule this event once (e.g. due to a holiday) or update its date"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{evt.isRescheduled ? 'Rescheduled (Edit)' : 'Reschedule'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openCancelModal(evt)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${evt.isCancelled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                        : 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                      }`}
                  >
                    {evt.isCancelled ? '✓ Mark as Active' : '⚠️ Post Cancellation Notice'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal('event', evt)}
                    className="p-2.5 rounded-xl text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 transition-colors cursor-pointer"
                    title="Edit Event"
                  >
                    <Edit className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteItem('event', evt.id || evt.slug)}
                    className="p-2.5 rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                    title="Delete Event"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================
          SUB-TAB: WEEKLY RECURRING SCHEDULE
          ====================================================================== */}
      {activeSubTab === 'weeklySchedule' && (
        <WeeklyScheduleManager onToast={showToast} />
      )}

      {/* ======================================================================
          SUB-TAB: PODCASTS & MEDIA
          ====================================================================== */}
      {activeSubTab === 'podcasts' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                Podcasts & Community Media ({cmsData.podcasts?.length || 0})
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Create podcast episodes and paste streaming links (YouTube, Spotify, Apple Podcasts, audio URLs).
              </p>
            </div>
            <div className="flex items-center gap-2">
              {cmsData.podcasts && cmsData.podcasts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to delete ALL ${cmsData.podcasts.length} podcast episodes? This will clear all podcasts down to zero on the live site.`)) {
                      deleteAllCmsPodcasts();
                      refreshData();
                      showToast('All podcasts removed. Collection is now zero.');
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Delete All ({cmsData.podcasts.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openCreateModal('podcast')}
                className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Podcast Episode</span>
              </button>
            </div>
          </div>

          {(!cmsData.podcasts || cmsData.podcasts.length === 0) ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-300">
              <Headphones className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="font-bold text-slate-700 text-base">Zero Podcasts Published</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                All episodes have been cleared. Click "Add Podcast Episode" above whenever you want to publish genuine audio or video content.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cmsData.podcasts.map((pod) => (
                <div
                  key={pod.id || pod.slug}
                  className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="relative h-36 rounded-xl overflow-hidden mb-3 bg-slate-900">
                      <img
                        src={pod.coverImage || '/images/community-gathering.jpg'}
                        alt={pod.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[10px] font-bold text-amber-300">
                        Ep {pod.episodeNumber || 1}
                      </div>
                      {pod.category && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-purple-900/80 backdrop-blur-sm text-[10px] font-bold text-purple-200">
                          {pod.category}
                        </div>
                      )}
                      {pod.duration && (
                        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[10px] font-medium text-white flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-300" />
                          <span>{pod.duration}</span>
                        </div>
                      )}
                    </div>

                    <h4 className="font-display text-sm font-extrabold text-slate-950 line-clamp-2">
                      {pod.title}
                    </h4>
                    {pod.guests && (
                      <p className="text-[11px] text-slate-500 font-medium mt-1 truncate">
                        Guests: {pod.guests}
                      </p>
                    )}
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                      {pod.summary || pod.description}
                    </p>

                    {pod.link && (
                      <div className="mt-3">
                        <a
                          href={pod.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5A1E65] hover:underline truncate max-w-full"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{pod.link}</span>
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <a
                      href={`/media#${pod.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-slate-500 hover:text-[#5A1E65] flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </a>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal('podcast', pod)}
                        className="p-1.5 text-purple-800 hover:bg-purple-50 rounded-lg cursor-pointer"
                        title="Edit episode"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem('podcast', pod.slug || pod.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Delete episode"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================
          SUB-TAB 3: NEWS & ARTICLES
          ====================================================================== */}
      {activeSubTab === 'news' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                News & Stories ({cmsData.news?.length || 0})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Publish clinical updates, youth impact narratives, and policy press releases.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {cmsData.news?.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Are you sure you want to delete all ${cmsData.news.length} news articles and set the count to zero? This action updates the live website immediately.`)) return;
                    setIsSavingModal(true);
                    try {
                      await deleteAllCmsArticles();
                      showToast('All news articles deleted successfully.');
                    } finally {
                      setIsSavingModal(false);
                    }
                    refreshData();
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center gap-1.5 transition-colors border border-rose-200 cursor-pointer"
                  title="Delete all articles down to zero"
                >
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  <span>Delete All ({cmsData.news.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openCreateModal('news')}
                className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Write New Article</span>
              </button>
            </div>
          </div>

          {(!cmsData.news || cmsData.news.length === 0) ? (
            <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 space-y-2">
              <div className="w-12 h-12 rounded-full bg-purple-50 text-[#5A1E65] flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">Zero Articles Published</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                All articles have been cleared from the database. Click "Write New Article" above whenever you are ready to publish genuine stories or announcements.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {cmsData.news.map((art) => (
                <div
                  key={art.id || art.slug}
                  className="p-5 rounded-3xl bg-white border-2 border-slate-200/80 hover:border-purple-300 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-slate-900 relative">
                      <img
                        src={art.image}
                        alt={art.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/images/community-gathering.jpg';
                        }}
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-md text-white text-[10px] font-bold">
                        {art.category}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-purple-700">
                        {art.publishDate} · {art.readTime}
                      </span>
                      <h4 className="font-display text-base font-black text-slate-950 mt-1 leading-snug line-clamp-2">
                        {art.title}
                      </h4>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-3 leading-relaxed">
                        {art.excerpt}
                      </p>
                    </div>

                    {art.tags && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {(Array.isArray(art.tags) ? art.tags : []).map(t => (
                          <span key={t} className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500">
                      By {art.author}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal('news', art)}
                        className="p-2 text-purple-700 hover:bg-purple-50 rounded-xl transition-colors cursor-pointer"
                        title="Edit Article"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem('news', art.id || art.slug)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="Delete Article"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================================
          SUB-TAB 4: COMMUNITY RESOURCES
          ====================================================================== */}
      {activeSubTab === 'resources' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                Community Resources & Support Lifelines ({flatResourcesList.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Curate verified crisis hotlines, family support groups, and clinical partner directories.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal('resource')}
              className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Resource</span>
            </button>
          </div>

          <div className="space-y-3">
            {flatResourcesList.map((res) => (
              <div
                key={res.id || `${res.category}-${res.name}`}
                className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-purple-300 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 font-black text-[10px] uppercase">
                      {res.category}
                    </span>
                    {res.urgent && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 font-black text-[10px] animate-pulse">
                        🚨 24/7 Crisis Hotline
                      </span>
                    )}
                    {res.verified && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        ✓ Verified Partner
                      </span>
                    )}
                  </div>

                  <h4 className="font-display text-base font-black text-slate-950">
                    {res.name}
                  </h4>

                  <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
                    {res.description || res.notes}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 pt-1">
                    {res.phone && (
                      <span className="flex items-center gap-1 text-purple-700">
                        <Phone className="w-3.5 h-3.5" />
                        <span>{res.phone}</span>
                      </span>
                    )}
                    {res.address && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{res.address}</span>
                      </span>
                    )}
                    {(res.website || res.url) && (
                      <span className="flex items-center gap-1 text-slate-600 truncate max-w-sm">
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{res.website || res.url}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start md:self-center">
                  <button
                    type="button"
                    onClick={() => openEditModal('resource', res)}
                    className="p-2 text-purple-700 hover:bg-purple-50 rounded-xl transition-colors cursor-pointer"
                    title="Edit Resource"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem('resource', res.id || res.name)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                    title="Delete Resource"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================
          SUB-TAB: OFFICIAL BOARD OF DIRECTORS (STRICTLY 6 MEMBERS)
          ====================================================================== */}
      {activeSubTab === 'board' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xl font-bold text-slate-950">
                  Board of Directors ({boardList.length} Members)
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-900 bg-purple-100 px-2.5 py-0.5 rounded-full border border-purple-300">
                  Official Governance
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage public portraits, pronouns, roles, emails, and biographies for the DCVC Board of Directors. All changes save persistently and reflect immediately.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-purple-900 bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-200 shrink-0">
                {boardList.length} Members Active
              </span>
              <button
                type="button"
                onClick={() => {
                  openCreateModal('staff', {
                    category: 'board',
                    title: 'Board Member',
                    role: 'Board Member',
                    pronouns: ''
                  });
                }}
                className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Board Member</span>
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 via-white to-amber-50/50 border border-purple-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs text-slate-700 font-extrabold">
                Official Roster: {boardList.length > 0
                  ? boardList.map((m, idx) => `${idx + 1}. ${m.name}`).join(' · ')
                  : '1. Steve Somann · 2. Celia Sandhya Daniels · 3. AJ Holmes · 4. Luis Andrade · 5. Unique Dowtin · 6. Earl Montealegre'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Click &quot;Edit &amp; Photo&quot; to update headshots, names, pronouns, or bio. Click the trash icon to remove any card.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {boardList.map((member) => (
              <div
                key={member.id || member.slug || member.name}
                className="p-5 rounded-3xl bg-white border-2 border-purple-100 hover:border-purple-300 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="aspect-square rounded-2xl overflow-hidden bg-slate-900 relative group">
                    <img
                      src={member.photo || member.image || '/images/volunteers.jpg'}
                      alt={member.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/volunteers.jpg';
                      }}
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-md text-amber-300 text-[10px] font-black uppercase tracking-wider border border-amber-300/30">
                      Board of Directors
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal('staff', member)}
                      className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1.5 cursor-pointer backdrop-blur-[2px]"
                      title="Change Portrait"
                    >
                      <Camera className="w-6 h-6 text-amber-300" />
                      <span className="text-[11px] font-bold bg-slate-900/90 px-2.5 py-1 rounded-full border border-amber-300/40">Change Headshot</span>
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-display text-base font-black text-slate-950">
                        {member.name}
                      </h4>
                      {member.pronouns && (
                        <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                          {member.pronouns}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-purple-700 mt-0.5">
                      {member.title || member.role}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                      {member.bio}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                    {member.email}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal('staff', member)}
                      className="px-2.5 py-1.5 text-xs font-bold text-purple-800 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors cursor-pointer flex items-center gap-1 border border-purple-200"
                      title="Edit Member & Photo"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit &amp; Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem('staff', member.id || member.slug || member.name)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Board Member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================
          SUB-TAB: OPERATIONAL STAFF LEADERSHIP
          ====================================================================== */}
      {activeSubTab === 'staff' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xl font-bold text-slate-950">
                  Operational Staff Leadership ({operationalStaffList.length} Members)
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-900 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                  Community Center Team
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Everyday staff managing daily drop-in hours, clinics, Rainbow Umbrella youth circles, and center operations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal('staff')}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Staff Member</span>
            </button>
          </div>

          {/* Operational Staff on /about Visibility Control */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/80 to-slate-50 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-700" />
                <span>Show Operational Staff on Public /about Page</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Toggle to show or completely hide the Operational Staff section and navigation tab on the public /about page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const current = cmsData.settings?.showOperationalStaff !== false;
                const nextSettings = { ...(cmsData.settings || {}), showOperationalStaff: !current };
                saveCmsSettings(nextSettings);
                refreshData();
                showToast(!current ? 'Operational Staff is now visible on /about' : 'Operational Staff is now hidden on /about');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                cmsData.settings?.showOperationalStaff !== false
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-xs'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{cmsData.settings?.showOperationalStaff !== false ? 'Section Visible on /about' : 'Section Hidden on /about'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {operationalStaffList.map((member) => (
              <div
                key={member.id || member.slug || member.name}
                className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-emerald-300 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="aspect-square rounded-2xl overflow-hidden bg-slate-900 relative group">
                    <img
                      src={member.photo || member.image || '/images/volunteers.jpg'}
                      alt={member.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/volunteers.jpg';
                      }}
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-md text-emerald-300 text-[10px] font-black uppercase tracking-wider border border-emerald-300/30">
                      Operational Staff
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal('staff', member)}
                      className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1.5 cursor-pointer backdrop-blur-[2px]"
                      title="Change Headshot"
                    >
                      <Camera className="w-6 h-6 text-emerald-300" />
                      <span className="text-[11px] font-bold bg-slate-900/90 px-2.5 py-1 rounded-full border border-emerald-300/40">Change Headshot</span>
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-display text-base font-black text-slate-950">
                        {member.name}
                      </h4>
                      {member.pronouns && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          {member.pronouns}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-emerald-700 mt-0.5">
                      {member.role || member.title}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                      {member.bio}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-400 truncate max-w-[140px]">
                    {member.email}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal('staff', member)}
                      className="px-2.5 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors cursor-pointer flex items-center gap-1 border border-emerald-200"
                      title="Edit Staff Member & Photo"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit &amp; Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem('staff', member.id || member.slug || member.name)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================
          SUB-TAB 6: GALLERY SPOTLIGHTS & MEMORY LANE
          ====================================================================== */}
      {activeSubTab === 'gallery' && (
        <div className="space-y-10">

          {/* SECTION A: 3D SPOTLIGHT CARDS */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-950 flex items-center gap-2">
                  <span>3D Carousel Spotlights</span>
                  <span className="text-xs bg-purple-100 text-purple-900 px-2 py-0.5 rounded-full font-bold">
                    {cmsData.gallery?.length || 0}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Featured photographs showcased in the interactive 3D perspective carousel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal('gallery')}
                className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Carousel Photo</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {cmsData.gallery?.map((photo) => (
                <div
                  key={photo.id}
                  className="p-4 rounded-3xl bg-white border border-slate-200 hover:border-purple-300 shadow-xs flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-900 relative">
                      <img 
                        src={photo.image || photo.cdn_url || photo.image_url || '/images/community-gathering.jpg'} 
                        alt={photo.title} 
                        className="w-full h-full object-cover" 
                        onError={(e) => {
                          const img = e.currentTarget;
                          const fallback = photo.fallbackImage || (photo.image_url !== img.getAttribute('src') ? photo.image_url : '');
                          if (!img.dataset.fallbackStage && fallback) {
                            img.dataset.fallbackStage = 'tried';
                            img.src = fallback;
                            return;
                          }
                          img.onerror = null;
                          img.src = '/images/community-gathering.jpg';
                        }}
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-950/80 text-white text-[10px] font-bold">
                        {photo.year}
                      </span>
                    </div>
                    <h4 className="font-display text-sm font-black text-slate-950 line-clamp-1">
                      {photo.title}
                    </h4>
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {photo.description}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-purple-700">
                      {photo.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal('gallery', photo)}
                        className="p-1.5 text-purple-700 hover:bg-purple-50 rounded-lg cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem('gallery', photo.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION B: MEMORY LANE HISTORICAL MILESTONES */}
          <div className="space-y-6 pt-6 border-t-2 border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-950 flex items-center gap-2">
                  <span>Historical Memory Lane Milestones (2014 – 2026)</span>
                  <span className="text-xs bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                    {cmsData.memoryLane?.length || 0} Chapters
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chronological chapters displayed on the Gallery Memory Lane timeline path.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal('milestone')}
                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Historical Milestone</span>
              </button>
            </div>

            <div className="space-y-3">
              {cmsData.memoryLane?.map((m) => (
                <div
                  key={m.year}
                  className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-purple-300 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-24 h-18 sm:w-28 sm:h-20 rounded-xl overflow-hidden bg-slate-900 flex-shrink-0 relative">
                      <img
                        src={m.image || '/images/community-gathering.jpg'}
                        alt={m.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/images/community-gathering.jpg';
                        }}
                      />
                      {m.pictureFolder && m.pictureFolder.length > 0 && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-950/80 text-[9px] font-bold text-amber-300 flex items-center gap-0.5">
                          <FolderOpen className="w-2.5 h-2.5" />
                          <span>+{m.pictureFolder.length}</span>
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xl font-black text-purple-900">
                          {m.year}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 font-bold text-[10px]">
                          {m.badge}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                          {m.stat}
                        </span>
                        {m.pictureFolder && m.pictureFolder.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[10px] border border-purple-200 flex items-center gap-1">
                            <FolderOpen className="w-3 h-3 text-purple-600" />
                            <span>{m.pictureFolder.length} Album Photos</span>
                          </span>
                        )}
                      </div>
                      <h4 
                        style={{ color: m.fontColor || undefined }}
                        className="font-display text-base font-black text-slate-950"
                      >
                        {m.title}
                      </h4>
                      <p className="text-xs font-semibold text-slate-500">
                        {m.subtitle}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2 max-w-3xl pt-1">
                        {m.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start md:self-center">
                    <button
                      type="button"
                      onClick={() => openEditModal('milestone', m)}
                      className="p-2 text-purple-700 hover:bg-purple-50 rounded-xl cursor-pointer"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem('milestone', m.year)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ======================================================================
          SUB-TAB: P.R.I.D.E. TRAININGS & WORKSHOPS
          ====================================================================== */}
      {activeSubTab === 'trainings' && (
        <div className="space-y-6">
          {/* Sub-navigation View Switcher: Courses vs Page Content & Sections */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTrainingViewMode('courses')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  trainingViewMode === 'courses'
                    ? 'bg-[#5A1E65] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>Course Catalog ({cmsData.trainings?.length || 0})</span>
              </button>
              <button
                type="button"
                onClick={() => setTrainingViewMode('pageContent')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  trainingViewMode === 'pageContent'
                    ? 'bg-[#5A1E65] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Page Content, Banners & FAQs</span>
              </button>
            </div>

            {trainingViewMode === 'courses' ? (
              <button
                type="button"
                onClick={() => openCreateModal('training')}
                className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Add Training Workshop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  saveCmsTrainingPageContent(trainingPageData);
                  showToast('Training page sections saved & published live!');
                  refreshData();
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer self-start sm:self-auto"
              >
                <Check className="w-4 h-4" />
                <span>Save Page Content Live</span>
              </button>
            )}
          </div>

          {/* VIEW 1: COURSES CATALOG */}
          {trainingViewMode === 'courses' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-950">
                    Workshop & Certification Modules ({cmsData.trainings?.length || 0})
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Manage accreditation workshops, corporate tracks, and healthcare competencies displayed on /training.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(cmsData.trainings || []).map((course) => (
                  <div
                    key={course.slug || course.id || course.title}
                    className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between gap-4 relative group"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-100 text-[#5A1E65]">
                          {course.badge || 'P.R.I.D.E. Workshop'}
                        </span>
                        {course.isBusinessAccreditation && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                            DCVC Approved Seal
                          </span>
                        )}
                        {course.isFlagship && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-900">
                            Flagship
                          </span>
                        )}
                        <span className="text-[11px] font-bold text-slate-500 ml-auto">
                          {course.duration || '2.5 Hours'}
                        </span>
                      </div>

                      <h4 className="font-display text-base font-extrabold text-slate-950 leading-snug">
                        {course.title}
                      </h4>

                      <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
                        {course.summary}
                      </p>

                      <div className="pt-1 text-[11px] text-slate-600 space-y-1">
                        <div><strong className="text-slate-900">Audience:</strong> {course.targetAudience || 'All Organizations'}</div>
                        {course.format && <div><strong className="text-slate-900">Format:</strong> {course.format}</div>}
                        {course.sector && <div><strong className="text-slate-900">Sector:</strong> <span className="capitalize">{course.sector}</span></div>}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
                      <span className="text-[10px] text-slate-500 font-mono">
                        slug: /{course.slug}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal('training', course)}
                          className="px-3 py-1.5 rounded-xl text-purple-800 hover:bg-purple-50 border border-purple-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem('training', course.slug || course.id)}
                          className="px-3 py-1.5 rounded-xl text-rose-700 hover:bg-rose-50 border border-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 2: FULL PAGE CONTENT & SECTIONS EDITOR */}
          {trainingViewMode === 'pageContent' && (
            <div className="space-y-8">
              {/* Card 1: Hero & Impact Metrics */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="font-display text-base font-extrabold text-slate-950">
                    1. Hero Section & Impact Statistics
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Customize the top hero banner and the 3 key metric highlights displayed above the fold.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hero Eyebrow Badge</label>
                    <input
                      type="text"
                      value={trainingPageData.heroEyebrow || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, heroEyebrow: e.target.value })}
                      placeholder="P.R.I.D.E. EDUCATION & ACCREDITATION"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hero Main Headline</label>
                    <input
                      type="text"
                      value={trainingPageData.heroTitle || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, heroTitle: e.target.value })}
                      placeholder="Empower Your Team with LGBTQ+ Competency"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hero Subheadline / Mission Narrative</label>
                    <textarea
                      rows={3}
                      value={trainingPageData.heroSubtitle || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, heroSubtitle: e.target.value })}
                      placeholder="Ventura County's accredited workshops transforming workplaces, clinics, educators, and local storefronts..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[11px] font-bold text-slate-600 block">Metric 1</span>
                      <input
                        type="text"
                        value={trainingPageData.stat1Number || ''}
                        onChange={(e) => setTrainingPageData({ ...trainingPageData, stat1Number: e.target.value })}
                        placeholder="40+"
                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-black text-[#5A1E65]"
                      />
                      <input
                        type="text"
                        value={trainingPageData.stat1Label || ''}
                        onChange={(e) => setTrainingPageData({ ...trainingPageData, stat1Label: e.target.value })}
                        placeholder="Accredited Local Businesses"
                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[11px] font-bold text-slate-600 block">Metric 2</span>
                      <input
                        type="text"
                        value={trainingPageData.stat2Number || ''}
                        onChange={(e) => setTrainingPageData({ ...trainingPageData, stat2Number: e.target.value })}
                        placeholder="98%"
                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-black text-emerald-600"
                      />
                      <input
                        type="text"
                        value={trainingPageData.stat2Label || ''}
                        onChange={(e) => setTrainingPageData({ ...trainingPageData, stat2Label: e.target.value })}
                        placeholder="Trainee Satisfaction & Confidence"
                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <span className="text-[11px] font-bold text-slate-600 block">Metric 3</span>
                      <input
                        type="text"
                        value={trainingPageData.stat3Number || ''}
                        onChange={(e) => setTrainingPageData({ ...trainingPageData, stat3Number: e.target.value })}
                        placeholder="100%"
                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-black text-amber-600"
                      />
                      <input
                        type="text"
                        value={trainingPageData.stat3Label || ''}
                        onChange={(e) => setTrainingPageData({ ...trainingPageData, stat3Label: e.target.value })}
                        placeholder="Customized for Local Realities"
                        className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: 60-Second Readiness Self-Audit Quiz */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="font-display text-base font-extrabold text-slate-950">
                    2. 60-Second Readiness Self-Audit Quiz
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Headings and guidance for the interactive 5-question audit quiz.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Quiz Eyebrow</label>
                    <input
                      type="text"
                      value={trainingPageData.quizEyebrow || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, quizEyebrow: e.target.value })}
                      placeholder="60-SECOND SELF-AUDIT"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Quiz Title</label>
                    <input
                      type="text"
                      value={trainingPageData.quizTitle || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, quizTitle: e.target.value })}
                      placeholder="Is Your Business Ready for DCVC Approved Status?"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quiz Subtitle</label>
                  <input
                    type="text"
                    value={trainingPageData.quizSubtitle || ''}
                    onChange={(e) => setTrainingPageData({ ...trainingPageData, quizSubtitle: e.target.value })}
                    placeholder="Answer 5 quick questions to gauge your storefront readiness and discover your custom training track."
                    className="w-full px-3 py-2 border rounded-xl text-xs"
                  />
                </div>
              </div>

              {/* Card 3: Accreditation Pathway Roadmap & Fast-Track Callout Banner */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="font-display text-base font-extrabold text-slate-950">
                    3. Accreditation Pathway Roadmap & Callout Banner
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Headings, descriptions, and the purple Fast-Track callout banner at the bottom of the 4-step pathway.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Roadmap Eyebrow</label>
                    <input
                      type="text"
                      value={trainingPageData.roadmapEyebrow || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, roadmapEyebrow: e.target.value })}
                      placeholder="OFFICIAL ACCREDITATION ROADMAP"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Roadmap Title</label>
                    <input
                      type="text"
                      value={trainingPageData.roadmapTitle || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, roadmapTitle: e.target.value })}
                      placeholder="How Your Business Becomes DCVC Approved & Certified"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Roadmap Subtitle</label>
                  <input
                    type="text"
                    value={trainingPageData.roadmapSubtitle || ''}
                    onChange={(e) => setTrainingPageData({ ...trainingPageData, roadmapSubtitle: e.target.value })}
                    placeholder="A seamless 4-step journey from staff education to trusted community storefront status..."
                    className="w-full px-3 py-2 border rounded-xl text-xs"
                  />
                </div>

                <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 space-y-3">
                  <span className="text-xs font-black text-[#5A1E65] block uppercase tracking-wider">
                    Purple Fast-Track Callout Banner
                  </span>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Banner Heading</label>
                    <input
                      type="text"
                      value={trainingPageData.roadmapBannerHeading || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, roadmapBannerHeading: e.target.value })}
                      placeholder="Ready to train your team and earn the DCVC Approved seal?"
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Banner Subtext</label>
                    <input
                      type="text"
                      value={trainingPageData.roadmapBannerText || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, roadmapBannerText: e.target.value })}
                      placeholder="Join over 40+ accredited Ventura County cafes, health clinics, salons, and offices..."
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Callout Button Text</label>
                    <input
                      type="text"
                      value={trainingPageData.roadmapBannerButtonText || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, roadmapBannerButtonText: e.target.value })}
                      placeholder="Schedule Storefront Training"
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Card 5: ROI Calculator, Testimonials & FAQs */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="font-display text-base font-extrabold text-slate-950">
                    5. ROI Calculator & Testimonials Copy
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Calculator Title</label>
                    <input
                      type="text"
                      value={trainingPageData.calculatorTitle || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, calculatorTitle: e.target.value })}
                      placeholder="Estimate Your Business Impact & Training Track"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Testimonials Title</label>
                    <input
                      type="text"
                      value={trainingPageData.testimonialsTitle || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, testimonialsTitle: e.target.value })}
                      placeholder="Trusted by Ventura County Commerce"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Card 6: Interactive FAQs Editor */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="font-display text-base font-extrabold text-slate-950">
                      6. Frequently Asked Questions ({(trainingPageData.faqs || []).length})
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Edit existing questions or add new accreditation FAQ items.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = Array.isArray(trainingPageData.faqs) ? [...trainingPageData.faqs] : [];
                      updated.push({ q: 'New Question?', a: 'Answer details here.' });
                      setTrainingPageData({ ...trainingPageData, faqs: updated });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-purple-100 text-[#5A1E65] hover:bg-purple-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(trainingPageData.faqs || []).map((faq, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 relative group">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black uppercase text-purple-900">
                          Question #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...(trainingPageData.faqs || [])];
                            updated.splice(idx, 1);
                            setTrainingPageData({ ...trainingPageData, faqs: updated });
                          }}
                          className="text-rose-600 hover:text-rose-800 text-xs font-bold cursor-pointer p-1"
                          title="Delete this question"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={faq.q || ''}
                        onChange={(e) => {
                          const updated = [...(trainingPageData.faqs || [])];
                          updated[idx] = { ...updated[idx], q: e.target.value };
                          setTrainingPageData({ ...trainingPageData, faqs: updated });
                        }}
                        placeholder="e.g. What does it take to become a DCVC Approved Business?"
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white font-bold"
                      />
                      <textarea
                        rows={3}
                        value={faq.a || ''}
                        onChange={(e) => {
                          const updated = [...(trainingPageData.faqs || [])];
                          updated[idx] = { ...updated[idx], a: e.target.value };
                          setTrainingPageData({ ...trainingPageData, faqs: updated });
                        }}
                        placeholder="Comprehensive answer..."
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 7: Section 8 Bottom Consultation & Booking Proposal Banner */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="font-display text-base font-extrabold text-slate-950">
                    7. Section 8 Bottom Consultation & Proposal Banner
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Configure the large purple bottom callout banner with proposal request button and phone details.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tag / Pill Label</label>
                    <input
                      type="text"
                      value={trainingPageData.bottomBannerTag || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, bottomBannerTag: e.target.value })}
                      placeholder="VENTURA COUNTY COMMERCE & EQUITY"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Banner Heading</label>
                    <input
                      type="text"
                      value={trainingPageData.bottomBannerHeading || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, bottomBannerHeading: e.target.value })}
                      placeholder="Bring DCVC Accreditation to Your Team"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Banner Description Text</label>
                  <textarea
                    rows={2}
                    value={trainingPageData.bottomBannerText || ''}
                    onChange={(e) => setTrainingPageData({ ...trainingPageData, bottomBannerText: e.target.value })}
                    placeholder="Whether you run an independent coffee shop on Main Street or a healthcare clinic in Oxnard..."
                    className="w-full px-3 py-2 border rounded-xl text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone Button Text</label>
                    <input
                      type="text"
                      value={trainingPageData.bottomBannerPhone || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, bottomBannerPhone: e.target.value })}
                      placeholder="Call (805) 644-5428"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Proposal Button Text</label>
                    <input
                      type="text"
                      value={trainingPageData.bottomBannerButtonText || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, bottomBannerButtonText: e.target.value })}
                      placeholder="Request Workshop Proposal"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bullet Point 1</label>
                    <input
                      type="text"
                      value={trainingPageData.bottomBannerBullet1 || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, bottomBannerBullet1: e.target.value })}
                      placeholder="Sliding scale for local small businesses"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bullet Point 2</label>
                    <input
                      type="text"
                      value={trainingPageData.bottomBannerBullet2 || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, bottomBannerBullet2: e.target.value })}
                      placeholder="On-site or interactive virtual"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 3b. Storefront Welcome Kit Showcase & Item Images */}
              <div className="p-5 rounded-2xl border border-purple-200 bg-purple-50/30 space-y-4">
                <h4 className="text-sm font-black text-slate-900 border-b border-purple-200/70 pb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#5A1E65]" />
                  <span>Storefront Welcome Kit Showcase &amp; Images</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Eyebrow Pill</label>
                    <input
                      type="text"
                      value={trainingPageData.welcomeKitEyebrow || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, welcomeKitEyebrow: e.target.value })}
                      placeholder="TANGIBLE VALUE FOR YOUR STOREFRONT"
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Section Title</label>
                    <input
                      type="text"
                      value={trainingPageData.welcomeKitTitle || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, welcomeKitTitle: e.target.value })}
                      placeholder="What's Inside the DCVC Approved Welcome Kit?"
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Section Subtitle</label>
                  <textarea
                    rows={2}
                    value={trainingPageData.welcomeKitSubtitle || ''}
                    onChange={(e) => setTrainingPageData({ ...trainingPageData, welcomeKitSubtitle: e.target.value })}
                    placeholder="Upon graduating from the accreditation workshop, every certified business receives..."
                    className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">CTA Button Text</label>
                    <input
                      type="text"
                      value={trainingPageData.welcomeKitButtonText || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, welcomeKitButtonText: e.target.value })}
                      placeholder="Get Your Storefront Kit"
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bottom Shipping Note</label>
                    <input
                      type="text"
                      value={trainingPageData.welcomeKitFooterNote || ''}
                      onChange={(e) => setTrainingPageData({ ...trainingPageData, welcomeKitFooterNote: e.target.value })}
                      placeholder="Accredited businesses receive kit shipment within 5 business days of graduation."
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <span className="text-xs font-black text-slate-800 block">
                    Welcome Kit Tabs &amp; Images (5 Items)
                  </span>
                  {(Array.isArray(trainingPageData.welcomeKitItems) && trainingPageData.welcomeKitItems.length > 0
                    ? trainingPageData.welcomeKitItems
                    : DEFAULT_WELCOME_KIT_ITEMS
                  ).map((kitItem, kIdx) => {
                    const currentKitItems =
                      Array.isArray(trainingPageData.welcomeKitItems) && trainingPageData.welcomeKitItems.length > 0
                        ? trainingPageData.welcomeKitItems
                        : DEFAULT_WELCOME_KIT_ITEMS;
                    const updateKitItem = (field, val) => {
                      const next = currentKitItems.map((it, i) =>
                        i === kIdx ? { ...it, [field]: val } : it
                      );
                      setTrainingPageData({ ...trainingPageData, welcomeKitItems: next });
                    };
                    return (
                      <div key={kitItem.id || kIdx} className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-[#5A1E65]">
                            Kit Item #{kIdx + 1}: {kitItem.title}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Title / Tab Label</label>
                            <input
                              type="text"
                              value={kitItem.title || ''}
                              onChange={(e) => updateKitItem('title', e.target.value)}
                              className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Category Badge</label>
                            <input
                              type="text"
                              value={kitItem.category || ''}
                              onChange={(e) => updateKitItem('category', e.target.value)}
                              className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Spec Pill</label>
                            <input
                              type="text"
                              value={kitItem.badge || ''}
                              onChange={(e) => updateKitItem('badge', e.target.value)}
                              className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <label className="block text-[11px] font-bold text-slate-600">Description</label>
                            <textarea
                              rows={3}
                              value={kitItem.description || ''}
                              onChange={(e) => updateKitItem('description', e.target.value)}
                              className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                            />
                            <label className="block text-[11px] font-bold text-slate-600">Key Features (1 per line)</label>
                            <textarea
                              rows={3}
                              value={Array.isArray(kitItem.highlights) ? kitItem.highlights.join('\n') : ''}
                              onChange={(e) =>
                                updateKitItem(
                                  'highlights',
                                  e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)
                                )
                              }
                              className="w-full px-2.5 py-1.5 border rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <ImagePicker
                              label={`Kit Item #${kIdx + 1} Image (Upload or Pick)`}
                              value={kitItem.image || ''}
                              onChange={(url) => updateKitItem('image', url)}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Sticky Action Bar */}
              <div className="p-4 rounded-2xl bg-white border-2 border-emerald-300 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-slate-600">
                  <strong className="text-slate-900 block font-bold">Ready to apply changes?</strong>
                  Saving updates all headlines, stats, banners, and FAQs instantly on the live website.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    saveCmsTrainingPageContent(trainingPageData);
                    showToast('Training page sections saved & published live!');
                    refreshData();
                  }}
                  className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center gap-2 shadow-lg transition-all hover:scale-102 cursor-pointer w-full sm:w-auto justify-center"
                >
                  <Check className="w-4 h-4" />
                  <span>Save All Training Page Content</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================================
          SUB-TAB: SPONSORS & COMMUNITY PARTNERSHIPS
          ====================================================================== */}
      {activeSubTab === 'sponsors' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                Partnerships & Official Sponsors ({cmsData.sponsors?.length || 0})
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Changes sync live to the Homepage Partnership Strip, Footer, and Sponsors Directory.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal('sponsor')}
              className="px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Partner / Sponsor</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(cmsData.sponsors || []).map((sp) => (
              <div
                key={sp.id || sp.name}
                className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  {sp.logo ? (
                    <img
                      src={sp.logo}
                      alt={sp.name}
                      className="w-12 h-12 rounded-xl object-contain bg-slate-100 border border-slate-200 shrink-0 p-1"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-purple-100 text-[#5A1E65] flex items-center justify-center font-black text-xs shrink-0">
                      {sp.shortName || sp.name?.slice(0, 3) || 'PRT'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h4 className="font-display text-sm font-extrabold text-slate-950 truncate">
                      {sp.name}
                    </h4>
                    <p className="text-[11px] font-bold text-[#5A1E65] truncate">
                      {sp.role || 'Community Partner'}
                    </p>
                    {sp.url && (
                      <p className="text-[11px] text-slate-600 truncate">{sp.url}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => openEditModal('sponsor', sp)}
                    className="p-2 text-purple-800 hover:bg-purple-50 rounded-xl cursor-pointer"
                    aria-label={`Edit ${sp.name}`}
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem('sponsor', sp.id || sp.name)}
                    className="p-2 text-rose-700 hover:bg-rose-50 rounded-xl cursor-pointer"
                    aria-label={`Delete ${sp.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================================
          SUB-TAB: SPONSORSHIP DOCUMENTS & PARTNERSHIP PACKETS
          ====================================================================== */}
      {activeSubTab === 'sponsorshipDocs' && (
        <SponsorshipManager />
      )}

      {/* ======================================================================
          SUB-TAB 7: SITE-WIDE SETTINGS & CRISIS ALERT BAR
          ====================================================================== */}
      {activeSubTab === 'settings' && (
        <div className="space-y-6">
          {/* Navigation Bar Button Names Editor (Desktop & Mobile — Translation-Safe) */}
          <div className="p-6 rounded-3xl bg-white border-2 border-purple-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-[#5A1E65] text-[10px] font-black uppercase tracking-wider mb-1.5">
                  <Globe className="w-3 h-3" />
                  <span>Desktop &amp; Mobile Header · Translation-Safe</span>
                </div>
                <h3 className="font-display text-xl font-bold text-slate-950">
                  Navigation Bar Button Names
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rename any desktop or mobile navigation button—including <strong>More</strong> and <strong>Donate</strong>. Leave a field at its default to use the built-in multi-language dictionary; custom names are automatically translated by the language engine.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const nextSettings = { ...(cmsData.settings || {}), navLabels: {} };
                    setCmsData((prev) => ({ ...prev, settings: nextSettings }));
                    saveSettingsSection(
                      'navLabels',
                      { successMessage: 'Navigation bar button names reset to defaults & synced live!' },
                      nextSettings
                    );
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveSettingsSection('navLabels', { successMessage: 'Navigation bar button names published live!' })}
                  className={`px-5 py-2.5 rounded-xl text-white text-xs font-black inline-flex items-center gap-2 shadow-md cursor-pointer transition-all ${
                    savedSettingsSection === 'navLabels'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-[#5A1E65] hover:bg-purple-900'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{savedSettingsSection === 'navLabels' ? 'Saved Live!' : 'Publish Navbar Names'}</span>
                </button>
              </div>
            </div>

            {[
              {
                groupTitle: 'Primary Top Bar Buttons (Desktop & Mobile)',
                fields: [
                  { key: 'about', label: 'About (/about)' },
                  { key: 'programs', label: 'Programs (/programs)' },
                  { key: 'communityExchange', label: 'Community Exchange (/community-exchange)' },
                  { key: 'training', label: 'Trainings (/training)' },
                  { key: 'events', label: 'Events (/events)' },
                  { key: 'stiTesting', label: 'STI Testing (/appointments)' },
                  { key: 'more', label: '"More" Dropdown Button' }
                ]
              },
              {
                groupTitle: '"More" Menu & Mobile Drawer Links',
                fields: [
                  { key: 'resources', label: 'Resources (/resources)' },
                  { key: 'directory', label: 'Directory (/directory)' },
                  { key: 'volunteer', label: 'Volunteer (/volunteer)' },
                  { key: 'sponsorships', label: 'Sponsorships (/sponsorships)' },
                  { key: 'news', label: 'News (/news)' },
                  { key: 'gallery', label: 'Gallery (/gallery)' },
                  { key: 'podcasts', label: 'Podcasts & Media (/media)' },
                  { key: 'contact', label: 'Get in Touch (/contact)' }
                ]
              },
              {
                groupTitle: 'Action & Mobile Drawer Buttons',
                fields: [
                  { key: 'donate', label: 'Header Donate Button' },
                  { key: 'donateMobile', label: 'Mobile Drawer Donate Button' },
                  { key: 'home', label: 'Mobile Drawer Home Link' },
                  { key: 'contactDirections', label: 'Mobile Contact & Directions' },
                  { key: 'getSupport', label: 'Wide-Screen Get Support CTA' },
                  { key: 'quickExit', label: 'Quick Exit Label' },
                  { key: 'search', label: 'Search Button Label' }
                ]
              }
            ].map((group) => (
              <div key={group.groupTitle} className="space-y-2.5">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-[#5A1E65]">
                  {group.groupTitle}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {group.fields.map((field) => {
                    const currentVal = cmsData.settings?.navLabels?.[field.key] ?? DEFAULT_NAV_LABELS[field.key];
                    const isCustomized =
                      typeof cmsData.settings?.navLabels?.[field.key] === 'string' &&
                      cmsData.settings.navLabels[field.key].trim() !== '' &&
                      cmsData.settings.navLabels[field.key].trim().toLowerCase() !== DEFAULT_NAV_LABELS[field.key].toLowerCase();
                    return (
                      <div
                        key={field.key}
                        className={`p-3 rounded-2xl border transition-colors ${
                          isCustomized ? 'bg-purple-50/70 border-purple-300' : 'bg-slate-50/80 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <label className="text-[11px] font-bold text-slate-700 truncate">
                            {field.label}
                          </label>
                          {isCustomized && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-purple-200 text-[#5A1E65] shrink-0">
                              Custom
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={currentVal}
                          placeholder={DEFAULT_NAV_LABELS[field.key]}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCmsData((prev) => ({
                              ...prev,
                              settings: {
                                ...(prev.settings || {}),
                                navLabels: {
                                  ...(prev.settings?.navLabels || {}),
                                  [field.key]: val
                                }
                              }
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:border-[#5A1E65]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Universal All-Pages Section Copy Editor */}
          <div className="p-6 rounded-3xl bg-white border-2 border-purple-200 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-950">
                  All Pages &amp; Section Copy Editor (Pre-Populated Live Text)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every field below is pre-filled with your current live website text. Edit any page and click <strong>Publish Page Copy</strong> to update it immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => saveSettingsSection('pageCopy', { successMessage: 'All page headers & copy published live!' })}
                className={`px-5 py-2.5 rounded-xl text-white text-xs font-black inline-flex items-center gap-2 shadow-md cursor-pointer shrink-0 transition-all ${
                  savedSettingsSection === 'pageCopy'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#5A1E65] hover:bg-purple-900'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{savedSettingsSection === 'pageCopy' ? 'Saved!' : 'Publish Page Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  key: 'events',
                  label: 'Events Page (/events)',
                  eyebrow: 'OFFICIAL CALENDAR & CULTURAL LIFE',
                  headline: 'Cultural Calendar & Upcoming Events.',
                  description: 'From weekly youth circles and free testing clinics to seaside Pride and annual galas, explore upcoming events across Ventura County.'
                },
                {
                  key: 'news',
                  label: 'News & Blog Page (/news)',
                  eyebrow: 'EDITORIAL & ADVOCACY DISPATCHES',
                  headline: 'Stories, Updates & Advocacy.',
                  description: 'Dispatches from the front lines of LGBTQ+ wellness, youth empowerment, and community celebration across Ventura County.'
                },
                {
                  key: 'directory',
                  label: 'Business Directory (/directory)',
                  eyebrow: 'VENTURA COUNTY AFFIRMING NETWORK',
                  headline: 'LGBTQ+ and Ally Business Directory',
                  description: 'Discover verified welcoming spaces, healthcare providers, and local services across all 10 Ventura County cities.'
                },
                {
                  key: 'programs',
                  label: 'Programs Page (/programs)',
                  eyebrow: 'DCVC PROGRAMS & AFFIRMING PEER CIRCLES',
                  headline: 'Programs',
                  description: '"We believe in the freedom to be your authentic self, both at home & in the community." Explore all DCVC programs, health services, and affirming peer support groups meeting regularly at our Community Resource Center.'
                },
                {
                  key: 'resources',
                  label: 'Resources Page (/resources)',
                  eyebrow: 'VERIFIED DIRECTORY & COMMUNITY CARE',
                  headline: 'Care & Crisis Resource Directory.',
                  description: 'A vetted network of affirming mental health clinicians, healthcare navigators, legal clinics, and basic needs programs serving Ventura County.'
                },
                {
                  key: 'about',
                  label: 'About Us Page (/about)',
                  eyebrow: 'ESTABLISHED 2014 · 501(C)(3) NONPROFIT',
                  headline: 'Advocacy, safety & celebration since 2014.',
                  description: '"We believe that all people deserve a diverse, inclusive, accepting, and welcoming safe space. In lifting each other up even when it\'s hard, we build allies, opportunities, and resources to live our best lives."'
                },
                {
                  key: 'getInvolved',
                  label: 'Get Involved Page (/get-involved)',
                  eyebrow: 'PARTICIPATION & SUSTAINABILITY',
                  headline: 'Get Involved & Support Our Mission.',
                  description: '"We do what we do, because of you." Join our passionate network of sponsors, donors, and grassroots volunteers building safety, care, and visibility across Ventura County.'
                },
                {
                  key: 'contact',
                  label: 'Contact Page (/contact)',
                  eyebrow: 'LOCATION & CONTACT',
                  headline: 'Get in Touch & Visit Our Center.',
                  description: 'Whether you have questions about our youth peer groups, want to book an HIV/STI screening, or wish to connect with our team, we are here for you.'
                },
                {
                  key: 'donate',
                  label: 'Donate Page (/donate)',
                  eyebrow: 'TAX-DEDUCTIBLE 501(C)(3) SUPPORT · 0% PLATFORM FEES',
                  headline: 'Powering Center & Lifesaving Care.',
                  description: 'Every contribution directly sustains free rapid HIV/STI testing, youth peer sanctuaries, and LGBTQ+ community mutual aid across Ventura County.'
                }
              ].map((pg) => {
                const currentCopy = cmsData.settings?.pageCopy?.[pg.key] || {};
                const updatePageField = (field, val) => {
                  setCmsData({
                    ...cmsData,
                    settings: {
                      ...cmsData.settings,
                      pageCopy: {
                        ...(cmsData.settings?.pageCopy || {}),
                        [pg.key]: {
                          ...currentCopy,
                          [field]: val
                        }
                      }
                    }
                  });
                };
                const resetPageCopy = () => {
                  const nextPageCopy = { ...(cmsData.settings?.pageCopy || {}) };
                  delete nextPageCopy[pg.key];
                  setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, pageCopy: nextPageCopy }
                  });
                };
                return (
                  <div key={pg.key} className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-2.5 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#5A1E65]">{pg.label}</span>
                        {cmsData.settings?.pageCopy?.[pg.key] && (
                          <button
                            type="button"
                            onClick={resetPageCopy}
                            className="text-[10px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Eyebrow Pill</label>
                        <input
                          type="text"
                          value={currentCopy.eyebrow !== undefined ? currentCopy.eyebrow : pg.eyebrow}
                          onChange={(e) => updatePageField('eyebrow', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-[11px] bg-white text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Main Headline</label>
                        <input
                          type="text"
                          value={currentCopy.headline !== undefined ? currentCopy.headline : pg.headline}
                          onChange={(e) => updatePageField('headline', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white text-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Intro Paragraph</label>
                        <textarea
                          rows={3}
                          value={currentCopy.description !== undefined ? currentCopy.description : pg.description}
                          onChange={(e) => updatePageField('description', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-[11px] bg-white text-slate-800 leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* About Page Mission, Vision & DEI Visual Cards Editor */}
          {(() => {
            const aboutSec = cmsData.settings?.aboutSection || {};
            const mission = {
              ...DEFAULT_ABOUT_SECTION.mission,
              ...(aboutSec.mission || {}),
              pills: Array.isArray(aboutSec.mission?.pills) ? aboutSec.mission.pills : DEFAULT_ABOUT_SECTION.mission.pills
            };
            const vision = {
              ...DEFAULT_ABOUT_SECTION.vision,
              ...(aboutSec.vision || {}),
              pills: Array.isArray(aboutSec.vision?.pills) ? aboutSec.vision.pills : DEFAULT_ABOUT_SECTION.vision.pills
            };
            const dei = {
              ...DEFAULT_ABOUT_SECTION.dei,
              ...(aboutSec.dei || {}),
              pillars: Array.isArray(aboutSec.dei?.pillars) ? aboutSec.dei.pillars : DEFAULT_ABOUT_SECTION.dei.pillars
            };
            const updateAboutGroup = (groupKey, patch) => {
              setCmsData((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  aboutSection: {
                    ...(prev.settings?.aboutSection || {}),
                    [groupKey]: {
                      ...(DEFAULT_ABOUT_SECTION[groupKey] || {}),
                      ...(prev.settings?.aboutSection?.[groupKey] || {}),
                      ...patch
                    }
                  }
                }
              }));
            };
            return (
              <div className="p-6 rounded-3xl bg-white border-2 border-purple-200 shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-950">
                      About Page: Mission, Vision &amp; DEI Visual Cards
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Edit every photo, eyebrow badge, heading, pill, DEI pillar card, and quote on the About page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveSettingsSection('aboutSection', { successMessage: 'About page Mission, Vision & DEI cards published live!' })}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all ${
                      savedSettingsSection === 'aboutSection'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#5A1E65] hover:bg-purple-900 text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{savedSettingsSection === 'aboutSection' ? 'Saved!' : 'Publish About Cards'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Mission Card Editor */}
                  <div className="p-4 rounded-2xl bg-purple-50/40 border border-purple-200 space-y-3">
                    <span className="text-xs font-black uppercase tracking-wider text-[#5A1E65]">1. Mission Photo Card</span>
                    <ImagePicker
                      label="Mission Banner Photo"
                      value={mission.image || ''}
                      onChange={(url) => updateAboutGroup('mission', { image: url })}
                      category="about"
                      aspectRatio="16:9"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={mission.eyebrow || ''}
                        onChange={(e) => updateAboutGroup('mission', { eyebrow: e.target.value })}
                        placeholder="Eyebrow (e.g. OUR MISSION)"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="text"
                        value={mission.tag || ''}
                        onChange={(e) => updateAboutGroup('mission', { tag: e.target.value })}
                        placeholder="Corner Tag (e.g. Ventura County)"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={mission.headline || ''}
                      onChange={(e) => updateAboutGroup('mission', { headline: e.target.value })}
                      placeholder="Mission Headline"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                    />
                    <textarea
                      rows={2}
                      value={mission.body || ''}
                      onChange={(e) => updateAboutGroup('mission', { body: e.target.value })}
                      placeholder="Mission body copy"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={(mission.pills || []).join(', ')}
                      onChange={(e) => updateAboutGroup('mission', { pills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                      placeholder="Highlight Pills (comma-separated)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>

                  {/* Vision Card Editor */}
                  <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200 space-y-3">
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-800">2. Vision Photo Card</span>
                    <ImagePicker
                      label="Vision Banner Photo"
                      value={vision.image || ''}
                      onChange={(url) => updateAboutGroup('vision', { image: url })}
                      category="about"
                      aspectRatio="16:9"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={vision.eyebrow || ''}
                        onChange={(e) => updateAboutGroup('vision', { eyebrow: e.target.value })}
                        placeholder="Eyebrow (e.g. OUR VISION)"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <input
                        type="text"
                        value={vision.tag || ''}
                        onChange={(e) => updateAboutGroup('vision', { tag: e.target.value })}
                        placeholder="Corner Tag (e.g. Equity & Dignity)"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={vision.headline || ''}
                      onChange={(e) => updateAboutGroup('vision', { headline: e.target.value })}
                      placeholder="Vision Headline"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                    />
                    <textarea
                      rows={2}
                      value={vision.body || ''}
                      onChange={(e) => updateAboutGroup('vision', { body: e.target.value })}
                      placeholder="Vision body copy"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={(vision.pills || []).join(', ')}
                      onChange={(e) => updateAboutGroup('vision', { pills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
                      placeholder="Highlight Pills (comma-separated)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  </div>
                </div>

                {/* DEI Card & 3 Pillars Editor */}
                <div className="p-4 rounded-2xl bg-amber-50/40 border border-amber-200 space-y-3">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-900">3. Diversity, Equity &amp; Inclusion (DEI) Visual Card</span>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <ImagePicker
                      label="DEI Banner Photo"
                      value={dei.image || ''}
                      onChange={(url) => updateAboutGroup('dei', { image: url })}
                      category="about"
                      aspectRatio="16:9"
                    />
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={dei.eyebrow || ''}
                          onChange={(e) => updateAboutGroup('dei', { eyebrow: e.target.value })}
                          placeholder="DEI Eyebrow"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="text"
                          value={dei.tag || ''}
                          onChange={(e) => updateAboutGroup('dei', { tag: e.target.value })}
                          placeholder="DEI Tag (e.g. Core Values)"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={dei.headline || ''}
                        onChange={(e) => updateAboutGroup('dei', { headline: e.target.value })}
                        placeholder="DEI Headline"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                      />
                      <textarea
                        rows={2}
                        value={dei.quote || ''}
                        onChange={(e) => updateAboutGroup('dei', { quote: e.target.value })}
                        placeholder="Core DEI Quote"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(dei.pillars || []).map((pillar, pIdx) => (
                      <div key={pIdx} className="p-3 rounded-xl bg-white border border-amber-200/80 space-y-2">
                        <input
                          type="text"
                          value={pillar.eyebrow || ''}
                          onChange={(e) => {
                            const next = [...(dei.pillars || [])];
                            next[pIdx] = { ...next[pIdx], eyebrow: e.target.value };
                            updateAboutGroup('dei', { pillars: next });
                          }}
                          placeholder="Eyebrow (e.g. 01 · Culture)"
                          className="w-full px-2 py-1 rounded border border-slate-200 text-[11px] font-bold"
                        />
                        <input
                          type="text"
                          value={pillar.title || ''}
                          onChange={(e) => {
                            const next = [...(dei.pillars || [])];
                            next[pIdx] = { ...next[pIdx], title: e.target.value };
                            updateAboutGroup('dei', { pillars: next });
                          }}
                          placeholder="Card Heading"
                          className="w-full px-2 py-1 rounded border border-slate-200 text-xs font-bold"
                        />
                        <textarea
                          rows={2}
                          value={pillar.desc || ''}
                          onChange={(e) => {
                            const next = [...(dei.pillars || [])];
                            next[pIdx] = { ...next[pIdx], desc: e.target.value };
                            updateAboutGroup('dei', { pillars: next });
                          }}
                          placeholder="Card Description"
                          className="w-full px-2 py-1 rounded border border-slate-200 text-[11px]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-950">
                Organization Information & Operating Hours
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Official contact coordinates, address, and physical clinic operating schedule.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Legal Organization Name
                </label>
                <input
                  type="text"
                  required
                  value={cmsData.settings?.name || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, name: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Hero Headline Tagline
                </label>
                <input
                  type="text"
                  required
                  value={cmsData.settings?.tagline || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, tagline: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Helpline Phone Number
                </label>
                <input
                  type="text"
                  required
                  value={cmsData.settings?.phone || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, phone: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
                <label className="flex items-center gap-2 mt-2 cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(cmsData.settings?.voicemailOnly)}
                    onChange={(e) => setCmsData({
                      ...cmsData,
                      settings: { ...cmsData.settings, voicemailOnly: e.target.checked }
                    })}
                    className="rounded text-[#5A1E65] focus:ring-purple-400"
                  />
                  <span>Toggle voicemails only (hide phone number across site and display "Send Voicemail" button)</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Primary Contact Email
                </label>
                <input
                  type="email"
                  required
                  value={cmsData.settings?.email || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, email: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Physical Center Address
                </label>
                <input
                  type="text"
                  required
                  value={cmsData.settings?.address || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, address: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div className="md:col-span-2 p-5 rounded-2xl bg-purple-50/40 border border-purple-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#5A1E65]" />
                    <label className="block text-xs font-black uppercase text-slate-800 tracking-wider">
                      Community Resource Center (CRC) Operating Hours
                    </label>
                  </div>
                  {isAuthorizedAdmin ? (
                    <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300 w-fit">
                      Admin Access Granted
                    </span>
                  ) : (
                    <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 flex items-center gap-1 w-fit">
                      <ShieldAlert className="w-3 h-3 text-amber-600" />
                      Admin Role Required ({currentUser?.role || 'read_only'})
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-600 font-medium">
                  Public operating hours for the physical center at 2471 Portola Road. Syncs live across the public footer, contact page, and program guides. Supports standard weekday drop-in schedules and explicit closed days.
                </p>

                <input
                  type="text"
                  required
                  disabled={!isAuthorizedAdmin}
                  value={cmsData.settings?.hours || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCmsData({
                      ...cmsData,
                      settings: { ...cmsData.settings, hours: val }
                    });
                    if (val.trim().length >= 4) setHoursValidationError('');
                  }}
                  placeholder="e.g. Monday – Friday, 1:00 PM – 5:00 PM (Weekends Closed)"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-all ${
                    !isAuthorizedAdmin
                      ? 'bg-slate-100 border-slate-300 text-slate-500 cursor-not-allowed'
                      : 'bg-white border-slate-300 focus:ring-2 focus:ring-[#5A1E65]'
                  } ${hoursValidationError ? 'border-rose-400 ring-1 ring-rose-300' : ''}`}
                />

                {hoursValidationError && (
                  <p className="text-[11px] text-rose-600 font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{hoursValidationError}</span>
                  </p>
                )}

                {/* Quick Presets & Closed Days Controls */}
                {isAuthorizedAdmin && (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Quick Presets:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCmsData({
                          ...cmsData,
                          settings: { ...cmsData.settings, hours: 'Monday – Friday, 1:00 PM – 5:00 PM (Weekends Closed)' }
                        });
                        setHoursValidationError('');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                    >
                      Standard (1–5 PM Weekdays)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCmsData({
                          ...cmsData,
                          settings: { ...cmsData.settings, hours: 'Monday – Friday, 10:00 AM – 6:00 PM (Weekends Closed)' }
                        });
                        setHoursValidationError('');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                    >
                      Expanded (10 AM–6 PM Weekdays)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCmsData({
                          ...cmsData,
                          settings: { ...cmsData.settings, hours: 'Closed Today for Staff Development & Facility Maintenance' }
                        });
                        setHoursValidationError('');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 cursor-pointer shadow-2xs"
                    >
                      Mark Closed Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCmsData({
                          ...cmsData,
                          settings: { ...cmsData.settings, hours: '1:00 PM – 5:00 PM Weekdays (Please call for drop-in hours)' }
                        });
                        setHoursValidationError('');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-purple-300 bg-purple-50 hover:bg-purple-100 text-[#5A1E65] cursor-pointer shadow-2xs ml-auto"
                    >
                      Reset to Initial Default
                    </button>
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Mission Statement
                </label>
                <textarea
                  rows={2}
                  value={cmsData.settings?.mission || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, mission: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => saveSettingsSection('orgInfo', { validateHours: true, successMessage: 'Organization Info & Operating Hours saved!' })}
                className={`px-5 py-2.5 rounded-xl text-white text-xs font-black inline-flex items-center gap-2 shadow-sm cursor-pointer transition-all ${
                  savedSettingsSection === 'orgInfo'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#5A1E65] hover:bg-[#43144A]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{savedSettingsSection === 'orgInfo' ? 'Saved!' : 'Save Organization & Hours'}</span>
              </button>
            </div>
          </div>

          {/* Google Voice & Voicemail Email Forwarding */}
          <div className="p-6 rounded-3xl bg-white border-2 border-purple-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-100 text-[#5A1E65] text-[10px] font-black uppercase tracking-wider mb-1">
                  <Mic className="w-3 h-3" />
                  <span>Google Voice · Resend Audio Attachment</span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  Google Voice Number &amp; Voicemail Forwarding
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure your editable Google Voice phone number (powers the one-tap <strong>Call &amp; Leave Voicemail</strong> button inside the voice message modal) and the Gmail/Google Workspace email that receives each web voicemail recording as a direct audio attachment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => saveSettingsSection('voicemailGoogleVoice', { successMessage: 'Google Voice number & voicemail forwarding settings saved live!' })}
                className={`px-5 py-2.5 rounded-xl text-white text-xs font-black inline-flex items-center gap-2 shadow-sm cursor-pointer shrink-0 transition-all ${
                  savedSettingsSection === 'voicemailGoogleVoice'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#5A1E65] hover:bg-[#43144A]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{savedSettingsSection === 'voicemailGoogleVoice' ? 'Saved Live!' : 'Save Voicemail Settings'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Google Voice Phone Number (One-Tap Call Button)
                </label>
                <input
                  type="tel"
                  value={cmsData.settings?.googleVoicePhone || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, googleVoicePhone: e.target.value }
                  })}
                  placeholder={cmsData.settings?.phone || orgInfo.phone || '(805) 644-5428'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Shown on the <strong>Call &amp; Leave Voicemail</strong> button inside the voice message modal. Leave blank to fall back to your primary hotline phone number.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Voicemail Notification Email(s) (Google Voice Gmail / Staff)
                </label>
                <input
                  type="text"
                  value={cmsData.settings?.voicemailNotificationEmail || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, voicemailNotificationEmail: e.target.value }
                  })}
                  placeholder="info@diversitycollective.org, your-googlevoice@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Enter one or more comma-separated email addresses (e.g., the Gmail/Workspace inbox linked to Google Voice). Defaults to <code>info@diversitycollective.org</code> if blank.
                </p>
              </div>

              <div className="md:col-span-2">
                <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-purple-50/60 border border-purple-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cmsData.settings?.voicemailAttachAudio !== false}
                    onChange={(e) => setCmsData({
                      ...cmsData,
                      settings: { ...cmsData.settings, voicemailAttachAudio: e.target.checked }
                    })}
                    className="mt-0.5 w-4 h-4 accent-[#5A1E65] rounded cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-extrabold text-slate-900 block">
                      Attach Recorded Audio File Directly to Voicemail Notification Emails
                    </span>
                    <span className="text-[11px] text-slate-600 block mt-0.5">
                      Includes the visitor&apos;s voice recording (`.webm`/`.mp4`/`.ogg`) as an email attachment so staff can play it directly from Gmail or their phone without signing into Admin first.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Footer & Social Media Links */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
                <span>Footer &amp; Social Media Links</span>
                <span className="text-[10px] bg-purple-100 text-[#5A1E65] px-2 py-0.5 rounded-full font-bold">
                  Site Footer
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Edit social profile URLs (Instagram, Facebook, YouTube, LinkedIn) and nonprofit registration numbers displayed in the website footer.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Instagram URL
                </label>
                <input
                  type="url"
                  value={cmsData.settings?.instagram ?? orgInfo.socials?.instagram ?? ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, instagram: e.target.value }
                  })}
                  placeholder="https://www.instagram.com/diversitycollectivevc"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Facebook URL
                </label>
                <input
                  type="url"
                  value={cmsData.settings?.facebook ?? orgInfo.socials?.facebook ?? ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, facebook: e.target.value }
                  })}
                  placeholder="https://www.facebook.com/diversitycollectivevc"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  YouTube URL
                </label>
                <input
                  type="url"
                  value={cmsData.settings?.youtube ?? orgInfo.socials?.youtube ?? ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, youtube: e.target.value }
                  })}
                  placeholder="https://www.youtube.com/@diversitycollectiveventuracounty"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  LinkedIn URL (Optional)
                </label>
                <input
                  type="url"
                  value={cmsData.settings?.linkedin ?? orgInfo.socials?.linkedin ?? ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, linkedin: e.target.value }
                  })}
                  placeholder="https://www.linkedin.com/company/diversity-collective-ventura-county"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Federal EIN (Footer Disclosure)
                </label>
                <input
                  type="text"
                  value={cmsData.settings?.ein ?? orgInfo.ein ?? ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, ein: e.target.value }
                  })}
                  placeholder="46-4356817"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  CA Corp Number (Footer Disclosure)
                </label>
                <input
                  type="text"
                  value={cmsData.settings?.caCorpNumber ?? orgInfo.caCorpNumber ?? ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, caCorpNumber: e.target.value }
                  })}
                  placeholder="C3633981"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => saveSettingsSection('footerSocials', { successMessage: 'Footer & Social Media Links saved!' })}
                className={`px-5 py-2.5 rounded-xl text-white text-xs font-black inline-flex items-center gap-2 shadow-sm cursor-pointer transition-all ${
                  savedSettingsSection === 'footerSocials'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#5A1E65] hover:bg-[#43144A]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{savedSettingsSection === 'footerSocials' ? 'Saved!' : 'Save Footer & Social Links'}</span>
              </button>
            </div>
          </div>

          {/* Banner Alert Ticker Settings */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
                  <span>Emergency Crisis Hotline & Announcement Ticker</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                    Universal Header
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Displayed at the very top of all pages above navigation.
                </p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={cmsData.settings?.bannerAlertActive !== false}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, bannerAlertActive: e.target.checked }
                  })}
                  className="w-4 h-4 accent-[#5A1E65] rounded"
                />
                <span className="text-xs font-bold text-slate-700">Display Top Banner</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Top Announcement Ticker Text
                </label>
                <input
                  type="text"
                  value={cmsData.settings?.bannerAlertText || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, bannerAlertText: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  24/7 Crisis Hotline Notice (e.g. 988 lifeline)
                </label>
                <input
                  type="text"
                  value={cmsData.settings?.emergencyCrisisNotice || ''}
                  onChange={(e) => setCmsData({
                    ...cmsData,
                    settings: { ...cmsData.settings, emergencyCrisisNotice: e.target.value }
                  })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => saveSettingsSection('bannerAlert', { successMessage: 'Emergency Hotline & Announcement Ticker saved!' })}
                className={`px-5 py-2.5 rounded-xl text-white text-xs font-black inline-flex items-center gap-2 shadow-sm cursor-pointer transition-all ${
                  savedSettingsSection === 'bannerAlert'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#5A1E65] hover:bg-[#43144A]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{savedSettingsSection === 'bannerAlert' ? 'Saved!' : 'Save Banner & Hotline'}</span>
              </button>
            </div>
          </div>

          {/* Zeffy Integration & Donation Portal Settings */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
                <span>Zeffy Zero-Fee Donation Form &amp; Integration Settings</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  Zero Platform Fees
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure the official Zeffy form URL or campaign slug for 100% tax-deductible donations.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Zeffy Donation Form URL or Campaign Slug
                </label>
                <input
                  type="text"
                  placeholder="e.g. https://www.zeffy.com/donation-form/diversity-collective-general-fund or your campaign slug"
                  value={cmsData.settings?.zeffyDonationUrl || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCmsData({
                      ...cmsData,
                      settings: {
                        ...cmsData.settings,
                        zeffyDonationUrl: val,
                        zeffyGeneralUrl: val
                      }
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#5A1E65] outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Copy and paste the donation link from your Zeffy dashboard. The website automatically formats it for seamless, secure in-page checkout.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => saveSettingsSection('zeffy', { successMessage: 'Zeffy Donation settings saved!' })}
                className={`px-5 py-2.5 rounded-xl text-white text-xs font-black inline-flex items-center gap-2 shadow-sm cursor-pointer transition-all ${
                  savedSettingsSection === 'zeffy'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#5A1E65] hover:bg-[#43144A]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{savedSettingsSection === 'zeffy' ? 'Saved!' : 'Save Zeffy Settings'}</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveSettingsForm}
              className={`px-6 py-3 rounded-xl text-white font-extrabold text-xs shadow-md transition-all cursor-pointer inline-flex items-center gap-2 ${
                savedSettingsSection === 'all'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#5A1E65] hover:bg-[#43144A]'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{savedSettingsSection === 'all' ? 'Saved!' : 'Save All Site Settings'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ======================================================================
          SUB-TAB: CARD GRADIENTS & CATEGORY THEMES STUDIO
          ====================================================================== */}
      {activeSubTab === 'cardThemes' && (
        <CardGradientStudio />
      )}

      {/* ======================================================================
          CREATE / EDIT CONTENT MODAL
          ====================================================================== */}
      {modalType && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
        >
          <div className="max-w-2xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-purple-200 flex flex-col max-h-[90vh] my-auto">

            <div className="p-5 bg-gradient-to-r from-purple-950 via-[#5A1E65] to-indigo-950 text-white flex items-center justify-between shrink-0">
              <h3 className="font-display text-lg font-bold">
                {editingItem
                  ? `Edit ${modalType === 'community' ? 'Community Group' : modalType === 'podcast' ? 'Podcast Episode' : modalType === 'specialEngagement' ? 'Special Engagement' : modalType}`
                  : `Create New ${modalType === 'community' ? 'Community Group' : modalType === 'podcast' ? 'Podcast Episode' : modalType === 'specialEngagement' ? 'Special Engagement' : modalType}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-6 overflow-y-auto space-y-4 flex-1 overscroll-contain">

              {/* Special Engagement (Amplify Arts) Form Fields */}
              {modalType === 'specialEngagement' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Card Title <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        required
                        value={formData.title || ''}
                        onChange={(e) => {
                          const title = e.target.value;
                          const autoSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                          setFormData({ ...formData, title, slug: formData.slug || autoSlug });
                        }}
                        placeholder="e.g. Amplify Arts (Amplify After Hours)"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Host / Partner Badge</label>
                      <input
                        type="text"
                        value={formData.host || ''}
                        onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                        placeholder="e.g. Hosted Partner Collective at DCVC"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Schedule</label>
                      <input
                        type="text"
                        value={formData.schedule || ''}
                        onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                        placeholder="e.g. Scheduled Weekly Youth Creative Sessions"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Audience</label>
                      <input
                        type="text"
                        value={formData.audience || ''}
                        onChange={(e) => setFormData({ ...formData, audience: e.target.value })}
                        placeholder="e.g. Middle & High School Youth"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Location</label>
                      <input
                        type="text"
                        value={formData.location || ''}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="e.g. DCVC Community Resource Center"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                      <input
                        type="text"
                        value={formData.category || ''}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="e.g. Special Engagement · Hosted Youth Arts"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <ImagePicker
                      value={formData.image || (Array.isArray(formData.images) && formData.images[0]) || ''}
                      onChange={(url) => setFormData((prev) => ({ ...prev, image: url, images: url ? [url] : [] }))}
                      aspectRatio="aspect-[16/10]"
                      label="Special Engagement Card Picture"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Describe the hosted collective or special engagement..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Button Label</label>
                      <input
                        type="text"
                        value={formData.ctaText || ''}
                        onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                        placeholder="e.g. Learn More"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Button Link</label>
                      <input
                        type="text"
                        value={formData.link || ''}
                        onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                        placeholder="e.g. /special-engagements/amplify-arts"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={formData.showOnHomepage !== false}
                        onChange={(e) => setFormData((prev) => ({ ...prev, showOnHomepage: e.target.checked }))}
                        className="accent-[#5A1E65] w-4 h-4"
                      />
                      <span>Show on Homepage</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.hideImage)}
                        onChange={(e) => setFormData((prev) => ({
                          ...prev,
                          hideImage: e.target.checked,
                          ...(e.target.checked ? { image: '', images: [] } : {})
                        }))}
                        className="accent-rose-600 w-4 h-4"
                      />
                      <span>No photo on card (hide image)</span>
                    </label>
                  </div>
                </>
              )}

              {/* Community Group Form Fields */}
              {modalType === 'community' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Group / Circle Name <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        required
                        value={formData.name || ''}
                        onChange={(e) => {
                          const name = e.target.value;
                          const autoSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                          setFormData({
                            ...formData,
                            name,
                            slug: formData.slug || autoSlug
                          });
                        }}
                        placeholder="e.g. Silver Collective"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">URL Identifier (Slug)</label>
                      <input
                        type="text"
                        value={formData.slug || ''}
                        onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                        placeholder="e.g. silver-collective"
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono text-slate-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                      <select
                        value={formData.category || 'Adult Peer Support'}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                      >
                        <option value="Youth Peer Support">Youth Peer Support</option>
                        <option value="Adult Peer Support">Adult Peer Support</option>
                        <option value="Trans & Non-Binary Support">Trans & Non-Binary Support</option>
                        <option value="Seniors / 55+">Seniors / 55+</option>
                        <option value="Professional & Personal Growth">Professional & Personal Growth</option>
                        <option value="Family & Ally Support">Family & Ally Support</option>
                        <option value="Recovery & Wellness">Recovery & Wellness</option>
                        <option value="Affirming Community Group">Affirming Community Group</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Age Range / Target Audience</label>
                      <input
                        type="text"
                        value={formData.ages || ''}
                        onChange={(e) => setFormData({ ...formData, ages: e.target.value })}
                        placeholder="e.g. Ages 18+ or Adults 55+ or Ages 13–23"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Meeting Schedule / Frequency</label>
                      <input
                        type="text"
                        value={formData.frequency || ''}
                        onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                        placeholder="e.g. 2nd Thursday of the Month, 6:00 PM – 7:30 PM"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Meeting Location</label>
                      <input
                        type="text"
                        value={formData.location || ''}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="e.g. DCVC Community Resource Center, Suite 100"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Contact Email</label>
                      <input
                        type="email"
                        value={formData.contact || ''}
                        onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                        placeholder="e.g. info@diversitycollective.org"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Facilitator / Host Info</label>
                      <input
                        type="text"
                        value={formData.facilitator || ''}
                        onChange={(e) => setFormData({ ...formData, facilitator: e.target.value })}
                        placeholder="e.g. Jordan River & DCVC Mentors"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  {/* Info / External Link Button Controls */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.showExternalLink !== false && Boolean(formData.externalLink)}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              showExternalLink: e.target.checked
                            })
                          }
                          className="rounded border-slate-300 text-[#5A1E65] focus:ring-[#5A1E65]"
                        />
                        <span>Show Info / External Link Button</span>
                      </label>

                      {(formData.externalLink || formData.showExternalLink) && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              externalLink: '',
                              externalLinkLabel: 'Info',
                              showExternalLink: false
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                        >
                          Remove Info Button
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Info Button Label</label>
                        <input
                          type="text"
                          value={formData.externalLinkLabel || ''}
                          onChange={(e) => setFormData({ ...formData, externalLinkLabel: e.target.value })}
                          placeholder="e.g. Info"
                          className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Info Button URL (Google Form / External Page)</label>
                        <input
                          type="url"
                          value={formData.externalLink || ''}
                          onChange={(e) => {
                            const nextUrl = e.target.value;
                            setFormData({
                              ...formData,
                              externalLink: nextUrl,
                              showExternalLink: Boolean(nextUrl.trim())
                            });
                          }}
                          placeholder="https://..."
                          className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Picture using ImagePicker with Cropping / Framing Studio */}
                  <div>
                    <ImagePicker
                      value={formData.image || ''}
                      onChange={(url) => setFormData({ ...formData, image: url, images: [url] })}
                      aspectRatio="aspect-[16/10]"
                      label="Community Group Picture (Admins can upload, crop, or choose pictures)"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Brief Description (Card Summary)</label>
                    <textarea
                      rows={2}
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Brief card summary shown on circle listing..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">In-Depth Circle Overview (Details Modal)</label>
                    <textarea
                      rows={3}
                      value={formData.overview || ''}
                      onChange={(e) => setFormData({ ...formData, overview: e.target.value })}
                      placeholder="Comprehensive overview of this peer circle, who it serves, and meeting format..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Safe Space Guidelines & Agreements <span className="font-normal text-slate-500">(One agreement per line)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={formData.guidelines || ''}
                      onChange={(e) => setFormData({ ...formData, guidelines: e.target.value })}
                      placeholder="e.g.&#10;Safe and affirming space for all identities.&#10;Respect confidentiality and personal lived experiences.&#10;Listen actively and speak from personal experience."
                      className="w-full px-3 py-2 border rounded-xl text-xs font-mono"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="cg-active"
                      checked={formData.active !== false}
                      onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                      className="rounded text-purple-600 focus:ring-purple-500"
                    />
                    <label htmlFor="cg-active" className="text-xs font-bold text-slate-700">
                      Active on Live Website (Check to display on /community)
                    </label>
                  </div>
                </>
              )}

              {/* Program Form Fields */}
              {modalType === 'program' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Title</label>
                      <input
                        type="text"
                        required
                        value={formData.title || ''}
                        onChange={(e) => {
                          const title = e.target.value;
                          const autoSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                          setFormData({
                            ...formData,
                            title,
                            slug: (!editingItem || !formData.slug) ? autoSlug : formData.slug
                          });
                        }}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Tagline</label>
                      <input
                        type="text"
                        required
                        value={formData.tagline || ''}
                        onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-1">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        URL Slug <span className="font-normal text-slate-400">(/programs/...)</span>
                      </label>
                      <input
                        type="text"
                        value={formData.slug || ''}
                        onChange={(e) => setFormData({
                          ...formData,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '')
                        })}
                        placeholder="e.g. youth-art-circle"
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Chapter</label>
                      <input
                        type="text"
                        value={formData.chapter || '01'}
                        onChange={(e) => setFormData({ ...formData, chapter: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Accent Hex</label>
                      <input
                        type="text"
                        value={formData.accent || '#5A1E65'}
                        onChange={(e) => setFormData({ ...formData, accent: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  <MultiImagePicker
                    images={formData.images || (formData.heroImage ? [formData.heroImage] : [])}
                    primaryImage={formData.heroImage || ''}
                    onChange={(newImages) => setFormData((prev) => ({ ...prev, images: newImages, heroImage: newImages[0] || '' }))}
                    onPrimaryChange={(url) => setFormData((prev) => ({ ...prev, heroImage: url }))}
                    label="Program Pictures & Slideshow"
                    helpText="Upload or choose multiple photos for this program. They will automatically slide on website cards and detail pages."
                    aspectRatio="aspect-[16/9]"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-purple-50/50 border border-purple-100 rounded-2xl">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">Image Framing & Fit</label>
                      <select
                        value={formData.imageFit || 'cover'}
                        onChange={(e) => setFormData({ ...formData, imageFit: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-[#5A1E65]"
                      >
                        <option value="cover">Fill Card (Cover / Photo)</option>
                        <option value="contain">Fit Whole Image (Contain / No Crop - Best for Logos & Graphics)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">Cropping Protection</label>
                      <p className="text-[11px] text-slate-600 leading-tight pt-1">
                        {formData.imageFit === 'contain' 
                          ? '✓ 100% of circular badges and logos are preserved with zero edge clipping.' 
                          : 'Standard full-bleed cover frame. Use Adjust & Crop above if logos clip.'}
                      </p>
                    </div>
                  </div>

                  <StyleCustomizer
                    fontSize={formData.fontSize || 'base'}
                    fontColor={formData.fontColor || '#5A1E65'}
                    onFontSizeChange={(size) => setFormData({ ...formData, fontSize: size })}
                    onFontColorChange={(color) => setFormData({ ...formData, fontColor: color })}
                    label="Title & Header Typography"
                  />

                  <div className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-800">Audience</label>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-semibold">
                        <Palette className="w-3.5 h-3.5 text-purple-700" />
                        <span>Badge & Text Color:</span>
                        <span 
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded-md border font-bold"
                          style={{ 
                            color: formData.audienceColor || formData.accent || '#7E22CE',
                            backgroundColor: `${formData.audienceColor || formData.accent || '#7E22CE'}15`,
                            borderColor: `${formData.audienceColor || formData.accent || '#7E22CE'}35`
                          }}
                        >
                          {formData.audienceColor || formData.accent || '#7E22CE'}
                        </span>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={formData.audience || ''}
                      onChange={(e) => setFormData({ ...formData, audience: e.target.value })}
                      placeholder="e.g. All LGBTQIA+ individuals, families, youth, seniors, and allies"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white text-slate-900 focus:ring-2 focus:ring-[#5A1E65]"
                    />

                    {/* Color Chooser Option */}
                    <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold text-slate-600 mr-1">Choose Color:</span>
                        {[
                          { name: 'Royal Purple', hex: '#5A1E65' },
                          { name: 'Amethyst Violet', hex: '#7E22CE' },
                          { name: 'Sunset Rose', hex: '#D91B5C' },
                          { name: 'Vibrant Coral', hex: '#E11D48' },
                          { name: 'Golden Amber', hex: '#D97706' },
                          { name: 'Vibrant Emerald', hex: '#059669' },
                          { name: 'Forest Emerald', hex: '#1E5A44' },
                          { name: 'Ocean Sky', hex: '#0284C7' },
                          { name: 'Indigo Pride', hex: '#4338CA' },
                          { name: 'Deep Slate', hex: '#0F172A' }
                        ].map((c) => {
                          const activeColor = (formData.audienceColor || formData.accent || '#7E22CE').toLowerCase();
                          const isSelected = activeColor === c.hex.toLowerCase();
                          return (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => setFormData({ ...formData, audienceColor: c.hex })}
                              title={c.name}
                              className={`w-6 h-6 rounded-full border-2 transition-all cursor-pointer relative ${
                                isSelected ? 'scale-125 border-slate-950 shadow-md ring-2 ring-purple-400' : 'border-white hover:scale-110 shadow-2xs'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        <input
                          type="color"
                          value={formData.audienceColor?.startsWith('#') ? formData.audienceColor : (formData.accent?.startsWith('#') ? formData.accent : '#7E22CE')}
                          onChange={(e) => setFormData({ ...formData, audienceColor: e.target.value })}
                          className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white shadow-2xs"
                          title="Pick custom color"
                        />
                        <input
                          type="text"
                          value={formData.audienceColor || ''}
                          onChange={(e) => setFormData({ ...formData, audienceColor: e.target.value })}
                          placeholder={formData.accent || '#7E22CE'}
                          className="w-20 px-2 py-1 text-[11px] font-mono border border-slate-300 rounded-lg text-center uppercase bg-white text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Live Badge Preview */}
                    <div className="pt-1.5 flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Live Badge Preview:</span>
                      <span
                        className="text-[10px] font-black tracking-wider px-2.5 py-0.5 rounded-full border uppercase shadow-2xs transition-colors"
                        style={{
                          color: formData.audienceColor || formData.accent || '#7E22CE',
                          backgroundColor: `${formData.audienceColor || formData.accent || '#7E22CE'}15`,
                          borderColor: `${formData.audienceColor || formData.accent || '#7E22CE'}35`
                        }}
                      >
                        {formData.audience || 'Audience Preview'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Schedule</label>
                      <input
                        type="text"
                        value={formData.schedule || ''}
                        onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Location</label>
                      <input
                        type="text"
                        value={formData.location || ''}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Summary Description</label>
                    <textarea
                      rows={3}
                      required
                      value={formData.summary || ''}
                      onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Card Button Label</label>
                      <input
                        type="text"
                        value={formData.ctaText || ''}
                        onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                        placeholder="e.g. Explore Program & Times"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Card Button Link (Optional)</label>
                      <input
                        type="text"
                        value={formData.ctaLink || ''}
                        onChange={(e) => setFormData({ ...formData, ctaLink: e.target.value })}
                        placeholder="Default: /programs/<slug>"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-purple-50/50 border border-purple-200/80 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#5A1E65]">
                        Program Page Action Button (&ldquo;Contact Program Lead&rdquo;)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Button Name
                        </label>
                        <input
                          type="text"
                          value={formData.contactButtonLabel ?? ''}
                          onChange={(e) => setFormData({ ...formData, contactButtonLabel: e.target.value })}
                          placeholder="Contact Program Lead"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Button Link (Optional — URL, /page, or mailto:)
                        </label>
                        <input
                          type="text"
                          value={formData.contactButtonUrl ?? ''}
                          onChange={(e) => setFormData({ ...formData, contactButtonUrl: e.target.value })}
                          placeholder={formData.contactEmail ? `Default: mailto:${formData.contactEmail}` : 'https://... or /contact'}
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Program Lead Contact Email
                        </label>
                        <input
                          type="email"
                          value={formData.contactEmail || ''}
                          onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                          placeholder="info@diversitycollective.org"
                          className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                        />
                        <p className="text-[11px] text-slate-500 mt-1">
                          If Button Link is left blank, clicking the button opens email to this address automatically.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={formData.showOnHomepage !== false}
                        onChange={(e) => setFormData((prev) => ({ ...prev, showOnHomepage: e.target.checked }))}
                        className="accent-[#5A1E65] w-4 h-4"
                      />
                      <span>Show on Homepage</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.hideImage)}
                        onChange={(e) => setFormData((prev) => ({
                          ...prev,
                          hideImage: e.target.checked,
                          ...(e.target.checked ? { heroImage: '', image: '', images: [] } : {})
                        }))}
                        className="accent-rose-600 w-4 h-4"
                      />
                      <span>No photo on card (hide image)</span>
                    </label>
                  </div>
                </>
              )}

              {/* Event Form Fields */}
              {modalType === 'event' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Event Title</label>
                      <input
                        type="text"
                        required
                        value={formData.title || ''}
                        onChange={(e) => {
                          const nextTitle = e.target.value;
                          const autoSlug = nextTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                          setFormData((prev) => ({
                            ...prev,
                            title: nextTitle,
                            slug: (!editingItem || !prev.slug) ? autoSlug : prev.slug
                          }));
                        }}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Public URL Slug (/events/{formData.slug || 'slug'})
                      </label>
                      <input
                        type="text"
                        value={formData.slug || ''}
                        onChange={(e) => setFormData({
                          ...formData,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, '')
                        })}
                        placeholder="auto-generated-from-title"
                        className="w-full px-3 py-2 border rounded-xl text-xs font-mono bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Publish Status</label>
                      <select
                        value={formData.status || (formData.published === false ? 'draft' : 'published')}
                        onChange={(e) => setFormData({
                          ...formData,
                          status: e.target.value,
                          published: e.target.value !== 'draft'
                        })}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white"
                      >
                        <option value="published">Published (Live Public Page)</option>
                        <option value="draft">Unpublished (Draft — Admin Only)</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <div className="w-full px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 text-[11px] font-mono text-[#5A1E65] truncate">
                        https://diversitycollective.org/events/{formData.slug || 'event-slug'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Calendar Date Picker (Auto-Syncs Website Calendar)
                      </label>
                      <input
                        type="date"
                        value={formData.isoDate || parseEventDate(formData)?.isoDate || ''}
                        onChange={(e) => {
                          const iso = e.target.value;
                          const parsed = parseEventDate(iso);
                          setFormData({
                            ...formData,
                            isoDate: iso,
                            date: parsed ? parsed.displayDate : formData.date,
                            month: parsed?.monthAbbr,
                            day: parsed?.dayStr,
                            year: parsed?.yearStr
                          });
                        }}
                        className="w-full px-3 py-2 border border-purple-200 bg-purple-50/30 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Display Date Text</label>
                      <input
                        type="text"
                        required
                        value={formData.date || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          const parsed = parseEventDate(val);
                          setFormData({
                            ...formData,
                            date: val,
                            ...(parsed ? { isoDate: parsed.isoDate, month: parsed.monthAbbr, day: parsed.dayStr, year: parsed.yearStr } : {})
                          });
                        }}
                        placeholder="e.g., August 15, 2026"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  {(() => {
                    const previewDate = parseEventDate(formData);
                    return (
                      <div className={`px-3 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-2 ${
                        previewDate
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}>
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {previewDate
                            ? `Calendar Auto-Slot: ${previewDate.monthAbbr} ${previewDate.dayStr}, ${previewDate.yearStr} (${previewDate.isoDate})`
                            : 'Use Calendar Date Picker or enter e.g. "October 18, 2026" to auto-place on /events calendar.'}
                        </span>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Time</label>
                      <input
                        type="text"
                        required
                        value={formData.time || ''}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                      <input
                        type="text"
                        required
                        value={formData.category || ''}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Location</label>
                    <input
                      type="text"
                      required
                      value={formData.location || ''}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      required
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <MultiImagePicker
                    images={formData.images || (formData.image ? [formData.image] : [])}
                    primaryImage={formData.image || ''}
                    onChange={(newImages) => setFormData((prev) => ({ ...prev, images: newImages, image: newImages[0] || '' }))}
                    onPrimaryChange={(url) => setFormData((prev) => ({ ...prev, image: url }))}
                    label="Event Photos & Rotating Flyers"
                    helpText="Upload or choose multiple flyers or event photos. They will automatically slide on event cards and calendar views."
                    aspectRatio={formData.featured ? 'aspect-[16/10]' : 'aspect-[16/9]'}
                  />

                  <StyleCustomizer
                    fontSize={formData.fontSize || 'base'}
                    fontColor={formData.fontColor || '#0F172A'}
                    onFontSizeChange={(size) => setFormData({ ...formData, fontSize: size })}
                    onFontColorChange={(color) => setFormData({ ...formData, fontColor: color })}
                    label="Event Title Typography"
                  />

                  <div className="space-y-3 p-3.5 rounded-2xl bg-purple-50/50 border border-purple-100">
                    <div className="flex items-center gap-4 flex-wrap">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.showOnHomepage !== false}
                          onChange={(e) => setFormData((prev) => ({ ...prev, showOnHomepage: e.target.checked }))}
                          className="accent-[#5A1E65]"
                        />
                        <span className="text-xs font-bold text-emerald-800">Show on Homepage (Upcoming Programs &amp; Events)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.featuredOnHomepage)}
                          onChange={(e) => setFormData((prev) => ({
                            ...prev,
                            featuredOnHomepage: e.target.checked,
                            ...(e.target.checked ? { showOnHomepage: true, highlightBadge: prev.highlightBadge || 'Featured Event' } : {})
                          }))}
                          className="accent-[#5A1E65]"
                        />
                        <span className="text-xs font-black text-[#5A1E65]">📌 Feature First on Homepage (Pin #1 in Homepage Events Section)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.isHighlighted)}
                          onChange={(e) => setFormData((prev) => ({
                            ...prev,
                            isHighlighted: e.target.checked,
                            highlightBadge: prev.highlightBadge || 'Featured Event'
                          }))}
                          className="accent-amber-500"
                        />
                        <span className="text-xs font-black text-amber-900">★ Feature &amp; Highlight This Event (Spotlight Banner)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.featured || false}
                          onChange={(e) => setFormData((prev) => ({ ...prev, featured: e.target.checked }))}
                          className="accent-[#5A1E65]"
                        />
                        <span className="text-xs font-bold text-slate-700">Signature Event (Shows in Signature Spotlight)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.hideImage)}
                          onChange={(e) => setFormData((prev) => ({
                            ...prev,
                            hideImage: e.target.checked,
                            ...(e.target.checked ? { image: '', images: [] } : {})
                          }))}
                          className="accent-rose-600"
                        />
                        <span className="text-xs font-bold text-slate-700">No photo on card</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.isCancelled || false}
                          onChange={(e) => setFormData((prev) => ({ ...prev, isCancelled: e.target.checked }))}
                          className="accent-rose-600"
                        />
                        <span className="text-xs font-bold text-rose-700">Mark Cancelled</span>
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Card Button Label</label>
                      <input
                        type="text"
                        value={formData.ctaText || ''}
                        onChange={(e) => setFormData((prev) => ({ ...prev, ctaText: e.target.value }))}
                        placeholder="e.g. Details & RSVP, Event Details & Info"
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                      />
                    </div>

                    {(formData.isHighlighted || formData.featuredOnHomepage) && (
                      <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
                        <label className="block text-xs font-extrabold text-amber-950">
                          ★ Featured Highlight Tag / Badge Label
                        </label>
                        <input
                          type="text"
                          value={formData.highlightBadge || ''}
                          onChange={(e) => setFormData((prev) => ({ ...prev, highlightBadge: e.target.value }))}
                          placeholder="e.g. Featured Spotlight, Don't Miss, Tickets Open, Special Highlight"
                          className="w-full px-3 py-2 border border-amber-300 rounded-xl text-xs bg-white font-semibold text-slate-900"
                        />
                      </div>
                    )}

                    {/* Event Registration / RSVP Form Attachment */}
                    <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200/90 space-y-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.formEnabled)}
                          onChange={(e) => setFormData((prev) => ({
                            ...prev,
                            formEnabled: e.target.checked,
                            formTitle: prev.formTitle || 'Event Registration & RSVP'
                          }))}
                          className="accent-[#5A1E65]"
                        />
                        <span className="text-xs font-extrabold text-[#5A1E65] flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5" />
                          <span>Attach a Registration / RSVP Form to this Event</span>
                        </span>
                      </label>

                      {formData.formEnabled && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Form Template (Built-In or Universal Form Builder)
                            </label>
                            <select
                              value={formData.formId || ''}
                              onChange={(e) => setFormData((prev) => ({ ...prev, formId: e.target.value }))}
                              className="w-full px-3 py-2 border border-purple-200 rounded-xl text-xs bg-white font-semibold text-slate-900"
                            >
                              <option value="">Built-In Event RSVP Form (Name, Email, Phone, Guests, Notes)</option>
                              {Object.entries(getSiteFeatures()?.formSchemas || DEFAULT_FORM_SCHEMAS).map(([fid, schema]) => (
                                <option key={fid} value={fid}>
                                  Form Builder: {schema?.title || fid}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Form Heading
                            </label>
                            <input
                              type="text"
                              value={formData.formTitle || ''}
                              onChange={(e) => setFormData((prev) => ({ ...prev, formTitle: e.target.value }))}
                              placeholder="e.g. Reserve Your Spot / Event RSVP"
                              className="w-full px-3 py-2 border border-purple-200 rounded-xl text-xs bg-white text-slate-900"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Form Intro / Instructions (Optional)
                            </label>
                            <input
                              type="text"
                              value={formData.formDescription || ''}
                              onChange={(e) => setFormData((prev) => ({ ...prev, formDescription: e.target.value }))}
                              placeholder="e.g. Fill out this quick form to RSVP and receive event reminders."
                              className="w-full px-3 py-2 border border-purple-200 rounded-xl text-xs bg-white text-slate-900"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Custom Event Links & Action Buttons */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5 text-[#5A1E65]" />
                          <span>Event Links &amp; Action Buttons ({Array.isArray(formData.links) ? formData.links.length : 0})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              links: [...(Array.isArray(prev.links) ? prev.links : []), { label: '', url: '' }]
                            }))
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#5A1E65] hover:bg-[#43144A] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Link
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Add links for tickets, flyers, sponsor pages, venue maps, or external registration.
                      </p>
                      {(Array.isArray(formData.links) ? formData.links : []).map((lnk, lIdx) => (
                        <div key={lIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={lnk.label || ''}
                            onChange={(e) => {
                              const next = [...(formData.links || [])];
                              next[lIdx] = { ...next[lIdx], label: e.target.value };
                              setFormData((prev) => ({ ...prev, links: next }));
                            }}
                            placeholder="Button Label (e.g. Buy Tickets)"
                            className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 font-semibold"
                          />
                          <input
                            type="text"
                            value={lnk.url || ''}
                            onChange={(e) => {
                              const next = [...(formData.links || [])];
                              next[lIdx] = { ...next[lIdx], url: e.target.value };
                              setFormData((prev) => ({ ...prev, links: next }));
                            }}
                            placeholder="https://... or /sponsorships"
                            className="sm:col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                links: (prev.links || []).filter((_, idx) => idx !== lIdx)
                              }))
                            }
                            aria-label="Remove link"
                            className="sm:col-span-1 p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {formData.featured && (
                      <div className="pt-2 border-t border-purple-200/70 space-y-2">
                        <label className="block text-xs font-bold text-[#5A1E65]">
                          Signature Card CTA Destination
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={[
                              '',
                              '/events',
                              '/programs',
                              '/programs/diversity-shines',
                              '/programs/rainbow-umbrella',
                              '/sponsorships',
                              '/donate',
                              '/volunteer',
                              '/news'
                            ].includes(formData.signatureLink || '')
                              ? (formData.signatureLink || '')
                              : '__custom__'}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setFormData((prev) => ({ ...prev, signatureLink: prev.signatureLink || '/' }));
                              } else {
                                setFormData((prev) => ({ ...prev, signatureLink: val }));
                              }
                            }}
                            className="w-full px-3 py-2 border border-purple-200 rounded-xl text-xs bg-white font-semibold text-slate-900"
                          >
                            <option value="">Default: Event Detail Page (/events/slug)</option>
                            <option value="/events">Events &amp; Calendar (/events)</option>
                            <option value="/programs">Programs Overview (/programs)</option>
                            <option value="/programs/diversity-shines">Diversity SHINES (/programs/diversity-shines)</option>
                            <option value="/programs/rainbow-umbrella">Rainbow Umbrella (/programs/rainbow-umbrella)</option>
                            <option value="/sponsorships">Sponsorships (/sponsorships)</option>
                            <option value="/donate">Donate (/donate)</option>
                            <option value="/volunteer">Volunteer (/volunteer)</option>
                            <option value="/news">News &amp; Stories (/news)</option>
                            <option value="__custom__">Custom Path or External URL...</option>
                          </select>
                          <input
                            type="text"
                            value={formData.signatureLink || ''}
                            onChange={(e) => setFormData((prev) => ({ ...prev, signatureLink: e.target.value }))}
                            placeholder="/events/slug or https://..."
                            className="w-full px-3 py-2 border border-purple-200 rounded-xl text-xs bg-white font-mono text-slate-900"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Leave blank to link directly to this event&apos;s detail &amp; RSVP page.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* News / Article Form Fields */}
              {modalType === 'news' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Article Headline <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.title || ''}
                        onChange={(e) => {
                          const title = e.target.value;
                          const autoSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                          setFormData(prev => ({
                            ...prev,
                            title,
                            slug: (!editingItem || !prev.slug) ? autoSlug : prev.slug
                          }));
                        }}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        URL Slug (Public Link: /news/slug)
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.slug || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-slate-50 font-mono text-[11px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                      <select
                        value={formData.category || 'Community & Advocacy'}
                        onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                      >
                        <option value="Community & Advocacy">Community & Advocacy</option>
                        <option value="Health & Wellness">Health & Wellness</option>
                        <option value="Youth & Education">Youth & Education</option>
                        <option value="Pride & Culture">Pride & Culture</option>
                        <option value="Programs & Services">Programs & Services</option>
                        <option value="Policy & Civic Action">Policy & Civic Action</option>
                        <option value="General News">General News</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Author</label>
                      <input
                        type="text"
                        required
                        value={formData.author || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, author: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Publication Date</label>
                      <input
                        type="text"
                        value={formData.publishedAt || formData.publishDate || formData.date || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, publishedAt: e.target.value, publishDate: e.target.value, date: e.target.value }))}
                        placeholder="e.g. October 12, 2026"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                      <select
                        value={formData.status || 'published'}
                        onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white font-bold"
                      >
                        <option value="published">Published (Live)</option>
                        <option value="draft">Draft (Admin Only)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Read Time Estimate</label>
                      <input
                        type="text"
                        value={formData.readingTime || formData.readTime || '3 min read'}
                        onChange={(e) => setFormData(prev => ({ ...prev, readingTime: e.target.value, readTime: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Tags (Comma-separated)</label>
                      <input
                        type="text"
                        value={formData.tags || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
                        placeholder="Advocacy, Community, Ventura"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <MultiImagePicker
                    images={formData.images || (formData.image ? [formData.image] : [])}
                    primaryImage={formData.image || ''}
                    onChange={(newImages) => setFormData(prev => ({ ...prev, images: newImages, image: newImages[0] || '' }))}
                    onPrimaryChange={(url) => setFormData(prev => ({ ...prev, image: url }))}
                    label="Article Feature & Cover Photos"
                    helpText="Upload or choose cover & gallery photos. Crop freely without white frames."
                    aspectRatio="aspect-[16/9]"
                  />

                  <StyleCustomizer
                    fontSize={formData.fontSize || 'base'}
                    fontColor={formData.fontColor || '#0F172A'}
                    onFontSizeChange={(size) => setFormData(prev => ({ ...prev, fontSize: size }))}
                    onFontColorChange={(color) => setFormData(prev => ({ ...prev, fontColor: color }))}
                    label="Article Headline Typography"
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Excerpt / Summary</label>
                    <textarea
                      rows={3}
                      required
                      value={formData.excerpt || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                      placeholder="Short synopsis shown on the story card on /news"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                      <span>Article Full Body & Layout (Blogspot Writing Pad)</span>
                      <span className="text-[10px] text-purple-700 font-semibold">Supports Rich Text, Images, Callouts & HTML</span>
                    </label>
                    <NewsWritingPad
                      value={formData.body || formData.content || ''}
                      onChange={(html) => setFormData(prev => ({ ...prev, body: html, content: html }))}
                      onReadTimeCalculated={(time) => setFormData(prev => ({ ...prev, readTime: time, readingTime: time }))}
                    />
                  </div>
                </>
              )}

              {/* Resource Form Fields */}
              {modalType === 'resource' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Resource Name</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                      <select
                        required
                        value={
                          formData.category === '__custom__' || (formData.category && !resourceCategoryOptions.includes(formData.category))
                            ? '__custom__'
                            : (formData.category || resourceCategoryOptions[0])
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__custom__') {
                            setFormData({ ...formData, category: '__custom__', customCategory: formData.customCategory || '' });
                          } else {
                            setFormData({ ...formData, category: val, customCategory: '' });
                          }
                        }}
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                      >
                        {resourceCategoryOptions.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                        <option value="__custom__">+ Create New Category...</option>
                      </select>
                      {(formData.category === '__custom__' || (formData.category && !resourceCategoryOptions.includes(formData.category))) && (
                        <input
                          type="text"
                          required
                          placeholder="Enter new category name..."
                          value={formData.category === '__custom__' ? (formData.customCategory || '') : formData.category}
                          onChange={(e) => setFormData({ ...formData, category: '__custom__', customCategory: e.target.value })}
                          className="w-full px-3 py-2 border rounded-xl text-xs mt-2"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Phone (Optional for Online Portals)</label>
                      <input
                        type="text"
                        placeholder="(805) 644-5428"
                        value={formData.phone || ''}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                      <label className="flex items-center gap-1.5 mt-1.5 cursor-pointer text-[11px] font-semibold text-slate-600">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.voicemailOnly)}
                          onChange={(e) => setFormData({ ...formData, voicemailOnly: e.target.checked })}
                          className="rounded text-[#5A1E65] focus:ring-purple-400"
                        />
                        <span>Toggle voicemails only (show Send Voicemail button)</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Address / Coverage</label>
                    <input
                      type="text"
                      value={formData.address || ''}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Website URL</label>
                    <input
                      type="text"
                      value={formData.website || ''}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      required
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.verified !== false}
                        onChange={(e) => setFormData({ ...formData, verified: e.target.checked })}
                        className="accent-emerald-600"
                      />
                      <span className="text-xs font-bold text-slate-700">Verified Organization</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.urgent || false}
                        onChange={(e) => setFormData({ ...formData, urgent: e.target.checked })}
                        className="accent-rose-600"
                      />
                      <span className="text-xs font-bold text-rose-700">Urgent 24/7 Lifeline</span>
                    </label>
                  </div>
                </>
              )}

              {/* Staff Form Fields */}
              {modalType === 'staff' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Role / Title</label>
                      <input
                        type="text"
                        value={formData.title ?? formData.role ?? ''}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value, role: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                      <select
                        value={formData.category || 'staff'}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      >
                        <option value="staff">Operational Staff</option>
                        <option value="board">Board of Directors</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Pronouns (e.g. they/them, she/her, he/him)</label>
                      <input
                        type="text"
                        placeholder="e.g. she/they, he/him, they/them"
                        value={formData.pronouns || ''}
                        onChange={(e) => setFormData({ ...formData, pronouns: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <ImagePicker
                    value={formData.photo || formData.image || ''}
                    onChange={(url) => setFormData({ ...formData, photo: url, image: url })}
                    label="Staff / Board Member Portrait"
                    aspectRatio="aspect-[4/3]"
                    category="avatar"
                    helpText="Upload a professional headshot or portrait photo."
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Lead Summary / Card Bio</label>
                    <textarea
                      rows={3}
                      value={formData.bio || ''}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      placeholder="Short summary shown on Board & Staff cards and in the profile hero header..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  {/* Detailed Profile Page Fields (Location, Tenure, Committee, Quote, Full Bio, Focus Pillars) */}
                  <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/80 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#5A1E65]">
                        Detailed Profile Page Info (/board/...)
                      </span>
                      <span className="text-[10px] font-semibold text-purple-700">
                        Syncs directly to member profile page
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Location / Home Base</label>
                        <input
                          type="text"
                          value={formData.city || ''}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          placeholder="e.g. Ventura, CA or Oxnard, CA"
                          className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Tenure / Service Badge</label>
                        <input
                          type="text"
                          value={formData.tenure || ''}
                          onChange={(e) => setFormData({ ...formData, tenure: e.target.value })}
                          placeholder="e.g. Board Member since 2021"
                          className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Committee / Focus Group</label>
                        <input
                          type="text"
                          value={formData.committee || ''}
                          onChange={(e) => setFormData({ ...formData, committee: e.target.value })}
                          placeholder="e.g. Executive & Governance Committee"
                          className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Institution / Affiliation</label>
                        <input
                          type="text"
                          value={formData.institution || ''}
                          onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                          placeholder="e.g. 501(c)(3) Public Charity"
                          className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Editorial Pull Quote</label>
                      <textarea
                        rows={2}
                        value={formData.quote || ''}
                        onChange={(e) => setFormData({ ...formData, quote: e.target.value })}
                        placeholder="Personal quote displayed beneath the portrait on the detail page..."
                        className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Full Executive Biography (Separate paragraphs with a blank line)</label>
                      <textarea
                        rows={5}
                        value={formData.extendedBioText || ''}
                        onChange={(e) => setFormData({ ...formData, extendedBioText: e.target.value })}
                        placeholder="Full multi-paragraph biography displayed in the Leadership & Community Impact section..."
                        className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Strategic Focus Pillars (One per line — up to 4 recommended)</label>
                      <textarea
                        rows={4}
                        value={formData.focusAreasText || ''}
                        onChange={(e) => setFormData({ ...formData, focusAreasText: e.target.value })}
                        placeholder={"501(c)(3) Institutional Stewardship\nLGBTQ+ Center Advocacy\nCommunity Partnership Building\nVentura County Equity"}
                        className="w-full px-3 py-2 bg-white border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Gallery Photo Form Fields */}
              {modalType === 'gallery' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Photo Title</label>
                    <input
                      type="text"
                      required
                      value={formData.title || ''}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                      <input
                        type="text"
                        required
                        value={formData.category || 'Festivals & Pride'}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Year</label>
                      <input
                        type="text"
                        required
                        value={formData.year || '2026'}
                        onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <MultiImagePicker
                    images={formData.images || (formData.image ? [formData.image] : [])}
                    primaryImage={formData.image || ''}
                    onChange={(newImages) => setFormData((prev) => ({ ...prev, images: newImages, image: newImages[0] || '' }))}
                    onPrimaryChange={(url) => setFormData((prev) => ({ ...prev, image: url }))}
                    label="3D Carousel Spotlight Pictures"
                    helpText="Upload or choose multiple images for this spotlight. They will automatically slide on cards."
                    aspectRatio="aspect-[16/9]"
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                    <textarea
                      rows={2}
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Inspiring Archival Quote</label>
                    <input
                      type="text"
                      value={formData.quote || ''}
                      onChange={(e) => setFormData({ ...formData, quote: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs italic"
                    />
                  </div>
                </>
              )}

              {/* Memory Lane Milestone Form Fields */}
              {modalType === 'milestone' && (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Year</label>
                      <input
                        type="text"
                        required
                        value={formData.year || '2026'}
                        onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Badge Tag</label>
                      <input
                        type="text"
                        value={formData.badge || 'Center Era'}
                        onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Key Stat</label>
                      <input
                        type="text"
                        value={formData.stat || '10 Cities United'}
                        onChange={(e) => setFormData({ ...formData, stat: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Milestone Title</label>
                    <input
                      type="text"
                      required
                      value={formData.title || ''}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={formData.subtitle || ''}
                      onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <ImagePicker
                    value={formData.image || ''}
                    onChange={(url) => setFormData({ ...formData, image: url })}
                    label="Featured Milestone Picture"
                    aspectRatio="aspect-[16/9]"
                  />

                  <PictureFolderManager
                    photos={formData.pictureFolder || []}
                    onChange={(newFolder) => setFormData({ ...formData, pictureFolder: newFolder })}
                  />

                  <StyleCustomizer
                    fontSize={formData.fontSize || 'base'}
                    fontColor={formData.fontColor || '#5A1E65'}
                    onFontSizeChange={(size) => setFormData({ ...formData, fontSize: size })}
                    onFontColorChange={(color) => setFormData({ ...formData, fontColor: color })}
                    label="Milestone Title Typography"
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Narrative Description</label>
                    <textarea
                      rows={3}
                      required
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

              {/* Sponsor Form Fields */}
              {modalType === 'sponsor' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Organization / Partner Name</label>
                      <input
                        type="text"
                        required
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Short Acronym (e.g. VCBH)</label>
                      <input
                        type="text"
                        value={formData.shortName || ''}
                        onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Partnership Role / Tier</label>
                    <input
                      type="text"
                      required
                      value={formData.role || ''}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Partner Website URL</label>
                    <input
                      type="url"
                      value={formData.url || ''}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <ImagePicker
                    value={formData.logo}
                    onChange={(url) => setFormData({ ...formData, logo: url })}
                    label="Partner Logo Image"
                  />
                </>
              )}

              {/* Training Workshop Form Fields */}
              {modalType === 'training' && (
                <>
                  <ImagePicker
                    label="Workshop Card & Detail Banner Photo"
                    value={formData.image || formData.heroImage || ''}
                    onChange={(url) => setFormData((prev) => ({ ...prev, image: url, heroImage: url }))}
                    category="training"
                    aspectRatio="16:9"
                  />
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Workshop Title <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      required
                      value={formData.title || ''}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. DCVC Affirming Business Accreditation"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Badge Label</label>
                      <input
                        type="text"
                        value={formData.badge || ''}
                        onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                        placeholder="e.g. Official Accreditation"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Duration</label>
                      <input
                        type="text"
                        value={formData.duration || ''}
                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                        placeholder="e.g. 2.5 Hours"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Sector Track</label>
                      <select
                        value={formData.sector || 'business'}
                        onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                        className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                      >
                        <option value="business">Storefront & Small Business</option>
                        <option value="healthcare">Healthcare & Clinical Care</option>
                        <option value="education">Education & Youth</option>
                        <option value="corporate">Corporate, HR & Tech</option>
                        <option value="wellness">Wellness & Salons</option>
                        <option value="general">General Community</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Session Delivery Format</label>
                      <input
                        type="text"
                        value={formData.format || ''}
                        onChange={(e) => setFormData({ ...formData, format: e.target.value })}
                        placeholder="In-Person (On-Site) or Interactive Virtual"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Target Audience</label>
                      <input
                        type="text"
                        value={formData.targetAudience || ''}
                        onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                        placeholder="Storefront Retail, Cafes, Hospitality & Offices"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-purple-50/70 rounded-xl border border-purple-200">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-purple-950">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isBusinessAccreditation)}
                        onChange={(e) => setFormData({ ...formData, isBusinessAccreditation: e.target.checked })}
                        className="w-4 h-4 rounded text-purple-600"
                      />
                      <span>DCVC Approved Storefront Accreditation</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-purple-950">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isFlagship)}
                        onChange={(e) => setFormData({ ...formData, isFlagship: e.target.checked })}
                        className="w-4 h-4 rounded text-purple-600"
                      />
                      <span>Feature as Flagship Course</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Fee Structure</label>
                      <input
                        type="text"
                        value={formData.feeStructure || ''}
                        onChange={(e) => setFormData({ ...formData, feeStructure: e.target.value })}
                        placeholder="e.g. Sliding scale for local small businesses"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Contact Email</label>
                      <input
                        type="email"
                        value={formData.contactEmail || ''}
                        onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                        placeholder="training@diversitycollective.org"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Workshop Summary <span className="text-rose-500">*</span></label>
                    <textarea
                      rows={3}
                      required
                      value={formData.summary || ''}
                      onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                      placeholder="Comprehensive overview of training topics and outcomes..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Learning Objectives (One per line)</label>
                    <textarea
                      rows={3}
                      placeholder="Frontline Welcoming & Affirming Customer Care&#10;California SB 396 Compliance & Protections&#10;All-Gender Restroom Dignity"
                      value={Array.isArray(formData.learningObjectives) ? formData.learningObjectives.join('\n') : (formData.learningObjectives || '')}
                      onChange={(e) => setFormData({
                        ...formData,
                        learningObjectives: e.target.value.split('\n')
                      })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Deliverables & Materials Included (One per line)</label>
                    <textarea
                      rows={3}
                      placeholder="Official Storefront Vinyl Window Cling&#10;Framed Certificate of Excellence&#10;10 Frontline Ally & Pronoun Pins"
                      value={Array.isArray(formData.materials) ? formData.materials.join('\n') : (formData.materials || '')}
                      onChange={(e) => setFormData({
                        ...formData,
                        materials: e.target.value.split('\n')
                      })}
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}

              {/* Podcast & Media Episode Form Fields */}
              {modalType === 'podcast' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Episode Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title || ''}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. A Decade of Resilience"
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Episode #</label>
                      <input
                        type="number"
                        value={formData.episodeNumber || 1}
                        onChange={(e) => setFormData({ ...formData, episodeNumber: parseInt(e.target.value, 10) || 1 })}
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Duration</label>
                      <input
                        type="text"
                        value={formData.duration || ''}
                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                        placeholder="e.g. 35 min"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Category / Topic</label>
                      <input
                        type="text"
                        value={formData.category || ''}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="e.g. Youth Voices"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Host / Speaker</label>
                      <input
                        type="text"
                        value={formData.host || ''}
                        onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                        placeholder="e.g. DCVC Communications Team"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Guest(s)</label>
                      <input
                        type="text"
                        value={formData.guests || ''}
                        onChange={(e) => setFormData({ ...formData, guests: e.target.value })}
                        placeholder="e.g. Founding Members & Community Elders"
                        className="w-full px-3 py-2 border rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  {/* PASTE LINK INPUT */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Podcast / Video Link (YouTube, Spotify, Apple Podcasts, Soundcloud, audio URL) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="url"
                      required
                      value={formData.link || ''}
                      onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                      placeholder="https://www.youtube.com/watch?v=... or https://open.spotify.com/..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Paste the URL where visitors can listen or watch this episode.
                    </p>
                  </div>

                  <ImagePicker
                    value={formData.coverImage || ''}
                    onChange={(url) => setFormData({ ...formData, coverImage: url })}
                    label="Episode Cover Image"
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Summary / Description</label>
                    <textarea
                      rows={3}
                      value={formData.summary || formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, summary: e.target.value, description: e.target.value })}
                      placeholder="Brief overview of the conversation and show notes..."
                      className="w-full px-3 py-2 border rounded-xl text-xs"
                    />
                  </div>
                </>
              )}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0 rounded-b-3xl">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingModal}
                  className="px-5 py-2 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {isSavingModal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isSavingModal
                      ? 'Saving...'
                      : modalType === 'resource'
                        ? (editingItem ? 'Save Changes' : 'Save Resource')
                        : 'Save & Publish Live'}
                  </span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ======================================================================
          CANCELLATION NOTICE MODAL
          ====================================================================== */}
      {cancelModalEvent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl border border-rose-300 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-display text-lg font-black text-slate-950">
                {cancelModalEvent.isCancelled ? 'Resume Event Publication?' : 'Post Event Cancellation / Reschedule Notice?'}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Event: <strong>{cancelModalEvent.title}</strong>
              </p>
            </div>

            {!cancelModalEvent.isCancelled && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Public Notice Message
                </label>
                <textarea
                  rows={3}
                  value={cancelNoticeText}
                  onChange={(e) => setCancelNoticeText(e.target.value)}
                  placeholder="e.g. This event has been rescheduled due to severe weather. All tickets remain valid for November 14."
                  className="w-full p-3 border rounded-xl text-xs"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalEvent(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelToggle}
                className={`px-4 py-2 rounded-xl text-white font-bold text-xs ${cancelModalEvent.isCancelled ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
              >
                {cancelModalEvent.isCancelled ? 'Confirm: Mark Event Active' : 'Confirm: Post Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          EVENT RESCHEDULE MODAL (ONE-TIME HOLIDAY OR DATE MOVE)
          ====================================================================== */}
      {rescheduleModalEvent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl border border-indigo-300 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setRescheduleModalEvent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="font-display text-lg font-black text-slate-950">
                Reschedule Event
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Event: <strong>{rescheduleModalEvent.title}</strong>
                {rescheduleModalEvent.date ? ` (Current: ${rescheduleModalEvent.date})` : ''}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Event Date *
                </label>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Time (Optional)
                </label>
                <input
                  type="text"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  placeholder="e.g. 6:00 PM – 7:30 PM"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
                />
              </div>
              <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rescheduleOnce}
                  onChange={(e) => setRescheduleOnce(e.target.checked)}
                  className="accent-[#5A1E65] mt-0.5"
                />
                <span className="text-xs font-bold text-amber-950 leading-snug">
                  One-Time Reschedule (e.g. due to a Holiday) — displays a &ldquo;Rescheduled (One-Time)&rdquo; notice with the original date.
                </span>
              </label>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Public Reschedule Reason / Note
                </label>
                <input
                  type="text"
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  placeholder="e.g. Rescheduled once due to Holiday"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {rescheduleModalEvent.isRescheduled ? (
                <button
                  type="button"
                  onClick={() => {
                    handleRestoreOriginalEventDate(rescheduleModalEvent);
                    setRescheduleModalEvent(null);
                  }}
                  className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs cursor-pointer"
                >
                  Restore Original Date
                </button>
              ) : <span />}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRescheduleModalEvent(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReschedule}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
                >
                  Confirm Reschedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          RESET TO FACTORY CONFIRMATION MODAL
          ====================================================================== */}
      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl border-2 border-rose-400 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-display text-lg font-black text-slate-950">
                Restore Official DCVC Seed Content?
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                This will reset all Programs, Events, News articles, Community Resources, Staff entries, and Gallery photos back to the original verified DCVC seed database. Any custom items you added without exporting will be replaced.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
              >
                Keep Current Data
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs"
              >
                Confirm Factory Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          SIGNATURE EVENT QR CODE MODAL
          ====================================================================== */}
      {qrEventModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QR Code for ${qrEventModal.title}`}
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-2xl border-2 border-purple-200 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                  Public Event QR Code
                </span>
                <h3 className="font-display text-lg font-black text-slate-950 mt-1.5">
                  {qrEventModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrEventModal(null)}
                aria-label="Close QR Code modal"
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-50 border border-slate-200">
              {qrPngDataUrl ? (
                <img
                  src={qrPngDataUrl}
                  alt={`QR code linking to ${qrEventModal.publicUrl}`}
                  className="w-52 h-52 rounded-xl bg-white p-2 border border-slate-200 shadow-xs"
                />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center text-xs text-slate-500">
                  Generating QR Code...
                </div>
              )}
              <p className="text-[11px] font-mono text-slate-600 mt-3 text-center break-all">
                {qrEventModal.publicUrl}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadQrPng}
                disabled={!qrPngDataUrl}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadQrSvg}
                disabled={!qrSvgString}
                className="flex-1 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Download SVG</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(qrEventModal.publicUrl);
                  setQrCopied(true);
                  setTimeout(() => setQrCopied(false), 2000);
                }}
                className="text-xs font-bold text-[#5A1E65] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                {qrCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{qrCopied ? 'Public URL Copied!' : 'Copy Public URL'}</span>
              </button>
              <a
                href={qrEventModal.publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-slate-600 hover:text-[#5A1E65] inline-flex items-center gap-1"
              >
                <span>Open Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

