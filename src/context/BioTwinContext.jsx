import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { computeAllMetrics } from '../utils/calculations';
import {
  PHASE1_DEFAULT_PROFILE,
  PROVENANCE_CATEGORIES,
  SCHEMA_VERSION,
  SECTION_FIELD_PATHS,
  buildFieldProvenanceMap,
  deriveSectionProvenance,
  migrateProfile,
} from '../utils/profileSchema';
import { evaluateBioTwinIntelligence } from '../engine';

const STORAGE_KEY = 'biotwin_state';

// Default sample profile structure matching original js/state.js
export const defaultProfile = {
  onboardingComplete: PHASE1_DEFAULT_PROFILE.onboardingComplete,
  basic: { ...PHASE1_DEFAULT_PROFILE.basic },
  lifestyle: { ...PHASE1_DEFAULT_PROFILE.lifestyle },
  medical: { conditions: [...PHASE1_DEFAULT_PROFILE.medical.conditions] },
  nutrition: { ...PHASE1_DEFAULT_PROFILE.nutrition },
  timeline: [],
};

// Safely load and non-destructively migrate persisted localStorage data to Schema v2
export function loadInitialProfile(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return migrateProfile(null);
    return migrateProfile(raw);
  } catch {
    return migrateProfile(null);
  }
}

/**
 * Updates a single profile field and marks ONLY that field as user_reported,
 * preserving default_baseline/user_reported status on all untouched fields.
 */
export function applyFieldUpdateToProfile(
  prev,
  category,
  key,
  value,
  nowIso = new Date().toISOString()
) {
  const fallbackOrigin = prev?.onboardingComplete
    ? PROVENANCE_CATEGORIES.USER
    : PROVENANCE_CATEGORIES.DEFAULT;
  const nextFields = buildFieldProvenanceMap(prev?.provenance, fallbackOrigin);
  const fieldPath = `${category}.${key}`;

  if (Object.prototype.hasOwnProperty.call(nextFields, fieldPath)) {
    nextFields[fieldPath] = PROVENANCE_CATEGORIES.USER;
  }

  return {
    ...prev,
    schemaVersion: SCHEMA_VERSION,
    [category]: {
      ...(prev?.[category] || {}),
      [key]: value,
    },
    meta: {
      ...(prev?.meta || {}),
      updatedAt: nowIso,
    },
    provenance: {
      ...(prev?.provenance || {}),
      basic: deriveSectionProvenance(nextFields, 'basic'),
      lifestyle: deriveSectionProvenance(nextFields, 'lifestyle'),
      medical: deriveSectionProvenance(nextFields, 'medical'),
      nutrition: deriveSectionProvenance(nextFields, 'nutrition'),
      fields: nextFields,
    },
  };
}

function valuesDiffer(prevVal, nextVal) {
  if (Array.isArray(prevVal) || Array.isArray(nextVal)) {
    const a = Array.isArray(prevVal) ? prevVal : [];
    const b = Array.isArray(nextVal) ? nextVal : [];
    return JSON.stringify(a) !== JSON.stringify(b);
  }
  return String(prevVal ?? '') !== String(nextVal ?? '');
}

/**
 * Applies onboarding submission without automatically converting untouched
 * default_baseline fields into user_reported.
 */
export function applyOnboardingToProfile(prev, formData, now = new Date()) {
  const nowIso = now.toISOString();
  const timestamp = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const fallbackOrigin = prev?.onboardingComplete
    ? PROVENANCE_CATEGORIES.USER
    : PROVENANCE_CATEGORIES.DEFAULT;
  const baseFields = buildFieldProvenanceMap(prev?.provenance, fallbackOrigin);
  const incomingFields = formData?.fieldProvenance;
  const confirmAllUntouched = Boolean(formData?.confirmAllDefaults);
  const nextFields = { ...baseFields };

  for (const [section, paths] of Object.entries(SECTION_FIELD_PATHS)) {
    for (const fieldPath of paths) {
      const [, key] = fieldPath.split('.');
      if (confirmAllUntouched) {
        nextFields[fieldPath] = PROVENANCE_CATEGORIES.USER;
      } else if (
        incomingFields &&
        (incomingFields[fieldPath] === PROVENANCE_CATEGORIES.USER ||
          incomingFields[fieldPath] === PROVENANCE_CATEGORIES.DEFAULT)
      ) {
        nextFields[fieldPath] = incomingFields[fieldPath];
      } else if (valuesDiffer(prev?.[section]?.[key], formData?.[section]?.[key])) {
        nextFields[fieldPath] = PROVENANCE_CATEGORIES.USER;
      }
    }
  }

  return migrateProfile(
    {
      ...prev,
      basic: { ...(prev?.basic || {}), ...(formData?.basic || {}) },
      lifestyle: { ...(prev?.lifestyle || {}), ...(formData?.lifestyle || {}) },
      medical: {
        ...(prev?.medical || {}),
        conditions: Array.isArray(formData?.medical?.conditions)
          ? [...formData.medical.conditions]
          : [...(prev?.medical?.conditions || [])],
      },
      nutrition: { ...(prev?.nutrition || {}), ...(formData?.nutrition || {}) },
      onboardingComplete: true,
      meta: {
        ...(prev?.meta || {}),
        updatedAt: nowIso,
      },
      provenance: {
        ...(prev?.provenance || {}),
        basic: deriveSectionProvenance(nextFields, 'basic'),
        lifestyle: deriveSectionProvenance(nextFields, 'lifestyle'),
        medical: deriveSectionProvenance(nextFields, 'medical'),
        nutrition: deriveSectionProvenance(nextFields, 'nutrition'),
        fields: nextFields,
      },
      timeline: [
        {
          id: now.getTime(),
          date: timestamp,
          title: 'BioTwin Initialized',
          description: 'Initial biometric baseline captured and twin interface synchronized.',
          isHealthy: true,
        },
        ...(Array.isArray(prev?.timeline) ? prev.timeline : []),
      ],
    },
    { now: nowIso }
  );
}

const BioTwinContext = createContext(null);

export function BioTwinProvider({ children }) {
  const [profile, setProfile] = useState(() => loadInitialProfile());

  // Sync profile changes to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [profile]);

  // Phase 1 metrics preserved identically alongside Phase 2 deterministic intelligence
  const metrics = useMemo(() => computeAllMetrics(profile), [profile]);
  const intelligence = useMemo(() => evaluateBioTwinIntelligence(profile), [profile]);

  // Update a field inside a profile category (basic, lifestyle, medical, nutrition)
  const updateField = (category, key, value) => {
    setProfile((prev) => applyFieldUpdateToProfile(prev, category, key, value));
  };

  // Save onboarding data without erasing existing timeline/metadata or untouched default provenance
  const completeOnboarding = (formData) => {
    setProfile((prev) => applyOnboardingToProfile(prev, formData));
  };

  // Reset stored profile back to defaults
  const resetProfile = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors in restricted environments
    }
    setProfile(migrateProfile(null));
  };

  const value = {
    profile,
    metrics,
    intelligence,
    updateField,
    completeOnboarding,
    resetProfile,
  };

  return <BioTwinContext.Provider value={value}>{children}</BioTwinContext.Provider>;
}

// Custom hook for clean access to BioTwin state across components
export function useBioTwin() {
  const context = useContext(BioTwinContext);
  if (!context) {
    throw new Error('useBioTwin must be used inside a BioTwinProvider.');
  }
  return context;
}
