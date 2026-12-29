interface AudioBarsProps {
  active: boolean;
  color?: string;
  size?: 'sm' | 'md';
}

export function AudioBars({ active, color = '#D6AD62', size = 'sm' }: AudioBarsProps) {
  const heights = size === 'sm' ? 'h-3.5' : 'h-5';
  const width = size === 'sm' ? 'w-[2.5px]' : 'w-[3px]';
  const delays = ['0s', '0.18s', '0.32s', '0.12s'];

  return (
    <span className={`inline-flex items-end gap-[2.5px] ${heights}`} aria-hidden="true">
      {delays.map((delay, i) => (
        <span
          key={i}
          className={`${width} h-full rounded-full ${active ? 'eq-bar' : 'eq-bar-paused'}`}
          style={{
            backgroundColor: color,
            animationDelay: delay,
            animationDuration: `${0.7 + (i % 3) * 0.22}s`,
          }}
        />
      ))}
    </span>
  );
}
