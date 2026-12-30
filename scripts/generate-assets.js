const fs = require('fs');
const path = require('path');

const laptopsDir = path.join(process.cwd(), 'public', 'images', 'laptops');
const brandsDir = path.join(process.cwd(), 'public', 'images', 'brands');
fs.mkdirSync(laptopsDir, { recursive: true });
fs.mkdirSync(brandsDir, { recursive: true });

const themes = {
  gaming: { bg1: '#090d16', bg2: '#111827', accent: '#3b82f6', accent2: '#06b6d4', screen: '#0f172a', label: 'RTX GAMING' },
  pro: { bg1: '#0f172a', bg2: '#1e293b', accent: '#60a5fa', accent2: '#a855f7', screen: '#111827', label: 'STUDIO PRO' },
  ultrabook: { bg1: '#f8fafc', bg2: '#e2e8f0', accent: '#2563eb', accent2: '#38bdf8', screen: '#0f172a', label: 'ULTRABOOK' },
  business: { bg1: '#111827', bg2: '#1f2937', accent: '#3b82f6', accent2: '#94a3b8', screen: '#0b1120', label: 'ENTERPRISE' },
  student: { bg1: '#f1f5f9', bg2: '#dbeafe', accent: '#2563eb', accent2: '#0ea5e9', screen: '#0f172a', label: 'CAMPUS' },
  budget: { bg1: '#f8fafc', bg2: '#e5e7eb', accent: '#1d4ed8', accent2: '#64748b', screen: '#1e293b', label: 'ESSENTIAL' }
};

function makeFrontSvg(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.screen}"/>
      <stop offset="55%" stop-color="${t.accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${t.accent2}" stop-opacity="0.7"/>
    </linearGradient>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#334155"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <circle cx="400" cy="270" r="220" fill="${t.accent}" opacity="0.12"/>
  <!-- Lid -->
  <rect x="145" y="95" width="510" height="320" rx="18" fill="#090d16" stroke="#475569" stroke-width="3"/>
  <!-- Screen -->
  <rect x="163" y="113" width="474" height="284" rx="8" fill="url(#scr)"/>
  <!-- Wallpaper wave -->
  <path d="M163 320 Q310 210 460 285 T637 220 L637 397 L163 397 Z" fill="${t.accent}" opacity="0.35"/>
  <path d="M163 355 Q330 270 500 320 T637 290 L637 397 L163 397 Z" fill="${t.accent2}" opacity="0.28"/>
  <circle cx="400" cy="104" r="3" fill="#64748b"/>
  <!-- Base -->
  <path d="M105 415 L695 415 L730 460 Q735 472 718 472 L82 472 Q65 472 70 460 Z" fill="url(#body)" stroke="#475569" stroke-width="2"/>
  <!-- Keyboard deck -->
  <polygon points="155,422 645,422 665,446 135,446" fill="#0f172a" opacity="0.85"/>
  <!-- Trackpad -->
  <rect x="335" y="450" width="130" height="16" rx="4" fill="#1e293b" stroke="#475569" stroke-width="1"/>
  <!-- Shadow -->
  <ellipse cx="400" cy="492" rx="310" ry="18" fill="#000" opacity="0.3"/>
  <text x="400" y="255" text-anchor="middle" font-family="system-ui,sans-serif" font-size="22" font-weight="700" fill="#ffffff" letter-spacing="4" opacity="0.9">AB ${t.label}</text>
</svg>`;
}

function makeAngleSvg(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.accent2}" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="${t.screen}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <ellipse cx="410" cy="485" rx="280" ry="22" fill="#000" opacity="0.28"/>
  <!-- Angled Lid -->
  <polygon points="210,115 620,85 595,380 185,395" fill="#090d16" stroke="#475569" stroke-width="3"/>
  <polygon points="225,130 602,103 580,365 202,380" fill="url(#scr)"/>
  <path d="M202 330 Q390 220 580 280 L580 365 L202 380 Z" fill="${t.accent}" opacity="0.38"/>
  <!-- Angled Base -->
  <polygon points="185,395 595,380 700,455 245,480" fill="#1e293b" stroke="#475569" stroke-width="2"/>
  <polygon points="235,404 575,392 640,435 280,452" fill="#0f172a"/>
  <text x="400" y="245" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="700" fill="#fff" letter-spacing="3" opacity="0.85">PRECISION CHASSIS</text>
</svg>`;
}

function makeSideSvg(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <ellipse cx="400" cy="460" rx="290" ry="16" fill="#000" opacity="0.25"/>
  <!-- Ultra-thin side profile -->
  <path d="M130 400 L640 400 L680 422 Q685 432 665 432 L120 432 Q105 432 110 418 Z" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
  <!-- Open lid side -->
  <path d="M132 400 L225 145 Q232 135 244 142 L252 150 L158 400 Z" fill="#0f172a" stroke="#64748b" stroke-width="2"/>
  <!-- Ports -->
  <rect x="240" y="411" width="24" height="7" rx="2" fill="${t.accent}"/>
  <rect x="278" y="411" width="24" height="7" rx="2" fill="${t.accent}"/>
  <rect x="316" y="412" width="14" height="5" rx="2" fill="#94a3b8"/>
  <circle cx="350" cy="414" r="4" fill="#94a3b8"/>
  <text x="450" y="290" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="700" fill="${t.accent}" letter-spacing="3">THUNDERBOLT &amp; THERMAL I/O</text>
</svg>`;
}

for (const [key, theme] of Object.entries(themes)) {
  fs.writeFileSync(path.join(laptopsDir, `${key}-front.svg`), makeFrontSvg(theme));
  fs.writeFileSync(path.join(laptopsDir, `${key}-angle.svg`), makeAngleSvg(theme));
  fs.writeFileSync(path.join(laptopsDir, `${key}-side.svg`), makeSideSvg(theme));
}

const brands = ['hp', 'dell', 'lenovo', 'asus', 'acer', 'msi', 'apple'];
for (const b of brands) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 80">
  <rect width="200" height="80" rx="12" fill="#0f172a"/>
  <text x="100" y="48" text-anchor="middle" font-family="system-ui,sans-serif" font-size="26" font-weight="800" fill="#ffffff" letter-spacing="3">${b.toUpperCase()}</text>
</svg>`;
  fs.writeFileSync(path.join(brandsDir, `${b}.svg`), svg);
}

console.log('Generated SVG assets successfully.');
