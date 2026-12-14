// Chart colours: validated categorical palette (fixed order, never cycled),
// stepped separately for light and dark surfaces.
import { useThemeStore } from '../../store/uiStore';

const LIGHT = {
  series: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  grid: '#ececf0',
  axis: '#71717a',
  surface: '#ffffff',
  text: '#18181b',
};
const DARK = {
  series: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
  grid: '#2a2e37',
  axis: '#a1a1aa',
  surface: '#1b1e25',
  text: '#f4f4f5',
};

export const useChartTheme = () => (useThemeStore((s) => s.theme) === 'dark' ? DARK : LIGHT);

export const tooltipStyle = (t) => ({
  contentStyle: { background: t.surface, border: `1px solid ${t.grid}`, borderRadius: 12, fontSize: 12, color: t.text, boxShadow: '0 8px 24px -8px rgba(0,0,0,.2)' },
  labelStyle: { color: t.text, fontWeight: 600, marginBottom: 4 },
  itemStyle: { color: t.text },
  cursor: { fill: t.grid, opacity: 0.5 },
});
