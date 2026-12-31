import React from 'react';

export default function MapPreviewSVG({ mapId }) {
  if (mapId === 'mumbai_port') {
    return (
      <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g-port" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d4ed8" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#g-port)" />
        <circle cx="262" cy="42" r="18" fill="#fef08a" opacity="0.9" />
        <rect x="0" y="102" width="320" height="28" fill="#0369a1" />
        <path d="M18 104 L18 52 L64 52 M42 52 L42 104" stroke="#f97316" strokeWidth="4" fill="none" />
        <path d="M92 104 L92 58 L134 58 M112 58 L112 104" stroke="#ef4444" strokeWidth="4" fill="none" />
        <rect x="24" y="86" width="34" height="16" fill="#dc2626" />
        <rect x="60" y="86" width="34" height="16" fill="#2563eb" />
        <rect x="146" y="82" width="42" height="20" fill="#eab308" />
        <polygon points="0,180 112,126 208,126 320,180" fill="#334155" />
        <line x1="160" y1="128" x2="160" y2="180" stroke="#facc15" strokeWidth="3" strokeDasharray="8 6" />
      </svg>
    );
  }
  if (mapId === 'village') {
    return (
      <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g-vil" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="65%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#fef9c3" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#g-vil)" />
        <path d="M0 112 Q80 86 160 106 T320 100 L320 180 L0 180 Z" fill="#16a34a" />
        <rect x="34" y="84" width="38" height="26" fill="#fef3c7" />
        <polygon points="28,84 53,66 78,84" fill="#b45309" />
        <circle cx="254" cy="78" r="20" fill="#15803d" />
        <rect x="250" y="94" width="8" height="18" fill="#78350f" />
        <path d="M126 180 Q146 142 162 108 L184 108 Q196 144 226 180 Z" fill="#475569" />
        <rect x="142" y="148" width="52" height="6" rx="2" fill="#facc15" />
        <ellipse cx="186" cy="164" rx="10" ry="4" fill="#1e293b" />
      </svg>
    );
  }
  if (mapId === 'desert') {
    return (
      <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g-des" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ea580c" />
            <stop offset="55%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#fde047" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#g-des)" />
        <circle cx="74" cy="48" r="22" fill="#fef9c3" />
        <path d="M0 118 Q90 82 180 114 T320 104 L320 180 L0 180 Z" fill="#d97706" />
        <path d="M0 134 Q110 104 220 130 T320 122 L320 180 L0 180 Z" fill="#f59e0b" />
        <rect x="214" y="80" width="46" height="26" fill="#92400e" />
        <rect x="224" y="70" width="12" height="12" fill="#92400e" />
        <path d="M78 180 Q148 142 154 114 L176 114 Q192 146 258 180 Z" fill="#334155" />
        <path d="M164 118 Q166 146 168 178" stroke="#fde047" strokeWidth="3" strokeDasharray="7 6" fill="none" />
      </svg>
    );
  }
  if (mapId === 'ghat_road') {
    return (
      <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g-ghat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#312e81" />
            <stop offset="55%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#fdba74" />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#g-ghat)" />
        <polygon points="0,180 78,60 170,180" fill="#451a03" />
        <polygon points="110,180 226,44 320,148 320,180" fill="#7c2d12" />
        <path d="M54 180 C120 156, 232 146, 210 122 C188 100, 96 106, 134 86" stroke="#1e293b" strokeWidth="22" fill="none" strokeLinecap="round" />
        <path d="M54 180 C120 156, 232 146, 210 122 C188 100, 96 106, 134 86" stroke="#facc15" strokeWidth="2.5" strokeDasharray="7 6" fill="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#g-snow)" />
      <polygon points="0,160 88,40 176,160" fill="#475569" />
      <polygon points="62,76 88,40 114,76 98,70 88,80 76,70" fill="#f8fafc" />
      <polygon points="128,165 228,28 320,152 320,180 128,180" fill="#334155" />
      <polygon points="196,72 228,28 260,72 242,64 228,78 214,64" fill="#ffffff" />
      <path d="M86 180 Q154 140 166 112 L184 112 Q196 144 242 180 Z" fill="#64748b" />
    </svg>
  );
}
