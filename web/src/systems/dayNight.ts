import type { TimePhase } from '../types/game';

export interface AtmospherePreset {
  phase: TimePhase;
  label: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  nightMix: number;
  waterShallow: string;
  waterDeep: string;
  cloudTint: string;
}

export const ATMOSPHERE_PRESETS: Record<TimePhase, AtmospherePreset> = {
  morning: {
    phase: 'morning',
    label: 'Pagi',
    skyTop: '#2563EB',
    skyMid: '#60A5FA',
    skyHorizon: '#FDE68A',
    fogColor: '#BAE6FD',
    sunColor: '#FFF7ED',
    sunIntensity: 1.85,
    sunPos: [30, 20, 18],
    hemiSky: '#BAE6FD',
    hemiGround: '#BEF264',
    hemiIntensity: 0.72,
    ambientColor: '#FEF3C7',
    ambientIntensity: 0.28,
    nightMix: 0.08,
    waterShallow: '#06B6D4',
    waterDeep: '#0369A1',
    cloudTint: '#FFF7ED',
  },
  day: {
    phase: 'day',
    label: 'Siang',
    skyTop: '#0369A1',
    skyMid: '#38BDF8',
    skyHorizon: '#E0F2FE',
    fogColor: '#BAE6FD',
    sunColor: '#FFFBEB',
    sunIntensity: 2.05,
    sunPos: [20, 34, 22],
    hemiSky: '#E0F2FE',
    hemiGround: '#A7F3D0',
    hemiIntensity: 0.78,
    ambientColor: '#FFFBEB',
    ambientIntensity: 0.26,
    nightMix: 0.0,
    waterShallow: '#0EA5E9',
    waterDeep: '#1D4ED8',
    cloudTint: '#FFFFFF',
  },
  golden_hour: {
    phase: 'golden_hour',
    label: 'Sore',
    skyTop: '#4C1D95',
    skyMid: '#EC4899',
    skyHorizon: '#FDBA74',
    fogColor: '#FED7AA',
    sunColor: '#FDBA74',
    sunIntensity: 1.9,
    sunPos: [-32, 12, 16],
    hemiSky: '#FDBA74',
    hemiGround: '#8B5CF6',
    hemiIntensity: 0.68,
    ambientColor: '#FFEDD5',
    ambientIntensity: 0.28,
    nightMix: 0.35,
    waterShallow: '#EA580C',
    waterDeep: '#1E1B4B',
    cloudTint: '#FFEDD5',
  },
  night: {
    phase: 'night',
    label: 'Malam',
    skyTop: '#090D1F',
    skyMid: '#1E1B4B',
    skyHorizon: '#4338CA',
    fogColor: '#1E1B4B',
    sunColor: '#C7D2FE',
    sunIntensity: 0.95,
    sunPos: [-18, 26, -18],
    hemiSky: '#818CF8',
    hemiGround: '#1E293B',
    hemiIntensity: 0.56,
    ambientColor: '#A5B4FC',
    ambientIntensity: 0.34,
    nightMix: 1.0,
    waterShallow: '#1D4ED8',
    waterDeep: '#090D1F',
    cloudTint: '#6366F1',
  },
};

export const PHASE_ORDER: TimePhase[] = ['morning', 'day', 'golden_hour', 'night'];

export function detectRealTimePhase(now: Date = new Date()): TimePhase {
  const h = now.getHours();
  const m = now.getMinutes();
  const mins = h * 60 + m;
  if (mins >= 5 * 60 && mins < 11 * 60) return 'morning';
  if (mins >= 11 * 60 && mins < 16 * 60) return 'day';
  if (mins >= 16 * 60 && mins < 18 * 60 + 30) return 'golden_hour';
  return 'night';
}
