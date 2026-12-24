export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;

export const PALETTE = {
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
};

export const LOADING_TIPS = [
  'DRAG TO PAINT INK & CHARGE THE TACHOMETER',
  'FAST STROKES BUILD SPIRIT RPM',
  'PRESS SPACE OR ENTER WHEN READY',
  'KEEP YOUR RHYTHM IN THE VERMILION ZONE',
];

// ---- Player physics (world units are the 1280x720 virtual space) ----
export const PLAYER_PHYSICS = {
  walkSpeed: 175,       // px/s
  runSpeed: 330,        // px/s
  accel: 2200,          // px/s² ground acceleration
  airAccel: 1200,       // px/s² air control
  decel: 2600,          // px/s² ground friction when no input
  jumpVelocity: -640,   // px/s (negative = up)
  gravity: 1950,        // px/s²
  maxFallSpeed: 1250,   // px/s terminal velocity
  coyoteTime: 0.09,     // s of grace after leaving a ledge
  jumpBufferTime: 0.11, // s of grace for early jump presses
  width: 50,            // collision box width
  height: 120,          // collision box height (feet → head)
};