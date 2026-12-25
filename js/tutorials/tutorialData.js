import { PALETTE } from '../config.js';

/**
 * Tutorial definitions. Each tutorial is a sequence of steps.
 *
 * Step shape:
 *   {
 *     id, title, objective, hint,
 *     focus: 'driver' | 'left' | 'right' | 'bottom' | 'gauge' | 'trim' | 'sync' | 'bleed' | null,
 *     focusPos: { x, y } | null,   // optional world anchor for the highlight ring
 *     complete: (ctx) => boolean,  // ctx = tutorial runtime context
 *     onEnter?: (ctx) => void,     // called once when the step becomes active
 *   }
 *
 * Runtime ctx provides:
 *   flywheels, gauge, controls, workshop (if any), input, time
 */

export const INTRO_STORY = [
  {
    id: 'intro-1',
    title: 'THE APPRENTICE WORKSHOP',
    lines: [
      'The old workshop hums with dormant machinery.',
      'Akiro has come to learn the craft of the ink tachometer —',
      'the art of balancing speed, alignment, and pressure.',
    ],
  },
  {
    id: 'intro-2',
    title: 'YOUR MASTER\'S CHARGE',
    lines: [
      '"Every great machine is a conversation between parts,"',
      'says the workshop mascot, blinking its cyan eyes.',
      '"Spin the wheels, align the needle, mind the pressure —',
      'and the rig will sing."',
    ],
  },
  {
    id: 'intro-3',
    title: 'LESSON ONE BEGINS',
    lines: [
      'The two flywheels before you are coupled by a belt.',
      'Turn the small wheel, and the large one follows.',
      'Let us begin with a gentle spin.',
    ],
  },
];

export const TUTORIALS = [
  // ============================================================
  // 1. BASIC INTERACTIONS
  // ============================================================
  {
    id: 'basics',
    title: 'BASIC INTERACTIONS',
    subtitle: 'Spin the rig',
    steps: [
      {
        id: 'basics-1',
        title: 'Spin the small wheel',
        objective: 'Hold the mouse (or Q) to spin the small trainer wheel',
        hint: 'Press and hold anywhere on the canvas, or hold Q.',
        focus: 'small',
        complete: (ctx) => Math.abs(ctx.workshop?.smallWheel.omega || 0) > 2,
      },
      {
        id: 'basics-2',
        title: 'Watch the large wheel follow',
        objective: 'Let the belt carry the spin to the large wheel',
        hint: 'The large wheel is belt-coupled to the small one.',
        focus: 'large',
        complete: (ctx) => Math.abs(ctx.workshop?.largeWheel.omega || 0) > 1.2,
      },
      {
        id: 'basics-3',
        title: 'Release and coast down',
        objective: 'Let go and watch the wheels slow to a stop',
        hint: 'Release the mouse / Q and wait.',
        focus: 'large',
        complete: (ctx) => {
          const sw = ctx.workshop?.smallWheel.omega || 0;
          const lw = ctx.workshop?.largeWheel.omega || 0;
          return Math.abs(sw) < 0.5 && Math.abs(lw) < 0.5;
        },
      },
    ],
  },

  // ============================================================
  // 2. FLYWHEEL SPEED MANAGEMENT
  // ============================================================
  {
    id: 'speed',
    title: 'FLYWHEEL SPEED MANAGEMENT',
    subtitle: 'Keep both wheels healthy',
    steps: [
      {
        id: 'speed-1',
        title: 'Reach 50% on the small wheel',
        objective: 'Spin the small wheel up to at least 50% speed',
        hint: 'Hold longer — speed builds while you hold.',
        focus: 'small',
        complete: (ctx) => {
          const sw = ctx.workshop?.smallWheel;
          if (!sw) return false;
          return Math.abs(sw.omega) / sw.maxOmega >= 0.5;
        },
      },
      {
        id: 'speed-2',
        title: 'Keep it in the safe band',
        objective: 'Hold the small wheel between 50% and 90% for 2 seconds',
        hint: 'Ease off if it creeps toward the red zone.',
        focus: 'small',
        complete: (ctx) => {
          const sw = ctx.workshop?.smallWheel;
          if (!sw) return false;
          const rpm = Math.abs(sw.omega) / sw.maxOmega;
          if (rpm >= 0.5 && rpm <= 0.9) {
            ctx._speedHold = (ctx._speedHold || 0) + 1;
          } else {
            ctx._speedHold = 0;
          }
          return ctx._speedHold > 120; // ~2 s at 60fps
        },
        onEnter: (ctx) => { ctx._speedHold = 0; },
      },
      {
        id: 'speed-3',
        title: 'Avoid overheating',
        objective: 'Let the small wheel cool below 20% heat',
        hint: 'Stop driving and it will cool on its own.',
        focus: 'small',
        complete: (ctx) => (ctx.workshop?.smallWheel.heat || 0) < 0.2,
      },
    ],
  },

  // ============================================================
  // 3. TACHOMETER ALIGNMENT (uses the main rig)
  // ============================================================
  {
    id: 'align',
    title: 'TACHOMETER ALIGNMENT',
    subtitle: 'Make the needle tell the truth',
    steps: [
      {
        id: 'align-1',
        title: 'Notice the trim',
        objective: 'Bring the tachometer trim back to center',
        hint: 'Use Z / X to nudge the trim left and right.',
        focus: 'trim',
        focusPos: { x: 640, y: 640 },
        complete: (ctx) => Math.abs(ctx.controls?.trim || 0) < 0.05,
      },
      {
        id: 'align-2',
        title: 'Keep it aligned',
        objective: 'Hold trim within ±5% for 1.5 seconds',
        hint: 'Small taps are easier than holding.',
        focus: 'trim',
        focusPos: { x: 640, y: 640 },
        complete: (ctx) => {
          const t = Math.abs(ctx.controls?.trim || 0);
          if (t < 0.05) {
            ctx._trimHold = (ctx._trimHold || 0) + 1;
          } else {
            ctx._trimHold = 0;
          }
          return ctx._trimHold > 90;
        },
        onEnter: (ctx) => { ctx._trimHold = 0; },
      },
    ],
  },

  // ============================================================
  // 4. PRESSURE CONTROL
  // ============================================================
  {
    id: 'pressure',
    title: 'PRESSURE CONTROL',
    subtitle: 'Keep the needle out of the red',
    steps: [
      {
        id: 'pressure-1',
        title: 'Raise pressure into warning',
        objective: 'Spin the rig until pressure reaches the warning band',
        hint: 'Hold the drive until the gauge passes 55%.',
        focus: 'gauge',
        focusPos: { x: 640, y: 360 },
        complete: (ctx) => (ctx.gauge?.pressure || 0) >= 0.6,
      },
      {
        id: 'pressure-2',
        title: 'Bleed it back to safe',
        objective: 'Hold V to vent pressure back below 45%',
        hint: 'Hold V — the bleed valve vents and cools the wheels.',
        focus: 'bleed',
        focusPos: { x: 640, y: 360 },
        complete: (ctx) => (ctx.gauge?.pressure || 0) < 0.45,
      },
      {
        id: 'pressure-3',
        title: 'Prevent a failure',
        objective: 'Keep pressure below 90% for 3 seconds',
        hint: 'Bleed early and often. Never let it hit 100%.',
        focus: 'gauge',
        focusPos: { x: 640, y: 360 },
        complete: (ctx) => {
          if ((ctx.gauge?.pressure || 0) < 0.9 && !ctx.gauge?.failed) {
            ctx._pressHold = (ctx._pressHold || 0) + 1;
          } else {
            ctx._pressHold = 0;
          }
          return ctx._pressHold > 180;
        },
        onEnter: (ctx) => { ctx._pressHold = 0; },
      },
    ],
  },
];

export function getTutorialById(id) {
  return TUTORIALS.find(t => t.id === id) || null;
}