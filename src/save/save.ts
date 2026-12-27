export interface SaveData {
  version: 1;
  name: string;
  level: number;
  xp: number;
  credits: number;
  currentCar: string;
  ownedCars: string[];
  carColors: Record<string, string>;
  medals: Record<string, string>;
  bestTimes: Record<string, number>;
  collectibles: string[];
  garageSlots: number;
  mods: Record<string, number>;
  tyres: string;
  timeOfDay: 'day' | 'dusk' | 'night';
  createdAt: number;
  updatedAt: number;
}

const KEY = 'snow-rally-save-v1';

export function defaultSave(name: string): SaveData {
  return {
    version: 1,
    name,
    level: 1,
    xp: 0,
    credits: 2500,
    currentCar: 'alpen-g',
    ownedCars: ['alpen-g'],
    carColors: { 'alpen-g': '#f7f5ef' },
    medals: {},
    bestTimes: {},
    collectibles: [],
    garageSlots: 2,
    mods: {},
    tyres: 'snow',
    timeOfDay: 'day',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (parsed.version !== 1 || typeof parsed.name !== 'string') return null;
    return { ...defaultSave(parsed.name), ...parsed };
  } catch {
    return null;
  }
}

export function storeSave(save: SaveData) {
  save.updatedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(save));
}

export function exportSave(save: SaveData): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(save))));
}

export function importSave(code: string): SaveData | null {
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim())))) as SaveData;
    if (parsed.version !== 1 || typeof parsed.name !== 'string') return null;
    return { ...defaultSave(parsed.name), ...parsed };
  } catch {
    return null;
  }
}
