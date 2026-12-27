import type { VehicleInput } from '../vehicle/physics';

export class Input {
  private keys = new Set<string>();
  touch = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  private smoothedSteer = 0;
  private lastRead = performance.now();
  onReset: (() => void) | null = null;

  constructor() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      this.keys.add(event.code);
      if (event.code === 'KeyR') this.onReset?.();
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  read(): VehicleInput {
    const throttleKey = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const brakeKey = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0;
    const rawSteer = Math.max(-1, Math.min(1, right - left + this.touch.steer));
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastRead) / 1000);
    this.lastRead = now;
    // Keyboard is digital; ramp it like a hand turning a wheel.
    const ramp = rawSteer === 0 ? 4.6 : 2.9;
    const delta = Math.max(-ramp * dt, Math.min(ramp * dt, rawSteer - this.smoothedSteer));
    this.smoothedSteer += delta;
    return {
      throttle: Math.max(throttleKey, this.touch.throttle),
      brake: Math.max(brakeKey, this.touch.brake),
      steer: this.smoothedSteer,
      handbrake: this.keys.has('Space') || this.touch.handbrake,
    };
  }
}
