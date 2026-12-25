export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;

export const PALETTE = {
  // Rich palette (primary)
  inkDeep: '#121016',
  inkMid: '#24202e',
  inkSoft: '#494257',
  washiLight: '#faf5ea',
  washiWarm: '#efe5d1',
  washiEdge: '#d9c9ac',
  vermilion: '#d63b2f',
  vermilionGlow: '#ff6352',
  gold: '#d9a441',
  goldLight: '#f3d485',
  cyan: '#3ec6d8',
  cyanGlow: '#8ef0fc',
  petalLight: '#ffdbe6',
  petalMid: '#f7a9c2',

  // Alias kept for modules that still reference the older key
  inkShadow: '#1b1822',
};

export const LOADING_TIPS = [
  'DRAG TO PAINT INK & CHARGE THE TACHOMETER',
  'FAST STROKES BUILD SPIRIT RPM',
  'PRESS SPACE OR ENTER WHEN READY',
  'KEEP YOUR RHYTHM IN THE VERMILION ZONE',
];

export const PLAYER_PHYSICS = {
  walkSpeed: 175,
  runSpeed: 330,
  accel: 2200,
  airAccel: 1200,
  decel: 2600,
  jumpVelocity: -640,
  gravity: 1950,
  maxFallSpeed: 1250,
  coyoteTime: 0.09,
  jumpBufferTime: 0.11,
  width: 50,
  height: 120,
};

export const DIALOGUE = {
  charsPerSecond: 42,
  fastCharsPerSecond: 240,
  autoAdvanceDelay: 0,
  boxHeight: 196,
  portraitScale: 1.0,
  portraitFade: 0.22,
  textPadding: 44,
};

export const RIG = {
  startAngle: Math.PI * 0.75,
  endAngle: Math.PI * 2.25,
  redline: 85,
  maxRpm: 100,
  coupling: 0.18,
  responseTime: 2.4,
  targetBand: 6,
  holdTime: 1.1,
  valveMoveRate: 62,
  valveWheelStep: 4,
  valveDamping: 8,
  pressureRise: 1.2,
  pressureBleed: 4.0,
  syncFillRate: 0.55,
  syncDrainRate: 0.35,
  spillChancePerSec: 0.085,
  spillWipeRate: 0.9,
  shaftRpmToSpin: 0.045,
};

export const HAZARD = {
  blotRadius: 34,
  blotDamage: 12,
  poolDamage: 16,
  blotKnockback: 260,
  hitInvuln: 0.9,
  poolExitBounce: -360,
  dripInterval: 1.6,
  dripFallSpeed: 620,
  dripRadius: 14,
  conveyorSpeed: 90,
  bridgeBreakTime: 0.55,
  bridgeRespawn: 4.0,
};

export const FACTORY = {
  pistonCount: 5,
  pistonStroke: 22,
  pistonSpeed: 1.6,
  gearSpin: 0.9,
  steamRise: 40,
  vatBubbleRate: 6,
  conveyorTiles: 14,
  conveyorScroll: 120,
};

// ---- Cycling spill system ----
export const SPILL = {
  radius: 58,
  radiusGrowth: 10,
  radiusMax: 96,

  speed: 68,
  bobAmp: 10,
  bobSpeed: 2.1,
  pathSamples: 64,

  blockWidth: 120,
  blockTopPad: 40,

  jamRadius: 150,
  jamDuration: 1.6,
  jamPressurePerSec: 6.5,
  jamSyncDrain: 0.9,

  touchDamage: 18,
  knockback: 340,

  spawnInterval: 6.5,
  spawnIntervalMin: 3.4,
  maxActive: 3,
  warmupTime: 2.5,

  telegraphTime: 1.2,
};