import type { TimePhase } from '../types/game';

export interface AtmospherePreset {
  phase: TimePhase;
  label: string;
  skyTop: string;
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
}

export const ATMOSPHERE_PRESETS: Record<TimePhase, AtmospherePreset> = {
  morning: {
    phase: 'morning',
    label: 'Pagi',
    skyTop: '#60A5FA',
    skyHorizon: '#FDE68A',
    fogColor: '#E0F2FE',
    sunColor: '#FFF7ED',
    sunIntensity: 1.45,
    sunPos: [26, 22, 18],
    hemiSky: '#BAE6FD',
    hemiGround: '#D9F99D',
    hemiIntensity: 0.92,
    ambientColor: '#FEF3C7',
    ambientIntensity: 0.55,
    nightMix: 0.08,
    waterShallow: '#67E8F9',
    waterDeep: '#0284C7',
  },
  day: {
    phase: 'day',
    label: 'Siang',
    skyTop: '#38BDF8',
    skyHorizon: '#E0F2FE',
    fogColor: '#BAE6FD',
    sunColor: '#FFFBEB',
    sunIntensity: 1.55,
    sunPos: [18, 34, 20],
    hemiSky: '#E0F2FE',
    hemiGround: '#BBF7D0',
    hemiIntensity: 0.95,
    ambientColor: '#FFFBEB',
    ambientIntensity: 0.58,
    nightMix: 0.0,
    waterShallow: '#38BDF8',
    waterDeep: '#0369A1',
  },
  golden_hour: {
    phase: 'golden_hour',
    label: 'Sore',
    skyTop: '#7C3AED',
    skyHorizon: '#FDBA74',
    fogColor: '#FED7AA',
    sunColor: '#FDBA74',
    sunIntensity: 1.5,
    sunPos: [-28, 12, 16],
    hemiSky: '#FDBA74',
    hemiGround: '#A78BFA',
    hemiIntensity: 0.88,
    ambientColor: '#FFEDD5',
    ambientIntensity: 0.52,
    nightMix: 0.35,
    waterShallow: '#FB923C',
    waterDeep: '#312E81',
  },
  night: {
    phase: 'night',
    label: 'Malam',
    skyTop: '#1E1B4B',
    skyHorizon: '#4338CA',
    fogColor: '#312E81',
    sunColor: '#C7D2FE',
    sunIntensity: 0.72,
    sunPos: [-16, 26, -14],
    hemiSky: '#818CF8',
    hemiGround: '#334155',
    hemiIntensity: 0.82,
    ambientColor: '#A5B4FC',
    ambientIntensity: 0.56,
    nightMix: 1.0,
    waterShallow: '#3730A3',
    waterDeep: '#0F172A',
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
