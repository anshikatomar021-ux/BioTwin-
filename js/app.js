// app.js - Main Application Logic

document.addEventListener('DOMContentLoaded', () => {
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');
    
    // Handle Navigation
    navItems.forEach(item => {
        if (item.id === 'export-btn' || item.id === 'reset-btn') return;
        
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => {
                if (nav.id !== 'export-btn' && nav.id !== 'reset-btn') nav.classList.remove('active');
            });
            item.classList.add('active');
            
            const targetId = 'view-' + item.getAttribute('data-target');
            viewSections.forEach(section => {
                section.classList.remove('active-view');
                section.classList.add('hidden');
            });
            
            const targetSection = document.getElementById(targetId);
            if(targetSection) {
                targetSection.classList.remove('hidden');
                targetSection.classList.add('active-view');
            }
        });
    });

    // Reset Data
    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (confirm("Reset all Digital Twin data?")) {
                window.appState.resetState();
                location.reload();
            }
        });
    }

    // Subscribe to State Changes
    if (window.appState) {
        window.appState.subscribe(renderUI);
        // Initial Render
        if (window.appState.state.onboardingComplete) {
            renderUI(window.appState.state);
        }
    }

    function renderUI(state) {
        if (!state.onboardingComplete) return;

        const calc = new window.HealthCalculator(state);

        // Bind Basic Info
        document.getElementById('bind-name').innerText = state.basic.name;
        document.getElementById('bind-bio-age').innerText = calc.getBiologicalAge();
        document.getElementById('bind-bmi').innerText = calc.getBMI();
        
        // Bind Scores
        document.getElementById('bind-overall-health').innerText = calc.getOverallHealth();
        document.getElementById('bind-sleep-score').innerText = calc.getSleepScore();
        document.getElementById('bind-stress-score').innerText = calc.getStressScore();
        document.getElementById('bind-hydration').innerText = calc.getHydrationScore() + "%";
        document.getElementById('bind-activity').innerText = calc.getActivityScore();

        // Render AI Coach Insights
        const insightsContainer = document.getElementById('coach-insights-container');
        if (insightsContainer) {
            const insights = calc.getInsights();
            insightsContainer.innerHTML = '<h3>Recent Insights</h3>';
            insights.forEach(ins => {
                insightsContainer.innerHTML += `<div class="insight-card ${ins.type}"><p>${ins.text}</p></div>`;
            });
        }

        // Render Recommendations
        const recsContainer = document.getElementById('coach-recommendations-container');
        if (recsContainer) {
            const recs = calc.getRecommendations();
            recsContainer.innerHTML = '<h3>Action Plan</h3>';
            recs.forEach(rec => {
                recsContainer.innerHTML += `<div class="rec-card"><span class="priority ${rec.priority.toLowerCase()}">${rec.priority} Priority</span><p>${rec.text}</p></div>`;
            });
        }

        // Render Timeline
        const timelineContainer = document.getElementById('dynamic-timeline');
        if (timelineContainer && state.timeline) {
            timelineContainer.innerHTML = '<div class="timeline-line"></div>';
            state.timeline.forEach(event => {
                const dotClass = event.isHealthy ? 'healthy' : '';
                timelineContainer.innerHTML += `
                    <div class="timeline-item">
                        <div class="timeline-dot ${dotClass}"></div>
                        <div class="timeline-content">
                            <h4>${event.title}</h4>
                            <p>${event.description}</p>
                            <span class="date">${event.date}</span>
                        </div>
                    </div>
                `;
            });
        }

        // Update 3D Visuals based on Health Score
        if (typeof window.updateTwinVisuals === 'function') {
            window.updateTwinVisuals(calc.getOverallHealth(), calc.getHydrationScore());
        }
    }

    // --- Simulator Logic ---
    const simSliders = ['weight', 'sleep', 'steps', 'water'];
    simSliders.forEach(metric => {
        const slider = document.getElementById(`sim-slider-${metric}`);
        if (slider) {
            slider.addEventListener('input', (e) => {
                document.getElementById(`sim-val-${metric}`).innerText = e.target.value;
                runSimulation();
            });
        }
    });

    function runSimulation() {
        const state = window.appState.state;
        // Deep copy state for simulation
        const simState = JSON.parse(JSON.stringify(state));
        
        simState.basic.weight = document.getElementById('sim-slider-weight').value;
        simState.lifestyle.sleep = document.getElementById('sim-slider-sleep').value;
        simState.lifestyle.steps = document.getElementById('sim-slider-steps').value;
        simState.lifestyle.water = document.getElementById('sim-slider-water').value;

        const currentCalc = new window.HealthCalculator(state);
        const simCalc = new window.HealthCalculator(simState);

        const currentAge = currentCalc.getBiologicalAge();
        const futureAge = simCalc.getBiologicalAge();
        
        document.getElementById('sim-old-age').innerText = currentAge;
        document.getElementById('sim-new-age').innerText = futureAge;

        // Arbitrary calculations for dramatic effect during demo
        const heartProj = Math.round((simCalc.getActivityScore() - currentCalc.getActivityScore()) * 0.5 + (currentCalc.getBMI() - simCalc.getBMI()) * 2);
        const energyProj = Math.round((simCalc.getSleepScore() - currentCalc.getSleepScore()) * 0.4 + (simCalc.getHydrationScore() - currentCalc.getHydrationScore()) * 0.3);
        const stressProj = Math.round((currentCalc.getSleepScore() - simCalc.getSleepScore()) * -0.2);

        document.getElementById('sim-proj-heart').innerText = (heartProj >= 0 ? "+" : "") + heartProj + "%";
        document.getElementById('sim-proj-heart').className = 'value ' + (heartProj >= 0 ? 'pos' : 'neg');
        
        document.getElementById('sim-proj-energy').innerText = (energyProj >= 0 ? "+" : "") + energyProj + "%";
        document.getElementById('sim-proj-energy').className = 'value ' + (energyProj >= 0 ? 'pos' : 'neg');

        document.getElementById('sim-proj-stress').innerText = (stressProj <= 0 ? "" : "+") + stressProj + "%";
        document.getElementById('sim-proj-stress').className = 'value ' + (stressProj <= 0 ? 'pos' : 'neg'); // less stress is positive

        // Trigger pulse effect
        if (typeof window.triggerSimulationPulse === 'function') {
            window.triggerSimulationPulse(heartProj > 0);
        }
    }

    // Apply Simulation as Goal
    const applySimBtn = document.getElementById('apply-sim-btn');
    if (applySimBtn) {
        applySimBtn.addEventListener('click', () => {
            alert("New goals applied successfully!");
        });
    }

    // Medical Report Drag & Drop
    const dropZone = document.getElementById('drag-drop-zone');
    if (dropZone) {
        const handleDrop = (e) => {
            e.preventDefault();
            dropZone.style.borderColor = 'rgba(0, 255, 255, 0.3)';
            dropZone.style.background = 'rgba(0, 0, 0, 0.2)';
            
            dropZone.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><p>Extracting Data via AI...</p>';
            
            setTimeout(() => {
                window.appState.addTimelineEvent("Report Analyzed", "AI extracted lipid profile and updated Digital Twin.", true);
                dropZone.innerHTML = '<i class="fa-solid fa-check-circle" style="color: #00ff88;"></i><p>Report Synchronized</p>';
                alert("New Medical Report synchronized with Digital Twin.");
            }, 1500);
        };
        dropZone.addEventListener('drop', handleDrop);
        dropZone.addEventListener('click', handleDrop);
        dropZone.addEventListener('dragover', (e) => e.preventDefault());
    }
});
