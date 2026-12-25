import { PALETTE } from '../config.js';

/* =========================================================================
 * Dialogue data model.
 *
 * A script is an array of beats. Each beat is one of:
 *
 *   { type: 'line',   speaker, expression, text, portrait? }
 *   { type: 'narrate', text, style? }
 *   { type: 'choice', prompt, options: [{ text, next?: 'label' }] }
 *   { type: 'label',  name }
 *   { type: 'jump',   to }
 *   { type: 'bg',     theme }   // optional: switch background tint mid-scene
 *
 * speaker ∈ 'akiro' | 'mira' | 'obsidian' | 'narrator'
 * expression ∈ PORTRAIT_EXPRESSIONS (defaults to 'neutral')
 * ========================================================================= */

export const SPEAKERS = {
  akiro: {
    id: 'akiro',
    name: 'AKIRO',
    title: 'Brush Vanguard',
    color: PALETTE.vermilionGlow,
    side: 'left',
  },
  mira: {
    id: 'mira',
    name: 'MIRA',
    title: 'Chrono Scribe',
    color: PALETTE.cyanGlow,
    side: 'right',
  },
  obsidian: {
    id: 'obsidian',
    name: 'LORD OBSIDIAN',
    title: 'Iron Sovereign',
    color: PALETTE.goldLight,
    side: 'right',
  },
  narrator: {
    id: 'narrator',
    name: '',
    title: '',
    color: PALETTE.washiLight,
    side: 'none',
  },
};

/* ------------------------------------------------------------------ *
 * Helpers to keep the scripts readable.
 * ------------------------------------------------------------------ */
const akiro = (text, expression = 'neutral') => ({
  type: 'line', speaker: 'akiro', expression, text,
});
const mira = (text, expression = 'neutral') => ({
  type: 'line', speaker: 'mira', expression, text,
});
const obsidian = (text, expression = 'neutral') => ({
  type: 'line', speaker: 'obsidian', expression, text,
});
const narrate = (text) => ({ type: 'narrate', text });
const choice = (prompt, options) => ({ type: 'choice', prompt, options });

/* =========================================================================
 * LEVEL SCRIPTS
 * ========================================================================= */

export const LEVEL_SCRIPTS = {
  // ---------------------------------------------------------------------
  1: {
    title: 'I. Ink Courtyard',
    intro: [
      narrate('The Ink Courtyard hums with quiet machinery. Golden dust drifts between sleeping gears.'),
      mira('Akiro! You finally arrived. The tachometers have been idle for days.', 'happy'),
      akiro('Sorry, Mira. I was sharpening my brush on the way over.', 'smug'),
      mira('Well, sharpen it faster — the old flywheel is already trembling.', 'worried'),
      akiro('Then let us wake it up properly.', 'determined'),
      mira('Move with A and D, hold Shift to run, and press Space to jump. Let us see what you can do.', 'happy'),
      choice('How do you want to start?', [
        { text: '“Let us take it slow and steady.”', next: 'steady' },
        { text: '“Full speed from the first stroke!”', next: 'fast' },
      ]),
      { type: 'label', name: 'steady' },
      mira('Slow and steady is a fine start. Feel the rhythm of the courtyard.', 'happy'),
      akiro('I can do steady. For now.', 'smug'),
      { type: 'jump', to: 'end' },
      { type: 'label', name: 'fast' },
      mira('Careful! The wheels are old and proud — they bite back if rushed.', 'worried'),
      akiro('Then they will learn to respect a fast brush.', 'determined'),
      { type: 'label', name: 'end' },
      mira('The courtyard is yours, Akiro. Show me the rhythm.', 'happy'),
    ],
    outro: [
      mira('The flywheel is singing again! You still have the touch.', 'happy'),
      akiro('It was never gone. Just resting.', 'smug'),
      narrate('Beyond the courtyard, the deeper workshops begin to stir — and something far older turns in its sleep.'),
    ],
  },

  // ---------------------------------------------------------------------
  2: {
    title: 'II. Clockwork Foundry',
    intro: [
      narrate('The Clockwork Foundry roars with heat. Brass gears grind against one another like a storm of teeth.'),
      akiro('This place is louder than I remember.', 'surprised'),
      mira('The foundry has been running without a scribe for weeks. The rhythm is drifting.', 'worried'),
      akiro('Drifting how?', 'neutral'),
      mira('Listen closely. The gears answer each other. If one rushes ahead, the others panic.', 'determined'),
      mira('Use the platforms. Keep moving. Do not let the rhythm break.', 'happy'),
      choice('What is the plan?', [
        { text: '“I will climb high and read the pattern.”', next: 'climb' },
        { text: '“I will stay low and hold the line.”', next: 'low' },
      ]),
      { type: 'label', name: 'climb' },
      mira('Good. From above you can see the whole mechanism breathe.', 'happy'),
      akiro('Then I will read it like a scroll.', 'determined'),
      { type: 'jump', to: 'end' },
      { type: 'label', name: 'low' },
      mira('Holding the line is brave. Just mind the gears on the ground.', 'happy'),
      akiro('I always mind the gears.', 'smug'),
      { type: 'label', name: 'end' },
      mira('Go on, Akiro. The foundry is waiting.', 'determined'),
    ],
    outro: [
      mira('The foundry breathes easy again. You kept the rhythm perfectly.', 'happy'),
      akiro('It felt like painting a clock. Every stroke had to land exactly right.', 'neutral'),
      narrate('High above, a tower of scrolls and clockwork waits in silence. Somewhere within it, a voice stirs.'),
    ],
  },

  // ---------------------------------------------------------------------
  3: {
    title: 'III. Obsidian Citadel',
    intro: [
      narrate('The Obsidian Citadel looms in the dark. Cold brass. Cold stone. The air hums with something ancient and watching.'),
      obsidian('So. The little brush-boy has climbed all the way to my gate.', 'smug'),
      akiro('Lord Obsidian. Your machines have terrorised the valley long enough.', 'determined'),
      obsidian('Terrorised? I have brought ORDER. Every gear in its place. Every heart beating to my rhythm.', 'angry'),
      mira('Akiro, be careful. His citadel is not like the workshops. The rhythm here is his.', 'worried'),
      obsidian('The scribe is wise. Turn back, and I will let you keep your brush.', 'smug'),
      akiro('You have never understood what a brush is for.', 'determined'),
      choice('Answer Lord Obsidian:', [
        { text: '“A brush brings life. Yours only brings order.”', next: 'life' },
        { text: '“You will never be a scribe — only a machine.”', next: 'machine' },
      ]),
      { type: 'label', name: 'life' },
      obsidian('Life. How quaint. Life is disorder. I will show you its cost.', 'angry'),
      akiro('Then I will paint it for you.', 'determined'),
      { type: 'jump', to: 'end' },
      { type: 'label', name: 'machine' },
      obsidian('You are not the first to call me that. You will not be the last.', 'smug'),
      akiro('Then let the last one be me.', 'determined'),
      { type: 'label', name: 'end' },
      obsidian('Enough. Show me your rhythm, little scribe. The citadel will judge it.', 'angry'),
    ],
    outro: [
      obsidian('...Impossible. The citadel has not sung in a hundred years.', 'surprised'),
      akiro('Maybe it was tired of singing your song.', 'determined'),
      mira('Akiro — behind you! The Grand Tower is waking!', 'surprised'),
      narrate('A deeper pulse answers the citadel. The Grand Ink Tower has opened its eyes.'),
    ],
  },
};

/* ------------------------------------------------------------------ *
 * Fallback scripts for any level without a hand-written one.
 * ------------------------------------------------------------------ */
export const DEFAULT_SCRIPT = {
  intro: [
    narrate('A new mechanism waits ahead.'),
    mira('Ready when you are, Akiro.', 'happy'),
    akiro('Always.', 'determined'),
  ],
  outro: [
    mira('That is one more mechanism set free.', 'happy'),
    akiro('One step closer to the tower.', 'determined'),
  ],
};

export function getLevelScript(levelId) {
  const found = LEVEL_SCRIPTS[levelId];
  if (found) return found;
  return {
    title: `Level ${levelId}`,
    intro: DEFAULT_SCRIPT.intro,
    outro: DEFAULT_SCRIPT.outro,
  };
}