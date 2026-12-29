import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useSettings } from '../../context/SettingsContext';

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

/**
 * Tactile pointer-reactive 3D surface with spring physics, perspective tilt,
 * and a moving champagne-gold specular sheen. Children can use `translateZ(...)`
 * for real layered depth.
 */
export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 10,
  glare = true,
  onClick,
  onMouseEnter,
  onMouseLeave,
}: Tilt3DCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { reducedMotion } = useSettings();

  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const [hovered, setHovered] = useState(false);

  const rotateX = useSpring(rawRx, { stiffness: 220, damping: 20, mass: 0.55 });
  const rotateY = useSpring(rawRy, { stiffness: 220, damping: 20, mass: 0.55 });
  const glareBg = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, rgba(255, 244, 214, 0.16), rgba(214, 173, 98, 0.06) 38%, transparent 68%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawRy.set((px - 0.5) * maxTilt * 2);
    rawRx.set((0.5 - py) * maxTilt * 2);
    glareX.set(px * 100);
    glareY.set(py * 100);
  };

  const handleEnter = () => {
    setHovered(true);
    onMouseEnter?.();
  };

  const handleLeave = () => {
    setHovered(false);
    rawRx.set(0);
    rawRy.set(0);
    onMouseLeave?.();
  };

  return (
    <div style={{ perspective: '1200px' }} className="h-full">
      <motion.div
        ref={ref}
        onPointerMove={handleMove}
        onPointerEnter={handleEnter}
        onPointerLeave={handleLeave}
        onClick={onClick}
        style={{
          rotateX: reducedMotion ? 0 : rotateX,
          rotateY: reducedMotion ? 0 : rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative h-full will-change-transform ${className}`}
      >
        {children}
        {glare && !reducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg, opacity: hovered ? 1 : 0 }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-20"
          />
        )}
      </motion.div>
    </div>
  );
}

interface ScrollDepthBandProps {
  children: React.ReactNode;
  className?: string;
  tiltFrom?: number;
  tiltTo?: number;
  yFrom?: number;
  scaleFrom?: number;
}

/**
 * Scroll-linked 3D perspective stage: tilts up from deep Z-space as the user scrolls
 * into it and gently leans back as they continue past.
 */
export function ScrollDepthBand({
  children,
  className = '',
  tiltFrom = 18,
  tiltTo = -6,
  yFrom = 72,
  scaleFrom = 0.9,
}: ScrollDepthBandProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { reducedMotion } = useSettings();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  const rotateX = useTransform(smooth, [0, 0.42, 0.72, 1], [tiltFrom, 0, 0, tiltTo]);
  const y = useTransform(smooth, [0, 0.38, 1], [yFrom, 0, -24]);
  const scale = useTransform(smooth, [0, 0.38, 0.75, 1], [scaleFrom, 1, 1, 0.96]);
  const opacity = useTransform(smooth, [0, 0.22, 0.82, 1], [0.18, 1, 1, 0.62]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} style={{ perspective: '1500px' }} className={className}>
      <motion.div
        style={{
          rotateX,
          y,
          scale,
          opacity,
          transformStyle: 'preserve-3d',
          transformOrigin: 'center center',
        }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

export interface ChapterMark {
  id: string;
  num: string;
  label: string;
}

interface ScrollDepthCompassProps {
  chapters: ChapterMark[];
  activeId: string;
}

/**
 * Right-edge floating vertical 3D chapter compass for jumping across the scroll journey.
 */
export function ScrollDepthCompass({ chapters, activeId }: ScrollDepthCompassProps) {
  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <nav
      aria-label="Page chapters"
      className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-3.5 pointer-events-auto"
    >
      {chapters.map((ch) => {
        const active = ch.id === activeId;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => jumpTo(ch.id)}
            className="group flex items-center gap-2.5 cursor-pointer py-0.5"
            aria-current={active ? 'location' : undefined}
          >
            <span
              className={`text-[10px] uppercase tracking-[0.22em] transition-all duration-300 ${
                active
                  ? 'text-[#E9CF98] opacity-100 translate-x-0'
                  : 'text-[#F7EBD5]/55 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'
              }`}
            >
              {ch.num} · {ch.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                active
                  ? 'w-7 h-1.5 bg-[#D6AD62] shadow-[0_0_12px_rgba(214,173,98,0.85)]'
                  : 'w-2 h-2 bg-[#F7EBD5]/28 group-hover:w-4 group-hover:bg-[#D6AD62]/70'
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
