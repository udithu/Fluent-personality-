import React from 'react';

export function HeroStageIllustration() {
  return (
    <svg
      viewBox="0 0 380 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', height: 'auto', display: 'block' }}
      aria-hidden="true"
    >
      <rect x="8" y="8" width="364" height="204" rx="18" fill="#FAF8F5" stroke="#E2E8F0" strokeWidth="2" />
      {/* Speech Waves */}
      <path d="M225 78C242 88 242 114 225 124" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M242 64C266 82 266 122 242 140" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" strokeDasharray="4 4" />
      {/* Speaker Silhouette / Line Art */}
      <circle cx="145" cy="72" r="24" fill="#FFFFFF" stroke="#0B2545" strokeWidth="3" />
      <path d="M104 166C104 134 122 116 145 116C168 116 186 134 186 166" fill="#0B2545" />
      <path d="M138 116L145 134L152 116" fill="#F59E0B" />
      {/* Microphone Stand */}
      <rect x="192" y="96" width="12" height="24" rx="6" fill="#FFFFFF" stroke="#0B2545" strokeWidth="2.5" />
      <path d="M198 120V168M182 168H214" stroke="#0B2545" strokeWidth="3" strokeLinecap="round" />
      {/* Floating Speech Bubbles */}
      <rect x="260" y="34" width="90" height="36" rx="10" fill="#FFFFFF" stroke="#0B2545" strokeWidth="2" />
      <line x1="274" y1="48" x2="334" y2="48" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
      <line x1="274" y1="58" x2="318" y2="58" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
      {/* Floating Confidence Badge */}
      <rect x="28" y="34" width="84" height="36" rx="10" fill="#0B2545" />
      <circle cx="46" cy="52" r="7" fill="#10B981" />
      <line x1="60" y1="49" x2="98" y2="49" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="60" y1="57" x2="88" y2="57" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
      {/* Bottom Podium */}
      <rect x="78" y="166" width="160" height="16" rx="8" fill="#13315C" />
    </svg>
  );
}

export function ContactIllustration() {
  return (
    <svg
      viewBox="0 0 260 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: '100%', maxWidth: 260, height: 'auto' }}
      aria-hidden="true"
    >
      <rect x="10" y="10" width="240" height="130" rx="16" fill="#FAF8F5" stroke="#E2E8F0" strokeWidth="2" />
      <rect x="36" y="36" width="108" height="74" rx="10" fill="#FFFFFF" stroke="#0B2545" strokeWidth="2.5" />
      <path d="M36 46L90 80L144 46" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="192" cy="74" r="30" fill="#0B2545" />
      <path
        d="M183 62C185 60 188 61 189 63L191 67C192 69 191 71 189 72C191 75 194 78 197 80C198 78 200 77 202 78L206 80C208 81 209 84 207 86C205 89 201 90 197 89C187 86 179 78 176 68C175 64 176 60 179 58"
        stroke="#F59E0B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
