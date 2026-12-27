export interface Poi {
  id: string;
  name: string;
  kind: 'home' | 'challenge' | 'viewpoint';
  x: number;
  z: number;
  detail: string;
}

export const POIS: Poi[] = [
  { id: 'home', name: 'Home Garage', kind: 'home', x: 40, z: 205, detail: 'Fast travel' },
  { id: 'village-rush', name: 'Village Checkpoint Rush', kind: 'challenge', x: 0, z: 60, detail: 'Level 1 · checkpoints' },
  { id: 'forest-sprint', name: 'Forest Sprint', kind: 'challenge', x: 245, z: 95, detail: 'Level 1 · rally stage' },
  { id: 'lake-trap', name: 'Lake Speed Trap', kind: 'challenge', x: -140, z: 440, detail: 'Level 2 · speed trap' },
  { id: 'ice-drift', name: 'Ice Drift', kind: 'challenge', x: -370, z: 60, detail: 'Level 2 · drift' },
  { id: 'forest-drift', name: 'Forest Drift Zone', kind: 'challenge', x: 405, z: 205, detail: 'Level 3 · drift' },
  { id: 'quarry-climb', name: 'Quarry Climb', kind: 'challenge', x: -390, z: -330, detail: 'Level 3 · hill climb' },
  { id: 'hill-climb', name: 'Hill Climb', kind: 'challenge', x: 0, z: -205, detail: 'Level 4 · pass climb' },
  { id: 'pass-descent', name: 'Mountain Pass Descent', kind: 'challenge', x: 10, z: -515, detail: 'Level 5 · descent' },
  { id: 'quarry-air', name: 'Quarry Air', kind: 'challenge', x: -350, z: -420, detail: 'Level 5 · jumps' },
  { id: 'valley-tour', name: 'Valley Tour', kind: 'challenge', x: 150, z: -225, detail: 'Level 6 · full lap' },
  { id: 'summit-view', name: 'Summit Viewpoint', kind: 'viewpoint', x: 24, z: -528, detail: 'Fast travel' },
  { id: 'lake-view', name: 'Lake Viewpoint', kind: 'viewpoint', x: -215, z: 190, detail: 'Fast travel' },
  { id: 'forest-view', name: 'Forest Viewpoint', kind: 'viewpoint', x: 462, z: 292, detail: 'Fast travel' },
  { id: 'bridge-view', name: 'Bridge Viewpoint', kind: 'viewpoint', x: 420, z: 380, detail: 'Fast travel' },
];
