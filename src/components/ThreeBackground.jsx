import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Full-screen Three.js particle field in deep midnight navy/cyan/violet.
 * Reacts gently to overallHealth and hydrationScore without re-creating the renderer.
 */
export default function ThreeBackground({ overallHealth = 75, hydrationScore = 75 }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef(null);
  const targetSpeedRef = useRef(0.0008);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let renderer;
    let animationFrameId;

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        70,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
      );
      camera.position.z = 32;

      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
      });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      // 1,200 bio-cellular particles spanning cyan, indigo, and violet
      const particlesCount = 1200;
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(particlesCount * 3);
      const colors = new Float32Array(particlesCount * 3);

      const palette = [
        new THREE.Color(0x00f0ff), // Electric cyan
        new THREE.Color(0x14b8a6), // Teal
        new THREE.Color(0x6366f1), // Indigo
        new THREE.Color(0x8b5cf6), // Violet
      ];

      for (let i = 0; i < particlesCount; i += 1) {
        const i3 = i * 3;
        positions[i3] = (Math.random() - 0.5) * 95;
        positions[i3 + 1] = (Math.random() - 0.5) * 95;
        positions[i3 + 2] = (Math.random() - 0.5) * 80;

        const c1 = palette[i % palette.length];
        const c2 = palette[(i + 1) % palette.length];
        const mixed = c1.clone().lerp(c2, Math.random());

        colors[i3] = mixed.r;
        colors[i3 + 1] = mixed.g;
        colors[i3 + 2] = mixed.b;
      }

      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        size: 0.14,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const particlesMesh = new THREE.Points(geometry, material);
      particlesRef.current = particlesMesh;
      scene.add(particlesMesh);

      const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener('resize', handleResize);

      const animate = () => {
        animationFrameId = requestAnimationFrame(animate);
        particlesMesh.rotation.y += targetSpeedRef.current;
        particlesMesh.rotation.x += targetSpeedRef.current * 0.45;
        renderer.render(scene, camera);
      };

      animate();

      return () => {
        window.removeEventListener('resize', handleResize);
        cancelAnimationFrame(animationFrameId);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        particlesRef.current = null;
      };
    } catch {
      // Fallback gracefully if WebGL is unavailable in headless/restricted environments
      return undefined;
    }
  }, []);

  // Update particle rotation velocity and tint subtly when health metrics change
  useEffect(() => {
    targetSpeedRef.current = 0.0005 + (overallHealth / 100) * 0.0012;

    const mesh = particlesRef.current;
    if (!mesh) return;

    const colorAttr = mesh.geometry.attributes.color;
    const count = colorAttr.count;
    const cyan = new THREE.Color(0x00f0ff);
    const violet = new THREE.Color(0x8b5cf6);
    const factor = Math.max(0, Math.min(1, hydrationScore / 100));

    for (let i = 0; i < count; i += 1) {
      const base = violet.clone().lerp(cyan, factor);
      const jitter = (i % 7) * 0.03 - 0.09;
      const adjusted = base.offsetHSL(jitter * 0.2, 0, jitter * 0.3);
      colorAttr.setXYZ(i, adjusted.r, adjusted.g, adjusted.b);
    }
    colorAttr.needsUpdate = true;
  }, [overallHealth, hydrationScore]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
