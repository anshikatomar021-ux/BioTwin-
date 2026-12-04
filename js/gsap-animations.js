// gsap-animations.js - Scan Sequence and UI Animations

window.triggerScanAnimation = function(scanOverlay, mainDashboard) {
    // Show overlay
    scanOverlay.style.display = 'flex';
    scanOverlay.style.opacity = '1';

    const timeline = gsap.timeline({
        onComplete: () => {
            // Hide scan overlay
            gsap.to(scanOverlay, {
                opacity: 0,
                duration: 0.5,
                onComplete: () => {
                    scanOverlay.style.display = 'none';
                    // Show main dashboard
                    mainDashboard.classList.remove('hidden');
                    mainDashboard.classList.add('active');
                    
                    // Animate dashboard elements in
                    gsap.from('.sidebar', { x: -50, opacity: 0, duration: 0.8, ease: "power3.out" });
                    gsap.from('.right-panels', { x: 50, opacity: 0, duration: 0.8, ease: "power3.out" });
                    gsap.from('.center-stage', { scale: 0.9, opacity: 0, duration: 1, ease: "back.out(1.7)" });
                    
                    // Initialize charts after a short delay
                    if(typeof window.initCharts === 'function') {
                        setTimeout(window.initCharts, 500);
                    }
                }
            });
        }
    });

    // Scanner Line Animation
    timeline.to('.scanner-line', {
        opacity: 1,
        duration: 0.2
    })
    .to('.scanner-line', {
        top: '120%',
        duration: 2.5,
        ease: "power1.inOut"
    }, 0) // Start at same time

    // Text Updates
    const loadingText = document.getElementById('loading-text');
    const texts = [
        "Analyzing...",
        "Reading Biometrics...",
        "Building Digital Twin...",
        "Synchronizing DNA...",
        "Prediction Engine Activated..."
    ];

    let textTime = 2.5 / texts.length;
    
    texts.forEach((text, i) => {
        timeline.to(loadingText, {
            text: text, // Requires GSAP TextPlugin
            duration: 0,
            delay: (i === 0) ? 0 : textTime
        }, i * textTime);
    });
};
