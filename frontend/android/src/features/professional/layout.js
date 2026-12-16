export function getProfessionalScreenLayout(width, fontScale = 1) {
  const baseHorizontalPadding = width >= 768
    ? 32
    : width >= 600
      ? 28
      : width < 360 ? 12 : 20;
  const textScaleAdjustment = fontScale >= 1.5 ? 8 : fontScale >= 1.3 ? 4 : 0;

  return {
    maxWidth: width >= 768 ? 720 : 620,
    horizontalPadding: Math.max(12, baseHorizontalPadding - textScaleAdjustment),
    footerPadding: 100 + Math.ceil(Math.max(0, fontScale - 1) * 48),
  };
}
