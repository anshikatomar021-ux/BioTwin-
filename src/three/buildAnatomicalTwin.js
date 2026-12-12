import * as THREE from 'three';

/**
 * Evaluates a smooth Catmull-Rom 1D spline over sorted [t, value] control points.
 */
function sampleProfileSpline(points, t) {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (clamped >= last[0]) return last[1];

  let seg = 0;
  while (seg < points.length - 1 && clamped > points[seg + 1][0]) {
    seg += 1;
  }

  const p0 = points[Math.max(0, seg - 1)][1];
  const p1 = points[seg][1];
  const p2 = points[seg + 1][1];
  const p3 = points[Math.min(points.length - 1, seg + 2)][1];

  const t0 = points[seg][0];
  const t1 = points[seg + 1][0];
  const u = t1 > t0 ? (clamped - t0) / (t1 - t0) : 0;
  const u2 = u * u;
  const u3 = u2 * u;

  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
}

function gaussian(x, center, width) {
  const d = (x - center) / width;
  return Math.exp(-d * d);
}

/**
 * Computes anatomical cross-section coordinates for normalized height v in [0, 1]
 * and azimuth angle theta in [0, 2*PI] (theta = PI/2 faces +Z anterior).
 */
function evaluateAnatomicalPoint(v, theta) {
  // Height spans y = -1.42 (sculpted torso base) to y = +1.58 (cranial apex)
  const y = -1.42 + v * 3.0;

  // Harmonized classical bust proportions:
  // 0.00 base cap -> 0.16 waist -> 0.34 ribcage -> 0.45 chest/deltoid sweep
  // 0.52 upper shoulder -> 0.58 trapezius -> 0.63 neck base -> 0.72 upper neck
  // 0.77 jaw -> 0.84 cheekbones/occiput -> 0.91 cranial vault -> 0.97 dome -> 1.00 apex
  const rxProfile = [
    [0.0, 0.0],
    [0.03, 0.38],
    [0.16, 0.41],
    [0.32, 0.50],
    [0.44, 0.62],
    [0.50, 0.71],
    [0.55, 0.58],
    [0.59, 0.34],
    [0.64, 0.175],
    [0.715, 0.165],
    [0.77, 0.22],
    [0.84, 0.265],
    [0.91, 0.28],
    [0.965, 0.20],
    [1.0, 0.0],
  ];

  const rzProfile = [
    [0.0, 0.0],
    [0.03, 0.27],
    [0.16, 0.28],
    [0.32, 0.35],
    [0.44, 0.39],
    [0.50, 0.35],
    [0.55, 0.30],
    [0.59, 0.24],
    [0.64, 0.185],
    [0.715, 0.18],
    [0.77, 0.255],
    [0.84, 0.32],
    [0.91, 0.335],
    [0.965, 0.235],
    [1.0, 0.0],
  ];

  const zOffsetProfile = [
    [0.0, 0.0],
    [0.16, 0.02],
    [0.32, -0.01],
    [0.44, 0.015],
    [0.53, -0.015],
    [0.64, 0.01],
    [0.715, 0.04],
    [0.78, 0.08],
    [0.85, 0.06],
    [0.92, 0.025],
    [1.0, 0.0],
  ];

  const rx = Math.max(0, sampleProfileSpline(rxProfile, v));
  const rz = Math.max(0, sampleProfileSpline(rzProfile, v));
  const zOffset = sampleProfileSpline(zOffsetProfile, v);

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Smooth deltoid rounding along the upper-lateral shoulder curve
  const shoulderBand = gaussian(v, 0.49, 0.06);
  const lateralFactor = Math.pow(Math.abs(cosT), 2.2);
  const shoulderDrop = shoulderBand * lateralFactor * 0.075;

  // Subtle sternum & pectoral anterior sculpture
  const chestBand = gaussian(v, 0.43, 0.08);
  const frontFactor = Math.max(0, sinT);
  const sternumGroove = chestBand * frontFactor * Math.exp(-cosT * cosT * 18) * 0.026;
  const pectoralLift =
    chestBand * frontFactor * Math.exp(-Math.pow(Math.abs(cosT) - 0.44, 2) * 14) * 0.03;

  // Subtle clavicle ridge
  const clavicleBand = gaussian(v, 0.555, 0.024);
  const clavicleRelief =
    clavicleBand *
    frontFactor *
    Math.exp(-Math.pow(Math.abs(cosT) - 0.42, 2) * 10) *
    0.02;

  // Dorsal spinal furrow along posterior axis
  const backBand = gaussian(v, 0.34, 0.22);
  const backFactor = Math.max(0, -sinT);
  const spinalFurrow = backBand * backFactor * Math.exp(-cosT * cosT * 22) * 0.03;

  // Classical sculptural facial contour (subtle brow, nose bridge, chin)
  const noseBand = gaussian(v, 0.835, 0.035);
  const browBand = gaussian(v, 0.885, 0.022);
  const chinBand = gaussian(v, 0.775, 0.026);
  const faceAxis = Math.exp(-cosT * cosT * 28);
  const browSpread = Math.exp(-cosT * cosT * 6);

  const facialRelief =
    frontFactor *
    (noseBand * faceAxis * 0.036 +
      browBand * browSpread * 0.02 +
      chinBand * Math.exp(-cosT * cosT * 10) * 0.024);

  const jawSideTaper = gaussian(v, 0.795, 0.045) * lateralFactor * 0.024;

  const rModX = Math.max(0, rx - jawSideTaper);
  const rModZ = Math.max(
    0,
    rz - sternumGroove + pectoralLift + clavicleRelief - spinalFurrow + facialRelief
  );

  const x = rModX * cosT;
  const z = rModZ * sinT + zOffset;

  return new THREE.Vector3(x, y - shoulderDrop, z);
}

/**
 * Generates a continuous, high-resolution sculpted human bust geometry.
 */
function buildSculptedHumanGeometry(radialSegments = 96, heightSegments = 136) {
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= heightSegments; iy += 1) {
    const v = iy / heightSegments;
    for (let ix = 0; ix <= radialSegments; ix += 1) {
      const u = ix / radialSegments;
      const theta = u * Math.PI * 2;
      const pt = evaluateAnatomicalPoint(v, theta);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(u, v);
    }
  }

  const stride = radialSegments + 1;
  for (let iy = 0; iy < heightSegments; iy += 1) {
    for (let ix = 0; ix < radialSegments; ix += 1) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;

      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
}

/**
 * Generates horizontal topographic contour rings hugging the anatomical surface.
 */
function buildContourRingsGeometry(levels, radialSegments = 80) {
  const points = [];
  levels.forEach((v) => {
    for (let ix = 0; ix < radialSegments; ix += 1) {
      const t1 = (ix / radialSegments) * Math.PI * 2;
      const t2 = ((ix + 1) / radialSegments) * Math.PI * 2;
      const p1 = evaluateAnatomicalPoint(v, t1).multiplyScalar(1.01);
      const p2 = evaluateAnatomicalPoint(v, t2).multiplyScalar(1.01);
      points.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geo;
}

/**
 * Creates organic internal biological pathways inside the translucent volume.
 */
function buildInternalSystems(detailScale = 1) {
  const neuralGroup = new THREE.Group();
  const vascularGroup = new THREE.Group();
  const dnaGroup = new THREE.Group();

  // 1. Central spinal cord + cranial neural arborization (contained cleanly inside cranium)
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.16, -0.05),
    new THREE.Vector3(0, -0.58, -0.07),
    new THREE.Vector3(0, -0.05, -0.07),
    new THREE.Vector3(0, 0.42, -0.03),
    new THREE.Vector3(0, 0.82, 0.02),
    new THREE.Vector3(0, 1.16, 0.04),
  ]);

  const neuralMaterial = new THREE.MeshStandardMaterial({
    color: 0xc8ddb7,
    emissive: 0x6f9668,
    emissiveIntensity: 0.6,
    roughness: 0.35,
    transparent: true,
    opacity: 0.78,
  });

  const spineMesh = new THREE.Mesh(
    new THREE.TubeGeometry(spineCurve, Math.round(44 * detailScale), 0.009, 8, false),
    neuralMaterial
  );
  neuralGroup.add(spineMesh);

  const synapticPositions = [];
  const branchCount = Math.round(20 * detailScale);
  for (let i = 0; i < branchCount; i += 1) {
    const angle = (i / branchCount) * Math.PI * 2;
    const isCranial = i % 3 !== 0;

    if (isCranial) {
      const rEnd = 0.12 + ((i * 37) % 10) * 0.0065;
      const yEnd = 1.12 + Math.sin(i * 1.6) * 0.17;
      const midAngle = angle + 0.35;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.02 + (i % 3) * 0.03, 0.03),
        new THREE.Vector3(
          Math.cos(midAngle) * rEnd * 0.52,
          yEnd - 0.05,
          Math.sin(midAngle) * rEnd * 0.52 + 0.04
        ),
        new THREE.Vector3(
          Math.cos(angle) * rEnd,
          yEnd,
          Math.sin(angle) * rEnd * 1.04 + 0.04
        ),
      ]);
      const fiber = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.0036, 5, false),
        neuralMaterial
      );
      neuralGroup.add(fiber);

      synapticPositions.push(curve.getPoint(1), curve.getPoint(0.65));
    } else {
      const side = i % 2 === 0 ? 1 : -1;
      const level = -0.3 + ((i % 5) / 5) * 0.58;
      const reach = 0.24 + (i % 3) * 0.05;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, level + 0.12, -0.04),
        new THREE.Vector3(side * reach * 0.55, level + 0.04, 0.02),
        new THREE.Vector3(side * reach, level - 0.07, 0.05),
      ]);
      const fiber = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, 0.0034, 5, false),
        neuralMaterial
      );
      neuralGroup.add(fiber);
      synapticPositions.push(curve.getPoint(1));
    }
  }

  const synapseGeo = new THREE.SphereGeometry(0.009, 8, 8);
  const synapseMat = new THREE.MeshBasicMaterial({
    color: 0xf4f3eb,
    transparent: true,
    opacity: 0.85,
  });
  const synapseMesh = new THREE.InstancedMesh(synapseGeo, synapseMat, synapticPositions.length);
  const dummy = new THREE.Object3D();
  synapticPositions.forEach((pos, idx) => {
    dummy.position.copy(pos);
    dummy.scale.setScalar(0.7 + (idx % 3) * 0.22);
    dummy.updateMatrix();
    synapseMesh.setMatrixAt(idx, dummy.matrix);
  });
  synapseMesh.instanceMatrix.needsUpdate = true;
  neuralGroup.add(synapseMesh);

  // 2. Organic thoracic vascular & aortic arch pathways
  const vascularMat = new THREE.MeshStandardMaterial({
    color: 0xc8ddb7,
    emissive: 0x3b6650,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    transparent: true,
    opacity: 0.68,
  });

  const vesselSpecs = [
    // Ascending aortic arch & carotid branches
    [
      [0.03, -0.2, 0.06],
      [0.06, -0.02, 0.09],
      [-0.02, 0.14, 0.05],
      [-0.06, 0.42, 0.02],
      [-0.08, 0.82, 0.04],
    ],
    [
      [0.04, 0.06, 0.07],
      [0.08, 0.24, 0.04],
      [0.08, 0.56, 0.02],
      [0.07, 0.84, 0.04],
    ],
    // Subclavian left & right smooth sweeps
    [
      [0.03, 0.04, 0.07],
      [-0.14, 0.08, 0.07],
      [-0.32, 0.06, 0.03],
      [-0.48, -0.04, -0.01],
    ],
    [
      [0.04, 0.04, 0.07],
      [0.18, 0.08, 0.07],
      [0.34, 0.05, 0.03],
      [0.48, -0.05, -0.01],
    ],
    // Descending thoracic/iliac bifurcation
    [
      [0.03, -0.18, 0.05],
      [-0.04, -0.45, 0.05],
      [-0.12, -0.82, 0.03],
      [-0.18, -1.16, 0.02],
    ],
    [
      [0.03, -0.18, 0.05],
      [0.06, -0.46, 0.05],
      [0.13, -0.84, 0.03],
      [0.19, -1.16, 0.02],
    ],
  ];

  vesselSpecs.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const vessel = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 28, 0.0055, 7, false),
      vascularMat
    );
    vascularGroup.add(vessel);
  });

  // Subtle translucent cardiac pulse aura (layered soft glow, not an opaque ball)
  const heartCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 20, 20),
    new THREE.MeshStandardMaterial({
      color: 0xc8ddb7,
      emissive: 0x5c8a66,
      emissiveIntensity: 0.85,
      roughness: 0.3,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  heartCore.position.set(0.05, -0.11, 0.07);
  heartCore.scale.set(0.95, 1.18, 0.85);
  vascularGroup.add(heartCore);

  // 3. Delicate Sculptural DNA Double-Helix Filament alongside the silhouette
  const helixPtsA = [];
  const helixPtsB = [];
  const rungs = [];
  const turns = 3.0;
  const steps = Math.round(72 * detailScale);

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const angle = t * Math.PI * 2 * turns;
    const y = -1.12 + t * 2.25;
    const radius = 0.08;
    const xBase = 0.84;
    const zBase = -0.12;

    const ax = xBase + Math.cos(angle) * radius;
    const az = zBase + Math.sin(angle) * radius;
    const bx = xBase + Math.cos(angle + Math.PI) * radius;
    const bz = zBase + Math.sin(angle + Math.PI) * radius;

    helixPtsA.push(new THREE.Vector3(ax, y, az));
    helixPtsB.push(new THREE.Vector3(bx, y, bz));

    if (i % 4 === 0 && i > 2 && i < steps - 2) {
      rungs.push([new THREE.Vector3(ax, y, az), new THREE.Vector3(bx, y, bz)]);
    }
  }

  const helixMat = new THREE.MeshStandardMaterial({
    color: 0xd8e3d8,
    emissive: 0x5c8067,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    transparent: true,
    opacity: 0.65,
  });

  dnaGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsA), steps, 0.0055, 6, false),
      helixMat
    ),
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsB), steps, 0.0055, 6, false),
      helixMat
    )
  );

  const rungPositions = [];
  rungs.forEach(([a, b]) => {
    rungPositions.push(a, b);
  });
  const rungGeo = new THREE.BufferGeometry().setFromPoints(rungPositions);
  const rungLines = new THREE.LineSegments(
    rungGeo,
    new THREE.LineBasicMaterial({
      color: 0xc8ddb7,
      transparent: true,
      opacity: 0.38,
    })
  );
  dnaGroup.add(rungLines);

  return {
    neuralGroup,
    vascularGroup,
    dnaGroup,
    heartCore,
    synapseMesh,
    synapticPositions,
    neuralMaterial,
    vascularMat,
    helixMat,
  };
}

/**
 * Builds the complete BioTwin biological sculpture assembly.
 */
export function buildAnatomicalTwin({ tone = 'dark', detailScale = 1 } = {}) {
  const root = new THREE.Group();
  const isLight = tone === 'light';

  const radialSegs = Math.round(96 * detailScale);
  const heightSegs = Math.round(136 * detailScale);
  const bodyGeo = buildSculptedHumanGeometry(radialSegs, heightSegs);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: isLight ? 0x263b30 : 0xd8e3d8,
    roughness: isLight ? 0.28 : 0.24,
    metalness: 0.02,
    transparent: true,
    opacity: isLight ? 0.34 : 0.3,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    ior: 1.4,
    reflectivity: 0.65,
    depthWrite: false,
  });

  const shellMesh = new THREE.Mesh(bodyGeo, shellMat);
  root.add(shellMesh);

  const fresnelMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(isLight ? 0x263b30 : 0xc8ddb7) },
      uSecondary: { value: new THREE.Color(isLight ? 0x4e6156 : 0xf4f3eb) },
      uPower: { value: isLight ? 2.4 : 2.6 },
      uIntensity: { value: isLight ? 0.55 : 0.72 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying float vHeight;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        vHeight = (position.y + 1.42) / 3.0;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uSecondary;
      uniform float uPower;
      uniform float uIntensity;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying float vHeight;
      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, uPower);
        vec3 col = mix(uColor, uSecondary, clamp(vHeight, 0.0, 1.0));
        gl_FragColor = vec4(col, rim * uIntensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
  });

  const rimMesh = new THREE.Mesh(bodyGeo, fresnelMat);
  rimMesh.scale.setScalar(1.003);
  root.add(rimMesh);

  const contourLevels = [0.16, 0.30, 0.44, 0.54, 0.64, 0.77, 0.87];
  const contourGeo = buildContourRingsGeometry(contourLevels, Math.round(72 * detailScale));
  const contourMat = new THREE.LineBasicMaterial({
    color: isLight ? 0x263b30 : 0xc8ddb7,
    transparent: true,
    opacity: isLight ? 0.16 : 0.13,
  });
  const contourLines = new THREE.LineSegments(contourGeo, contourMat);
  root.add(contourLines);

  const orbitRingMat = new THREE.MeshBasicMaterial({
    color: isLight ? 0x4e6156 : 0xbdcac1,
    transparent: true,
    opacity: isLight ? 0.2 : 0.18,
  });
  const orbitRingGeo = new THREE.TorusGeometry(1.18, 0.003, 8, 120);
  const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
  orbitRing.rotation.x = Math.PI * 0.47;
  orbitRing.rotation.y = 0.24;
  orbitRing.position.y = -0.1;
  root.add(orbitRing);

  const systems = buildInternalSystems(detailScale);
  root.add(systems.neuralGroup);
  root.add(systems.vascularGroup);
  root.add(systems.dnaGroup);

  const cellCount = Math.round(72 * detailScale);
  const cellGeo = new THREE.IcosahedronGeometry(0.017, 1);
  const cellMat = new THREE.MeshStandardMaterial({
    color: isLight ? 0x4e6156 : 0xd8e3d8,
    emissive: isLight ? 0x263b30 : 0x89ab82,
    emissiveIntensity: isLight ? 0.18 : 0.4,
    roughness: 0.25,
    transparent: true,
    opacity: isLight ? 0.5 : 0.58,
  });
  const cellInstanced = new THREE.InstancedMesh(cellGeo, cellMat, cellCount);
  const cellMeta = [];
  const cellDummy = new THREE.Object3D();

  for (let i = 0; i < cellCount; i += 1) {
    const phi = i * 2.3999632;
    const radius = 0.5 + ((i * 19) % 100) / 100 * 1.05;
    const y = -1.25 + ((i * 31) % 100) / 100 * 2.7;
    const scale = 0.42 + ((i * 13) % 100) / 100 * 0.95;

    cellMeta.push({ phi, radius, y, scale, speed: 0.16 + (i % 5) * 0.045 });

    cellDummy.position.set(Math.cos(phi) * radius, y, Math.sin(phi) * radius);
    cellDummy.scale.setScalar(scale);
    cellDummy.updateMatrix();
    cellInstanced.setMatrixAt(i, cellDummy.matrix);
  }
  cellInstanced.instanceMatrix.needsUpdate = true;
  root.add(cellInstanced);

  const dispose = () => {
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  };

  return {
    root,
    shellMat,
    fresnelMat,
    contourMat,
    orbitRingMat,
    orbitRing,
    cellInstanced,
    cellMeta,
    systems,
    dispose,
  };
}
