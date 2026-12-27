export type ChallengeType = 'checkpoints' | 'speed' | 'drift' | 'jump';
export interface Challenge {
  id: string;
  name: string;
  type: ChallengeType;
  level: number;
  start: [number, number];
  heading: number;
  gates: Array<[number, number]>;
  targets: [number, number, number]; // bronze, silver, gold (seconds low-good, others high-good)
  reward: number;
  detail: string;
}

export const CHALLENGES: Challenge[] = [
  { id: 'village-rush', name: 'Village Checkpoint Rush', type: 'checkpoints', level: 1, start: [40, 205], heading: Math.PI,
    gates: [[25,150],[0,60],[-70,25],[-130,40],[-70,90],[0,120],[80,90],[80,30],[0,20]], targets: [85,68,54], reward: 1200, detail: '8 village gates. Learn braking and tight turns.' },
  { id: 'forest-sprint', name: 'Forest Sprint', type: 'checkpoints', level: 1, start: [245, 95], heading: 2.2,
    gates: [[330,150],[405,205],[455,285],[420,375],[330,425],[300,300],[330,150]], targets: [130,110,95], reward: 1800, detail: 'Pine forest rally stage. Medal unlocks Kestrel Hatch R.' },
  { id: 'lake-trap', name: 'Lake Speed Trap', type: 'speed', level: 2, start: [-330, 405], heading: 1.35,
    gates: [[120,445]], targets: [135,160,185], reward: 1400, detail: 'South shore straight. Hit the highest speed you can.' },
  { id: 'ice-drift', name: 'Ice Drift', type: 'drift', level: 2, start: [-300, 60], heading: 1.57,
    gates: [], targets: [6000,11000,17000], reward: 1600, detail: '60 seconds of linked drifts on lake ice.' },
  { id: 'forest-drift', name: 'Forest Drift Zone', type: 'drift', level: 3, start: [330, 150], heading: 2.4,
    gates: [[405,205],[455,285]], targets: [7000,12000,18000], reward: 1800, detail: 'Drift score in the pine forest. Trees break combo.' },
  { id: 'quarry-climb', name: 'Quarry Climb', type: 'checkpoints', level: 3, start: [-390, -330], heading: 3.4,
    gates: [[-360,-430],[-300,-445],[-365,-335],[-300,-285]], targets: [100,80,62], reward: 2000, detail: 'Terraces, gravel and steep climbs.' },
  { id: 'hill-climb', name: 'Hill Climb', type: 'checkpoints', level: 4, start: [0, -205], heading: Math.PI,
    gates: [[-85,-265],[55,-305],[-105,-350],[75,-395],[-75,-440],[70,-478],[10,-525]], targets: [160,135,115], reward: 2600, detail: 'Six hairpins to the summit.' },
  { id: 'pass-descent', name: 'Mountain Pass Descent', type: 'checkpoints', level: 5, start: [10, -515], heading: 0.4,
    gates: [[70,-478],[-75,-440],[75,-395],[-105,-350],[55,-305],[-85,-265],[0,-205]], targets: [150,125,108], reward: 2800, detail: 'Downhill pacenote run. Brake early.' },
  { id: 'quarry-air', name: 'Quarry Air', type: 'jump', level: 5, start: [-350, -420], heading: 0.8,
    gates: [[-390,-360]], targets: [24,34,44], reward: 2200, detail: 'Launch off quarry terraces. Best jump counts.' },
  { id: 'valley-tour', name: 'Valley Tour', type: 'checkpoints', level: 6, start: [150, -225], heading: 1.9,
    gates: [[285,-150],[350,-20],[330,150],[300,300],[330,425],[120,445],[-140,440],[-330,405],[-500,110],[-470,-90],[-380,-205],[-215,-235],[0,-205],[150,-225]], targets: [330,285,245], reward: 5000, detail: 'Full ring-road lap. Every surface.' },
];

export const LEVEL_XP = [0, 0, 300, 800, 1500, 2500, 3800, 5400, 7400, 9800, 12800];
export function levelForXp(xp: number): number {
  let level = 1;
  for (let i = 2; i <= 10; i++) if (xp >= LEVEL_XP[i]) level = i;
  return level;
}

export const GOLDEN_FLAGS: Array<[number, number]> = [
  [-42,-38],[470,80],[-500,110],[10,-528],[-390,-360],[420,380],
  [-215,190],[462,292],[40,205],[0,445],[-455,300],[350,-20],
];
