import React from 'react';

interface SpotlightSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function SpotlightSurface({ children, className = '', onMouseMove, ...rest }: SpotlightSurfaceProps) {
  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
    onMouseMove?.(e);
  };

  return (
    <div
      onMouseMove={handleMove}
      className={`spotlight-surface ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
