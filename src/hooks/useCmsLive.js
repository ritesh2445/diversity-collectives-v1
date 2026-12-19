import { useState, useEffect } from 'react';
import { cmsStore } from '../services/cmsStore.js';
import { orgInfo, trainingCourses, communityGroups, programsList, sponsorsList } from '../data/dcvcData.js';

/**
 * Normalizes flat CMS settings onto the rich orgInfo shape expected by public pages.
 */
export function buildLiveOrgInfo(settings) {
  const s = settings || {};
  const addressFull =
    typeof s.address === 'string' && s.address.trim()
      ? s.address.trim()
      : s.address?.full || orgInfo.address?.full || '';

  const zeffyUrl = s.zeffyDonationUrl || s.zeffyGeneralUrl || orgInfo.zeffyDonationUrl;

  return {
    ...orgInfo,
    ...s,
    name: s.name || orgInfo.name,
    tagline: s.tagline || orgInfo.tagline,
    mission: s.mission || orgInfo.mission,
    ein: s.ein || orgInfo.ein,
    caCorpNumber: s.caCorpNumber || orgInfo.caCorpNumber,
    phone: s.phone || orgInfo.phone,
    phoneRaw: s.phone ? `+1${s.phone.replace(/[^0-9]/g, '')}` : (s.phoneRaw || orgInfo.phoneRaw),
    email: s.email || orgInfo.email,
    hours: s.hours || orgInfo.hours,
    voicemailOnly: Boolean(s.voicemailOnly ?? orgInfo.voicemailOnly),
    googleVoicePhone: typeof s.googleVoicePhone === 'string' ? s.googleVoicePhone.trim() : '',
    voicemailNotificationEmail: typeof s.voicemailNotificationEmail === 'string' ? s.voicemailNotificationEmail.trim() : '',
    voicemailAttachAudio: s.voicemailAttachAudio !== false,
    zeffyDonationUrl: zeffyUrl,
    zeffyGeneralUrl: zeffyUrl,
    emergencyCrisisNotice: s.emergencyCrisisNotice || orgInfo.emergencyCrisisNotice || "24/7 LGBTQ+ Suicide & Crisis Lifeline: Dial 988 or text 'START' to 678-678 (Trevor Project).",
    bannerAlertActive: s.bannerAlertActive !== false,
    bannerAlertText: typeof s.bannerAlertText === 'string' ? s.bannerAlertText : '',
    bannerAlertLink: s.bannerAlertLink || '/events',
    navLabels: s.navLabels && typeof s.navLabels === 'object' && !Array.isArray(s.navLabels) ? s.navLabels : {},
    address: {
      ...(orgInfo.address || {}),
      ...(typeof s.address === 'object' && s.address ? s.address : {}),
      full: addressFull,
      googleMapsUrl: s.googleMapsUrl || orgInfo.address?.googleMapsUrl || ''
    },
    socials: {
      ...(orgInfo.socials || {}),
      facebook: s.facebook || orgInfo.socials?.facebook || '',
      instagram: s.instagram || orgInfo.socials?.instagram || '',
      youtube: s.youtube || orgInfo.socials?.youtube || '',
      linkedin: s.linkedin || orgInfo.socials?.linkedin || ''
    }
  };
}

export function useLiveOrgInfo() {
  const [liveOrg, setLiveOrg] = useState(() => buildLiveOrgInfo(cmsStore.getSettings?.()));

  useEffect(() => {
    return cmsStore.subscribe((data) => {
      setLiveOrg(buildLiveOrgInfo(data?.settings || cmsStore.getSettings?.()));
    });
  }, []);

  return liveOrg;
}

export function useLiveTrainings() {
  const [trainings, setTrainings] = useState(() => {
    const list = cmsStore.getTrainings?.();
    return Array.isArray(list) && list.length > 0 ? list : trainingCourses;
  });

  useEffect(() => {
    return cmsStore.subscribe((data) => {
      const next = data?.trainings || cmsStore.getTrainings?.();
      if (Array.isArray(next) && next.length > 0) {
        setTrainings(next);
      }
    });
  }, []);

  return trainings;
}

export function useLivePrograms() {
  const [programs, setPrograms] = useState(() => {
    const list = cmsStore.getPrograms?.();
    return Array.isArray(list) && list.length > 0 ? list : programsList;
  });

  useEffect(() => {
    return cmsStore.subscribe((data) => {
      const next = data?.programs || cmsStore.getPrograms?.();
      if (Array.isArray(next) && next.length > 0) {
        setPrograms(next);
      }
    });
  }, []);

  return programs;
}

export function useLiveCommunityGroups() {
  const [groups, setGroups] = useState(() => {
    const list = cmsStore.getCommunityGroups?.();
    return Array.isArray(list) && list.length > 0 ? list : communityGroups;
  });

  useEffect(() => {
    return cmsStore.subscribe((data) => {
      const next = data?.communityGroups || cmsStore.getCommunityGroups?.();
      if (Array.isArray(next) && next.length > 0) {
        setGroups(next);
      }
    });
  }, []);

  return groups;
}

export function useLiveSponsors() {
  const [sponsors, setSponsors] = useState(() => {
    const list = cmsStore.getSponsors?.();
    return Array.isArray(list) && list.length > 0 ? list : sponsorsList;
  });

  useEffect(() => {
    return cmsStore.subscribe((data) => {
      const next = data?.sponsors || cmsStore.getSponsors?.();
      if (Array.isArray(next) && next.length > 0) {
        setSponsors(next);
      }
    });
  }, []);

  return sponsors;
}

