/**
 * Skillora 03 — Experience Theme & Design Foundations
 * Source: Docs/design/reference/UI Design - Team CodeX_Project Skillora/02-foundations & 10-handoff/02-build.png
 */

export const VIEWPORT = Object.freeze({
  width: 390,
  height: 844,
});

export const GRID = Object.freeze({
  columns: 4,
  sideMargin: 20,
  gutter: 12,
});

export const SPACING = Object.freeze({
  base: 4,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  sideMargin: 20,
  sectionSm: 24,
  sectionLg: 32,
  controlGapMin: 8,
  controlGapMax: 12,
  sectionGapMin: 24,
  sectionGapMax: 32,
});

export const RADII = Object.freeze({
  control: 12,
  surface: 16,
  pill: 999,
});

/**
 * Elevation is reserved strictly for selection and overlays (10-handoff/02-build.png).
 */
export const ELEVATION = Object.freeze({
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  selection: {
    shadowColor: '#1C1933',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  overlay: {
    shadowColor: '#10111B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
});

export const MOTION = Object.freeze({
  pressMs: 100,
  transitionMs: 160,
  toastAutoDismissMs: 2600,
});

export const ACCESSIBILITY = Object.freeze({
  minTouchTarget: 48,
  minPrimaryContrastRatio: 15,
});

/**
 * Typography scale ("Type with a job to do" — 02-foundations/05-typography-and-layout.png)
 * Plus Jakarta Sans for hierarchy; DM Sans for controls, messages, prices and details.
 */
export const TYPOGRAPHY = Object.freeze({
  display: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 42,
    lineHeight: 52,
    letterSpacing: -1.26,
  },
  h1: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    lineHeight: 39,
    letterSpacing: -0.9,
  },
  h2: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.72,
  },
  h3: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.34,
  },
  strong: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
  },
  body: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
  },
  ui: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  copy: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: -0.1,
  },
  small: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  meta: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0,
  },
  label: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.4,
  },
  amount: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.52,
  },
  action: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.16,
  },
});

/**
 * Customer Light palette (02-foundations/01-customer-light.png)
 */
export const CUSTOMER_LIGHT = Object.freeze({
  mode: 'light',
  experience: 'customer',
  bg: '#F8F8FD',
  paper: '#FFFFFF',
  ink: '#1C1933',
  sub: '#615F76',
  line: '#E6E4F0',
  soft: '#F3F2F9',
  edge: '#89859D',
  accent: '#6336DA',
  on: '#FFFFFF',
  tint: '#EFE9FF',
  hero: '#5026BB',
  pop: '#FF806F',
  nav: '#201544',
  dim: '#BFC6E2',
  active: '#6336DA',
  white: '#FFFFFF',
  mint: '#DAF7EF',
  good: '#006953',
  aqua: '#0B9079',
  peach: '#FFE9E4',
  bad: '#AD3029',
  honey: '#FFF2D7',
  warn: '#885300',
  sky: '#E1F2FF',
  blue: '#125DA0',
  lilac: '#EFE9FF',
  grape: '#6337BF',
  chart: '#7355EA',
  gold: '#FFC55C',
  backdrop: 'rgba(28, 25, 51, 0.45)',
});

/**
 * Customer Dark palette (02-foundations/02-customer-dark.png)
 */
export const CUSTOMER_DARK = Object.freeze({
  mode: 'dark',
  experience: 'customer',
  bg: '#10111B',
  paper: '#1A1C29',
  ink: '#F6F5FF',
  sub: '#B6B7CD',
  line: '#35374A',
  soft: '#25283B',
  edge: '#80829F',
  accent: '#BBA7FF',
  on: '#25164E',
  tint: '#34285B',
  hero: '#432494',
  pop: '#FF9687',
  nav: '#1C1733',
  dim: '#BFC6E2',
  active: '#6036CA',
  white: '#FFFFFF',
  mint: '#123B36',
  good: '#6DE3C7',
  aqua: '#48D6BA',
  peach: '#492831',
  bad: '#FFABA5',
  honey: '#493821',
  warn: '#FFD182',
  sky: '#183653',
  blue: '#8ECDFF',
  lilac: '#392E58',
  grape: '#CBB4FF',
  chart: '#A68AFF',
  gold: '#FFC55C',
  backdrop: 'rgba(10, 11, 18, 0.65)',
});

/**
 * Work Light & Work Dark palettes (02-foundations/03-work-light.png & 04-work-dark.png)
 */
export const WORK_LIGHT = Object.freeze({
  mode: 'light',
  experience: 'work',
  bg: '#F4F6FA',
  paper: '#FFFFFF',
  ink: '#151D37',
  sub: '#55617B',
  line: '#E0E6F0',
  soft: '#F0F3F9',
  edge: '#7B87A0',
  accent: '#254FDF',
  on: '#FFFFFF',
  tint: '#EAF0FF',
  hero: '#192E75',
  pop: '#42DFCB',
  nav: '#141C39',
  dim: '#BFC6E2',
  active: '#3157DA',
  white: '#FFFFFF',
  mint: '#DAF7EF',
  good: '#006953',
  aqua: '#0B9079',
  peach: '#FFE9E4',
  bad: '#AD3029',
  honey: '#FFF2D7',
  warn: '#885300',
  sky: '#E1F2FF',
  blue: '#125DA0',
  lilac: '#EFE9FF',
  grape: '#6337BF',
  chart: '#3867F4',
  gold: '#FFC55C',
  backdrop: 'rgba(20, 28, 57, 0.45)',
});

export const WORK_DARK = Object.freeze({
  mode: 'dark',
  experience: 'work',
  bg: '#101421',
  paper: '#191F30',
  ink: '#F1F5FF',
  sub: '#BAC4DF',
  line: '#323D55',
  soft: '#242D41',
  edge: '#808EAD',
  accent: '#9EBBFF',
  on: '#102353',
  tint: '#21345D',
  hero: '#203565',
  pop: '#42DFCB',
  nav: '#0D1224',
  dim: '#BFC6E2',
  active: '#3053C5',
  white: '#FFFFFF',
  mint: '#123B36',
  good: '#6DE3C7',
  aqua: '#48D6BA',
  peach: '#492831',
  bad: '#FFABA5',
  honey: '#493821',
  warn: '#FFD182',
  sky: '#183653',
  blue: '#8ECDFF',
  lilac: '#392E58',
  grape: '#CBB4FF',
  chart: '#7D9AFF',
  gold: '#FFC55C',
  backdrop: 'rgba(10, 14, 24, 0.65)',
});

export const EXPERIENCE_THEMES = Object.freeze({
  customer: {
    light: CUSTOMER_LIGHT,
    dark: CUSTOMER_DARK,
  },
  work: {
    light: WORK_LIGHT,
    dark: WORK_DARK,
  },
});

export function getCustomerTheme(mode = 'light') {
  return mode === 'dark' ? CUSTOMER_DARK : CUSTOMER_LIGHT;
}

export function getMotionDuration(durationMs, reduceMotion = false) {
  if (reduceMotion) {
    return 0;
  }
  return durationMs;
}

export function getTouchHitSlop(width, height = width, target = ACCESSIBILITY.minTouchTarget) {
  const padX = Math.max(0, Math.ceil((target - width) / 2));
  const padY = Math.max(0, Math.ceil((target - height) / 2));
  return {
    top: padY,
    bottom: padY,
    left: padX,
    right: padX,
  };
}

export function getGridColumnWidth(viewportWidth = VIEWPORT.width) {
  const available =
    viewportWidth - GRID.sideMargin * 2 - GRID.gutter * (GRID.columns - 1);
  return available / GRID.columns;
}
