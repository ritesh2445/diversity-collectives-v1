/**
 * DCVC Admin Dashboard — Full CMS Client
 * Unified adapter over canonical `cmsStore` (`src/services/cmsStore.js`) + `liveSync`
 * so Admin edits pre-populate directly from the live website, update open tabs
 * in 0ms without page refresh, and persist securely to Cloudflare Worker + Turso.
 */

import { cmsStore } from '../../services/cmsStore.js';
import { normalizeCmsEvent, normalizeCmsEventList } from '../../utils/eventDates.js';
import { publishAdminSitePatch, resetAdminSiteState } from '../../services/liveSync.js';
import { getStoredUser, getStoredToken } from './adminClient.js';

const ADMIN_API_BASE = typeof window !== 'undefined' && window.location.origin
  ? (import.meta.env?.VITE_API_URL || import.meta.env?.VITE_API_BASE_URL || '/api')
  : '/api';

export const DEFAULT_CMS_SEED = cmsStore.getAllData();

export function getLiveCmsData() {
  return cmsStore.getData();
}

export function saveLiveCmsData(data, { publish = true } = {}) {
  const normalized = {
    ...cmsStore.getData(),
    ...data,
    events: normalizeCmsEventList(data.events || cmsStore.getEvents() || []),
    lastUpdated: new Date().toISOString()
  };

  cmsStore.saveData(normalized, { broadcast: !publish });

  if (publish) {
    publishAdminSitePatch({ cmsData: cmsStore.getData() }).catch(() => {});
  }

  return cmsStore.getData();
}

export async function resetCmsToDefault() {
  const reset = cmsStore.resetToFactoryDefaults();
  await resetAdminSiteState('cms').catch(() => {});
  return reset;
}

export function waitForCmsPublish() {
  return cmsStore.waitForLastPublish();
}

export function saveCmsProgram(program) {
  return cmsStore.saveProgram(program);
}

export function deleteCmsProgram(id) {
  return cmsStore.deleteProgram(id);
}

export function saveCmsEvent(event) {
  const normalized = normalizeCmsEvent(event);
  return cmsStore.saveEvent(normalized);
}

export function deleteCmsEvent(id, extraIdentifiers = []) {
  return cmsStore.deleteEvent(id, extraIdentifiers);
}

export function toggleCmsEventCancel(id, notice = '') {
  return cmsStore.toggleEventCancellation(id, notice);
}

export async function saveCmsArticle(article) {
  const list = cmsStore.saveNews(article);
  try {
    const token = getStoredToken();
    const res = await fetch(`${ADMIN_API_BASE}/admin/news`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(article)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || `Server returned ${res.status}`, list };
    }
    return { success: true, article: data.article, list };
  } catch (err) {
    console.warn('[cmsClient] Failed to save article to Turso:', err);
    return { success: false, error: err.message, list };
  }
}

export async function deleteCmsArticle(id) {
  const list = cmsStore.deleteNews(id);
  try {
    const token = getStoredToken();
    const res = await fetch(`${ADMIN_API_BASE}/admin/news/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || `Server returned ${res.status}`, list };
    }
    return { success: true, list };
  } catch (err) {
    console.warn('[cmsClient] Failed to delete article from Turso:', err);
    return { success: false, error: err.message, list };
  }
}

export async function deleteAllCmsArticles() {
  const list = cmsStore.deleteAllNews();
  try {
    const token = getStoredToken();
    const res = await fetch(`${ADMIN_API_BASE}/admin/news`, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || `Server returned ${res.status}`, list };
    }
    return { success: true, list };
  } catch (err) {
    console.warn('[cmsClient] Failed to delete all articles from Turso:', err);
    return { success: false, error: err.message, list };
  }
}

export function saveCmsResource(resource, { publish = true } = {}) {
  const list = cmsStore.saveResource(resource);
  if (publish) {
    const data = cmsStore.getData();
    publishAdminSitePatch({
      cmsData: {
        resources: list,
        deletedResources: data?.deletedResources || []
      }
    }).catch(() => {});
  }
  return list;
}

export function deleteCmsResource(id, { publish = true } = {}) {
  const list = cmsStore.deleteResource(id);
  if (publish) {
    const data = cmsStore.getData();
    publishAdminSitePatch({
      cmsData: {
        resources: list,
        deletedResources: data?.deletedResources || []
      }
    }).catch(() => {});
  }
  return list;
}

export function saveCmsStaff(member) {
  return cmsStore.saveStaff(member);
}

export function deleteCmsStaff(id) {
  return cmsStore.deleteStaff(id);
}

export function saveCmsGalleryPhoto(photo) {
  return cmsStore.saveGalleryPhoto(photo);
}

export function deleteCmsGalleryPhoto(id) {
  const list = cmsStore.deleteGalleryPhoto(id);
  if (id && typeof fetch === 'function') {
    const token = getStoredToken();
    fetch(`${ADMIN_API_BASE}/admin/gallery/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    }).catch(() => {});
  }
  return list;
}

export function saveCmsMilestone(milestone) {
  return cmsStore.saveMilestone(milestone);
}

export function deleteCmsMilestone(year) {
  return cmsStore.deleteMilestone(year);
}

export function saveCmsSettings(settingsUpdates) {
  const user = getStoredUser();
  const hasExplicitSettingsAccess = Array.isArray(user?.allowedSections) && user.allowedSections.includes('settings') && user?.role !== 'read_only';
  if (user && user.role && user.role !== 'admin' && !hasExplicitSettingsAccess) {
    throw new Error('Unauthorized: Only administrators with the Admin role can update CRC operating hours and site settings.');
  }
  return cmsStore.saveSettings(settingsUpdates);
}

export function saveCmsSponsor(sponsor) {
  return cmsStore.saveSponsor(sponsor);
}

export function deleteCmsSponsor(idOrName) {
  return cmsStore.deleteSponsor(idOrName);
}

export function saveCmsTraining(training) {
  return cmsStore.saveTraining(training);
}

export function deleteCmsTraining(slugOrId) {
  return cmsStore.deleteTraining(slugOrId);
}

export function getCmsTrainingPageContent() {
  return cmsStore.getTrainingPageContent();
}

export function saveCmsTrainingPageContent(updates) {
  return cmsStore.saveTrainingPageContent(updates);
}

export function saveCmsCommunityGroup(group) {
  return cmsStore.saveCommunityGroup(group);
}

export function deleteCmsCommunityGroup(slugOrId) {
  return cmsStore.deleteCommunityGroup(slugOrId);
}

export function saveCmsPodcast(podcast) {
  return cmsStore.savePodcast(podcast);
}

export function deleteCmsPodcast(slugOrId) {
  return cmsStore.deletePodcast(slugOrId);
}

export function deleteAllCmsPodcasts() {
  return cmsStore.deleteAllPodcasts();
}

export function getMediaSuggestions() {
  return cmsStore.getMediaSuggestions();
}

export function saveMediaSuggestion(suggestion) {
  return cmsStore.saveMediaSuggestion(suggestion);
}

export function updateMediaSuggestion(id, patch) {
  return cmsStore.updateMediaSuggestion(id, patch);
}

export function deleteMediaSuggestion(id) {
  return cmsStore.deleteMediaSuggestion(id);
}

// ----------------------------------------------------------------------------
// Sponsorship Document Library & Page Content
// ----------------------------------------------------------------------------
export function getSponsorshipDocuments(includeDrafts = true) {
  return cmsStore.getSponsorshipDocuments(includeDrafts);
}

export function getPublishedSponsorshipDocuments() {
  return cmsStore.getPublishedSponsorshipDocuments();
}

export function saveCmsSponsorshipDocument(doc) {
  return cmsStore.saveSponsorshipDocument(doc);
}

export function deleteCmsSponsorshipDocument(id) {
  return cmsStore.deleteSponsorshipDocument(id);
}

export function reorderCmsSponsorshipDocuments(orderedIds) {
  return cmsStore.reorderSponsorshipDocuments(orderedIds);
}

export function getSponsorshipPageContent() {
  return cmsStore.getSponsorshipPageContent();
}

export function saveCmsSponsorshipPageContent(content) {
  return cmsStore.saveSponsorshipPageContent(content);
}
