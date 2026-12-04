// onboarding.js - Wizard Logic

document.addEventListener('DOMContentLoaded', () => {
    let currentStep = 1;
    const totalSteps = 5;
    const wizardOverlay = document.getElementById('onboarding-overlay');
    const landingPage = document.getElementById('landing-page');
    const scanOverlay = document.getElementById('scan-overlay');
    const mainDashboard = document.getElementById('main-dashboard');
    
    const nextBtn = document.getElementById('wizard-next');
    const prevBtn = document.getElementById('wizard-prev');
    const stepIndicator = document.getElementById('current-step');
    const steps = document.querySelectorAll('.wizard-step');

    // Bypass landing page if onboarding is already complete
    if (window.appState && window.appState.state.onboardingComplete) {
        landingPage.classList.add('hidden');
        landingPage.classList.remove('active');
        mainDashboard.classList.remove('hidden');
        mainDashboard.classList.add('active');
        // Render UI from state (handled in app.js)
        return;
    }

    const showStep = (stepNum) => {
        steps.forEach((s, idx) => {
            if (idx + 1 === stepNum) {
                s.classList.add('active-step');
                s.classList.remove('hidden');
            } else {
                s.classList.remove('active-step');
                s.classList.add('hidden');
            }
        });
        
        stepIndicator.innerText = stepNum;
        
        if (stepNum === 1) {
            prevBtn.classList.add('hidden');
        } else {
            prevBtn.classList.remove('hidden');
        }

        if (stepNum === totalSteps) {
            nextBtn.innerText = "Complete Setup";
        } else {
            nextBtn.innerText = "Next Step";
        }
    };

    nextBtn.addEventListener('click', () => {
        if (currentStep < totalSteps) {
            currentStep++;
            showStep(currentStep);
        } else {
            // Save all data to state
            saveOnboardingData();
            
            // Hide wizard
            gsap.to(wizardOverlay, {
                opacity: 0,
                duration: 0.5,
                onComplete: () => {
                    wizardOverlay.classList.add('hidden');
                    // Trigger scan
                    if(typeof window.triggerScanAnimation === 'function') {
                        window.triggerScanAnimation(scanOverlay, mainDashboard);
                    }
                }
            });
        }
    });

    prevBtn.addEventListener('click', () => {
        if (currentStep > 1) {
            currentStep--;
            showStep(currentStep);
        }
    });

    // Override original initialize button to show wizard
    const initBtn = document.getElementById('initialize-btn');
    if (initBtn) {
        initBtn.replaceWith(initBtn.cloneNode(true)); // Remove old listeners
        document.getElementById('initialize-btn').addEventListener('click', () => {
            gsap.to(landingPage, {
                opacity: 0,
                duration: 0.5,
                onComplete: () => {
                    landingPage.classList.remove('active');
                    landingPage.classList.add('hidden');
                    wizardOverlay.classList.remove('hidden');
                    gsap.fromTo(wizardOverlay, {opacity: 0}, {opacity: 1, duration: 0.5});
                }
            });
        });
    }

    function saveOnboardingData() {
        const state = window.appState;
        if (!state) return;

        state.updateState('basic', 'name', document.getElementById('ob-name').value || "User");
        state.updateState('basic', 'age', document.getElementById('ob-age').value || 28);
        state.updateState('basic', 'gender', document.getElementById('ob-gender').value);
        state.updateState('basic', 'height', document.getElementById('ob-height').value);
        state.updateState('basic', 'weight', document.getElementById('ob-weight').value);
        state.updateState('basic', 'bloodGroup', document.getElementById('ob-blood').value);

        state.updateState('lifestyle', 'sleep', document.getElementById('ob-sleep').value);
        state.updateState('lifestyle', 'steps', document.getElementById('ob-steps').value);
        state.updateState('lifestyle', 'water', document.getElementById('ob-water').value);
        state.updateState('lifestyle', 'stress', document.getElementById('ob-stress').value);

        state.updateState('nutrition', 'diet', document.getElementById('ob-diet').value);
        state.updateState('nutrition', 'sugar', document.getElementById('ob-sugar').value);

        // Conditions
        const conditions = Array.from(document.querySelectorAll('.ob-condition:checked')).map(cb => cb.value);
        state.updateState('medical', 'conditions', conditions);

        state.updateState(null, 'onboardingComplete', true);
        state.addTimelineEvent("BioTwin Initialized", "Initial health profile captured and digital twin activated.");
    }
});
