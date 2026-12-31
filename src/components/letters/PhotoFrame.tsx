import { useId } from 'react';
import type { PhotoFrameId } from '../../types';

interface PhotoFrameProps {
  frame: PhotoFrameId;
  src: string;
  caption?: string;
  dateLabel?: string;
  alt?: string;
  onClick?: () => void;
  compact?: boolean;
  tiltDeg?: number;
  index?: number;
}

export function PhotoFrame({
  frame,
  src,
  caption,
  dateLabel,
  alt = 'Personal memory photograph',
  onClick,
  compact = false,
  tiltDeg = 0,
  index = 1,
}: PhotoFrameProps) {
  const uid = useId().replace(/:/g, '');
  const heartClipId = `heart-frame-clip-${uid}`;
  const interactiveCls = onClick ? 'cursor-pointer transition-transform duration-300 hover:-translate-y-1' : '';
  const styleTilt = tiltDeg !== 0 ? { transform: `rotate(${tiltDeg}deg)` } : undefined;
  const imgCls = `block w-full object-cover ${compact ? 'aspect-[4/3]' : 'aspect-[4/5] sm:aspect-[4/3]'}`;

  const renderPlaceholderOrImg = (extraCls = '') =>
    src ? (
      <img src={src} alt={alt} decoding="async" className={`${imgCls} ${extraCls}`} />
    ) : (
      <div
        className={`${compact ? 'aspect-[4/3]' : 'aspect-[4/3]'} w-full bg-gradient-to-br from-[#1B2235] via-[#2B1F2E] to-[#121622] flex items-center justify-center ${extraCls}`}
      >
        <span className="font-editorial italic text-sm text-[#D6AD62]/75 tracking-wide">
          Memory Plate
        </span>
      </div>
    );

  // 1. Classic Polaroid
  if (frame === 'classic-polaroid') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[340px] bg-[#FAF6EE] p-3 pb-10 shadow-[0_18px_40px_rgba(0,0,0,0.42)] border border-[#E5DEC9] ${interactiveCls}`}
      >
        <div className="overflow-hidden bg-[#17181E]">{renderPlaceholderOrImg()}</div>
        {(caption || dateLabel) && (
          <figcaption className="mt-3 px-1 text-center text-[#2B241B]">
            {caption && <p className="font-handwritten text-xl leading-snug">{caption}</p>}
            {dateLabel && (
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-[#7A6852]">
                {dateLabel}
              </p>
            )}
          </figcaption>
        )}
      </figure>
    );
  }

  // 2. Romantic Pink
  if (frame === 'romantic-pink') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[350px] bg-[#F7E3E7] p-3.5 shadow-[0_18px_38px_rgba(84,43,61,0.28)] border border-[#D9A4AC] ${interactiveCls}`}
      >
        <div className="p-1.5 border border-[#8A3B53]/30 bg-[#FFF8F9]">
          {renderPlaceholderOrImg('rounded-[1px]')}
        </div>
        {(caption || dateLabel) && (
          <figcaption className="mt-3 text-center text-[#4F2536]">
            {caption && <p className="font-editorial italic text-lg leading-snug">{caption}</p>}
            {dateLabel && (
              <p className="mt-1 text-[10px] uppercase tracking-[0.24em] text-[#8A3B53]/75">
                ♥ {dateLabel}
              </p>
            )}
          </figcaption>
        )}
      </figure>
    );
  }

  // 3. Vintage Film
  if (frame === 'vintage-film') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[360px] bg-[#141312] px-3 py-5 shadow-[0_20px_44px_rgba(0,0,0,0.55)] border border-[#3B3328] ${interactiveCls}`}
      >
        <div className="flex items-center justify-between text-[9px] font-mono tracking-[0.22em] text-[#D6AD62]/75 mb-2 px-0.5">
          <span>KODAK · 400</span>
          <span>EXP {String(index).padStart(2, '0')}A</span>
        </div>
        <div className="overflow-hidden border border-[#2C251C]">
          {renderPlaceholderOrImg('sepia-[0.18] contrast-[1.06]')}
        </div>
        <div className="mt-2.5 flex items-end justify-between gap-2 px-0.5 text-[#D6AD62]/85">
          <p className="font-editorial italic text-sm text-[#F7EBD5]/85 truncate">
            {caption || 'Captured memory'}
          </p>
          <span className="font-mono text-[10px] shrink-0 text-[#E69A50]">
            {dateLabel || '31 12 26'}
          </span>
        </div>
      </figure>
    );
  }

  // 4. Midnight Gold
  if (frame === 'midnight-gold') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[355px] bg-[#0B0F1A] p-3 border border-[#D6AD62]/55 shadow-[0_20px_44px_rgba(0,0,0,0.58)] ${interactiveCls}`}
      >
        <div className="relative p-2 border border-[#D6AD62]/25">
          <span className="absolute -top-0.5 -left-0.5 w-3 h-3 border-t-2 border-l-2 border-[#D6AD62]" />
          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 border-t-2 border-r-2 border-[#D6AD62]" />
          <span className="absolute -bottom-0.5 -left-0.5 w-3 h-3 border-b-2 border-l-2 border-[#D6AD62]" />
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 border-b-2 border-r-2 border-[#D6AD62]" />
          {renderPlaceholderOrImg()}
        </div>
        {(caption || dateLabel) && (
          <figcaption className="mt-3 text-center">
            {caption && <p className="font-editorial italic text-lg text-[#F7EBD5]">{caption}</p>}
            {dateLabel && (
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.26em] text-[#D6AD62]/85">
                {dateLabel}
              </p>
            )}
          </figcaption>
        )}
      </figure>
    );
  }

  // 5. Minimal White
  if (frame === 'minimal-white') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[355px] bg-[#FFFFFF] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.22)] border border-[#ECEAE4] ${interactiveCls}`}
      >
        <div className="overflow-hidden">{renderPlaceholderOrImg()}</div>
        {(caption || dateLabel) && (
          <figcaption className="mt-3.5 flex items-baseline justify-between gap-3 text-[#1D1F24]">
            <span className="text-xs tracking-[0.04em] font-medium truncate">{caption}</span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#6B707B] shrink-0">
              {dateLabel}
            </span>
          </figcaption>
        )}
      </figure>
    );
  }

  // 6. Scrapbook Collage
  if (frame === 'scrapbook-collage') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`relative mx-auto max-w-[345px] bg-[#F2E6D0] p-3 pb-7 shadow-[0_16px_34px_rgba(0,0,0,0.42)] border border-[#D4BF9E] ${interactiveCls}`}
      >
        {/* Washi tape corners */}
        <span
          aria-hidden="true"
          className="absolute -top-2.5 left-6 w-14 h-5 bg-[#D9A4AC]/70 rotate-[-8deg] border-x border-dashed border-[#FFFFFF]/40"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-2 right-7 w-14 h-5 bg-[#D6AD62]/60 rotate-[6deg] border-x border-dashed border-[#FFFFFF]/40"
        />
        <div className="bg-[#FAF5EB] p-1.5 border border-[#CBB591]">
          {renderPlaceholderOrImg()}
        </div>
        {(caption || dateLabel) && (
          <figcaption className="mt-3 px-1 text-[#3D2E1D]">
            {caption && <p className="font-handwritten text-xl leading-tight">{caption}</p>}
            {dateLabel && <p className="text-[10px] tracking-[0.18em] uppercase text-[#7C6344] mt-0.5">{dateLabel}</p>}
          </figcaption>
        )}
      </figure>
    );
  }

  // 7. Film Strip
  if (frame === 'film-strip') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[365px] bg-[#0B0B0D] px-2 py-2.5 shadow-[0_20px_42px_rgba(0,0,0,0.58)] border-x border-[#2B2B30] ${interactiveCls}`}
      >
        <div className="flex justify-between px-1.5 pb-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="w-3 h-2 rounded-[1px] bg-[#F7EBD5]/18" />
          ))}
        </div>
        <div className="px-1 overflow-hidden">{renderPlaceholderOrImg('contrast-[1.05]')}</div>
        <div className="flex justify-between px-1.5 pt-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="w-3 h-2 rounded-[1px] bg-[#F7EBD5]/18" />
          ))}
        </div>
        {(caption || dateLabel) && (
          <figcaption className="mt-2 px-1.5 flex items-center justify-between text-[11px] font-mono text-[#D6AD62]/85">
            <span className="truncate">{caption}</span>
            <span className="shrink-0 ml-2">{dateLabel}</span>
          </figcaption>
        )}
      </figure>
    );
  }

  // 8. Heart-Shaped Frame
  if (frame === 'heart-shaped') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[310px] flex flex-col items-center ${interactiveCls}`}
      >
        <div className="relative w-full max-w-[280px] aspect-[280/260] flex items-center justify-center">
          <svg
            viewBox="0 0 280 260"
            className="w-full h-full drop-shadow-[0_14px_30px_rgba(84,43,61,0.45)]"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={heartClipId}>
                <path d="M140,242 C130,232 22,162 22,88 C22,46 54,18 94,18 C116,18 132,29 140,42 C148,29 164,18 186,18 C226,18 258,46 258,88 C258,162 150,232 140,242 Z" />
              </clipPath>
            </defs>
            <path
              d="M140,246 C128,236 18,164 18,88 C18,43 52,14 94,14 C117,14 133,26 140,38 C147,26 163,14 186,14 C228,14 262,43 262,88 C262,164 152,236 140,246 Z"
              fill="#D9A4AC"
              stroke="#D6AD62"
              strokeWidth="2.5"
            />
            {src ? (
              <image
                href={src}
                x="14"
                y="12"
                width="252"
                height="240"
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${heartClipId})`}
              />
            ) : (
              <rect
                x="14"
                y="12"
                width="252"
                height="240"
                fill="#2C1A24"
                clipPath={`url(#${heartClipId})`}
              />
            )}
          </svg>
        </div>
        {(caption || dateLabel) && (
          <figcaption className="mt-1 text-center">
            {caption && <p className="font-handwritten text-2xl text-[#D9A4AC] leading-snug">{caption}</p>}
            {dateLabel && (
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#D6AD62]/80 mt-0.5">{dateLabel}</p>
            )}
          </figcaption>
        )}
      </figure>
    );
  }

  // 9. Floral Memory
  if (frame === 'floral-memory') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`relative mx-auto max-w-[355px] bg-[#FAF4EC] p-5 border border-[#C9B3A3] shadow-[0_16px_36px_rgba(0,0,0,0.3)] ${interactiveCls}`}
      >
        {/* Minimal botanical line-art corners */}
        <svg viewBox="0 0 60 60" className="w-10 h-10 absolute top-1.5 left-1.5 text-[#8B5E6A]/70" aria-hidden="true">
          <path d="M8 52 C10 28, 22 14, 52 8" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M18 32 C12 24, 14 14, 24 18" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M32 18 C28 10, 38 8, 38 16" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
        <svg viewBox="0 0 60 60" className="w-10 h-10 absolute bottom-1.5 right-1.5 rotate-180 text-[#8B5E6A]/70" aria-hidden="true">
          <path d="M8 52 C10 28, 22 14, 52 8" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M18 32 C12 24, 14 14, 24 18" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M32 18 C28 10, 38 8, 38 16" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
        <div className="border border-[#DCC8B8] p-1 bg-white">{renderPlaceholderOrImg()}</div>
        {(caption || dateLabel) && (
          <figcaption className="mt-3 text-center text-[#4C323B]">
            {caption && <p className="font-editorial italic text-lg">{caption}</p>}
            {dateLabel && <p className="text-[10px] uppercase tracking-[0.22em] text-[#8B5E6A]">{dateLabel}</p>}
          </figcaption>
        )}
      </figure>
    );
  }

  // 10. Editorial Photo Frame
  if (frame === 'editorial') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[375px] bg-[#0B0D14] p-4 border-y border-[#D6AD62]/45 shadow-[0_18px_42px_rgba(0,0,0,0.48)] ${interactiveCls}`}
      >
        <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.28em] text-[#D6AD62]/85 mb-2.5">
          <span>Plate {String(index).padStart(2, '0')}</span>
          <span>Archive · 2027</span>
        </div>
        <div className="overflow-hidden border border-[#F7EBD5]/12">{renderPlaceholderOrImg()}</div>
        <figcaption className="mt-3 pt-2.5 border-t border-[#F7EBD5]/12 flex items-start justify-between gap-4">
          <p className="font-editorial italic text-base text-[#F7EBD5]/92 leading-snug">
            {caption || 'A quiet frame kept from 2026.'}
          </p>
          {dateLabel && (
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#D6AD62]/80 shrink-0 pt-0.5">
              {dateLabel}
            </span>
          )}
        </figcaption>
      </figure>
    );
  }

  // 11. Retro Camera Frame
  if (frame === 'retro-camera') {
    return (
      <figure
        onClick={onClick}
        style={styleTilt}
        className={`mx-auto max-w-[360px] bg-[#16181F] p-2.5 border border-[#454A59] shadow-[0_20px_42px_rgba(0,0,0,0.52)] ${interactiveCls}`}
      >
        <div className="relative overflow-hidden">
          {renderPlaceholderOrImg('contrast-[1.04]')}
          {/* Viewfinder corner reticles */}
          <span className="absolute top-2.5 left-2.5 w-4 h-4 border-t border-l border-[#F7EBD5]/75 pointer-events-none" />
          <span className="absolute top-2.5 right-2.5 w-4 h-4 border-t border-r border-[#F7EBD5]/75 pointer-events-none" />
          <span className="absolute bottom-2.5 left-2.5 w-4 h-4 border-b border-l border-[#F7EBD5]/75 pointer-events-none" />
          <span className="absolute bottom-2.5 right-2.5 w-4 h-4 border-b border-r border-[#F7EBD5]/75 pointer-events-none" />
          <span className="absolute top-2.5 left-1/2 -translate-x-1/2 text-[9px] font-mono tracking-[0.24em] text-[#F7EBD5]/80 pointer-events-none flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E85C5C]" /> REC
          </span>
          {dateLabel && (
            <span className="absolute bottom-3 right-3 font-mono text-[11px] tracking-[0.12em] text-[#F5A855] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              '{dateLabel}
            </span>
          )}
        </div>
        {caption && (
          <figcaption className="mt-2 px-1 flex items-center justify-between text-[11px] font-mono text-[#F7EBD5]/75">
            <span className="truncate">{caption}</span>
            <span>f/1.8</span>
          </figcaption>
        )}
      </figure>
    );
  }

  // 12. Aesthetic Journal Frame
  return (
    <figure
      onClick={onClick}
      style={styleTilt}
      className={`relative mx-auto max-w-[355px] bg-[#E8DEC9] p-4 pl-6 shadow-[0_16px_34px_rgba(0,0,0,0.36)] border border-[#C6B597] ${interactiveCls}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-3 w-px bg-[#B98574]/55"
      />
      <div className="mb-2 flex items-center justify-between">
        <span className="px-2 py-0.5 bg-[#D6AD62]/28 text-[9px] uppercase tracking-[0.22em] text-[#4C3B22]">
          Entry No. {String(index).padStart(2, '0')}
        </span>
        {dateLabel && <span className="font-handwritten text-base text-[#5E4A30]">{dateLabel}</span>}
      </div>
      <div className="bg-white p-1 border border-[#D4C5AA]">{renderPlaceholderOrImg()}</div>
      {caption && (
        <figcaption className="mt-2.5 text-[#36291A] font-handwritten text-xl leading-snug">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
