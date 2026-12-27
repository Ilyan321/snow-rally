export type QualityTier = 'ultra' | 'high' | 'balanced';

export interface QualitySettings {
  tier: QualityTier;
  pixelRatioCap: number;
  shadows: boolean;
  particles: number;
}

export function detectQuality(): QualitySettings {
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const mobile = matchMedia('(pointer: coarse)').matches;

  if (!mobile && cores >= 8 && memory >= 8) {
    return { tier: 'ultra', pixelRatioCap: 1.75, shadows: true, particles: 1800 };
  }
  if (cores >= 4 && memory >= 4) {
    return { tier: 'high', pixelRatioCap: 1.4, shadows: true, particles: 1100 };
  }
  return { tier: 'balanced', pixelRatioCap: 1.2, shadows: false, particles: 600 };
}
