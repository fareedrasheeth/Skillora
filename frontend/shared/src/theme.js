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
      background: '#F4F6FA',
      surface: '#FFFFFF',
      surfaceMuted: '#F0F3F9',
      text: '#151D37',
      textMuted: '#55617B',
      border: '#E0E6F0',
      primary: '#254FDF',
      primarySurface: '#E5EBFA',
      accent: '#397BC3',
      info: '#125DA0',
      infoSurface: '#DCECF9',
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
      background: '#101421',
      surface: '#191F30',
      surfaceMuted: '#242D41',
      text: '#F1F5FF',
      textMuted: '#BAC4DF',
      border: '#323D55',
      primary: '#9EBBFF',
      primarySurface: '#21345D',
      accent: '#8FC5FF',
      info: '#8ECDFF',
      infoSurface: '#183653',
      tertiary: '#69CFC3',
      success: '#69C79A',
      successSurface: '#24392F',
      warning: '#F0BD58',
      warningSurface: '#3A3222',
      danger: '#FF929A',
      dangerSurface: '#3B252B',
      onPrimary: '#102353',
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
