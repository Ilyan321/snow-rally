// Road network as data. Phase 5 GPS reuses these polylines as its graph.
export interface RoadDef {
  name: string;
  width: number;
  closed: boolean;
  points: Array<[number, number]>;
}

export const ROADS: RoadDef[] = [
  {
    name: 'Ring road',
    width: 7.4,
    closed: true,
    points: [
      [0, -205], [150, -225], [285, -150], [350, -20], [330, 150], [300, 300],
      [330, 425], [120, 445], [-140, 440], [-330, 405], [-455, 300], [-500, 110],
      [-470, -90], [-380, -205], [-215, -235],
    ],
  },
  {
    name: 'Village main street',
    width: 7,
    closed: false,
    points: [[40, 250], [25, 150], [0, 60], [0, -60], [0, -150], [0, -205]],
  },
  {
    name: 'Village west street',
    width: 6.4,
    closed: false,
    points: [[-150, 40], [-70, 25], [0, 20], [80, 30], [160, 55]],
  },
  {
    name: 'Lake shore road',
    width: 6.6,
    closed: false,
    points: [[-150, 40], [-205, 95], [-225, 190], [-250, 300], [-330, 405]],
  },
  {
    name: 'Forest road',
    width: 6,
    closed: false,
    points: [
      [160, 55], [245, 95], [330, 150], [405, 205], [455, 285], [420, 375], [330, 425],
    ],
  },
  {
    name: 'Forest cabin track',
    width: 4.6,
    closed: false,
    points: [[405, 205], [445, 150], [470, 80]],
  },
  {
    name: 'Mountain pass',
    width: 6.5,
    closed: false,
    points: [
      [0, -205], [-85, -265], [55, -305], [-105, -350], [75, -395],
      [-75, -440], [70, -478], [10, -525],
    ],
  },
  {
    name: 'Quarry track',
    width: 6,
    closed: false,
    points: [[-215, -235], [-300, -285], [-365, -335], [-390, -380], [-360, -430], [-300, -445]],
  },
  {
    name: 'River bridge road',
    width: 6.2,
    closed: false,
    points: [[300, 300], [385, 345], [455, 400], [500, 465]],
  },
];

export const SPAWN = { x: 40, z: 205, heading: Math.PI }; // south village, facing north to village
