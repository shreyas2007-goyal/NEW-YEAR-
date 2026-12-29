import { useEffect, useState } from 'react';

export function ScrollProgress() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setPct(h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-[65] pointer-events-none bg-transparent"
    >
      <div
        className="h-full transition-[width] duration-150"
        style={{
          width: `${pct}%`,
          background: 'linear-gradient(90deg, #B58A42, #F7EBD5, #D9A4AC, #D6AD62)',
          boxShadow: '0 0 12px rgba(214, 173, 98, 0.7)',
        }}
      />
    </div>
  );
}
