const customer = {
  light: {
    paper: '#FFFFFF', ink: '#1C1933', sub: '#615F76', line: '#E6E4F0', soft: '#F3F2F9',
    accent: '#6336DA', onAccent: '#FFFFFF', tint: '#EFE9FF',
  },
  dark: {
    paper: '#1A1C29', ink: '#F6F5FF', sub: '#B6B7CD', line: '#35374A', soft: '#25283B',
    accent: '#BBA7FF', onAccent: '#25164E', tint: '#34285B',
  },
};

const work = {
  light: {
    paper: '#FFFFFF', ink: '#151D37', sub: '#55617B', line: '#E0E6F0', soft: '#F0F3F9',
    accent: '#254FDF', onAccent: '#FFFFFF', tint: '#EAF0FF',
  },
  dark: {
    paper: '#191F30', ink: '#F1F5FF', sub: '#BAC4DF', line: '#323D55', soft: '#242D41',
    accent: '#9EBBFF', onAccent: '#102353', tint: '#21345D',
  },
};

export function helpTheme(role, dark) {
  const palette = role === 'customer' ? customer : work;
  return {
    ...(dark ? palette.dark : palette.light),
    edge: role === 'customer' ? (dark ? '#80829F' : '#89859D') : (dark ? '#808EAD' : '#7B87A0'),
    error: dark ? '#FFABA5' : '#AD3029',
    mint: dark ? '#123B36' : '#DAF7EF', green: dark ? '#6DE3C7' : '#006953',
    sky: dark ? '#183653' : '#E1F2FF', blue: dark ? '#8ECDFF' : '#125DA0',
    honey: dark ? '#493821' : '#FFF2D7', amber: dark ? '#FFD182' : '#885300',
  };
}
