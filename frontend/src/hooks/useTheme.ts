// src/hooks/useTheme.ts

const STORAGE_KEY = 'linecaster_accent_color';
const DEFAULT_COLOR = '#e8ff47';

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

function darkenHex(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const r = Math.max(0, Math.floor(rgb.r * (1 - amount)));
  const g = Math.max(0, Math.floor(rgb.g * (1 - amount)));
  const b = Math.max(0, Math.floor(rgb.b * (1 - amount)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

// Determine if text on this color should be black or white
function contrastColor(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#000000';
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

export function applyAccentColor(hex: string) {
  const rgb = hexToRgb(hex);
  if (!rgb) return;

  const dim = darkenHex(hex, 0.15);
  const contrast = contrastColor(hex);
  const r = rgb.r, g = rgb.g, b = rgb.b;

  // Inject or update a style tag that overrides Tailwind's accent classes
  let styleTag = document.getElementById('linecaster-theme') as HTMLStyleElement | null;
  if (!styleTag) {
    styleTag = document.createElement('style');
    styleTag.id = 'linecaster-theme';
    document.head.appendChild(styleTag);
  }

  styleTag.textContent = `
    .bg-accent { background-color: ${hex} !important; }
    .bg-accent\\/10 { background-color: rgba(${r},${g},${b},0.10) !important; }
    .bg-accent\\/20 { background-color: rgba(${r},${g},${b},0.20) !important; }
    .bg-accent\\/30 { background-color: rgba(${r},${g},${b},0.30) !important; }
    .bg-accent\\/40 { background-color: rgba(${r},${g},${b},0.40) !important; }
    .bg-accent\\/5  { background-color: rgba(${r},${g},${b},0.05) !important; }
    .bg-accent\\/8  { background-color: rgba(${r},${g},${b},0.08) !important; }
    .hover\\:bg-accent-dim:hover { background-color: ${dim} !important; }
    .hover\\:bg-accent\\/8:hover { background-color: rgba(${r},${g},${b},0.08) !important; }
    .hover\\:bg-accent\\/10:hover { background-color: rgba(${r},${g},${b},0.10) !important; }
    .text-accent { color: ${hex} !important; }
    .text-accent\\/70 { color: rgba(${r},${g},${b},0.70) !important; }
    .text-accent\\/80 { color: rgba(${r},${g},${b},0.80) !important; }
    .hover\\:text-accent:hover { color: ${hex} !important; }
    .border-accent { border-color: ${hex} !important; }
    .border-accent\\/20 { border-color: rgba(${r},${g},${b},0.20) !important; }
    .border-accent\\/30 { border-color: rgba(${r},${g},${b},0.30) !important; }
    .border-accent\\/40 { border-color: rgba(${r},${g},${b},0.40) !important; }
    .hover\\:border-accent\\/20:hover { border-color: rgba(${r},${g},${b},0.20) !important; }
    .hover\\:border-accent\\/25:hover { border-color: rgba(${r},${g},${b},0.25) !important; }
    .hover\\:border-accent\\/30:hover { border-color: rgba(${r},${g},${b},0.30) !important; }
    .hover\\:border-accent\\/40:hover { border-color: rgba(${r},${g},${b},0.40) !important; }
    .ring-accent\\/20 { --tw-ring-color: rgba(${r},${g},${b},0.20) !important; }
    .focus\\:border-accent\\/40:focus { border-color: rgba(${r},${g},${b},0.40) !important; }
    .focus\\:border-accent\\/50:focus { border-color: rgba(${r},${g},${b},0.50) !important; }
    .focus\\:ring-accent\\/20:focus { --tw-ring-color: rgba(${r},${g},${b},0.20) !important; }
    .bg-accent-dim { background-color: ${dim} !important; }

    /* Play button text contrast */
    .bg-accent .text-black, .bg-accent .fill-black {
      color: ${contrast} !important;
      fill: ${contrast} !important;
    }

    /* Progress and volume bars */
    .bg-accent.rounded-full { background-color: ${hex} !important; }
    .bg-accent.h-full { background-color: ${hex} !important; }
  `;
}

export function getSavedAccentColor(): string {
  return localStorage.getItem(STORAGE_KEY) || DEFAULT_COLOR;
}

export function saveAccentColor(hex: string) {
  localStorage.setItem(STORAGE_KEY, hex);
  applyAccentColor(hex);
}

export function resetAccentColor() {
  localStorage.removeItem(STORAGE_KEY);
  applyAccentColor(DEFAULT_COLOR);
}

export const DEFAULT_ACCENT = DEFAULT_COLOR;

export const PRESET_COLORS = [
  { label: 'Linecaster Yellow', value: '#e8ff47' },
  { label: 'Electric Blue',     value: '#47b3ff' },
  { label: 'Neon Green',        value: '#47ff8a' },
  { label: 'Hot Pink',          value: '#ff47b3' },
  { label: 'Coral Orange',      value: '#ff7847' },
  { label: 'Lavender',          value: '#b347ff' },
  { label: 'Cyan',              value: '#47fff0' },
  { label: 'Soft White',        value: '#f0eff5' },
];

// ── Party Mode ── lives at module level so it survives page navigation
const PARTY_KEY = 'linecaster_party_mode';
const PARTY_SPEED_KEY = 'linecaster_party_speed';

let partyInterval: ReturnType<typeof setInterval> | null = null;
let partyHue = 0;
let partyListeners: Array<(active: boolean, color: string) => void> = [];

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(255 * x).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function notifyPartyListeners(active: boolean, color: string) {
  partyListeners.forEach(fn => fn(active, color));
}

export function subscribeToParty(fn: (active: boolean, color: string) => void) {
  partyListeners.push(fn);
  return () => { partyListeners = partyListeners.filter(l => l !== fn); };
}

export function isPartyMode(): boolean {
  return localStorage.getItem(PARTY_KEY) === 'true';
}

export function getPartySpeed(): number {
  return parseInt(localStorage.getItem(PARTY_SPEED_KEY) || '50', 10);
}

export function startPartyMode(speed?: number) {
  const s = speed ?? getPartySpeed();
  localStorage.setItem(PARTY_KEY, 'true');
  localStorage.setItem(PARTY_SPEED_KEY, String(s));
  if (partyInterval) clearInterval(partyInterval);
  partyInterval = setInterval(() => {
    partyHue = (partyHue + 1) % 360;
    const hex = hslToHex(partyHue, 100, 55);
    applyAccentColor(hex);
    notifyPartyListeners(true, hex);
  }, Math.max(10, 110 - s));
}

export function stopPartyMode() {
  localStorage.removeItem(PARTY_KEY);
  if (partyInterval) { clearInterval(partyInterval); partyInterval = null; }
  notifyPartyListeners(false, getSavedAccentColor());
}

export function setPartySpeed(speed: number) {
  localStorage.setItem(PARTY_SPEED_KEY, String(speed));
  if (isPartyMode()) startPartyMode(speed);
}

// Auto-resume party mode on app load if it was active
if (typeof window !== 'undefined' && isPartyMode()) {
  startPartyMode(getPartySpeed());
}

