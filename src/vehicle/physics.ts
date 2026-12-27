export interface VehicleInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 left .. 1 right
  handbrake: boolean;
}

export interface VehicleConfig {
  topSpeed: number; // m/s
  reverseTopSpeed: number;
  engineAccel: number;
  brakeDecel: number;
  reverseAccel: number;
  drag: number;
  rollingResistance: number;
  grip: number; // lateral velocity kill rate, 1/s
  handbrakeGrip: number;
  maxSteerAngle: number; // radians at low speed
  steerSpeed: number; // how fast steering moves
  wheelBase: number;
}

export const ALPEN_G_CONFIG: VehicleConfig = {
  topSpeed: 49, // ~176 km/h
  reverseTopSpeed: 11,
  engineAccel: 8.6,
  brakeDecel: 17,
  reverseAccel: 8,
  drag: 0.0008,
  rollingResistance: 0.55,
  grip: 5.2,
  handbrakeGrip: 1.15,
  maxSteerAngle: 0.62,
  steerSpeed: 2.1,
  wheelBase: 2.9,
};

export class VehicleState {
  x = 40;
  z = 205;
  heading = Math.PI; // facing north into the village
  vx = 0;
  vz = 0;
  steerAngle = 0;
  steerVelocity = 0;
  visualSteerAngle = 0;
  wheelSpin = 0;

  get speed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  get forwardSpeed(): number {
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    return this.vx * fx + this.vz * fz;
  }

  get lateralSpeed(): number {
    const rx = Math.cos(this.heading);
    const rz = -Math.sin(this.heading);
    return this.vx * rx + this.vz * rz;
  }

  get driftAngle(): number {
    if (this.speed < 2) return 0;
    return Math.atan2(Math.abs(this.lateralSpeed), Math.abs(this.forwardSpeed));
  }

  reset(x = 40, z = 205, heading = Math.PI) {
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.vx = 0;
    this.vz = 0;
    this.steerAngle = 0;
    this.steerVelocity = 0;
    this.visualSteerAngle = 0;
  }

  step(input: VehicleInput, dt: number, config: VehicleConfig = ALPEN_G_CONFIG, surfaceGrip = 1) {
    const speed = this.speed;
    const forwardSpeed = this.forwardSpeed;

    // Speed-sensitive steering: lots of lock parking, little at speed.
    const speedFactor = 1 / (1 + speed * 0.045);
    const targetSteer = input.steer * config.maxSteerAngle * (0.32 + 0.68 * speedFactor);
    // Real steering rack: spring-damper toward target, rate-limited,
    // slower to wind on at speed, self-centering when released.
    const rackStiffness = input.steer === 0 ? 34 : 26;
    const rackDamping = 10.5;
    const steerAccel = (targetSteer - this.steerAngle) * rackStiffness - this.steerVelocity * rackDamping;
    this.steerVelocity += steerAccel * dt;
    const maxRate = config.steerSpeed * (input.steer === 0 ? 1.35 : 1) / (1 + speed * 0.012);
    this.steerVelocity = THREE_CLAMP(this.steerVelocity, -maxRate, maxRate);
    this.steerAngle += this.steerVelocity * dt;
    // Visual wheel lags the rack slightly, like tyre sidewall flex.
    this.visualSteerAngle += (this.steerAngle - this.visualSteerAngle) * Math.min(1, dt * 11);

    // Bicycle-model yaw. Handbrake rotates the car much more eagerly.
    if (Math.abs(forwardSpeed) > 0.25) {
      const yawRate = (forwardSpeed / config.wheelBase) * Math.tan(this.steerAngle);
      const handbrakeBoost = input.handbrake && Math.abs(input.steer) > 0.08 ? 1.55 : 1;
      // Heading grows toward +X, which is screen-left from the chase camera,
      // so a right steer input must decrease heading.
      this.heading -= yawRate * handbrakeBoost * dt;
    }

    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    const rx = Math.cos(this.heading);
    const rz = -Math.sin(this.heading);

    let forward = this.vx * fx + this.vz * fz;
    let lateral = this.vx * rx + this.vz * rz;

    // Engine, tapered near top speed. Wheelspin feel: less bite from standstill on snow.
    if (input.throttle > 0) {
      const taper = Math.max(0, 1 - Math.pow(Math.max(0, forward) / config.topSpeed, 2.6));
      const launchBite = 0.62 + 0.38 * Math.min(1, Math.abs(forward) / 9);
      forward += input.throttle * config.engineAccel * taper * launchBite * dt;
    }

    // Brake, then reverse once stopped.
    if (input.brake > 0) {
      if (forward > 0.4) {
        forward -= input.brake * config.brakeDecel * surfaceGrip * dt;
      } else {
        const taper = Math.max(0, 1 - Math.abs(Math.min(0, forward)) / config.reverseTopSpeed);
        forward -= input.brake * config.reverseAccel * taper * dt;
      }
    }

    // Handbrake kills forward speed and frees the rear.
    if (input.handbrake) {
      forward -= forward * Math.min(1, 1.15 * dt);
    }

    // Drag + rolling resistance.
    forward -= forward * Math.abs(forward) * config.drag * dt;
    if (input.throttle === 0 && input.brake === 0) {
      const stop = config.rollingResistance * dt;
      forward = Math.abs(forward) <= stop ? 0 : forward - Math.sign(forward) * stop;
    }

    // Lateral grip: the heart of snow feel. Lower grip = longer slides.
    const gripRate = (input.handbrake ? config.handbrakeGrip : config.grip) * surfaceGrip;
    lateral *= Math.exp(-gripRate * dt);

    // Recompose velocity in new heading frame.
    this.vx = fx * forward + rx * lateral;
    this.vz = fz * forward + rz * lateral;

    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.wheelSpin += (forward / 0.38) * dt;
  }
}

function THREE_CLAMP(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
