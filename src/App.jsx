import { useState } from 'react';
import { BioTwinProvider, useBioTwin } from './context/BioTwinContext';
import ScanOverlay from './components/ScanOverlay';
import LandingPage from './pages/LandingPage';
import OnboardingWizard from './pages/OnboardingWizard';
import DashboardPage from './pages/DashboardPage';

function BioTwinShell() {
  const { profile, completeOnboarding } = useBioTwin();

  // Start directly on dashboard if user has already completed onboarding
  const [stage, setStage] = useState(() =>
    profile.onboardingComplete ? 'dashboard' : 'landing'
  );

  const handleOnboardingComplete = (formData) => {
    completeOnboarding(formData);
    setStage('scanning');
  };

  return (
    <div className="relative min-h-screen w-full bg-ivory text-obsidian">
      {stage === 'landing' && (
        <LandingPage
          hasProfile={profile.onboardingComplete}
          onInitialize={() => setStage('onboarding')}
          onOpenDashboard={() => setStage('dashboard')}
        />
      )}

      {stage === 'onboarding' && (
        <OnboardingWizard
          initialProfile={profile}
          onComplete={handleOnboardingComplete}
          onCancel={() =>
            setStage(profile.onboardingComplete ? 'dashboard' : 'landing')
          }
        />
      )}

      {stage === 'scanning' && (
        <ScanOverlay onComplete={() => setStage('dashboard')} />
      )}

      {stage === 'dashboard' && (
        <DashboardPage
          onEditProfile={() => setStage('onboarding')}
          onViewLanding={() => setStage('landing')}
          onResetComplete={() => setStage('landing')}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <BioTwinProvider>
      <BioTwinShell />
    </BioTwinProvider>
  );
}
