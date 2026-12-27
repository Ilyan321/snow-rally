import type { VehicleConfig } from './physics';
import { ALPEN_G_CONFIG } from './physics';

export interface CarSpec {
  id: string;
  name: string;
  price: number;
  level: number;
  color: string;
  scale: [number, number, number];
  stats: [number, number, number, number, number]; // speed grip drift offroad braking
  config: VehicleConfig;
  detail: string;
}

function cfg(partial: Partial<VehicleConfig>): VehicleConfig {
  return { ...ALPEN_G_CONFIG, ...partial };
}

export const CARS: CarSpec[] = [
  { id: 'alpen-g', name: 'Alpen G Offroad', price: 0, level: 1, color: '#f7f5ef', scale: [1, 1, 1], stats: [6,7,4,10,6], config: cfg({}), detail: 'White boxy starter SUV. Deep snow and quarry king.' },
  { id: 'kestrel', name: 'Kestrel Hatch R', price: 18000, level: 2, color: '#8f2f35', scale: [0.94, 0.82, 0.92], stats: [8,8,8,5,8], config: cfg({ topSpeed: 57, engineAccel: 10.5, grip: 6.4, handbrakeGrip: 1.5, maxSteerAngle: 0.68 }), detail: 'Red AWD rally hatch. Best all-rounder.' },
  { id: 'vostok', name: 'Vostok Sedan AWD', price: 26000, level: 3, color: '#33566b', scale: [0.96, 0.78, 1.04], stats: [9,7,5,4,7], config: cfg({ topSpeed: 60, engineAccel: 10, grip: 5.8 }), detail: 'Stable and fast on the ring road.' },
  { id: 'nomad', name: 'Nomad Pickup 4x4', price: 22000, level: 3, color: '#3f5a43', scale: [1.02, 0.94, 1.08], stats: [5,6,6,9,5], config: cfg({ topSpeed: 48, engineAccel: 7.6, grip: 4.8, handbrakeGrip: 1.3 }), detail: 'Tail-happy diesel pickup. Climbs anything.' },
  { id: 'coupe', name: 'Alpine Coupe GT', price: 45000, level: 5, color: '#c6a15b', scale: [0.97, 0.72, 1.0], stats: [10,5,10,2,8], config: cfg({ topSpeed: 67, engineAccel: 12.5, grip: 4.1, handbrakeGrip: 0.95, brakeDecel: 20 }), detail: 'RWD drift king. Terrifying on ice.' },
  { id: 'titan', name: 'Titan Raid Truck', price: 70000, level: 6, color: '#7d8a99', scale: [1.14, 1.18, 1.16], stats: [7,6,5,10,5], config: cfg({ topSpeed: 53, engineAccel: 9.4, grip: 4.6 }), detail: 'Dakar raid truck. Smashes snowbanks.' },
  { id: 'barnfind', name: "'78 Forest Coupe", price: 8000, level: 1, color: '#5b3a5e', scale: [0.93, 0.8, 0.96], stats: [7,7,9,6,6], config: cfg({ topSpeed: 54, engineAccel: 9.2, grip: 5.6, handbrakeGrip: 1.25 }), detail: 'Hidden in the forest cabin. Restore to drive.' },
];
