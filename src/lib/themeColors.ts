import type { EstablishmentId } from '@/types';

/** Échelle Tailwind primary-50 → primary-900 */
export type PrimaryPalette = Record<
  '50' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900',
  string
>;

export const CMC_PALETTE: PrimaryPalette = {
  50: '#f0fbfc',
  100: '#d0f2f5',
  200: '#a6e6ec',
  300: '#6dd4de',
  400: '#2BAABC',
  500: '#1e8fa0',
  600: '#177585',
  700: '#135f6c',
  800: '#124e59',
  900: '#0e3d47',
};

/** Bleu, vert et gris inspirés du logo OFPPT */
export const OFPPT_PALETTE: PrimaryPalette = {
  50: '#eef3f9',
  100: '#dce8f4',
  200: '#b9cfe9',
  300: '#6b94c4',
  400: '#1a4480',
  500: '#153666',
  600: '#102850',
  700: '#0b1c3a',
  800: '#071327',
  900: '#040c19',
};

const PALETTES: Record<EstablishmentId, PrimaryPalette> = {
  cmc: CMC_PALETTE,
  ofppt: OFPPT_PALETTE,
};

const THEME_META: Record<
  EstablishmentId,
  { accent: string; muted: string; bgApp: string; shadowRgb: string }
> = {
  cmc: {
    accent: '#2BAABC',
    muted: '#9EA8A8',
    bgApp: '#f4f7f8',
    shadowRgb: '43, 170, 188',
  },
  ofppt: {
    accent: '#5fad47',
    muted: '#8a9499',
    bgApp: '#f5f7fa',
    shadowRgb: '26, 68, 128',
  },
};

export function applyPrimaryPalette(id: EstablishmentId) {
  const palette = PALETTES[id];
  const meta = THEME_META[id];
  const root = document.documentElement;

  root.dataset.establishment = id;

  (Object.entries(palette) as [keyof PrimaryPalette, string][]).forEach(([step, hex]) => {
    root.style.setProperty(`--color-primary-${step}`, hex);
  });

  root.style.setProperty('--brand', palette[400]);
  root.style.setProperty('--brand-light', palette[50]);
  root.style.setProperty('--brand-accent', meta.accent);
  root.style.setProperty('--brand-muted', meta.muted);
  root.style.setProperty('--bg-app', meta.bgApp);
  root.style.setProperty(
    '--shadow-card',
    `0 1px 3px 0 rgba(${meta.shadowRgb}, 0.08), 0 1px 2px -1px rgba(${meta.shadowRgb}, 0.06)`
  );
  root.style.setProperty(
    '--shadow-card-hover',
    `0 4px 16px 0 rgba(${meta.shadowRgb}, 0.15)`
  );
}

export function resetPrimaryPalette() {
  applyPrimaryPalette('cmc');
  document.documentElement.removeAttribute('data-establishment');
}

export function getChartPrimaryColor(id: EstablishmentId): string {
  return PALETTES[id][400];
}

export function getChartAccentColor(id: EstablishmentId): string {
  return THEME_META[id].accent;
}
