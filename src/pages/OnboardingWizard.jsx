import { useState } from 'react';
import { calculateBMI } from '../utils/calculations';
import {
  PROVENANCE_CATEGORIES,
  buildFieldProvenanceMap,
} from '../utils/profileSchema';
import { IconArrowLeft, IconArrowRight, IconCheck, IconDocument } from '../components/Icons';

const STEPS = [
  { id: 1, code: '01', label: 'Basic Info' },
  { id: 2, code: '02', label: 'Lifestyle' },
  { id: 3, code: '03', label: 'Medical' },
  { id: 4, code: '04', label: 'Nutrition' },
  { id: 5, code: '05', label: 'Reports' },
];

const MEDICAL_CONDITIONS = ['Diabetes', 'Hypertension', 'Asthma', 'Heart Disease'];

/**
 * 5-step Onboarding Wizard using controlled React form state.
 * Preserves all existing fields and calculations in the botanical editorial design system.
 */
export default function OnboardingWizard({ initialProfile, onComplete, onCancel }) {
  const [currentStep, setCurrentStep] = useState(1);

  const [formData, setFormData] = useState({
    basic: { ...initialProfile.basic },
    lifestyle: { ...initialProfile.lifestyle },
    medical: {
      conditions: [...(initialProfile.medical?.conditions || [])],
    },
    nutrition: { ...initialProfile.nutrition },
  });

  const [fieldProvenance, setFieldProvenance] = useState(() =>
    buildFieldProvenanceMap(
      initialProfile?.provenance,
      initialProfile?.onboardingComplete
        ? PROVENANCE_CATEGORIES.USER
        : PROVENANCE_CATEGORIES.DEFAULT
    )
  );
  const [confirmAllDefaults, setConfirmAllDefaults] = useState(false);

  const untouchedDefaultCount = Object.values(fieldProvenance).filter(
    (status) => status === PROVENANCE_CATEGORIES.DEFAULT
  ).length;

  const liveBmi = calculateBMI(formData.basic.weight, formData.basic.height);
  const progressPercent = (currentStep / STEPS.length) * 100;

  const updateSectionField = (section, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
    setFieldProvenance((prev) => ({
      ...prev,
      [`${section}.${field}`]: PROVENANCE_CATEGORIES.USER,
    }));
  };

  const toggleCondition = (condition) => {
    setFormData((prev) => {
      const exists = prev.medical.conditions.includes(condition);
      const updated = exists
        ? prev.medical.conditions.filter((item) => item !== condition)
        : [...prev.medical.conditions, condition];

      return {
        ...prev,
        medical: { ...prev.medical, conditions: updated },
      };
    });
    setFieldProvenance((prev) => ({
      ...prev,
      'medical.conditions': PROVENANCE_CATEGORIES.USER,
    }));
  };

  const handleNext = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep((step) => step + 1);
      return;
    }
    onComplete({
      ...formData,
      fieldProvenance,
      confirmAllDefaults,
    });
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((step) => step - 1);
    }
  };

  return (
    <section className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-obsidian/70 p-4 backdrop-blur-md">
      <div className="bio-surface relative z-10 w-full max-w-2xl rounded-3xl p-6 text-obsidian sm:p-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/15 pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-moss">
              {untouchedDefaultCount > 0
                ? `Sample Baseline Pre-Filled (${untouchedDefaultCount} Default Fields)`
                : 'BioTwin Calibration Protocol'}
            </div>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-obsidian">
              Initialize Profile{' '}
              <span className="font-serif text-[1.08em] font-normal italic text-forest">
                Matrix
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-forest/20 bg-sage/50 px-3 py-1 font-mono text-xs text-forest">
              0{currentStep} / 0{STEPS.length}
            </span>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-full border border-forest/20 px-3 py-1 font-mono text-xs text-moss transition hover:border-forest hover:text-obsidian"
              >
                ESC
              </button>
            )}
          </div>
        </div>

        {/* Step Progress Indicators */}
        <div className="mt-5">
          <div className="mb-3 grid grid-cols-5 gap-2">
            {STEPS.map((step) => {
              const isActive = step.id === currentStep;
              const isDone = step.id < currentStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={`rounded-xl border px-2.5 py-2 text-left transition ${
                    isActive
                      ? 'border-forest bg-forest text-ivory'
                      : isDone
                        ? 'border-forest/25 bg-lime/45 text-forest'
                        : 'border-forest/12 bg-ivory text-moss hover:border-forest/30 hover:text-obsidian'
                  }`}
                >
                  <div className="font-mono text-[10px] opacity-80">{step.code}</div>
                  <div className="truncate text-xs font-medium">{step.label}</div>
                </button>
              );
            })}
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-sage">
            <div
              className="h-full rounded-full bg-forest transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Step Body */}
        <div className="mt-6 min-h-[270px]">
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-obsidian">Basic Anthropometrics</h3>
                <span className="rounded-full bg-sage/60 px-3 py-1 font-mono text-xs tabular-nums text-forest">
                  BMI (m/h²) = {liveBmi || '--'} kg/m²
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">Full Name</span>
                  <input
                    type="text"
                    className="bio-input"
                    value={formData.basic.name}
                    onChange={(e) => updateSectionField('basic', 'name', e.target.value)}
                    placeholder="Full Name"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">Age (Years)</span>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    className="bio-input"
                    value={formData.basic.age}
                    onChange={(e) => updateSectionField('basic', 'age', e.target.value)}
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">
                    Biological Sex
                  </span>
                  <select
                    className="bio-input"
                    value={formData.basic.gender}
                    onChange={(e) => updateSectionField('basic', 'gender', e.target.value)}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">Blood Group</span>
                  <select
                    className="bio-input"
                    value={formData.basic.bloodGroup}
                    onChange={(e) => updateSectionField('basic', 'bloodGroup', e.target.value)}
                  >
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">Height (cm)</span>
                  <input
                    type="number"
                    min="50"
                    max="260"
                    className="bio-input"
                    value={formData.basic.height}
                    onChange={(e) => updateSectionField('basic', 'height', e.target.value)}
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">Weight (kg)</span>
                  <input
                    type="number"
                    min="15"
                    max="350"
                    className="bio-input"
                    value={formData.basic.weight}
                    onChange={(e) => updateSectionField('basic', 'weight', e.target.value)}
                  />
                </label>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-obsidian">Daily Lifestyle Telemetry</h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">
                    Sleep (Hours / Night)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    className="bio-input"
                    value={formData.lifestyle.sleep}
                    onChange={(e) => updateSectionField('lifestyle', 'sleep', e.target.value)}
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">Daily Steps</span>
                  <input
                    type="number"
                    step="250"
                    min="0"
                    max="100000"
                    className="bio-input"
                    value={formData.lifestyle.steps}
                    onChange={(e) => updateSectionField('lifestyle', 'steps', e.target.value)}
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">
                    Water Intake (Liters)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="15"
                    className="bio-input"
                    value={formData.lifestyle.water}
                    onChange={(e) => updateSectionField('lifestyle', 'water', e.target.value)}
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">
                    Exercise (Days / Week)
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="7"
                    className="bio-input"
                    value={formData.lifestyle.exercise}
                    onChange={(e) => updateSectionField('lifestyle', 'exercise', e.target.value)}
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-forest/15 bg-ivory p-4">
                <div className="mb-2.5 flex items-center justify-between font-mono text-xs">
                  <span className="text-moss">PERCEIVED STRESS LEVEL</span>
                  <span className="font-semibold tabular-nums text-forest">
                    {formData.lifestyle.stress} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={formData.lifestyle.stress}
                  onChange={(e) => updateSectionField('lifestyle', 'stress', e.target.value)}
                  aria-label="Perceived stress level from 1 to 10"
                  className="bio-slider"
                />
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-obsidian">Medical History Markers</h3>
                <p className="mt-1 text-xs text-moss">
                  Select any existing conditions to record in your personal profile (optional).
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {MEDICAL_CONDITIONS.map((condition) => {
                  const checked = formData.medical.conditions.includes(condition);
                  return (
                    <label
                      key={condition}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3.5 text-sm transition ${
                        checked
                          ? 'border-forest bg-sage/55 font-medium text-obsidian'
                          : 'border-forest/15 bg-white text-moss hover:border-forest/35 hover:text-obsidian'
                      }`}
                    >
                      <span>{condition}</span>
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCondition(condition)}
                          className="sr-only"
                        />
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${
                            checked
                              ? 'border-forest bg-forest text-lime'
                              : 'border-forest/30 bg-ivory'
                          }`}
                        >
                          {checked && <IconCheck className="h-3.5 w-3.5" />}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-obsidian">Nutrition Baseline</h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">
                    Dietary Pattern
                  </span>
                  <select
                    className="bio-input"
                    value={formData.nutrition.diet}
                    onChange={(e) => updateSectionField('nutrition', 'diet', e.target.value)}
                  >
                    <option value="mixed">Mixed</option>
                    <option value="vegetarian">Vegetarian</option>
                    <option value="vegan">Vegan</option>
                  </select>
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono uppercase tracking-wide text-moss">
                    Refined Sugar Intake
                  </span>
                  <select
                    className="bio-input"
                    value={formData.nutrition.sugar}
                    onChange={(e) => updateSectionField('nutrition', 'sugar', e.target.value)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-obsidian">Medical Reports Slot</h3>
                <p className="mt-1 text-xs text-moss">
                  Visual placeholder for Phase 2+ PDF parsing and lab report extraction.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-forest/30 bg-sage/35 px-6 py-10 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-ivory text-forest">
                  <IconDocument className="h-5 w-5" />
                </div>
                <p className="text-base font-semibold text-obsidian">
                  PDF Report Upload — Coming in Phase 2
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-moss">
                  Phase 1 establishes your React profile foundation without fabricating report
                  extractions. Click &ldquo;Complete Setup&rdquo; below to launch your dashboard.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sample Provenance Confirmation */}
        {untouchedDefaultCount > 0 && (
          <div className="mt-5 rounded-2xl border border-forest/15 bg-ivory p-4">
            <label className="flex cursor-pointer items-start gap-3 text-xs text-moss">
              <input
                type="checkbox"
                checked={confirmAllDefaults}
                onChange={(e) => setConfirmAllDefaults(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                {untouchedDefaultCount} pre-filled sample field(s) remain unedited. Untouched
                fields stay marked as <strong className="text-obsidian">sample defaults</strong>{' '}
                unless you edit them or check this box to confirm they reflect your own data.
              </span>
            </label>
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-6 flex items-center justify-between border-t border-forest/15 pt-5">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStep === 1}
            className="inline-flex items-center gap-2 rounded-full border border-forest/20 px-4 py-2.5 text-xs font-medium text-forest transition hover:border-forest hover:bg-sage/40 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-medium text-ivory transition hover:bg-obsidian"
          >
            <span>{currentStep === STEPS.length ? 'Complete Setup' : 'Next Step'}</span>
            <IconArrowRight className="h-3.5 w-3.5 text-lime" />
          </button>
        </div>
      </div>
    </section>
  );
}
