const palette = {
  customer: {
    light: {
      background: '#F8F6FF',
      surface: '#FFFFFF',
      surfaceMuted: '#F1EEFA',
      text: '#29243A',
      textMuted: '#736D82',
      border: '#E5E0F0',
      primary: '#6849D8',
      accent: '#E77B70',
      success: '#227A58',
      warning: '#9A6500',
      danger: '#B43C46',
      onPrimary: '#FFFFFF',
    },
    dark: {
      background: '#171522',
      surface: '#211E30',
      surfaceMuted: '#2A263B',
      text: '#F7F4FF',
      textMuted: '#B7B0C7',
      border: '#3A344E',
      primary: '#B8A5FF',
      accent: '#FF9D91',
      success: '#69C79A',
      warning: '#F0BD58',
      danger: '#FF929A',
      onPrimary: '#21183F',
    },
  },
  work: {
    light: {
      background: '#F5F7FC',
      surface: '#FFFFFF',
      surfaceMuted: '#EDF1F8',
      text: '#20283A',
      textMuted: '#606A7D',
      border: '#DDE3EE',
      primary: '#4656B5',
      accent: '#397BC3',
      tertiary: '#168A83',
      success: '#227A58',
      successSurface: '#E6F4ED',
      warning: '#8B5C00',
      warningSurface: '#FFF3D6',
      danger: '#B43C46',
      dangerSurface: '#FCE9EA',
      onPrimary: '#FFFFFF',
    },
    dark: {
      background: '#151923',
      surface: '#202633',
      surfaceMuted: '#2B3342',
      text: '#F2F5FB',
      textMuted: '#AAB4C5',
      border: '#3A4557',
      primary: '#AAB6FF',
      accent: '#8FC5FF',
      tertiary: '#69CFC3',
      success: '#69C79A',
      successSurface: '#24392F',
      warning: '#F0BD58',
      warningSurface: '#3A3222',
      danger: '#FF929A',
      dangerSurface: '#3B252B',
      onPrimary: '#20264B',
    },
  },
};

export const themeTokens = palette;

export function getTheme(name, mode) {
  const theme = palette[name]?.[mode];
  if (!theme) {
    throw new RangeError(`Unknown theme mode: ${name}/${mode}`);
  }

  return theme;
}
