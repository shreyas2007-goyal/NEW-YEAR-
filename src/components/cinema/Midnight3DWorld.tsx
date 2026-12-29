import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useSettings } from '../../context/SettingsContext';

interface Midnight3DWorldProps {
  /** Whether background music is actively playing (gently speeds up the 3D vinyl & wave pulse). */
  isMusicPlaying?: boolean;
  /** Optional class override */
  className?: string;
}

function createGlowTexture(inner = 'rgba(255,244,214,1)', mid = 'rgba(214,173,98,0.45)'): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.28, mid);
  g.addColorStop(0.65, 'rgba(214,173,98,0.08)');
  g.addColorStop(1, 'rgba(214,173,98,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createVinylTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#090b12';
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric record grooves
  for (let r = 92; r < 248; r += 4) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 12 === 0 ? 'rgba(214,173,98,0.16)' : 'rgba(247,235,213,0.07)';
    ctx.lineWidth = r % 20 === 0 ? 1.5 : 0.8;
    ctx.stroke();
  }

  // Soft diagonal specular sheen across grooves
  const sheen = ctx.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.45, 'rgba(233,207,152,0.12)');
  sheen.addColorStop(0.55, 'rgba(255,248,224,0.18)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // Center burgundy + gold foil label
  const lg = ctx.createRadialGradient(cx - 20, cy - 20, 8, cx, cy, 88);
  lg.addColorStop(0, '#6a354a');
  lg.addColorStop(0.65, '#3b1e2e');
  lg.addColorStop(1, '#140f1a');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d6ad62';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f7ebd5';
  ctx.font = '600 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2027', cx, cy - 24);

  ctx.fillStyle = '#d6ad62';
  ctx.font = '500 13px sans-serif';
  ctx.fillText('SIDE A', cx, cy + 32);

  // Spindle hole
  ctx.fillStyle = '#060810';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEnvelopeFlapGeometry(width: number, height: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.quadraticCurveTo(hw * 0.14, -height * 0.86, 0, -height);
  shape.quadraticCurveTo(-hw * 0.14, -height * 0.86, -hw, 0);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  geom.center();
  // Shift so top edge sits exactly at y = 0 for clean hinge rotation
  geom.computeBoundingBox();
  if (geom.boundingBox) {
    geom.translate(0, -geom.boundingBox.max.y, 0);
  }
  return geom;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Full-viewport real-time WebGL 3D world powered by Three.js.
 * As the visitor scrolls down the homepage, the camera flies along a golden
 * midnight corridor through:
 *  - Zone 0: Spinning Champagne-Gold Astrolabe Portal (z = 0)
 *  - Zone 1: 5 Floating Golden Archway Gates & Sky Lanterns (z = -20..-46)
 *  - Zone 2: Hinged 3D Wax-Sealed Envelope that opens on scroll (z = -60)
 *  - Zone 3: Floating Grooved 3D Vinyl Record & Acoustic Rings (z = -80)
 *  - Zone 4: Spiral Constellation of 12 Gold-Framed Memory Plates (z = -94..-118)
 */
export function Midnight3DWorld({ isMusicPlaying = false, className = '' }: Midnight3DWorldProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const musicPlayingRef = useRef(isMusicPlaying);
  const { reducedMotion } = useSettings();

  useEffect(() => {
    musicPlayingRef.current = isMusicPlaying;
  }, [isMusicPlaying]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      // Headless / no WebGL fallback gracefully leaves CSS dark background & AmbientStars
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060810, 0.0125);

    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      260
    );
    camera.position.set(0, 0.4, 15.5);

    // ------------------------------------------------------------------
    // Lighting (Warm champagne key + cool navy fill + rose rim accent)
    // ------------------------------------------------------------------
    const ambient = new THREE.AmbientLight(0x283558, 1.1);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffe9ba, 2.0);
    dirLight.position.set(12, 16, 20);
    scene.add(dirLight);

    const camKeyLight = new THREE.PointLight(0xd6ad62, 14, 48, 1.2);
    camKeyLight.position.set(2, 2, 12);
    scene.add(camKeyLight);

    const roseRimLight = new THREE.PointLight(0xd9a4ac, 7, 42, 1.4);
    roseRimLight.position.set(-7, -5, 4);
    scene.add(roseRimLight);

    // Track disposable resources cleanly
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd6ad62,
        metalness: 0.9,
        roughness: 0.24,
        emissive: 0x3b2a0e,
        emissiveIntensity: 0.35,
      })
    );
    const brightGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf4dca3,
        metalness: 0.94,
        roughness: 0.16,
        emissive: 0x5c4215,
        emissiveIntensity: 0.45,
      })
    );
    const roseGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd9a4ac,
        metalness: 0.85,
        roughness: 0.26,
        emissive: 0x3b1c26,
        emissiveIntensity: 0.35,
      })
    );

    const glowTex = track(createGlowTexture());

    // ------------------------------------------------------------------
    // Global 3D Starfield Tunnel (1,600 depth particles + 260 gold dust)
    // ------------------------------------------------------------------
    const starCount = window.innerWidth < 640 ? 900 : 1650;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const cGold = new THREE.Color(0xd6ad62);
    const cIvory = new THREE.Color(0xf7ebd5);
    const cRose = new THREE.Color(0xd9a4ac);

    for (let i = 0; i < starCount; i++) {
      const r = 4.5 + Math.pow(Math.random(), 0.72) * 34;
      const theta = Math.random() * Math.PI * 2;
      const z = 26 - Math.random() * 168;
      starPositions[i * 3] = Math.cos(theta) * r;
      starPositions[i * 3 + 1] = Math.sin(theta) * r * 0.82;
      starPositions[i * 3 + 2] = z;

      const pick = Math.random();
      const col = pick < 0.45 ? cGold : pick < 0.84 ? cIvory : cRose;
      starColors[i * 3] = col.r;
      starColors[i * 3 + 1] = col.g;
      starColors[i * 3 + 2] = col.b;
    }

    const starGeom = track(new THREE.BufferGeometry());
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeom.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = track(
      new THREE.PointsMaterial({
        size: 0.38,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const starField = new THREE.Points(starGeom, starMat);
    scene.add(starField);

    // ------------------------------------------------------------------
    // ZONE 0: Monumental Golden Astrolabe Portal (z = 0)
    // ------------------------------------------------------------------
    const portalGroup = new THREE.Group();
    portalGroup.position.set(0, 0.2, 0);
    scene.add(portalGroup);

    const ringOuter = new THREE.Mesh(
      track(new THREE.TorusGeometry(5.6, 0.065, 20, 128)),
      goldMat
    );
    portalGroup.add(ringOuter);

    const ringMid = new THREE.Mesh(
      track(new THREE.TorusGeometry(4.45, 0.05, 18, 112)),
      roseGoldMat
    );
    ringMid.rotation.x = Math.PI * 0.14;
    ringMid.rotation.y = Math.PI * 0.18;
    portalGroup.add(ringMid);

    const ringInner = new THREE.Mesh(
      track(new THREE.TorusGeometry(3.35, 0.038, 16, 96)),
      brightGoldMat
    );
    ringInner.rotation.x = -Math.PI * 0.12;
    portalGroup.add(ringInner);

    // 12 midnight clock hour ticks around outer ring
    const tickGeom = track(new THREE.BoxGeometry(0.06, 0.36, 0.06));
    const ticksGroup = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeom, i % 3 === 0 ? brightGoldMat : goldMat);
      tick.position.set(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 0);
      tick.rotation.z = a - Math.PI / 2;
      ticksGroup.add(tick);
    }
    portalGroup.add(ticksGroup);

    // Orbiting tiny diamond satellites around portal
    const diamondGeom = track(new THREE.OctahedronGeometry(0.18, 0));
    const orbiters: Array<{ mesh: THREE.Mesh; radius: number; speed: number; phase: number }> = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(diamondGeom, i % 2 === 0 ? brightGoldMat : roseGoldMat);
      const radius = 3.9 + (i % 3) * 0.85;
      const phase = (i / 10) * Math.PI * 2;
      m.position.set(Math.cos(phase) * radius, Math.sin(phase) * radius, (i % 3 - 1) * 0.7);
      portalGroup.add(m);
      orbiters.push({ mesh: m, radius, speed: 0.25 + (i % 4) * 0.08, phase });
    }

    // Soft additive portal halo glow
    const portalHalo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xd6ad62,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    portalHalo.scale.set(14, 14, 1);
    portalHalo.position.set(0, 0, -0.6);
    portalGroup.add(portalHalo);

    // ------------------------------------------------------------------
    // ZONE 1: 5 Floating Golden Archway Gates & Sky Lanterns (z = -20..-46)
    // ------------------------------------------------------------------
    const tunnelGroup = new THREE.Group();
    scene.add(tunnelGroup);
    const gateMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const r = 5.4 - i * 0.25;
      const g = new THREE.Mesh(
        track(new THREE.TorusGeometry(r, 0.042, 14, 96)),
        i % 2 === 0 ? goldMat : roseGoldMat
      );
      g.position.set(Math.sin(i * 0.9) * 0.6, Math.cos(i * 0.6) * 0.35, -20 - i * 6.5);
      g.rotation.z = i * 0.25;
      tunnelGroup.add(g);
      gateMeshes.push(g);
    }

    // Ascending glowing lanterns flanking the corridor
    const lanternGeom = track(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 8));
    const lanternMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffd78e,
        transparent: true,
        opacity: 0.85,
      })
    );
    const lanternGlowMat = track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffcb78,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const lanterns: Array<{ group: THREE.Group; baseX: number; baseY: number; speed: number; phase: number }> = [];
    for (let i = 0; i < 20; i++) {
      const lg = new THREE.Group();
      const body = new THREE.Mesh(lanternGeom, lanternMat);
      const sp = new THREE.Sprite(lanternGlowMat);
      sp.scale.set(1.5, 1.5, 1);
      lg.add(body, sp);
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (3.6 + Math.random() * 6.2);
      const baseY = -5 + Math.random() * 10;
      const z = -14 - Math.random() * 44;
      lg.position.set(x, baseY, z);
      scene.add(lg);
      lanterns.push({ group: lg, baseX: x, baseY, speed: 0.25 + Math.random() * 0.3, phase: Math.random() * Math.PI * 2 });
    }

    // ------------------------------------------------------------------
    // ZONE 2: Hinged 3D Wax-Sealed Envelope (z = -60)
    // ------------------------------------------------------------------
    const envGroup = new THREE.Group();
    envGroup.position.set(2.4, -0.35, -60);
    envGroup.rotation.set(0.12, -0.45, -0.05);
    scene.add(envGroup);

    const envBodyMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x161c30,
        metalness: 0.35,
        roughness: 0.52,
        emissive: 0x0c0f1d,
        emissiveIntensity: 0.4,
      })
    );
    const envBodyGeom = track(new THREE.BoxGeometry(4.8, 3.05, 0.16));
    const envBody = new THREE.Mesh(envBodyGeom, envBodyMat);
    envGroup.add(envBody);

    // Gilt wireframe edge trim
    const envEdges = new THREE.LineSegments(
      track(new THREE.EdgesGeometry(envBodyGeom)),
      track(new THREE.LineBasicMaterial({ color: 0xd6ad62, transparent: true, opacity: 0.72 }))
    );
    envGroup.add(envEdges);

    // Ivory parchment card emerging upward inside envelope as flap opens
    const letterCardMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf7ebd5,
        metalness: 0.06,
        roughness: 0.78,
        emissive: 0x3b2f1c,
        emissiveIntensity: 0.2,
      })
    );
    const letterCard = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 2.55, 0.04)), letterCardMat);
    letterCard.position.set(0, 0.1, 0.02);
    envGroup.add(letterCard);

    // Hinged Euro triangular flap anchored at top edge
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, 1.525, 0.09);
    const flapGeom = track(createEnvelopeFlapGeometry(4.8, 1.88));
    const flapMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x202740,
        metalness: 0.32,
        roughness: 0.48,
        side: THREE.DoubleSide,
      })
    );
    const flapMesh = new THREE.Mesh(flapGeom, flapMat);
    flapPivot.add(flapMesh);

    // Embossed crimson & gold-rimmed 3D wax seal on flap tip
    const waxSealMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x8b2f43,
        metalness: 0.22,
        roughness: 0.42,
        emissive: 0x350d17,
        emissiveIntensity: 0.35,
      })
    );
    const sealDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 28)), waxSealMat);
    sealDisc.rotation.x = Math.PI / 2;
    sealDisc.position.set(0, -1.72, 0.08);
    flapPivot.add(sealDisc);

    const sealRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.43, 0.032, 10, 32)), brightGoldMat);
    sealRim.position.set(0, -1.72, 0.11);
    flapPivot.add(sealRim);

    envGroup.add(flapPivot);

    // ------------------------------------------------------------------
    // ZONE 3: 3D Floating Grooved Vinyl Record & Acoustic Rings (z = -80)
    // ------------------------------------------------------------------
    const vinylGroup = new THREE.Group();
    vinylGroup.position.set(-2.6, 0.15, -80);
    vinylGroup.rotation.set(0.48, 0.38, -0.18);
    scene.add(vinylGroup);

    const vinylTex = track(createVinylTexture());
    const vinylFaceMat = track(
      new THREE.MeshStandardMaterial({
        map: vinylTex,
        metalness: 0.55,
        roughness: 0.28,
      })
    );
    const vinylEdgeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd6ad62,
        metalness: 0.88,
        roughness: 0.28,
      })
    );
    const vinylDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.75, 2.75, 0.1, 64)),
      [vinylEdgeMat, vinylFaceMat, vinylFaceMat]
    );
    vinylDisc.rotation.x = Math.PI / 2;
    vinylGroup.add(vinylDisc);

    const waveRings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const wr = new THREE.Mesh(
        track(new THREE.TorusGeometry(3.25 + i * 0.65, 0.018, 10, 80)),
        track(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xd6ad62 : 0xd9a4ac,
            transparent: true,
            opacity: 0.42 - i * 0.08,
          })
        )
      );
      vinylGroup.add(wr);
      waveRings.push(wr);
    }

    // ------------------------------------------------------------------
    // ZONE 4: Spiral Constellation of 12 Gold-Framed Memory Plates (z = -94..-118)
    // ------------------------------------------------------------------
    const galleryGroup = new THREE.Group();
    scene.add(galleryGroup);
    const plateGeom = track(new THREE.BoxGeometry(1.75, 2.2, 0.06));
    const plateMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x16203a,
        metalness: 0.15,
        roughness: 0.18,
        transmission: 0.18,
        transparent: true,
        opacity: 0.62,
        emissive: 0x1a1426,
        emissiveIntensity: 0.4,
      })
    );
    const plateEdgeGeom = track(new THREE.EdgesGeometry(plateGeom));
    const plateEdgeMat = track(
      new THREE.LineBasicMaterial({ color: 0xd6ad62, transparent: true, opacity: 0.78 })
    );
    const plates: Array<{ group: THREE.Group; baseY: number }> = [];
    for (let i = 0; i < 12; i++) {
      const pg = new THREE.Group();
      const mesh = new THREE.Mesh(plateGeom, plateMat);
      const border = new THREE.LineSegments(plateEdgeGeom, plateEdgeMat);
      pg.add(mesh, border);
      const angle = i * 0.92;
      const radius = 4.2 + (i % 3) * 1.1;
      const py = Math.sin(angle) * radius * 0.56;
      pg.position.set(
        Math.cos(angle) * radius,
        py,
        -94 - i * 2.1
      );
      pg.rotation.y = -angle * 0.4;
      pg.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
      galleryGroup.add(pg);
      plates.push({ group: pg, baseY: py });
    }

    // Distant warm champagne horizon beacon
    const beacon = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xf4dca3,
          transparent: true,
          opacity: 0.46,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    beacon.position.set(0, 0, -132);
    beacon.scale.set(28, 28, 1);
    scene.add(beacon);

    // ------------------------------------------------------------------
    // Scroll + Pointer tracking with silky damped interpolation
    // ------------------------------------------------------------------
    let targetProgress = 0;
    let smoothProgress = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const updateScrollTarget = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      targetProgress = clamp(window.scrollY / maxScroll, 0, 1);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    const onResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    updateScrollTarget();
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderFrame = (t: number) => {
      if (!renderer) return;
      smoothProgress += (targetProgress - smoothProgress) * (reducedMotion ? 1 : 0.065);
      mouseX += (targetMouseX - mouseX) * 0.055;
      mouseY += (targetMouseY - mouseY) * 0.055;

      const p = smoothProgress;

      // Fly forward down the midnight corridor from z=+15.5 to z=-106
      const camZ = 15.5 - p * 121.5;
      const camX = Math.sin(p * Math.PI * 2.2) * 1.45 + mouseX * 1.35;
      const camY = 0.4 + Math.cos(p * Math.PI * 2) * 0.42 - mouseY * 0.85;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(mouseX * 0.65, -mouseY * 0.45, camZ - 18);

      // Move key lights with camera so brushed gold catches live specular sheen
      camKeyLight.position.set(camX + 4, camY + 3.5, camZ - 4);
      roseRimLight.position.set(camX - 6, camY - 4, camZ - 12);

      // Subtle starfield drift
      starField.rotation.z = t * 0.009 + p * 0.55;

      // Zone 0: Astrolabe Portal
      ringOuter.rotation.z = t * 0.09 + p * 1.8;
      ringMid.rotation.x = Math.PI * 0.14 + t * 0.14 + p * 1.2;
      ringMid.rotation.y = Math.PI * 0.18 + t * 0.11;
      ringInner.rotation.y = -t * 0.22;
      ticksGroup.rotation.z = -t * 0.04;
      for (const o of orbiters) {
        const a = o.phase + t * o.speed;
        o.mesh.position.x = Math.cos(a) * o.radius;
        o.mesh.position.y = Math.sin(a) * o.radius;
        o.mesh.rotation.x = t * 0.9;
        o.mesh.rotation.y = t * 1.2;
      }

      // Zone 1: Tunnel Gates & Ascending Lanterns
      gateMeshes.forEach((g, idx) => {
        g.rotation.z = idx * 0.25 + t * (idx % 2 === 0 ? 0.08 : -0.09) + p * 1.2;
      });
      for (const l of lanterns) {
        l.group.position.y = l.baseY + Math.sin(t * l.speed + l.phase) * 1.1;
        l.group.position.x = l.baseX + Math.sin(t * 0.3 + l.phase) * 0.45;
      }

      // Zone 2: Envelope gently breathes and opens its hinged wax-sealed flap as you scroll past
      const openAmt = smoothstep(0.38, 0.64, p);
      envGroup.position.y = -0.35 + Math.sin(t * 0.8) * 0.22;
      envGroup.rotation.y = -0.42 + openAmt * 0.65 + mouseX * 0.18;
      envGroup.rotation.x = 0.14 - openAmt * 0.16 - mouseY * 0.1;
      flapPivot.rotation.x = -openAmt * 2.38;
      letterCard.position.y = 0.1 + openAmt * 1.55;

      // Zone 3: Vinyl spins & wave rings breathe faster when music plays
      const spinSpeed = musicPlayingRef.current ? 1.45 : 0.25;
      vinylDisc.rotation.y = t * spinSpeed;
      vinylGroup.position.y = 0.15 + Math.sin(t * 0.7) * 0.24;
      waveRings.forEach((wr, i) => {
        const pulse = 1 + Math.sin(t * (musicPlayingRef.current ? 3.2 : 1.0) - i * 0.8) * 0.055;
        wr.scale.set(pulse, pulse, 1);
      });

      // Zone 4: Memory constellation floats gently
      plates.forEach((pItem, i) => {
        pItem.group.rotation.x = Math.sin(t * 0.45 + i) * 0.12;
        pItem.group.position.y = pItem.baseY + Math.sin(t * 0.55 + i * 0.9) * 0.36;
      });

      renderer.render(scene, camera);
    };

    const animate = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(animate);
        return;
      }
      renderFrame(clock.getElapsedTime());
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    if (reducedMotion) {
      renderFrame(0);
      const onReducedScroll = () => renderFrame(0);
      window.addEventListener('scroll', onReducedScroll, { passive: true });
      return () => {
        window.removeEventListener('scroll', onReducedScroll);
        window.removeEventListener('scroll', updateScrollTarget);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
        if (renderer?.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none z-[1] ${className}`}
    />
  );
}
