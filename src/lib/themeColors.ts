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

/**
 * Couleurs du logo OFPPT (public/ofppt-logo.png) :
 * losange gauche = vert · centre = gris · droit + texte « OFPPT » = bleu marine
 */
/** Valeurs dominantes extraites de public/ofppt-logo.png */
export const OFPPT_LOGO = {
  blue: '#004b91',
  green: '#008a45',
  gray: '#a2a3a5',
} as const;

/** Palette primary dérivée du bleu du logo (ne pas confondre avec le teal CMC) */
export const OFPPT_PALETTE: PrimaryPalette = {
  50: '#eef5fb',
  100: '#d4e6f4',
  200: '#a3c8e6',
  300: '#5a94c9',
  400: OFPPT_LOGO.blue,
  500: '#003d74',
  600: '#002f5a',
  700: '#002241',
  800: '#001528',
  900: '#000a14',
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
    accent: OFPPT_LOGO.green,
    muted: OFPPT_LOGO.gray,
    bgApp: '#f2f6fb',
    shadowRgb: '0, 75, 145',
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

  if (id === 'ofppt') {
    root.style.setProperty('--ofppt-logo-blue', OFPPT_LOGO.blue);
    root.style.setProperty('--ofppt-logo-green', OFPPT_LOGO.green);
    root.style.setProperty('--ofppt-logo-gray', OFPPT_LOGO.gray);
    root.style.setProperty('--brand-accent', OFPPT_LOGO.green);
  } else {
    root.style.setProperty('--brand-accent', meta.accent);
    root.style.removeProperty('--ofppt-logo-blue');
    root.style.removeProperty('--ofppt-logo-green');
    root.style.removeProperty('--ofppt-logo-gray');
  }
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
