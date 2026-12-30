import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Pause, Play, ArrowRight, RotateCcw } from 'lucide-react';
import type { FireworkStyleOption } from '../../types';
import { audioEngine } from '../../audio/audioEngine';
import { useSettings } from '../../context/SettingsContext';

export type BurstKind =
  | 'peony'
  | 'chrysanthemum'
  | 'willow'
  | 'heart'
  | 'star'
  | 'double-ring'
  | 'multi-layered'
  | 'crossette';

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  secondaryColor: string;
  style: BurstKind;
  trail: Array<{ x: number; y: number }>;
  radius: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  drag: number;
  gravity: number;
  trail: Array<{ x: number; y: number }>;
  twinkle: boolean;
  glitter: boolean;
  canSplit?: boolean;
  isWillow?: boolean;
}

interface BurstFlash {
  x: number;
  y: number;
  radius: number;
  life: number;
  color: string;
}

interface Lantern {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  len: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  a: number;
  p: number;
}

const PALETTES: Array<[string, string]> = [
  ['#D6AD62', '#FFF1CE'], // Champagne gold + bright ivory
  ['#E7C57E', '#D9A4AC'], // Warm gold + soft rose
  ['#F7EBD5', '#D6AD62'], // Ivory + gold
  ['#D9A4AC', '#F8D4DA'], // Soft rose + blush
  ['#F0B96F', '#FFDFAC'], // Amber lantern + cream
  ['#A7BCE8', '#F7EBD5'], // Moonlight sapphire + ivory
  ['#C98C9F', '#D6AD62'], // Muted burgundy-rose + gilt
];

export const FIREWORK_STYLES: FireworkStyleOption[] = [
  { id: 'auto', label: 'Surprise Mix' },
  { id: 'willow', label: 'Golden Willow' },
  { id: 'heart', label: 'Heart' },
  { id: 'star', label: 'Star' },
  { id: 'multi-layered', label: 'Multi-Layer' },
  { id: 'double-ring', label: 'Double Ring' },
  { id: 'chrysanthemum', label: 'Chrysanthemum' },
  { id: 'crossette', label: 'Crossette' },
];

const SEQUENCE_MESSAGES: Array<{ atSec: number; text: string; sub?: string }> = [
  { atSec: 1.4, text: 'A new year.' },
  { atSec: 5.2, text: 'A new beginning.' },
  { atSec: 9.4, text: 'Another chance to make beautiful memories.' },
  { atSec: 14.5, text: '2027 is yours to write.', sub: 'Tap anywhere to launch a firework' },
];

interface FireworksCanvasProps {
  mode?: 'finale' | 'interactive';
  initialStyle?: FireworkStyleOption['id'];
  onContinue?: () => void;
  onReplay?: () => void;
  continueLabel?: string;
  showControls?: boolean;
  transparent?: boolean;
  className?: string;
}

export function FireworksCanvas({
  mode = 'interactive',
  initialStyle = 'auto',
  onContinue,
  onReplay,
  continueLabel = 'Continue',
  showControls = true,
  transparent = false,
  className = '',
}: FireworksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion } = useSettings();
  const [selectedStyle, setSelectedStyle] = useState<FireworkStyleOption['id']>(initialStyle);
  const [continuousMode, setContinuousMode] = useState(true);
  const [isSlowMo, setIsSlowMo] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [activeMessage, setActiveMessage] = useState<{ text: string; sub?: string } | null>(null);
  const [showContinueButton, setShowContinueButton] = useState(mode === 'interactive');

  const selectedStyleRef = useRef(selectedStyle);
  const continuousRef = useRef(continuousMode);
  const reducedRef = useRef(reducedMotion);
  const launchFnRef = useRef<((x: number, y: number, style?: BurstKind) => void) | null>(null);

  useEffect(() => {
    selectedStyleRef.current = selectedStyle;
  }, [selectedStyle]);

  useEffect(() => {
    continuousRef.current = continuousMode;
  }, [continuousMode]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: transparent });
    if (!ctx) return;

    let rafId = 0;
    let width = canvas.parentElement?.clientWidth || window.innerWidth;
    let height = canvas.parentElement?.clientHeight || window.innerHeight;
    const isMobile = () => width < 640;
    const maxParticles = () => (isMobile() ? 520 : 1200);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#080A12';
      ctx.fillRect(0, 0, width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    const stars: BgStar[] = Array.from({ length: isMobile() ? 55 : 120 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.78,
      r: 0.6 + Math.random() * 1.4,
      a: 0.2 + Math.random() * 0.55,
      p: Math.random() * Math.PI * 2,
    }));

    const rockets: Rocket[] = [];
    const particles: Particle[] = [];
    const flashes: BurstFlash[] = [];
    const lanterns: Lantern[] = Array.from({ length: isMobile() ? 5 : 9 }, () => ({
      x: Math.random() * width,
      y: height * (0.45 + Math.random() * 0.45),
      vx: (Math.random() - 0.5) * 0.14,
      vy: -(0.14 + Math.random() * 0.2),
      size: 4 + Math.random() * 5,
      phase: Math.random() * Math.PI * 2,
    }));
    const shootingStars: ShootingStar[] = [];
    let meteorTimer = 3.2;

    const pickBurstStyle = (requested?: FireworkStyleOption['id']): BurstKind => {
      if (requested && requested !== 'auto') return requested;
      const pool: BurstKind[] = [
        'willow',
        'multi-layered',
        'chrysanthemum',
        'peony',
        'heart',
        'star',
        'double-ring',
        'crossette',
        'willow',
        'multi-layered',
      ];
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const pushParticle = (p: Particle) => {
      if (particles.length >= maxParticles()) {
        particles.shift();
      }
      particles.push(p);
    };

    const explode = (x: number, y: number, color: string, secondary: string, style: BurstKind) => {
      const mobileScale = isMobile() ? 0.64 : 1;
      flashes.push({
        x,
        y,
        radius: isMobile() ? 95 : 150,
        life: 1,
        color,
      });
      audioEngine.playFireworkBoom(style === 'multi-layered' || style === 'willow' ? 1.05 : 0.76);

      if (style === 'heart') {
        const count = Math.round(78 * mobileScale);
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          const speed = (0.19 + Math.random() * 0.04) * (isMobile() ? 0.8 : 1);
          pushParticle({
            x,
            y,
            vx: hx * speed,
            vy: hy * speed,
            life: 1,
            maxLife: 1.5 + Math.random() * 0.55,
            color: i % 3 === 0 ? '#FFF1E3' : '#D9A4AC',
            size: 2.3 + Math.random() * 1.1,
            drag: 0.968,
            gravity: 0.042,
            trail: [],
            twinkle: true,
            glitter: true,
          });
        }
        return;
      }

      if (style === 'star') {
        const points = 5;
        const count = Math.round(90 * mobileScale);
        for (let i = 0; i < count; i++) {
          const frac = i / count;
          const angle = frac * Math.PI * 2 - Math.PI / 2;
          const local = (angle + Math.PI / 2) % ((Math.PI * 2) / points);
          const half = Math.PI / points;
          const distFromTip = Math.abs(local - half) / half; // 0 at valley, 1 at tip
          const r = 1.6 + Math.pow(distFromTip, 1.5) * 3.8;
          const sp = r * (0.9 + Math.random() * 0.14) * (isMobile() ? 0.78 : 1);
          pushParticle({
            x,
            y,
            vx: Math.cos(angle) * sp,
            vy: Math.sin(angle) * sp,
            life: 1,
            maxLife: 1.45 + Math.random() * 0.45,
            color: distFromTip > 0.7 ? '#FFF5DC' : color,
            size: distFromTip > 0.7 ? 2.6 : 1.9,
            drag: 0.964,
            gravity: 0.046,
            trail: [],
            twinkle: true,
            glitter: distFromTip > 0.65,
          });
        }
        return;
      }

      if (style === 'double-ring') {
        const outer = Math.round(64 * mobileScale);
        const inner = Math.round(36 * mobileScale);
        for (let i = 0; i < outer; i++) {
          const a = (i / outer) * Math.PI * 2;
          const s = (4.6 + Math.random() * 0.35) * (isMobile() ? 0.78 : 1);
          pushParticle({
            x, y,
            vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            life: 1, maxLife: 1.5 + Math.random() * 0.35,
            color, size: 2.2, drag: 0.962, gravity: 0.045,
            trail: [], twinkle: true, glitter: true,
          });
        }
        for (let i = 0; i < inner; i++) {
          const a = (i / inner) * Math.PI * 2;
          const s = (2.3 + Math.random() * 0.25) * (isMobile() ? 0.78 : 1);
          pushParticle({
            x, y,
            vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            life: 1, maxLife: 1.25 + Math.random() * 0.3,
            color: secondary, size: 2.0, drag: 0.966, gravity: 0.04,
            trail: [], twinkle: false, glitter: true,
          });
        }
        return;
      }

      if (style === 'willow') {
        const count = Math.round(92 * mobileScale);
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (1.6 + Math.random() * 3.8) * (isMobile() ? 0.75 : 1);
          pushParticle({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            life: 1,
            maxLife: 2.15 + Math.random() * 1.15,
            color: i % 4 === 0 ? '#FFF2CC' : '#D6AD62',
            size: 1.7 + Math.random() * 1.2,
            drag: 0.958,
            gravity: 0.072,
            trail: [],
            twinkle: true,
            glitter: true,
            isWillow: true,
          });
        }
        return;
      }

      if (style === 'crossette') {
        const count = Math.round(18 * mobileScale);
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
          const speed = (3.4 + Math.random() * 1.2) * (isMobile() ? 0.78 : 1);
          pushParticle({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            maxLife: 0.92 + Math.random() * 0.25,
            color,
            size: 2.6,
            drag: 0.972,
            gravity: 0.055,
            trail: [],
            twinkle: false,
            glitter: true,
            canSplit: true,
          });
        }
        return;
      }

      if (style === 'multi-layered') {
        const outerCount = Math.round(86 * mobileScale);
        const midCount = Math.round(46 * mobileScale);
        for (let i = 0; i < outerCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const s = (3.6 + Math.random() * 2.1) * (isMobile() ? 0.76 : 1);
          pushParticle({
            x, y,
            vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            life: 1, maxLife: 1.75 + Math.random() * 0.65,
            color: i % 3 === 0 ? '#FFF2D2' : color,
            size: 2.1 + Math.random() * 1.1,
            drag: 0.958, gravity: 0.058,
            trail: [], twinkle: true, glitter: true,
          });
        }
        for (let i = 0; i < midCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const s = (1.4 + Math.random() * 1.6) * (isMobile() ? 0.76 : 1);
          pushParticle({
            x, y,
            vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            life: 1, maxLife: 1.15 + Math.random() * 0.4,
            color: secondary,
            size: 2.3,
            drag: 0.962, gravity: 0.038,
            trail: [], twinkle: false, glitter: false,
          });
        }
        return;
      }

      // Peony or Chrysanthemum
      const count = Math.round((style === 'chrysanthemum' ? 88 : 68) * mobileScale);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const speed = (1.8 + Math.random() * 3.4) * (isMobile() ? 0.76 : 1);
        pushParticle({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          maxLife: (style === 'chrysanthemum' ? 1.8 : 1.3) + Math.random() * 0.5,
          color: i % 5 === 0 ? secondary : color,
          size: style === 'chrysanthemum' ? 1.8 + Math.random() * 0.9 : 2.2 + Math.random() * 1.0,
          drag: style === 'chrysanthemum' ? 0.965 : 0.956,
          gravity: style === 'chrysanthemum' ? 0.056 : 0.048,
          trail: [],
          twinkle: true,
          glitter: Math.random() < 0.45,
        });
      }
    };

    const launchRocket = (targetX: number, targetY: number, overrideStyle?: BurstKind) => {
      const startX = targetX + (Math.random() - 0.5) * Math.min(120, width * 0.14);
      const startY = height + 8;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const flightFrames = 34 + Math.random() * 14;
      const gravity = 0.055;
      const vx = dx / flightFrames;
      const vy = (dy - 0.5 * gravity * flightFrames * flightFrames) / flightFrames;
      const [primary, secondary] = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const style = overrideStyle || pickBurstStyle(selectedStyleRef.current);

      rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY,
        color: style === 'heart' ? '#D9A4AC' : style === 'willow' ? '#D6AD62' : primary,
        secondaryColor: secondary,
        style,
        trail: [],
        radius: 2.3,
      });
      audioEngine.playFireworkLaunch();
    };

    launchFnRef.current = launchRocket;

    // Immediate opening salvo so sky is alive immediately
    const fireOpeningSalvo = () => {
      launchRocket(width * 0.3, height * 0.28, 'willow');
      window.setTimeout(() => launchRocket(width * 0.7, height * 0.25, 'multi-layered'), 260);
      window.setTimeout(() => launchRocket(width * 0.5, height * 0.22, 'heart'), 640);
    };
    fireOpeningSalvo();

    const startTime = performance.now();
    let lastFrame = startTime;
    let autoLaunchTimer = 0.9;
    let finaleTriggered = false;
    let shownIdx = -1;

    const frame = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;
      const elapsedSec = (now - startTime) / 1000;

      // Finale mode message choreography & slow-motion crescendo
      let timeScale = 1;
      if (mode === 'finale') {
        for (let i = SEQUENCE_MESSAGES.length - 1; i >= 0; i--) {
          if (elapsedSec >= SEQUENCE_MESSAGES[i].atSec) {
            if (i > shownIdx) {
              shownIdx = i;
              setActiveMessage({
                text: SEQUENCE_MESSAGES[i].text,
                sub: SEQUENCE_MESSAGES[i].sub,
              });
            }
            break;
          }
        }
        if (elapsedSec >= 13.8 && !finaleTriggered) {
          finaleTriggered = true;
          setIsSlowMo(true);
          setShowContinueButton(true);
          // Grand golden slow-motion finale volley
          const spots = [0.16, 0.32, 0.5, 0.68, 0.84];
          spots.forEach((sx, idx) => {
            window.setTimeout(() => {
              launchRocket(width * sx, height * (0.2 + (idx % 2) * 0.12), idx === 2 ? 'multi-layered' : 'willow');
            }, idx * 170);
          });
        }
        if (elapsedSec >= 14.4 && elapsedSec <= 19.6 && !reducedRef.current) {
          timeScale = 0.42;
        } else if (elapsedSec > 19.6) {
          timeScale = 1;
          setIsSlowMo(false);
        }
      }

      const dtScale = rawDt * 60 * timeScale;

      // Trail fade: clear gently to transparent when layered above the 3D WebGL world
      if (transparent) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(8, 10, 18, ${mode === 'finale' && timeScale < 0.6 ? 0.14 : 0.22})`;
        ctx.fillRect(0, 0, width, height);

        // Subtle atmospheric horizon glow
        const horizon = ctx.createRadialGradient(
          width * 0.5, height * 1.05, 10,
          width * 0.5, height * 1.02, Math.max(width * 0.65, 360)
        );
        horizon.addColorStop(0, 'rgba(214, 173, 98, 0.08)');
        horizon.addColorStop(0.5, 'rgba(16, 24, 43, 0.18)');
        horizon.addColorStop(1, 'rgba(8, 10, 18, 0)');
        ctx.fillStyle = horizon;
        ctx.fillRect(0, 0, width, height);

        // Twinkling background starlight
        for (const s of stars) {
          const tw = reducedRef.current ? 1 : 0.55 + 0.45 * Math.sin(now * 0.0018 + s.p);
          ctx.fillStyle = `rgba(247, 235, 213, ${s.a * tw * 0.65})`;
          ctx.fillRect(s.x * width, s.y * height, s.r, s.r);
        }
      }

      // Occasional shooting star gliding gently across upper midnight sky
      if (!reducedRef.current) {
        meteorTimer -= rawDt;
        if (meteorTimer <= 0) {
          shootingStars.push({
            x: width * (0.1 + Math.random() * 0.55),
            y: height * (0.04 + Math.random() * 0.22),
            vx: 7.5 + Math.random() * 3.5,
            vy: 2.2 + Math.random() * 1.4,
            life: 1,
            len: 85 + Math.random() * 45,
          });
          meteorTimer = 4.2 + Math.random() * 4.5;
        }
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ms = shootingStars[i];
        ms.x += ms.vx * dtScale;
        ms.y += ms.vy * dtScale;
        ms.life -= rawDt * 1.4;
        if (ms.life <= 0) {
          shootingStars.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(ms.x, ms.y, ms.x - ms.len, ms.y - ms.len * 0.3);
        grad.addColorStop(0, `rgba(255, 246, 224, ${ms.life * 0.85})`);
        grad.addColorStop(1, 'rgba(214, 173, 98, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ms.x, ms.y);
        ctx.lineTo(ms.x - ms.len, ms.y - ms.len * 0.3);
        ctx.stroke();
      }

      // Warm distant floating sky lanterns
      for (const l of lanterns) {
        if (!reducedRef.current) {
          l.x += l.vx + Math.sin(now * 0.0007 + l.phase) * 0.08;
          l.y += l.vy;
          if (l.y < height * 0.14) {
            l.y = height * 0.88;
            l.x = Math.random() * width;
          }
        }
        const lg = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, l.size * 2.8);
        lg.addColorStop(0, 'rgba(255, 224, 152, 0.55)');
        lg.addColorStop(0.5, 'rgba(214, 173, 98, 0.16)');
        lg.addColorStop(1, 'rgba(214, 173, 98, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.size * 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 234, 178, 0.68)';
        ctx.fillRect(l.x - l.size * 0.35, l.y - l.size * 0.45, l.size * 0.7, l.size * 0.9);
      }

      // Calm midnight lake reflection line along lower horizon (opaque sky mode only)
      const waterY = height * 0.84;
      if (!transparent) {
        const waterGrad = ctx.createLinearGradient(0, waterY, 0, height);
        waterGrad.addColorStop(0, 'rgba(18, 28, 52, 0.42)');
        waterGrad.addColorStop(1, 'rgba(6, 8, 16, 0.9)');
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, waterY, width, height - waterY);
        ctx.strokeStyle = 'rgba(214, 173, 98, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, waterY);
        ctx.lineTo(width, waterY);
        ctx.stroke();
      }

      // Radiant burst flash halos
      ctx.globalCompositeOperation = 'lighter';
      for (let i = flashes.length - 1; i >= 0; i--) {
        const fl = flashes[i];
        fl.life -= rawDt * 2.4 * timeScale;
        if (fl.life <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const fg = ctx.createRadialGradient(fl.x, fl.y, 4, fl.x, fl.y, fl.radius * (1.2 - fl.life * 0.35));
        fg.addColorStop(0, `rgba(255, 245, 214, ${fl.life * 0.38})`);
        fg.addColorStop(0.45, `rgba(214, 173, 98, ${fl.life * 0.14})`);
        fg.addColorStop(1, 'rgba(8, 10, 18, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, fl.radius * (1.2 - fl.life * 0.35), 0, Math.PI * 2);
        ctx.fill();

        // Mirror warm glow softly on the midnight water surface
        if (!transparent) {
          const ry = waterY + (height - waterY) * 0.35;
          const rg = ctx.createRadialGradient(fl.x, ry, 2, fl.x, ry, fl.radius * 0.72);
          rg.addColorStop(0, `rgba(214, 173, 98, ${fl.life * 0.12})`);
          rg.addColorStop(1, 'rgba(8, 10, 18, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.ellipse(fl.x, ry, fl.radius * 0.78, 18, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';

      // Automatic launches
      if (continuousRef.current && !reducedRef.current) {
        autoLaunchTimer -= rawDt;
        if (autoLaunchTimer <= 0) {
          const isBurstDouble = Math.random() < (mode === 'finale' ? 0.5 : 0.3);
          launchRocket(
            width * (0.14 + Math.random() * 0.72),
            height * (0.14 + Math.random() * 0.38)
          );
          if (isBurstDouble) {
            window.setTimeout(() => {
              launchRocket(
                width * (0.18 + Math.random() * 0.64),
                height * (0.16 + Math.random() * 0.34)
              );
            }, 220 + Math.random() * 200);
          }
          autoLaunchTimer = mode === 'finale' ? 0.85 + Math.random() * 0.75 : 1.15 + Math.random() * 1.15;
        }
      }

      // Additive glow for rockets & particles
      ctx.globalCompositeOperation = 'lighter';

      // Update & draw rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.vy += 0.055 * dtScale;
        r.x += r.vx * dtScale;
        r.y += r.vy * dtScale;

        // Draw ascent spark trail
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const ratio = (t + 1) / r.trail.length;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r.radius * ratio * 0.85, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(247, 224, 170, ${ratio * 0.6})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF3D4';
        ctx.fill();

        if (r.vy >= -0.45 || r.y <= r.targetY) {
          explode(r.x, r.y, r.color, r.secondaryColor, r.style);
          rockets.splice(i, 1);
        }
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.trail.push({ x: p.x, y: p.y });
        const maxTrail = p.isWillow ? 7 : 4;
        if (p.trail.length > maxTrail) p.trail.shift();

        const dragFactor = Math.pow(p.drag, dtScale);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dtScale;
        p.x += p.vx * dtScale;
        p.y += p.vy * dtScale;
        p.life -= (rawDt * timeScale) / p.maxLife;

        // Crossette secondary four-way split
        if (p.canSplit && p.life < 0.36) {
          p.canSplit = false;
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + Math.random() * 0.3;
            pushParticle({
              x: p.x, y: p.y,
              vx: Math.cos(a) * 2.1,
              vy: Math.sin(a) * 2.1,
              life: 0.9,
              maxLife: 0.65,
              color: '#FFF2CE',
              size: 1.7,
              drag: 0.95,
              gravity: 0.06,
              trail: [],
              twinkle: true,
              glitter: true,
            });
          }
          particles.splice(i, 1);
          continue;
        }

        if (p.life <= 0.01) {
          particles.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle && p.life < 0.48 && Math.random() < 0.25 ? 0.28 : 1;
        const alpha = Math.max(0, Math.min(1, p.life * flicker));

        // Tail stroke
        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let t = 1; t < p.trail.length; t++) {
            ctx.lineTo(p.trail[t].x, p.trail[t].y);
          }
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = alpha * (p.isWillow ? 0.55 : 0.38);
          ctx.lineWidth = Math.max(0.7, p.size * 0.72);
          ctx.stroke();
        }

        // Core spark glow
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.glitter && Math.random() > 0.85 ? '#FFFFFF' : p.color;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      launchFnRef.current = null;
    };
  }, [mode, transparent]);

  const handleCanvasTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    audioEngine.unlock();
    setTapCount((c) => c + 1);
    const burstStyle = selectedStyle === 'auto' ? undefined : (selectedStyle as BurstKind);
    launchFnRef.current?.(x, Math.min(y, rect.height * 0.68), burstStyle);
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none ${
        transparent ? 'bg-transparent' : 'bg-[#080A12]'
      } ${className}`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasTap}
        className="block w-full h-full cursor-crosshair touch-manipulation"
        aria-label="Interactive fireworks canvas. Tap anywhere to launch a firework."
      />

      {/* Poetic Interludes (Finale Sequence) */}
      {mode === 'finale' && (
        <div className="pointer-events-none absolute inset-x-0 top-[22%] sm:top-[28%] flex flex-col items-center justify-center px-6 text-center z-10">
          <AnimatePresence mode="wait">
            {activeMessage && (
              <motion.div
                key={activeMessage.text}
                initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-2xl"
              >
                <p
                  className="font-editorial text-3xl sm:text-5xl md:text-6xl font-light tracking-wide text-[#F7EBD5] drop-shadow-[0_4px_24px_rgba(8,10,18,0.85)]"
                >
                  {activeMessage.text}
                </p>
                {activeMessage.sub && (
                  <p className="mt-4 text-xs sm:text-sm uppercase tracking-[0.26em] text-[#D6AD62]/90">
                    {activeMessage.sub}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Subtle status badge */}
      {isSlowMo && (
        <div className="pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 border border-[#D6AD62]/40 bg-[#080A12]/70 backdrop-blur-sm text-[11px] uppercase tracking-[0.26em] text-[#D6AD62]">
          Slow-Motion Finale
        </div>
      )}

      {/* Bottom Interactive Controls */}
      {showControls && (
        <div
          style={
            transparent
              ? { paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }
              : { paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }
          }
          className={`absolute inset-x-0 bottom-0 z-20 px-4 pt-6 sm:pt-10 bg-gradient-to-t ${
            transparent
              ? 'from-[#060810]/78 via-[#060810]/28 to-transparent'
              : 'from-[#080A12]/90 via-[#080A12]/45 to-transparent'
          }`}
        >
          <div className="mx-auto max-w-5xl flex flex-col gap-2.5 sm:gap-3">
            {/* Explosion Style Bar — sleek single-row scroll on mobile, wrapped on desktop */}
            <div className="flex items-center justify-start sm:justify-center gap-1.5 flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
              {FIREWORK_STYLES.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedStyle(opt.id)}
                  className={`rounded-full px-3 sm:px-3.5 py-1.5 text-[10px] sm:text-[11px] tracking-[0.14em] uppercase border whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selectedStyle === opt.id
                      ? 'border-[#D6AD62] bg-[#D6AD62]/24 text-[#F7EBD5] shadow-[0_0_16px_rgba(214,173,98,0.22)]'
                      : 'border-[#F7EBD5]/18 bg-[#080A12]/62 backdrop-blur-sm text-[#F7EBD5]/76 hover:border-[#D6AD62]/50 hover:text-[#F7EBD5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Utility + Navigation Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-0.5 sm:pt-1">
              <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#F7EBD5]/75">
                <Sparkles className="w-3.5 h-3.5 text-[#D6AD62] shrink-0" />
                <span>
                  {tapCount === 0 ? (
                    <>
                      <span className="sm:hidden">Tap sky to launch</span>
                      <span className="hidden sm:inline">Tap anywhere in the sky to launch</span>
                    </>
                  ) : (
                    `${tapCount} launched`
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setContinuousMode((prev) => !prev)}
                  className="rounded-full inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.16em] border border-[#F7EBD5]/20 bg-[#080A12]/70 text-[#F7EBD5]/85 hover:border-[#D6AD62]/60 cursor-pointer whitespace-nowrap"
                >
                  {continuousMode ? <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                  <span className="sm:hidden">{continuousMode ? 'Auto On' : 'Auto Off'}</span>
                  <span className="hidden sm:inline">{continuousMode ? 'Auto Sky On' : 'Auto Sky Off'}</span>
                </button>

                {onReplay && (
                  <button
                    type="button"
                    onClick={onReplay}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.16em] border border-[#F7EBD5]/20 bg-[#080A12]/70 text-[#F7EBD5]/85 hover:border-[#D6AD62]/60 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                )}

                {onContinue && (
                  <button
                    type="button"
                    onClick={onContinue}
                    className={`rounded-full inline-flex items-center gap-2 px-5 py-2 text-[11px] font-medium uppercase tracking-[0.2em] transition-all cursor-pointer ${
                      showContinueButton
                        ? 'btn-gold-foil'
                        : 'border border-[#D6AD62]/55 bg-[#080A12]/78 backdrop-blur-sm text-[#F7EBD5] hover:bg-[#D6AD62]/22'
                    }`}
                  >
                    <span>{showContinueButton ? continueLabel : 'Skip Finale'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
