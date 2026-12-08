// DHIKRA design tokens — warm, trustworthy healthcare palette (blue / teal).

export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  sim: string;
  simSoft: string;
  mapLand: string;
  mapRoad: string;
  mapRoadEdge: string;
  mapPark: string;
  mapBlock: string;
  mapWater: string;
  overlay: string;
};

export const light: Palette = {
  bg: '#F3F7F8',
  surface: '#FFFFFF',
  surface2: '#EAF1F3',
  border: '#DCE6E9',
  text: '#0E2530',
  textMuted: '#4F6975',
  textFaint: '#8AA0A9',
  primary: '#0F6378',
  primaryText: '#FFFFFF',
  primarySoft: '#DDEEF2',
  accent: '#139E98',
  accentSoft: '#D9F2EF',
  success: '#21875A',
  successSoft: '#DDF3E7',
  warning: '#B86E0E',
  warningSoft: '#FBEBD3',
  danger: '#C8382F',
  dangerSoft: '#FBE1DE',
  info: '#2F64B5',
  infoSoft: '#E1EAF8',
  sim: '#6B5BB5',
  simSoft: '#ECE8F8',
  mapLand: '#EEF2EC',
  mapRoad: '#FFFFFF',
  mapRoadEdge: '#D3DCDD',
  mapPark: '#CFE7CF',
  mapBlock: '#E1E7E2',
  mapWater: '#CFE3EE',
  overlay: 'rgba(8, 24, 31, 0.55)',
};

export const dark: Palette = {
  bg: '#0A1519',
  surface: '#112127',
  surface2: '#172C33',
  border: '#22383F',
  text: '#E6F0F2',
  textMuted: '#9DB3BA',
  textFaint: '#6A838B',
  primary: '#4FBFCB',
  primaryText: '#062026',
  primarySoft: '#143640',
  accent: '#3CC7B9',
  accentSoft: '#12352F',
  success: '#4CC38A',
  successSoft: '#123526',
  warning: '#F0AE4E',
  warningSoft: '#3A2A12',
  danger: '#F2675D',
  dangerSoft: '#3C1A18',
  info: '#7FA8EA',
  infoSoft: '#1A2943',
  sim: '#A99BEB',
  simSoft: '#26213F',
  mapLand: '#132227',
  mapRoad: '#2A3F46',
  mapRoadEdge: '#1B2E34',
  mapPark: '#16362B',
  mapBlock: '#18292F',
  mapWater: '#14303D',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export type Weight = keyof typeof font;

export const severityColor = (p: Palette, s: string) =>
  s === 'critical'
    ? { fg: p.danger, bg: p.dangerSoft }
    : s === 'high'
      ? { fg: p.danger, bg: p.dangerSoft }
      : s === 'medium'
        ? { fg: p.warning, bg: p.warningSoft }
        : s === 'low'
          ? { fg: p.info, bg: p.infoSoft }
          : { fg: p.accent, bg: p.accentSoft };
