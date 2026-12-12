import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildAnatomicalTwin } from '../three/buildAnatomicalTwin';

const CAMERA_PRESETS = {
  hero: { pos: [0.32, 0.14, 5.55], target: [0.06, 0.08, 0], rotY: -0.2 },
  biology: { pos: [-0.22, 0.65, 4.15], target: [0.02, 0.62, 0], rotY: 0.24 },
  mathematics: { pos: [0.82, 0.08, 5.3], target: [0.02, 0.06, 0], rotY: -0.48 },
  computing: { pos: [0.0, 0.14, 5.1], target: [0.1, 0.08, 0], rotY: 0.52 },
  dashboard: { pos: [0.22, 0.12, 5.5], target: [0.04, 0.06, 0], rotY: -0.18 },
};

/**
 * Interactive Three.js biological digital twin canvas with graceful WebGL fallback
 * and automatic reduced-motion + offscreen pause optimisations.
 */
export default function BioTwin3DScene({
  tone = 'dark',
  cameraMode = 'hero',
  focusSystem = 'all', // 'all' | 'neural' | 'vascular' | 'cellular' | 'mathematics'
  overallHealth = 80,
  stressScore = 60,
  hydrationScore = 75,
  className = '',
  interactive = true,
}) {
  const containerRef = useRef(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const stateRef = useRef({
    cameraMode,
    focusSystem,
    overallHealth,
    stressScore,
    hydrationScore,
  });

  useEffect(() => {
    stateRef.current = {
      cameraMode,
      focusSystem,
      overallHealth,
      stressScore,
      hydrationScore,
    };
  }, [cameraMode, focusSystem, overallHealth, stressScore, hydrationScore]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCompactDevice = window.innerWidth < 768 || (navigator.hardwareConcurrency || 4) <= 2;

    let renderer;
    let pmremGenerator;
    let envRT;
    let scene;
    let camera;
    let twin;
    let rafId = null;
    let isVisible = true;

    try {
      const width = container.clientWidth || 480;
      const height = container.clientHeight || 480;

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isCompactDevice,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.4 : 1.75));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = tone === 'light' ? 1.05 : 1.18;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);

      const initialPreset = CAMERA_PRESETS[stateRef.current.cameraMode] || CAMERA_PRESETS.hero;
      camera.position.set(...initialPreset.pos);
      camera.lookAt(...initialPreset.target);

      // Subtle botanical studio environment reflections
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;

      // Studio 3-point lighting calibrated for translucent tissue depth
      const ambient = new THREE.AmbientLight(tone === 'light' ? 0xf4f3eb : 0xd8e3d8, 0.7);
      const keyLight = new THREE.DirectionalLight(0xf4f3eb, tone === 'light' ? 1.8 : 2.1);
      keyLight.position.set(2.8, 3.4, 3.2);

      const rimLight = new THREE.DirectionalLight(0xc8ddb7, tone === 'light' ? 1.3 : 1.85);
      rimLight.position.set(-3.2, 1.4, -2.5);

      const fillLight = new THREE.PointLight(0x263b30, 1.4, 9);
      fillLight.position.set(0, -1.6, 2.0);

      scene.add(ambient, keyLight, rimLight, fillLight);

      twin = buildAnatomicalTwin({
        tone,
        detailScale: isCompactDevice ? 0.65 : 1,
      });
      twin.root.rotation.y = initialPreset.rotY;
      scene.add(twin.root);

      // Smooth pointer parallax state
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, dragging: false, dragOffset: 0 };

      const handlePointerMove = (e) => {
        if (!interactive) return;
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        pointer.targetX = Math.max(-1, Math.min(1, nx));
        pointer.targetY = Math.max(-1, Math.min(1, ny));
      };

      const handlePointerLeave = () => {
        pointer.targetX = 0;
        pointer.targetY = 0;
      };

      if (interactive) {
        container.addEventListener('pointermove', handlePointerMove, { passive: true });
        container.addEventListener('pointerleave', handlePointerLeave, { passive: true });
      }

      // Responsive resize observer
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.max(1, entry.contentRect.width);
          const h = Math.max(1, entry.contentRect.height);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
      resizeObserver.observe(container);

      // Pause rendering while offscreen to conserve battery
      const intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;
        },
        { threshold: 0.05 }
      );
      intersectionObserver.observe(container);

      const currentLookTarget = new THREE.Vector3(...initialPreset.target);
      const desiredPos = new THREE.Vector3();
      const desiredTarget = new THREE.Vector3();
      const cellDummy = new THREE.Object3D();
      const clock = new THREE.Clock();

      const renderFrame = () => {
        rafId = requestAnimationFrame(renderFrame);
        if (!isVisible) return;

        const elapsed = prefersReducedMotion ? 0 : clock.getElapsedTime();
        const {
          cameraMode: activeMode,
          focusSystem: activeFocus,
          overallHealth: healthVal,
          stressScore: stressVal,
          hydrationScore: hydVal,
        } = stateRef.current;

        const preset = CAMERA_PRESETS[activeMode] || CAMERA_PRESETS.hero;

        // Smooth pointer parallax interpolation
        pointer.x += (pointer.targetX - pointer.x) * 0.06;
        pointer.y += (pointer.targetY - pointer.y) * 0.06;

        desiredPos.set(
          preset.pos[0] + pointer.x * 0.28,
          preset.pos[1] - pointer.y * 0.16,
          preset.pos[2]
        );
        desiredTarget.set(...preset.target);

        camera.position.lerp(desiredPos, prefersReducedMotion ? 0.35 : 0.05);
        currentLookTarget.lerp(desiredTarget, prefersReducedMotion ? 0.35 : 0.06);
        camera.lookAt(currentLookTarget);

        // Gentle sculptural sway + respiratory cadence
        const sway = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.42) * 0.12;
        const targetRotY = preset.rotY + sway + pointer.x * 0.22;
        twin.root.rotation.y += (targetRotY - twin.root.rotation.y) * 0.06;

        // Subtle rhythmic cardiac/respiratory modulation (~66 BPM illustrative)
        const beatFreq = 1.1 + (100 - stressVal) * 0.002;
        const beat = prefersReducedMotion ? 0 : Math.pow(Math.max(0, Math.sin(elapsed * Math.PI * beatFreq)), 4);
        twin.systems.heartCore.scale.setScalar(1 + beat * 0.11);
        twin.systems.heartCore.material.emissiveIntensity = 0.75 + beat * 0.55;

        // Focus-specific layer emphasis
        const mathFocus = activeFocus === 'mathematics' || activeMode === 'mathematics';
        const neuralFocus = activeFocus === 'neural' || activeMode === 'biology';
        const vascularFocus = activeFocus === 'vascular';
        const cellularFocus = activeFocus === 'cellular' || activeMode === 'computing';

        const targetContourOp = mathFocus ? 0.42 : tone === 'light' ? 0.15 : 0.14;
        twin.contourMat.opacity += (targetContourOp - twin.contourMat.opacity) * 0.08;
        twin.orbitRingMat.opacity += ((mathFocus ? 0.46 : 0.18) - twin.orbitRingMat.opacity) * 0.08;

        twin.systems.neuralMaterial.opacity +=
          ((neuralFocus || activeFocus === 'all' ? 0.85 : 0.35) - twin.systems.neuralMaterial.opacity) *
          0.08;
        twin.systems.vascularMat.opacity +=
          ((vascularFocus || activeFocus === 'all' ? 0.78 : 0.32) - twin.systems.vascularMat.opacity) *
          0.08;
        twin.systems.helixMat.opacity +=
          ((cellularFocus || activeFocus === 'all' ? 0.78 : 0.36) - twin.systems.helixMat.opacity) *
          0.08;

        // Modulate shell luminosity subtly by hydration/overall health
        const healthNorm = Math.max(0, Math.min(1, (healthVal + hydVal) / 200));
        twin.fresnelMat.uniforms.uIntensity.value =
          (tone === 'light' ? 0.48 : 0.62) + healthNorm * 0.18;

        // Gentle orbital rotation of DNA & cellular matrix
        if (!prefersReducedMotion) {
          twin.systems.dnaGroup.rotation.y = Math.sin(elapsed * 0.25) * 0.12;
          twin.orbitRing.rotation.z = elapsed * 0.12;

          for (let i = 0; i < twin.cellMeta.length; i += 1) {
            const m = twin.cellMeta[i];
            const angle = m.phi + elapsed * m.speed * 0.32;
            const yShift = Math.sin(elapsed * 0.6 + m.phi) * 0.05;
            cellDummy.position.set(
              Math.cos(angle) * m.radius,
              m.y + yShift,
              Math.sin(angle) * m.radius
            );
            cellDummy.scale.setScalar(m.scale);
            cellDummy.updateMatrix();
            twin.cellInstanced.setMatrixAt(i, cellDummy.matrix);
          }
          twin.cellInstanced.instanceMatrix.needsUpdate = true;
        }

        renderer.render(scene, camera);
      };

      renderFrame();

      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        if (interactive) {
          container.removeEventListener('pointermove', handlePointerMove);
          container.removeEventListener('pointerleave', handlePointerLeave);
        }
        twin.dispose();
        envRT.dispose();
        pmremGenerator.dispose();
        renderer.dispose();
      };
    } catch {
      setWebglUnavailable(true);
      return undefined;
    }
  }, [tone, interactive]);

  if (webglUnavailable) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        aria-label="Biological digital twin architectural representation"
      >
        <svg viewBox="0 0 320 400" className="h-full max-h-[420px] w-auto opacity-85" aria-hidden="true">
          <defs>
            <linearGradient id="bioBustGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={tone === 'light' ? '#263B30' : '#C8DDB7'} stopOpacity="0.45" />
              <stop offset="100%" stopColor={tone === 'light' ? '#4E6156' : '#D8E3D8'} stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <circle cx="160" cy="200" r="145" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="3 5" />
          <circle cx="160" cy="200" r="105" fill="none" stroke="currentColor" strokeOpacity="0.2" />
          <path
            d="M160 56c22 0 36 16 36 40 0 18-8 31-16 39v18c26 8 54 22 64 52l8 42H68l8-42c10-30 38-44 64-52v-18c-8-8-16-21-16-39 0-24 14-40 36-40Z"
            fill="url(#bioBustGrad)"
            stroke={tone === 'light' ? '#263B30' : '#C8DDB7'}
            strokeWidth="1.2"
          />
          <path d="M160 72v188" stroke={tone === 'light' ? '#263B30' : '#C8DDB7'} strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.6" />
          <circle cx="160" cy="94" r="5" fill={tone === 'light' ? '#263B30' : '#C8DDB7'} />
          <circle cx="166" cy="186" r="6" fill={tone === 'light' ? '#4E6156' : '#F4F3EB'} />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full select-none ${className}`}
      aria-label="Interactive 3D biological digital twin model"
    />
  );
}
