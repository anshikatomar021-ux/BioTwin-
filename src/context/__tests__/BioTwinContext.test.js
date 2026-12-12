import { describe, it, expect } from 'vitest';
import {
  PROVENANCE_CATEGORIES,
  migrateProfile,
  summarizeProfileProvenance,
} from '../../utils/profileSchema';
import {
  applyFieldUpdateToProfile,
  applyOnboardingToProfile,
  loadInitialProfile,
} from '../BioTwinContext';

describe('BioTwinContext provenance & migration', () => {
  it('keeps untouched default_baseline fields as default_baseline after onboarding without confirmation', () => {
    const initial = migrateProfile(null, { now: '2026-12-10T10:00:00.000Z' });
    expect(initial.provenance.basic).toBe(PROVENANCE_CATEGORIES.DEFAULT);

    // User opens onboarding and submits without editing or checking confirmAllDefaults
    const submitted = applyOnboardingToProfile(
      initial,
      {
        basic: { ...initial.basic },
        lifestyle: { ...initial.lifestyle },
        medical: { conditions: [] },
        nutrition: { ...initial.nutrition },
        fieldProvenance: { ...initial.provenance.fields },
        confirmAllDefaults: false,
      },
      new Date('2026-12-10T10:05:00.000Z')
    );

    expect(submitted.onboardingComplete).toBe(true);
    expect(submitted.provenance.basic).toBe(PROVENANCE_CATEGORIES.DEFAULT);
    expect(submitted.provenance.lifestyle).toBe(PROVENANCE_CATEGORIES.DEFAULT);
    expect(submitted.provenance.nutrition).toBe(PROVENANCE_CATEGORIES.DEFAULT);
    expect(submitted.provenance.fields['basic.name']).toBe(PROVENANCE_CATEGORIES.DEFAULT);
    expect(summarizeProfileProvenance(submitted.provenance).overallStatus).toBe(
      PROVENANCE_CATEGORIES.DEFAULT
    );
  });

  it('editing one field marks only that field as user_reported without altering other fields', () => {
    const initial = migrateProfile(null, { now: '2026-12-10T10:00:00.000Z' });
    const afterOneEdit = applyFieldUpdateToProfile(
      initial,
      'lifestyle',
      'sleep',
      7.5,
      '2026-12-10T10:02:00.000Z'
    );

    expect(afterOneEdit.lifestyle.sleep).toBe(7.5);
    expect(afterOneEdit.provenance.fields['lifestyle.sleep']).toBe(PROVENANCE_CATEGORIES.USER);
    expect(afterOneEdit.provenance.fields['lifestyle.water']).toBe(PROVENANCE_CATEGORIES.DEFAULT);
    expect(afterOneEdit.provenance.fields['basic.name']).toBe(PROVENANCE_CATEGORIES.DEFAULT);
    expect(afterOneEdit.provenance.lifestyle).toBe(PROVENANCE_CATEGORIES.MIXED);
    expect(afterOneEdit.provenance.basic).toBe(PROVENANCE_CATEGORIES.DEFAULT);

    const summary = summarizeProfileProvenance(afterOneEdit.provenance);
    expect(summary.overallStatus).toBe(PROVENANCE_CATEGORIES.MIXED);
    expect(summary.userReportedCount).toBe(1);
    expect(summary.defaultBaselineCount).toBe(summary.totalTrackedFields - 1);
  });

  it('marks untouched fields user_reported only when explicitly confirmed', () => {
    const initial = migrateProfile(null, { now: '2026-12-10T10:00:00.000Z' });
    const confirmed = applyOnboardingToProfile(
      initial,
      {
        basic: { ...initial.basic },
        lifestyle: { ...initial.lifestyle },
        medical: { conditions: [] },
        nutrition: { ...initial.nutrition },
        fieldProvenance: { ...initial.provenance.fields },
        confirmAllDefaults: true,
      },
      new Date('2026-12-10T10:05:00.000Z')
    );

    expect(confirmed.provenance.basic).toBe(PROVENANCE_CATEGORIES.USER);
    expect(confirmed.provenance.lifestyle).toBe(PROVENANCE_CATEGORIES.USER);
    expect(summarizeProfileProvenance(confirmed.provenance).overallStatus).toBe(
      PROVENANCE_CATEGORIES.USER
    );
  });

  it('preserves existing saved profiles through storage migration and reload', () => {
    const savedV1Profile = {
      onboardingComplete: true,
      basic: { name: 'Meera Nair', age: 31, gender: 'female', height: 160, weight: 55, bloodGroup: 'B+' },
      lifestyle: { exercise: 3, steps: 7500, water: 2.0, sleep: 7.5, stress: 4 },
      medical: { conditions: ['Asthma'] },
      nutrition: { diet: 'vegetarian', sugar: 'low' },
      timeline: [{ id: 1, date: 'Nov 1, 2026', title: 'BioTwin Initialized', description: 'Saved' }],
    };

    const mockStorage = {
      getItem: (key) => (key === 'biotwin_state' ? JSON.stringify(savedV1Profile) : null),
    };

    const loaded = loadInitialProfile(mockStorage);
    expect(loaded.basic.name).toBe('Meera Nair');
    expect(loaded.medical.conditions).toEqual(['Asthma']);
    expect(loaded.timeline).toHaveLength(1);
    expect(loaded.schemaVersion).toBe(2);
    expect(loaded.provenance.basic).toBe(PROVENANCE_CATEGORIES.USER);
  });
});
