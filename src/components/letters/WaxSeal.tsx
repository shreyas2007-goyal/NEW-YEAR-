import { useId, useState } from 'react';
import type { LetterThemeSpec } from '../../data/themes';

interface WaxSealProps {
  theme: LetterThemeSpec;
  monogram?: string;
  cracked?: boolean;
  onClick?: () => void;
  size?: number;
  disabled?: boolean;
  label?: string;
}

export function WaxSeal({
  theme,
  monogram = '27',
  cracked = false,
  onClick,
  size = 78,
  disabled = false,
  label = 'Break the wax seal and open letter',
}: WaxSealProps) {
  const [hovered, setHovered] = useState(false);
  const uid = useId().replace(/:/g, '');
  const gradId = `waxGrad-${uid}`;
  const leftClipId = `waxLeft-${uid}`;
  const rightClipId = `waxRight-${uid}`;

  const organicPath =
    'M50 3 C61 1, 74 6, 84 15 C94 25, 98 37, 97 51 C96 64, 90 77, 81 86 C71 95, 58 98, 46 97 C33 96, 19 92, 11 81 C3 71, 2 57, 4 44 C6 30, 12 17, 23 10 C32 4, 41 4, 50 3 Z';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || cracked}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={label}
      style={{ width: size, height: size }}
      className={`group relative cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D6AD62] focus-visible:outline-offset-4 transition-transform duration-300 ${
        hovered && !cracked ? 'scale-105' : ''
      } ${disabled ? 'opacity-60 cursor-default' : ''}`}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)] overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradId} cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor={theme.waxHighlight} />
            <stop offset="58%" stopColor={theme.waxPrimary} />
            <stop offset="100%" stopColor="#1B0D14" />
          </radialGradient>
          <clipPath id={leftClipId}>
            <path d="M0 0 L52 0 L44 38 L55 61 L46 100 L0 100 Z" />
          </clipPath>
          <clipPath id={rightClipId}>
            <path d="M52 0 L100 0 L100 100 L46 100 L55 61 L44 38 Z" />
          </clipPath>
        </defs>

        {!cracked ? (
          <g>
            <path d={organicPath} fill={`url(#${gradId})`} />
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="none"
              stroke={theme.waxText}
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
            <circle
              cx="50"
              cy="50"
              r="30"
              fill="none"
              stroke="#000000"
              strokeOpacity="0.28"
              strokeWidth="1.8"
            />
            <text
              x="50"
              y="57"
              textAnchor="middle"
              fill={theme.waxText}
              fillOpacity="0.92"
              fontFamily="'Cinzel', Georgia, serif"
              fontSize={monogram.length > 2 ? '19' : '24'}
              fontWeight="600"
              letterSpacing="1.5"
            >
              {monogram}
            </text>
          </g>
        ) : (
          <>
            <g clipPath={`url(#${leftClipId})`} className="seal-crack-left">
              <path d={organicPath} fill={`url(#${gradId})`} />
              <circle cx="50" cy="50" r="32" fill="none" stroke={theme.waxText} strokeOpacity="0.24" strokeWidth="1.2" />
              <text
                x="50"
                y="57"
                textAnchor="middle"
                fill={theme.waxText}
                fontFamily="'Cinzel', Georgia, serif"
                fontSize={monogram.length > 2 ? '19' : '24'}
                fontWeight="600"
              >
                {monogram}
              </text>
            </g>
            <g clipPath={`url(#${rightClipId})`} className="seal-crack-right">
              <path d={organicPath} fill={`url(#${gradId})`} />
              <circle cx="50" cy="50" r="32" fill="none" stroke={theme.waxText} strokeOpacity="0.24" strokeWidth="1.2" />
              <text
                x="50"
                y="57"
                textAnchor="middle"
                fill={theme.waxText}
                fontFamily="'Cinzel', Georgia, serif"
                fontSize={monogram.length > 2 ? '19' : '24'}
                fontWeight="600"
              >
                {monogram}
              </text>
            </g>
          </>
        )}
      </svg>
    </button>
  );
}
