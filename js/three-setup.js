// three-setup.js - 3D Background and Body

let scene, camera, renderer, particlesMesh;

function initThreeBackground() {
    const canvas = document.getElementById('bg-canvas');
    if(!canvas) return;

    // Scene
    scene = new THREE.Scene();

    // Camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 30;

    // Renderer
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    // Particles (Simulating DNA / Cells)
    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = 1500;
    
    const posArray = new Float32Array(particlesCount * 3);
    const colorArray = new Float32Array(particlesCount * 3);

    const color1 = new THREE.Color(0x00ffff); // Cyan
    const color2 = new THREE.Color(0x0044ff); // Deep blue

    for(let i = 0; i < particlesCount * 3; i+=3) {
        // Random positions
        posArray[i] = (Math.random() - 0.5) * 100;
        posArray[i+1] = (Math.random() - 0.5) * 100;
        posArray[i+2] = (Math.random() - 0.5) * 100;

        // Mixed colors
        const mixedColor = color1.clone().lerp(color2, Math.random());
        colorArray[i] = mixedColor.r;
        colorArray[i+1] = mixedColor.g;
        colorArray[i+2] = mixedColor.b;
    }

    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

    const particlesMaterial = new THREE.PointsMaterial({
        size: 0.1,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    });

    particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particlesMesh);

    // Resize Handler
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Animation Loop
    const animate = () => {
        requestAnimationFrame(animate);
        
        // Slow rotation for ambient feel
        particlesMesh.rotation.y += 0.001;
        particlesMesh.rotation.x += 0.0005;

        renderer.render(scene, camera);
    };

    animate();
}

// Setup background immediately
initThreeBackground();

// --- Reactive Visuals ---

window.updateTwinVisuals = function(overallHealth, hydrationScore) {
    if (!particlesMesh) return;
    
    // Change particle color based on hydration
    const geometry = particlesMesh.geometry;
    const colors = geometry.attributes.color.array;
    const count = colors.length / 3;
    
    const colorGood = new THREE.Color(0x00ffff); // Cyan
    const colorBad = new THREE.Color(0xff8800);  // Orange
    
    // Map hydration (0-100) to a lerp value
    const factor = Math.max(0, Math.min(1, hydrationScore / 100));
    
    const targetColor = colorBad.clone().lerp(colorGood, factor);
    
    for(let i = 0; i < count; i++) {
        // Slightly randomize to keep texture
        const mixed = targetColor.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.2);
        colors[i * 3] = mixed.r;
        colors[i * 3 + 1] = mixed.g;
        colors[i * 3 + 2] = mixed.b;
    }
    geometry.attributes.color.needsUpdate = true;
    
    // Change rotation speed based on overall health
    const targetSpeed = 0.0005 + (overallHealth / 100) * 0.002;
    gsap.to(particlesMesh.rotation, {
        x: "+=" + targetSpeed,
        y: "+=" + targetSpeed,
        duration: 2,
        ease: "power2.out"
    });
};

window.triggerSimulationPulse = function(isPositive) {
    if (!particlesMesh) return;
    
    const originalOpacity = particlesMesh.material.opacity;
    const pulseOpacity = isPositive ? 1.0 : 0.4;
    
    gsap.to(particlesMesh.material, {
        opacity: pulseOpacity,
        duration: 0.2,
        yoyo: true,
        repeat: 1,
        onComplete: () => {
            particlesMesh.material.opacity = originalOpacity;
        }
    });
};
