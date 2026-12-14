import React from 'react';

interface MadeInIndonesiaLogoProps {
  className?: string;
}

export const MadeInIndonesiaLogo: React.FC<MadeInIndonesiaLogoProps> = ({
  className = 'h-11 w-11',
}) => {
  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label="Made in Indonesia"
      className={className}
    >
      <defs>
        <path
          id="mii-top-arc"
          d="M 18,60 A 42,42 0 1,1 102,60"
          fill="none"
        />
        <path
          id="mii-bottom-arc"
          d="M 102,60 A 42,42 0 1,1 18,60"
          fill="none"
        />
        <clipPath id="mii-inner-circle">
          <circle cx="60" cy="60" r="28" />
        </clipPath>
      </defs>

      {/* Outer crisp circular stamp */}
      <circle cx="60" cy="60" r="57" fill="#FFFFFF" stroke="#18181B" strokeWidth="3.5" />
      <circle cx="60" cy="60" r="51" fill="none" stroke="#E4E4E7" strokeWidth="1" />
      <circle cx="60" cy="60" r="30" fill="#F4F4F5" stroke="#18181B" strokeWidth="2.2" />

      {/* Top curved text: MADE IN */}
      <text
        fill="#18181B"
        fontSize="11.5"
        fontWeight="700"
        letterSpacing="2.8"
        fontFamily="Outfit, system-ui, sans-serif"
      >
        <textPath href="#mii-top-arc" startOffset="50%" textAnchor="middle">
          MADE IN
        </textPath>
      </text>

      {/* Bottom curved text: INDONESIA */}
      <text
        fill="#B91C1C"
        fontSize="10.8"
        fontWeight="700"
        letterSpacing="2.2"
        fontFamily="Outfit, system-ui, sans-serif"
      >
        <textPath href="#mii-bottom-arc" startOffset="50%" textAnchor="middle">
          INDONESIA
        </textPath>
      </text>

      {/* Side decorative dots */}
      <circle cx="15" cy="60" r="2.2" fill="#18181B" />
      <circle cx="105" cy="60" r="2.2" fill="#18181B" />

      {/* Center Waving Merah Putih Flag */}
      <g clipPath="url(#mii-inner-circle)">
        <rect x="30" y="30" width="60" height="60" fill="#FAFAFA" />
        {/* Red top wave */}
        <path
          d="M 32,45 C 46,38 56,50 66,46 C 75,42 82,38 89,41 L 89,61 C 82,58 75,62 66,66 C 56,70 46,58 32,65 Z"
          fill="#DC2626"
        />
        {/* White bottom wave with subtle shadow */}
        <path
          d="M 32,65 C 46,58 56,70 66,66 C 75,62 82,58 89,61 L 89,78 C 82,75 75,79 66,83 C 56,87 46,75 32,82 Z"
          fill="#FFFFFF"
          stroke="#D4D4D8"
          strokeWidth="0.9"
        />
        {/* Soft fold shadow */}
        <path
          d="M 58,47 L 58,82 L 66,83 L 66,46 Z"
          fill="#000000"
          fillOpacity="0.06"
        />
      </g>
    </svg>
  );
};
