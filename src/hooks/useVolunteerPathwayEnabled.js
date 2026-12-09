import { useState, useEffect } from 'react';
import { getSiteFeatures, subscribeToSiteFeatures, isVolunteerPathwayEnabled } from '../services/siteFeaturesStore';

export function useVolunteerPathwayState() {
  const [features, setFeatures] = useState(() => getSiteFeatures());

  useEffect(() => {
    return subscribeToSiteFeatures((next) => {
      setFeatures(next || getSiteFeatures());
    });
  }, []);

  return {
    enabled: isVolunteerPathwayEnabled(features),
    disabledMessage:
      features?.volunteerPathway?.disabledMessage ||
      'Volunteer applications and pathways are currently paused. Please check back soon or contact our Community Resource Center for upcoming opportunities.'
  };
}
