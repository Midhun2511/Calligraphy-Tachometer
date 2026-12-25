/**
 * Cutscene script data.
 *
 * Beat types:
 *   { type: 'line',   speaker, mood, text, portrait?, side? }
 *   { type: 'camera', panX, panY, zoom, duration }
 *   { type: 'bg',     theme }         // 'dark' | 'parchment' | 'ember'
 *   { type: 'wait',   duration }
 *   { type: 'shake',  intensity }
 *   { type: 'flash',  color, duration }
 */

export const SPEAKER_META = {
    akiro: { name: 'AKIRO', title: 'Brush Vanguard', color: '#ff6352', side: 'left' },
    mira: { name: 'MIRA', title: 'Chrono Scribe', color: '#3ec6d8', side: 'right' },
    obsidian: { name: 'LORD OBSIDIAN', title: 'Iron Sovereign', color: '#f3d485', side: 'right' },
    narrator: { name: '', title: '', color: '#f6efe2', side: 'center' },
};

export const CUTSCENE_SCRIPTS = {
    // ---------- Opening: the engines are corrupted ----------
    intro: [
        { type: 'bg', theme: 'dark' },
        { type: 'camera', panX: 0, panY: 0, zoom: 1.06, duration: 0.01 },
        { type: 'wait', duration: 0.6 },
        {
            type: 'line', speaker: 'narrator',
            text: 'The Blotting Ink Factory once hummed with the breath of ancient engines…',
        },
        {
            type: 'line', speaker: 'narrator',
            text: '…three great flywheels bound together, turning parchment into power.',
        },
        { type: 'flash', color: 'rgba(214,59,47,0.5)', duration: 0.35 },
        { type: 'shake', intensity: 14 },
        {
            type: 'line', speaker: 'narrator',
            text: 'But now the gears stutter. The ink runs black and hungry.',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'The flywheels are turning backwards. Something is feeding them poison.',
        },
        {
            type: 'line', speaker: 'mira', mood: 'worried',
            text: 'Akiro — the corruption signature matches the Iron Sovereign. Lord Obsidian.',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'Then he has defiled the ancient engines. I will not let him finish.',
        },
        { type: 'camera', panX: 30, panY: -20, zoom: 1.12, duration: 0.9 },
        {
            type: 'line', speaker: 'mira', mood: 'worried',
            text: 'Beyond the factory walls lies the Grand Ink Tower. His throne. No one has ever reached it.',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'Then I will be the first. I\'ll cross the Blotting Floor — and climb.',
        },
        { type: 'camera', panX: 0, panY: 0, zoom: 1.0, duration: 0.7 },
        {
            type: 'line', speaker: 'obsidian', mood: 'neutral',
            text: 'Little brush-bearer. The machines answer to ME now. Turn back, or be inked out.',
        },
        { type: 'shake', intensity: 10 },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'Keep watching, Obsidian. My ink still runs true.',
        },
    ],

    // ---------- Mid-level: first engine console ----------
    mid: [
        { type: 'shake', intensity: 8 },
        { type: 'flash', color: 'rgba(62,198,216,0.35)', duration: 0.3 },
        {
            type: 'line', speaker: 'mira', mood: 'happy',
            text: 'You cleared the first flywheel! The corruption is thinning — I can hear the engine breathe again.',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'neutral',
            text: 'Only the first of three. Obsidian\'s taint is deeper than I thought.',
        },
        {
            type: 'line', speaker: 'obsidian', mood: 'enraged',
            text: 'You DARE touch my engines?! The ink pools will swallow you whole.',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'Your ink is a stain. Mine is a blade. I\'m coming for the Tower, Obsidian.',
        },
    ],

    // ---------- Late-level: approaching the Tower ----------
    late: [
        { type: 'camera', panX: -20, panY: -30, zoom: 1.1, duration: 0.8 },
        {
            type: 'line', speaker: 'mira', mood: 'worried',
            text: 'The last flywheel is ahead. Past it, the Grand Ink Tower rises into the smoke.',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'So close. Every drop of ink I\'ve spilled has led to this.',
        },
        {
            type: 'line', speaker: 'obsidian', mood: 'neutral',
            text: 'The Tower is my crown. Its engines were forged in the first ink. You cannot unmake them.',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'I don\'t need to unmake them. I only need to reach the top — and blot you out.',
        },
        { type: 'camera', panX: 0, panY: 0, zoom: 1.0, duration: 0.6 },
    ],

    // ---------- Victory / ending ----------
    ending: [
        { type: 'bg', theme: 'ember' },
        { type: 'flash', color: 'rgba(243,212,133,0.6)', duration: 0.5 },
        { type: 'wait', duration: 0.5 },
        {
            type: 'line', speaker: 'narrator',
            text: 'The last flywheel shudders… and turns true. The ancient engines breathe once more.',
        },
        {
            type: 'line', speaker: 'mira', mood: 'happy',
            text: 'Akiro! The corruption is lifting! The Tower\'s light is returning!',
        },
        {
            type: 'line', speaker: 'obsidian', mood: 'enraged',
            text: 'This… is not… the end… The ink… remembers…',
        },
        { type: 'shake', intensity: 16 },
        { type: 'flash', color: 'rgba(17,16,20,0.9)', duration: 0.7 },
        {
            type: 'line', speaker: 'akiro', mood: 'determined',
            text: 'The Grand Ink Tower stands. And I am standing at its gate.',
        },
        {
            type: 'line', speaker: 'mira', mood: 'happy',
            text: 'You actually did it. The first to ever reach it. What now, Brush Vanguard?',
        },
        {
            type: 'line', speaker: 'akiro', mood: 'neutral',
            text: 'Now? We rebuild the engines — and make sure no sovereign ever corrupts them again.',
        },
    ],
};