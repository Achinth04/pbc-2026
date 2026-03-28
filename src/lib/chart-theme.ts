export const darkChartTheme = {
  textColor: '#94A3B8',
  gridColor: 'rgba(255,255,255,0.05)',
  crosshairColor: 'rgba(255,255,255,0.2)',
  borderColor: 'rgba(255,255,255,0.10)',
  markerBg: '#0F172A',
  tooltipBg: '#1E293B',
  tooltipBorder: 'rgba(255,255,255,0.10)',
  tooltipText: '#E2E8F0',
};

export const lightChartTheme = {
  textColor: '#64748B',
  gridColor: 'rgba(0,0,0,0.06)',
  crosshairColor: 'rgba(0,0,0,0.2)',
  borderColor: 'rgba(0,0,0,0.10)',
  markerBg: '#FFFFFF',
  tooltipBg: '#FFFFFF',
  tooltipBorder: 'rgba(0,0,0,0.10)',
  tooltipText: '#1E293B',
};

export function getChartTheme(isDark: boolean) {
  return isDark ? darkChartTheme : lightChartTheme;
}
