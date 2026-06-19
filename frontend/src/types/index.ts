export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  density: number;
  pressure: number;
  fx: number;
  fy: number;
  temperature: number;
}

export interface SimParams {
  gravity: number;
  viscosity: number;
  restDensity: number;
  gasConstant: number;
  smoothingRadius: number;
  particleMass: number;
  dt: number;
  damping: number;
  boundaryStiffness: number;
  thermalDiffusion: number;
  buoyancyStrength: number;
  ambientTemperature: number;
  temperatureColorMode: boolean;
}

export interface TemperatureSource {
  id: number;
  x: number;
  y: number;
  radius: number;
  temperature: number;
  type: 'heat' | 'cold';
}

export interface Preset {
  name: string;
  label: string;
  description: string;
  params: Partial<SimParams>;
  particleCount: number;
  initialConfig: 'dam' | 'drop' | 'fountain' | 'wave';
  temperatureSources?: TemperatureSource[];
}
