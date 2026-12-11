import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Changes 6 #1: Header Donate button is enlarged and prominent on desktop & mobile', () => {
  const header = readRepoFile('src/components/Header.jsx');
  assert.match(header, /nav-donate-btn[\s\S]*md:px-6[\s\S]*md:text-base/);
  assert.match(header, /nav-donate-btn[\s\S]*border-2 border-amber-400/);
  assert.match(header, /nav-donate-btn w-full py-3\.5 px-5 rounded-full border-2 border-amber-400/);
});

test('Changes 6 #2: Accessibility store and toolbar provide clear 1-click Turn Off & Exit (especially for Dyslexia Mode)', async () => {
  const { a11yStore } = await import('../src/accessibility/a11yStore.js');
  a11yStore.update('toolbarOpen', true);
  a11yStore.toggleDyslexiaMode();
  assert.equal(a11yStore.getState().dyslexiaMode, true);
  assert.equal(a11yStore.getState().toolbarOpen, true);

  a11yStore.exitAccessibilityMode();
  assert.equal(a11yStore.getState().dyslexiaMode, false);
  assert.equal(a11yStore.getState().fontFamily, 'default');
  assert.equal(a11yStore.getState().dyslexiaTint, 'none');
  assert.equal(a11yStore.getState().toolbarOpen, false);

  const toolbar = readRepoFile('src/components/accessibility/ReciteToolbar.jsx');
  assert.match(toolbar, /Exit Dyslexia & Reset/);
  assert.match(toolbar, /Turn Off & Reset/);
  assert.match(toolbar, /Turn Off Dyslexia &amp; Exit Accessibility/);
  assert.match(toolbar, /!settings\.toolbarOpen && hasActiveA11ySettings/);
});

test('Changes 6 #3 & #9: Image sync, serialized single publish, commit SHA pinning, fresh meta bypass, and AutoSlideImage error reset', async () => {
  const cmsClient = readRepoFile('src/admin/services/cmsClient.js');
  const cmsStoreSrc = readRepoFile('src/services/cmsStore.js');
  const liveSyncSrc = readRepoFile('src/services/liveSync.js');
  const autoSlideSrc = readRepoFile('src/components/AutoSlideImage.jsx');
  const workerIndex = readRepoFile('worker/src/index.js');
  const galleryService = readRepoFile('worker/src/galleryService.js');
  const siteStateService = readRepoFile('worker/src/siteStateService.js');
  const imageService = readRepoFile('src/admin/services/imageService.js');

  // No duplicate publishAdminSitePatch in saveCmsProgram
  const saveProgBlock = cmsClient.slice(
    cmsClient.indexOf('export function saveCmsProgram'),
    cmsClient.indexOf('export function deleteCmsProgram')
  );
  assert.doesNotMatch(saveProgBlock, /publishAdminSitePatch/);

  // Serialized publish queue + 409 retry + fresh meta query + versioned staged parts
  assert.match(liveSyncSrc, /let publishQueue = Promise\.resolve\(\)/);
  assert.match(liveSyncSrc, /res\.status === 409/);
  assert.match(liveSyncSrc, /fresh=1&_t=/);
  assert.match(liveSyncSrc, /&v=\$\{Number\(data\.version\)\}/);

  // Worker fresh meta bypass + deletedSpecialEngagements allowed + GitHub commitSha pinning
  assert.match(siteStateService, /'deletedSpecialEngagements'/);
  assert.match(siteStateService, /bypassCache = false/);
  assert.match(workerIndex, /readSiteStateMeta\(db, \{ bypassCache: forceFreshMeta \}\)/);
  assert.match(galleryService, /commitSha: data\.commit\?\.sha \|\| null/);
  assert.match(workerIndex, /branch: githubCommitSha \|\| ghBranch/);

  // Same-origin /api/media/upload attempted before cross-origin worker
  assert.match(imageService, /apiBases\.push\('\/api'\)/);

  // AutoSlideImage resets failed URLs when image list changes
  assert.match(autoSlideSrc, /setFailedUrls\(\{\}\)/);

  // cmsStore synchronizes heroImage/image/images[0] on saveProgram & saveSpecialEngagement
  const { cmsStore } = await import('../src/services/cmsStore.js');
  cmsStore.saveProgram({
    slug: 'diversity-shines',
    title: 'Diversity SHINES',
    heroImage: 'https://cdn.example.org/shines-new.webp',
    images: ['https://cdn.example.org/shines-new.webp']
  });
  const savedShines = cmsStore.getPrograms().find((p) => p.slug === 'diversity-shines');
  assert.equal(savedShines.heroImage, 'https://cdn.example.org/shines-new.webp');
  assert.equal(savedShines.image, 'https://cdn.example.org/shines-new.webp');
  assert.equal(savedShines.images[0], 'https://cdn.example.org/shines-new.webp');

  cmsStore.saveSpecialEngagement({
    id: 'amplify-arts',
    slug: 'amplify-arts',
    title: 'Amplify Arts (Amplify After Hours)',
    image: 'https://cdn.example.org/amplify-updated.webp'
  });
  const savedSe = cmsStore.getSpecialEngagements().find((se) => se.slug === 'amplify-arts');
  assert.equal(savedSe.image, 'https://cdn.example.org/amplify-updated.webp');
  assert.equal(savedSe.images[0], 'https://cdn.example.org/amplify-updated.webp');

  // Verify cmsStore handles direct CMS_CHANGED payload detail even if localStorage lags
  assert.match(cmsStoreSrc, /e\.detail && typeof e\.detail === 'object'/);
});

test('Changes 6 #4: Scroll-lock fixes, overflow-x: clip, Leaflet scrollWheelZoom disabled, and wrapped Admin tabs', () => {
  const css = readRepoFile('src/index.css');
  const appJsx = readRepoFile('src/App.jsx');
  const mapView = readRepoFile('src/components/DirectoryMapView.jsx');
  const adminJsx = readRepoFile('src/pages/Admin.jsx');
  const cmsStudio = readRepoFile('src/admin/components/CmsStudio.jsx');
  const chatbot = readRepoFile('src/components/AskDcvcChatbot.jsx');

  assert.match(css, /html,\s*body,\s*#root\s*\{[\s\S]*overflow-x:\s*clip !important;/);
  assert.doesNotMatch(css, /html:has\(\.fixed\.inset-0/);
  assert.match(appJsx, /style\.display === 'none'/);
  assert.match(mapView, /scrollWheelZoom:\s*false/);
  assert.match(adminJsx, /flex flex-wrap items-center gap-x-1 gap-y-0\.5 py-1 border-t border-slate-100/);
  assert.match(cmsStudio, /flex flex-wrap items-center gap-2 pb-3 border-b border-slate-200/);
  assert.match(chatbot, /useScrollLock\(isOpen && isMobileViewport\)/);
});

test('Changes 6 #5: Visual improvements on Weekly Events, About Mission/DEI, and Training cards use authentic real DCVC photos', () => {
  const weekly = readRepoFile('src/components/UpcomingWeekSection.jsx');
  const about = readRepoFile('src/pages/About.jsx');
  const cmsStore = readRepoFile('src/services/cmsStore.js');
  const training = readRepoFile('src/pages/Training.jsx');
  const trainingDetail = readRepoFile('src/pages/TrainingDetail.jsx');

  assert.match(weekly, /resolveWeeklyItemImage/);
  assert.match(weekly, /Vibrant Photo Header Banner/);
  assert.match(about, /DEFAULT_ABOUT_SECTION/);
  assert.match(cmsStore, /Fostering a Culture of Authentic Belonging/);
  assert.match(cmsStore, /\/images\/hero\/elp-diversitycollective-main-copy-mwwj7zuw\.webp/);
  assert.match(cmsStore, /\/images\/media\/pride-month-2024-3-mx5ot3w7\.webp/);
  assert.match(cmsStore, /\/images\/media\/elp-diversitycollective-74of80-1-mx45qupa\.webp/);
  assert.match(training, /Photo Banner Header/);
  assert.match(trainingDetail, /Visual Course Banner/);
});

test('Changes 6 #6: Business Directory default title is "LGBTQ+ and Ally Business Directory" and editable from Admin Panel', () => {
  const directory = readRepoFile('src/pages/Directory.jsx');
  const admin = readRepoFile('src/pages/Admin.jsx');
  const cmsStudio = readRepoFile('src/admin/components/CmsStudio.jsx');
  const designEditor = readRepoFile('src/admin/components/DesignEditor.jsx');

  assert.match(directory, /LGBTQ\+ and Ally Business Directory/);
  assert.match(directory, /cmsStore\.subscribe\(syncCopy\)/);
  assert.match(admin, /id="admin-directory-page-title"/);
  assert.match(admin, /Save Directory Title/);
  assert.match(cmsStudio, /headline:\s*'LGBTQ\+ and Ally Business Directory'/);
  assert.match(designEditor, /headline:\s*'LGBTQ\+ and Ally Business Directory'/);
});

test('Changes 6 #7: LGBTQ+ Owned flag is supported across DB schema, Worker API, Admin form, and Public Directory badge', () => {
  const schemaSql = readRepoFile('src/db/schema.sql');
  const migrations = readRepoFile('worker/src/schemaMigrations.js');
  const worker = readRepoFile('worker/src/index.js');
  const admin = readRepoFile('src/pages/Admin.jsx');
  const directory = readRepoFile('src/pages/Directory.jsx');
  const profile = readRepoFile('src/pages/DirectoryProfile.jsx');
  const mapView = readRepoFile('src/components/DirectoryMapView.jsx');

  assert.match(schemaSql, /is_lgbtq_owned INTEGER DEFAULT 0/);
  assert.match(migrations, /ALTER TABLE businesses ADD COLUMN is_lgbtq_owned INTEGER DEFAULT 0/);
  assert.match(worker, /is_lgbtq_owned = coalesce\(\?, is_lgbtq_owned\)/);
  assert.match(worker, /isLGBTQOwned:\s*Boolean\(row\.is_lgbtq_owned\)/);
  assert.match(admin, /id="is_lgbtq_owned"/);
  assert.match(admin, /LGBTQ\+ Owned Business/);
  assert.match(directory, /Boolean\(biz\.isLGBTQOwned \?\? biz\.is_lgbtq_owned\)/);
  assert.match(profile, /Boolean\(business\.isLGBTQOwned \?\? business\.is_lgbtq_owned\)/);
  assert.match(mapView, /Boolean\(biz\.isLGBTQOwned \?\? biz\.is_lgbtq_owned\)/);
});

test('Changes 6 #8: Corporate Sponsorships page includes real DCVC photos, overlap-safe layout, and preserves all CMS tiers, prices, comparison table, and documents', () => {
  const sponsorships = readRepoFile('src/pages/Sponsorships.jsx');
  assert.match(sponsorships, /\/images\/hero\/elp-diversitycollective-main-copy-mwwj7zuw\.webp/);
  assert.match(sponsorships, /\/images\/media\/estebanleyvaphoto-diversitycollective-34-mx5nssif\.webp/);
  assert.match(sponsorships, /\/images\/media\/20240504-195308-mx5mubky\.webp/);
  assert.doesNotMatch(sponsorships, /\/images\/shines-screening\.jpg/);
  assert.doesNotMatch(sponsorships, /\/images\/hero-community\.jpg/);
  assert.doesNotMatch(sponsorships, /\/images\/volunteers\.jpg/);
  assert.match(sponsorships, /pageContent\.tiers \|\| DEFAULT_SPONSORSHIP_PAGE_CONTENT\.tiers/);
  assert.match(sponsorships, /id="tier-comparison"/);
  assert.match(sponsorships, /id="document-library"/);
});

test('Changes 6 Phase B: Enhanced ImageCropperModal provides flip, fine tilt, extra presets, wheel zoom, grid toggle, and live preview', () => {
  const cropper = readRepoFile('src/admin/components/ImageCropperModal.jsx');
  assert.match(cropper, /'21:9'/);
  assert.match(cropper, /'3:4'/);
  assert.match(cropper, /setFlipH/);
  assert.match(cropper, /setFlipV/);
  assert.match(cropper, /setFineRotation/);
  assert.match(cropper, /handleStageWheel/);
  assert.match(cropper, /handleCenterCrop/);
  assert.match(cropper, /previewCanvasRef/);
  assert.match(cropper, /\/images\/hero\/elp-diversitycollective-main-copy-mwwj7zuw\.webp/);
  assert.doesNotMatch(cropper, /\/images\/hero-community\.jpg/);
  assert.doesNotMatch(cropper, /\/images\/volunteers\.jpg/);
});

test('Changes 6 Phase B: Sponsorships, About, Training, and Weekly Events are editable in Admin and use overlap-safe normal-flow banners with real DCVC photos', () => {
  const sponsorships = readRepoFile('src/pages/Sponsorships.jsx');
  const sponsorshipMgr = readRepoFile('src/admin/components/SponsorshipManager.jsx');
  const about = readRepoFile('src/pages/About.jsx');
  const training = readRepoFile('src/pages/Training.jsx');
  const trainingDetail = readRepoFile('src/pages/TrainingDetail.jsx');
  const weekly = readRepoFile('src/components/UpcomingWeekSection.jsx');
  const weeklyMgr = readRepoFile('src/admin/components/WeeklyScheduleManager.jsx');
  const cmsStudio = readRepoFile('src/admin/components/CmsStudio.jsx');

  // Admin editability
  assert.match(sponsorshipMgr, /import ImagePicker from '\.\/ImagePicker\.jsx'/);
  assert.match(sponsorshipMgr, /contentForm\.heroCollage/);
  assert.match(sponsorshipMgr, /contactEyebrow/);
  assert.doesNotMatch(sponsorships, /contactBannerImage/);
  assert.match(cmsStudio, /DEFAULT_ABOUT_SECTION/);
  assert.match(cmsStudio, /saveSettingsSection\('aboutSection'/);
  assert.match(cmsStudio, /Workshop Card & Detail Banner Photo/);
  assert.match(weeklyMgr, /import ImagePicker from '\.\/ImagePicker\.jsx'/);
  assert.match(weeklyMgr, /Card & Calendar Feature Photo/);

  // Overlap-safe normal-flow photo banners (no fixed-height absolute top+bottom text collision)
  assert.match(sponsorships, /min-h-\[12\.5rem\][\s\S]*relative z-10 flex flex-col justify-between/);
  assert.match(about, /min-h-\[12\.5rem\][\s\S]*relative z-10 flex flex-col justify-between/);
  assert.match(training, /min-h-\[12rem\][\s\S]*relative z-10 flex flex-col justify-between/);
  assert.match(trainingDetail, /min-h-\[14rem\]/);
  assert.match(weekly, /min-h-\[9\.5rem\]/);

  // Real DCVC photos only (no fake/old stock images in new sections)
  for (const [name, src] of [
    ['Sponsorships.jsx', sponsorships],
    ['Training.jsx', training],
    ['TrainingDetail.jsx', trainingDetail],
    ['UpcomingWeekSection.jsx', weekly]
  ]) {
    assert.doesNotMatch(src, /\/images\/hero-community\.jpg/, `${name} must not use legacy hero-community.jpg`);
    assert.doesNotMatch(src, /\/images\/volunteers\.jpg/, `${name} must not use legacy volunteers.jpg`);
  }
  assert.doesNotMatch(about.slice(0, 10000), /\/images\/hero-community\.jpg/);
  assert.doesNotMatch(about.slice(0, 10000), /\/images\/volunteers\.jpg/);
});

test('Changes 6 Phase C: Homepage Upcoming Programs & Events deduplicates Silver Collective, honors showOnHomepage toggles, and preserves Admin images', async () => {
  const { getUpcomingWeeklySchedule, DEFAULT_WEEKLY_SCHEDULE } = await import('../src/utils/recurringSchedule.js');

  // Nov 12, 2026 is the 2nd Thursday of November (Silver Collective recurring day)
  const secondThursday = new Date(2026, 10, 12);
  const uploadedSilverImg = 'https://cdn.jsdelivr.net/gh/ritesh2445/diversity-collectives-v1@testsha/public/images/media/silver-real.webp';
  const duplicateEvents = [
    {
      id: 'evt-silver-nov12',
      slug: 'silver-collective-nov-2026',
      title: 'Silver Collective (55+)',
      isoDate: '2026-11-12',
      time: '6:00 PM',
      category: 'Seniors',
      image: uploadedSilverImg,
      images: [uploadedSilverImg],
      showOnHomepage: true
    },
    {
      id: 'evt-hidden-nov12',
      slug: 'hidden-homepage-event',
      title: 'Hidden From Home Event',
      isoDate: '2026-11-12',
      time: '7:00 PM',
      showOnHomepage: false
    }
  ];

  const days = getUpcomingWeeklySchedule(secondThursday, DEFAULT_WEEKLY_SCHEDULE, duplicateEvents, { homepageOnly: true });
  const thu = days.find((d) => d.dayIso === '2026-11-12');
  assert.ok(thu, '2nd Thursday must be present');

  const silverItems = thu.items.filter((i) => i.title.toLowerCase().includes('silver collective'));
  assert.equal(silverItems.length, 1, 'Silver Collective MUST NOT appear twice (no duplicate Special Gathering)');
  assert.equal(silverItems[0].image, uploadedSilverImg, 'Admin-uploaded image must be preserved on merged item');
  assert.equal(silverItems[0].time, '6:00 PM', 'Richer time from matching event should merge into single item');
  assert.ok(!thu.items.some((i) => i.title === 'Hidden From Home Event'), 'Events toggled off for homepage must be excluded');

  // Toggling OFF every weekly program + event must return [] safely without infinite recursion
  const allOffSchedule = DEFAULT_WEEKLY_SCHEDULE.map((p) => ({ ...p, showOnHomepage: false }));
  const emptyDays = getUpcomingWeeklySchedule(secondThursday, allOffSchedule, [{ ...duplicateEvents[1] }], { homepageOnly: true });
  assert.deepEqual(emptyDays, [], 'All items hidden on homepage must safely return empty array');
});

test('Changes 6 Phase C: Removing an image in Admin persists hideImage=true without resurrecting legacy seed photos, and event CTAs never break', async () => {
  const { cmsStore } = await import('../src/services/cmsStore.js');

  // Save a program with all images removed
  cmsStore.saveProgram({
    slug: 'silver-collective',
    title: 'Silver Collective',
    images: [],
    heroImage: '',
    hideImage: true
  });
  const silverProg = cmsStore.getPrograms().find((p) => p.slug === 'silver-collective');
  assert.equal(silverProg.hideImage, true, 'Removed program image must persist hideImage=true');
  assert.equal(silverProg.heroImage, '', 'Removed program heroImage must remain empty without seed resurrection');
  assert.deepEqual(silverProg.images, [], 'Removed program images array must remain empty');

  // Restore clean image afterward so shared singleton store stays clean
  cmsStore.saveProgram({
    slug: 'silver-collective',
    title: 'Silver Collective',
    heroImage: '/images/media/elp-diversitycollective-74of80-1-mx45qupa.webp',
    images: ['/images/media/elp-diversitycollective-74of80-1-mx45qupa.webp'],
    hideImage: false
  });

  // Verify resolveProgramLink preserves /events/<slug> instead of redirecting events to /programs
  const weeklyCalSrc = readRepoFile('src/components/WeeklyProgramsCalendar.jsx');
  assert.match(weeklyCalSrc, /program\?\.isEvent && rawLink\.startsWith\('\/events\/'\)/);

  // Verify MultiImagePicker clears primaryImage when last image is removed
  const multiPickerSrc = readRepoFile('src/admin/components/MultiImagePicker.jsx');
  assert.match(multiPickerSrc, /onPrimaryChange\(newList\.length > 0 \? newList\[0\] : ''\)/);

  // Verify Home & Admin expose homepage toggles and no dead href="#" in Sponsorships docs
  const homeSrc = readRepoFile('src/pages/Home.jsx');
  const weeklyMgrSrc = readRepoFile('src/admin/components/WeeklyScheduleManager.jsx');
  const sponsorshipsSrc = readRepoFile('src/pages/Sponsorships.jsx');
  assert.match(homeSrc, /p\.showOnHomepage !== false/);
  assert.match(homeSrc, /evt\.showOnHomepage === false/);
  assert.match(homeSrc, /homepageOnly=\{true\}/);
  assert.match(weeklyMgrSrc, /handleToggleHomepage/);
  assert.match(sponsorshipsSrc, /Request Document via Email/);
});

test('Changes 6 Phase D: Volunteer Pathway toggle gates public UI + Worker API, and AdminQuickSearch supports Ctrl+K & deep links', async () => {
  const {
    getSiteFeatures,
    saveSiteFeatures,
    isVolunteerPathwayEnabled
  } = await import('../src/services/siteFeaturesStore.js');

  assert.equal(isVolunteerPathwayEnabled(getSiteFeatures()), true);
  const paused = saveSiteFeatures((prev) => ({
    ...prev,
    volunteerPathway: {
      ...(prev.volunteerPathway || {}),
      enabled: false,
      disabledMessage: 'Temporarily paused for seasonal orientation.'
    }
  }));
  assert.equal(isVolunteerPathwayEnabled(paused), false);
  assert.equal(paused.volunteerPathway.disabledMessage, 'Temporarily paused for seasonal orientation.');

  // Restore default enabled state
  saveSiteFeatures((prev) => ({
    ...prev,
    volunteerPathway: { ...(prev.volunteerPathway || {}), enabled: true }
  }));

  const workerSrc = readRepoFile('worker/src/index.js');
  const volunteerSrc = readRepoFile('src/pages/Volunteer.jsx');
  const headerSrc = readRepoFile('src/components/Header.jsx');
  const footerSrc = readRepoFile('src/components/Footer.jsx');
  const featuresStudioSrc = readRepoFile('src/admin/components/SiteFeaturesStudio.jsx');
  const quickSearchSrc = readRepoFile('src/admin/components/AdminQuickSearch.jsx');
  const calendarSrc = readRepoFile('src/components/HomeCalendarSection.jsx');

  assert.match(workerSrc, /VOLUNTEER_PATHWAY_DISABLED/);
  assert.match(volunteerSrc, /useVolunteerPathwayState/);
  assert.match(headerSrc, /useVolunteerPathwayState/);
  assert.match(footerSrc, /useVolunteerPathwayState/);
  assert.match(featuresStudioSrc, /Disable Volunteer Pathway/);
  assert.match(featuresStudioSrc, /dcvc-admin-features-subtab/);
  assert.match(quickSearchSrc, /ctrl-volunteer-pathway/);
  assert.match(quickSearchSrc, /Ctrl K/);
  assert.match(calendarSrc, /CalendarIcon/);
  assert.doesNotMatch(calendarSrc, /<Calendar\s/);

  // Undo Recent Site Changes must order & prune chronologically (created_at DESC)
  // so legacy high version numbers (e.g., v315) never shadow or prune newer snapshots (e.g., v53).
  const siteStateServiceSrc = readRepoFile('worker/src/siteStateService.js');
  assert.doesNotMatch(siteStateServiceSrc, /ORDER BY new_version DESC, created_at DESC/);
  assert.match(siteStateServiceSrc, /ORDER BY created_at DESC, new_version DESC/);

  // One-time holiday reschedule engine skips original date and shows on moved-to date only once
  const { isProgramScheduledOnDate } = await import('../src/utils/recurringSchedule.js');
  const holidayProg = {
    id: 'silver-collective',
    name: 'Silver Collective',
    dayOfWeek: 4, // Thursday
    recurrence: [2], // 2nd Thursday
    rescheduledOccurrences: [
      { fromDate: '2026-12-10', toDate: '2026-12-09', reason: 'Rescheduled due to Holiday' }
    ]
  };
  assert.equal(isProgramScheduledOnDate(holidayProg, new Date(2026, 11, 10)), false, 'Original holiday date should be skipped');
  assert.equal(isProgramScheduledOnDate(holidayProg, new Date(2026, 11, 9)), true, 'One-time moved-to date should be active');
  assert.equal(isProgramScheduledOnDate(holidayProg, new Date(2027, 0, 14)), true, 'Next month 2nd Thursday remains untouched');
});

test('Event add/cancel/delete & weekly schedule publish scoped patches, pass restricted RBAC, and batch Turso chunk writes', async () => {
  const { assertUserCanPublishSiteState, CMS_KEY_TO_SECTION: workerMap } = await import('../worker/src/sectionPermissions.js');
  const { filterSiteStatePatchForUser, CMS_KEY_TO_SECTION: clientMap } = await import('../src/admin/permissions.js');

  assert.equal(workerMap.deletedGallery, 'gallery', 'Worker CMS_KEY_TO_SECTION must map deletedGallery to gallery');
  assert.equal(clientMap.deletedGallery, 'gallery', 'Frontend CMS_KEY_TO_SECTION must map deletedGallery to gallery');

  const eventsOnlyUser = { role: 'editor', email: 'lileana.forsey@diversitycollective.org', allowedSections: ['events'] };
  const eventPatch = {
    cmsData: {
      events: [{ id: 'evt-test-add', slug: 'evt-test-add', title: 'Community Pride Night', isoDate: '2026-12-20', isCancelled: false }],
      deletedEvents: []
    }
  };
  const filteredEventPatch = filterSiteStatePatchForUser(eventPatch, eventsOnlyUser);
  assert.ok(filteredEventPatch.cmsData?.events?.length === 1, 'Filtered event patch must preserve events');
  const permRes = assertUserCanPublishSiteState(eventsOnlyUser, filteredEventPatch);
  assert.equal(permRes.allowed, true, `Events-only editor must be allowed to publish event edits: ${permRes.error || ''}`);

  const cancelPatch = {
    cmsData: {
      events: [{ id: 'evt-test-add', slug: 'evt-test-add', title: 'Community Pride Night', isoDate: '2026-12-20', isCancelled: true, cancellationNotice: 'Cancelled due to weather' }]
    }
  };
  const cancelPerm = assertUserCanPublishSiteState(eventsOnlyUser, filterSiteStatePatchForUser(cancelPatch, eventsOnlyUser));
  assert.equal(cancelPerm.allowed, true, 'Events-only editor must be allowed to cancel events');

  const galleryOnlyUser = { role: 'editor', allowedSections: ['gallery'] };
  const galleryPerm = assertUserCanPublishSiteState(galleryOnlyUser, {
    cmsData: { gallery: [], deletedGallery: ['gal-1'] }
  });
  assert.equal(galleryPerm.allowed, true, 'Gallery-only editor with deletedGallery must be allowed');

  // Verify cmsStore CRUD methods use scoped patchKeys and liveSync does not inject staffImageOverrides/cardThemes into unrelated patches
  const cmsStoreSrc = readRepoFile('src/services/cmsStore.js');
  assert.match(cmsStoreSrc, /patchKeys:\s*\['events',\s*'deletedEvents'\]/);
  assert.match(cmsStoreSrc, /patchKeys:\s*\['events'\]/);
  assert.match(cmsStoreSrc, /patchKeys:\s*\['weeklySchedule'\]/);
  assert.match(cmsStoreSrc, /this\.saveData\(INITIAL_CMS_DATA,\s*\{\s*broadcast:\s*false,\s*publish:\s*false\s*\}\)/);

  const liveSyncSrc = readRepoFile('src/services/liveSync.js');
  assert.match(liveSyncSrc, /Object\.prototype\.hasOwnProperty\.call\(patch\.cmsData,\s*'staff'\)/);
  assert.doesNotMatch(liveSyncSrc, /if\s*\(!effectivePatch\.cardThemes\s*&&\s*typeof localStorage/);

  // Verify CmsStudio and WeeklyScheduleManager await server publish before claiming success
  const cmsStudioSrc = readRepoFile('src/admin/components/CmsStudio.jsx');
  assert.match(cmsStudioSrc, /saveCmsEvent\(normalizedEvent\);\s*\r?\n\s*const syncRes = await waitForCmsPublish\(\)/);
  assert.match(cmsStudioSrc, /toggleCmsEventCancel\(targetEvent\.id,\s*cancelNoticeText\);[\s\S]{0,200}await waitForCmsPublish\(\)/);

  const weeklyMgrSrc = readRepoFile('src/admin/components/WeeklyScheduleManager.jsx');
  assert.match(weeklyMgrSrc, /await cmsStore\.waitForLastPublish\(\)/);

  // Verify Worker writePartsForVersion uses tursoPipelineExecute batching
  const siteStateServiceSrc = readRepoFile('worker/src/siteStateService.js');
  assert.match(siteStateServiceSrc, /write-parts-\$\{i\}/);

  // Verify same-origin /api routing in browser so HttpOnly dcvc_admin_session cookie works after page reload
  assert.match(liveSyncSrc, /window\.location && \/\^https\?:\$\/i\.test\(window\.location\.protocol\)[\s\S]{0,40}return '\/api'/);
  const featuresStudioSrc = readRepoFile('src/admin/components/SiteFeaturesStudio.jsx');
  assert.match(featuresStudioSrc, /window\.location && \/\^https\?:\$\/i\.test\(window\.location\.protocol\)[\s\S]{0,60}'\/api'/);

  // Verify Worker /api/admin/auth/me hydrates in-memory token and PUT /api/admin/site-state awaits auditPromise
  const workerSrc = readRepoFile('worker/src/index.js');
  assert.match(workerSrc, /if \(pathname === '\/api\/admin\/auth\/me' && request\.method === 'GET'\)[\s\S]{0,120}token,/);
  assert.match(workerSrc, /await auditPromise;/);

  // Verify Admin.jsx hydrates token on /auth/me and surfaces unauthorized/error in sync badge
  const adminSrc = readRepoFile('src/pages/Admin.jsx');
  assert.match(adminSrc, /if \(data\.token\) \{\s*setToken\(data\.token\);\s*setStoredToken\(data\.token\);/);
  assert.match(adminSrc, /Session Expired · Sign In/);

  // Verify EventDetail displays the exact custom cancellationNotice when an event is cancelled
  const eventDetailSrc = readRepoFile('src/pages/EventDetail.jsx');
  assert.match(eventDetailSrc, /event\.cancellationNotice\?\.trim\(\)/);
});

test('Navigation Bar Button Names editor syncs live to Header and preserves translation engine', async () => {
  const { buildLiveOrgInfo } = await import('../src/hooks/useCmsLive.js');
  const { cmsStore } = await import('../src/services/cmsStore.js');

  const customNav = {
    about: 'Our Story',
    more: 'Explore',
    donate: 'Give Today',
    programs: 'Programs' // unchanged default
  };
  const liveOrg = buildLiveOrgInfo({ navLabels: customNav });
  assert.deepEqual(liveOrg.navLabels, customNav, 'buildLiveOrgInfo must expose settings.navLabels');

  // Verify Header wires resolveHeaderNavLabel & DEFAULT_NAV_LABELS for desktop + mobile buttons
  const headerSrc = readRepoFile('src/components/Header.jsx');
  assert.match(headerSrc, /export const DEFAULT_NAV_LABELS/);
  assert.match(headerSrc, /export function resolveHeaderNavLabel/);
  assert.match(headerSrc, /navText\('more',\s*'nav_more'\)/);
  assert.match(headerSrc, /navText\('donate',\s*'nav_donate'\)/);
  assert.match(headerSrc, /navText\('donateMobile',\s*'nav_donate_tax_deductible'\)/);

  // Verify Global Site Settings includes the Navigation Bar Button Names editor & awaits publish
  const cmsStudioSrc = readRepoFile('src/admin/components/CmsStudio.jsx');
  assert.match(cmsStudioSrc, /Navigation Bar Button Names/);
  assert.match(cmsStudioSrc, /Publish Navbar Names/);
  assert.match(cmsStudioSrc, /saveSettingsSection\('navLabels'/);

  // Verify Worker sanitizeCmsData allows settings.navLabels cleanly (depth <= 6)
  const { sanitizeCmsData } = await import('../worker/src/siteStateService.js');
  const sanitized = sanitizeCmsData({ settings: { navLabels: customNav } });
  assert.deepEqual(sanitized.settings.navLabels, customNav, 'Worker sanitizeCmsData must preserve settings.navLabels');

  // Verify cmsStore.saveSettings saves navLabels and restores cleanly
  const prevSettings = cmsStore.getSettings();
  cmsStore.saveSettings({ navLabels: customNav });
  assert.equal(cmsStore.getSettings().navLabels.donate, 'Give Today');
  cmsStore.saveSettings({ navLabels: prevSettings?.navLabels || {} });
});

test('Google Voice phone number, voicemail audio attachment email, and Call & Leave Voicemail modal button', async () => {
  const { buildLiveOrgInfo } = await import('../src/hooks/useCmsLive.js');
  const { sanitizeCmsData } = await import('../worker/src/siteStateService.js');

  const liveOrg = buildLiveOrgInfo({
    googleVoicePhone: '(805) 555-0199',
    voicemailNotificationEmail: 'voice@diversitycollective.org, info@diversitycollective.org',
    voicemailAttachAudio: true
  });
  assert.equal(liveOrg.googleVoicePhone, '(805) 555-0199');
  assert.equal(liveOrg.voicemailNotificationEmail, 'voice@diversitycollective.org, info@diversitycollective.org');
  assert.equal(liveOrg.voicemailAttachAudio, true);

  const sanitized = sanitizeCmsData({
    settings: {
      googleVoicePhone: '(805) 555-0199',
      voicemailNotificationEmail: 'voice@diversitycollective.org',
      voicemailAttachAudio: true
    }
  });
  assert.equal(sanitized.settings.googleVoicePhone, '(805) 555-0199');
  assert.equal(sanitized.settings.voicemailNotificationEmail, 'voice@diversitycollective.org');
  assert.equal(sanitized.settings.voicemailAttachAudio, true);

  const modalSrc = readRepoFile('src/components/VoicemailModal.jsx');
  assert.match(modalSrc, /Call &amp; Leave Voicemail/);
  assert.match(modalSrc, /liveOrg\.googleVoicePhone/);
  assert.match(modalSrc, /toDialablePhoneHref/);

  const cmsStudioSrc = readRepoFile('src/admin/components/CmsStudio.jsx');
  assert.match(cmsStudioSrc, /Google Voice Number &amp; Voicemail Forwarding/);
  assert.match(cmsStudioSrc, /googleVoicePhone/);
  assert.match(cmsStudioSrc, /voicemailNotificationEmail/);
  assert.match(cmsStudioSrc, /voicemailAttachAudio/);

  const workerSrc = readRepoFile('worker/src/index.js');
  assert.match(workerSrc, /async function sendEmail\(\{ apiKey, from, to, replyTo, subject, html, text, attachments \}\)/);
  assert.match(workerSrc, /voicemailNotificationEmail/);
  assert.match(workerSrc, /dcvc-voicemail-/);
});

test('Program Contact Program Lead button label and custom link are editable in Admin and rendered on ProgramDetail', async () => {
  const { sanitizeCmsData } = await import('../worker/src/siteStateService.js');
  const sanitized = sanitizeCmsData({
    programs: [
      {
        slug: 'rainbow-umbrella',
        title: 'Rainbow Umbrella',
        contactButtonLabel: 'Join Youth Group',
        contactButtonUrl: 'https://example.org/youth-signup',
        contactEmail: 'youth@diversitycollective.org'
      }
    ]
  });
  assert.equal(sanitized.programs[0].contactButtonLabel, 'Join Youth Group');
  assert.equal(sanitized.programs[0].contactButtonUrl, 'https://example.org/youth-signup');

  const detailSrc = readRepoFile('src/pages/ProgramDetail.jsx');
  assert.match(detailSrc, /program\.contactButtonLabel/);
  assert.match(detailSrc, /program\.contactButtonUrl/);

  const cmsStudioSrc = readRepoFile('src/admin/components/CmsStudio.jsx');
  assert.match(cmsStudioSrc, /formData\.contactButtonLabel/);
  assert.match(cmsStudioSrc, /formData\.contactButtonUrl/);
});

test('Feature Event on Homepage pins big events (e.g. Comedy Show) as the #1 first event in Homepage Events section', async () => {
  const { sortHomepageEvents } = await import('../src/utils/eventDates.js');
  const { sanitizeCmsData } = await import('../worker/src/siteStateService.js');

  const input = [
    { id: 'evt-1', title: 'Weekly Group', isoDate: '2026-12-12', featuredOnHomepage: false, isHighlighted: false },
    { id: 'evt-2', title: 'Highlighted Mixer', isoDate: '2026-12-18', featuredOnHomepage: false, isHighlighted: true },
    { id: 'evt-comedy', title: 'Diversity Collective Comedy Show', isoDate: '2027-01-15', featuredOnHomepage: true, highlightBadge: 'Big Event' },
    { id: 'evt-cancelled', title: 'Cancelled Featured', isoDate: '2026-12-20', featuredOnHomepage: true, isCancelled: true }
  ];

  const sorted = sortHomepageEvents(input);
  assert.equal(sorted[0].id, 'evt-comedy', 'featuredOnHomepage event must appear first in Homepage Events section');
  assert.equal(sorted[1].id, 'evt-2', 'isHighlighted event should appear after featuredOnHomepage');
  assert.equal(sorted[2].id, 'evt-1', 'regular upcoming events preserve chronological order');
  assert.equal(sorted[3].id, 'evt-cancelled', 'cancelled events do not take slot #1');

  const sanitized = sanitizeCmsData({ events: [input[2]] });
  assert.equal(sanitized.events[0].featuredOnHomepage, true);

  const homeSrc = readRepoFile('src/pages/Home.jsx');
  assert.match(homeSrc, /sortHomepageEvents/);
  assert.match(homeSrc, /featuredOnHomepage === true/);

  const cmsStudioSrc = readRepoFile('src/admin/components/CmsStudio.jsx');
  assert.match(cmsStudioSrc, /Feature on Home #1/);
  assert.match(cmsStudioSrc, /Feature First on Homepage/);
  assert.doesNotMatch(cmsStudioSrc, /showFeedback\(/);
});

test('Directory cards return & display LGBTQ+ Owned badge and support auto-discovered + Admin-created categories', async () => {
  const { buildDirectoryCategories } = await import('../src/utils/directoryCategories.js');

  const cats = buildDirectoryCategories({
    businesses: [
      { name: 'Test Salon', category: 'Beauty & Salon' },
      { name: 'Test Coffee', category: 'dining & coffee' },
      { name: 'White Lotus', category: 'Arts & Creative' }
    ],
    savedCategories: ['Real Estate', 'Beauty & Salon'],
    includeAll: true
  });
  assert.equal(cats[0], 'All');
  assert.ok(cats.includes('Beauty & Salon'), 'Auto-discovered category from business must be included');
  assert.ok(cats.includes('Real Estate'), 'Admin-created custom category must be included');
  assert.equal(
    cats.filter((c) => c.toLowerCase() === 'beauty & salon').length,
    1,
    'Duplicate categories must be deduplicated case-insensitively'
  );

  // Worker GET /api/directory MUST select is_lgbtq_owned so cards receive the flag
  const workerSrc = readRepoFile('worker/src/index.js');
  assert.match(workerSrc, /SELECT id, slug, name, category,[\s\S]{0,220}is_verified,\s*is_lgbtq_owned,/);

  // Directory.jsx uses buildDirectoryCategories and renders LGBTQ+ Owned on grid cards
  const dirSrc = readRepoFile('src/pages/Directory.jsx');
  assert.match(dirSrc, /buildDirectoryCategories/);
  assert.match(dirSrc, /Boolean\(biz\.isLGBTQOwned \?\? biz\.is_lgbtq_owned\)/);

  // Admin.jsx supports creating custom directory categories + inline custom category in modal
  const adminSrc = readRepoFile('src/pages/Admin.jsx');
  assert.match(adminSrc, /handleAddDirectoryCategory/);
  assert.match(adminSrc, /Create New Custom Category/);

  // DirectorySubmit.jsx allows public visitors to submit a custom category
  const submitSrc = readRepoFile('src/pages/DirectorySubmit.jsx');
  assert.match(submitSrc, /Other \/ Custom Category/);
});

test('Header places STI Testing (/appointments) in primary navbar and moves Resources (/resources) under More dropdown', () => {
  const headerSrc = readRepoFile('src/components/Header.jsx');
  const primaryMatch = headerSrc.match(/const primaryNavItems = \[([\s\S]*?)\];/);
  const secondaryMatch = headerSrc.match(/const secondaryNavItems = \[([\s\S]*?)\];/);
  assert.ok(primaryMatch && secondaryMatch, 'Header must define primaryNavItems and secondaryNavItems');

  assert.match(headerSrc, /stiTesting:\s*'STI Testing'/);
  assert.match(primaryMatch[1], /navText\('stiTesting',\s*'nav_sti_testing'\)[\s\S]*?to:\s*"\/appointments"/);
  assert.doesNotMatch(primaryMatch[1], /to:\s*"\/resources"/, 'Resources should no longer be in primaryNavItems');
  assert.match(secondaryMatch[1], /navText\('resources',\s*'nav_resources'\)[\s\S]*?to:\s*"\/resources"/, 'Resources must be inside More dropdown (secondaryNavItems)');

  const cmsStudioSrc = readRepoFile('src/admin/components/CmsStudio.jsx');
  assert.match(cmsStudioSrc, /\{\s*key:\s*'stiTesting',\s*label:\s*'STI Testing \(\/appointments\)'\s*\}/);

  const translationSrc = readRepoFile('src/services/translationService.js');
  assert.match(translationSrc, /nav_sti_testing:\s*'STI Testing'/);
  assert.match(translationSrc, /nav_sti_testing:\s*'Pruebas de ITS'/);
});
