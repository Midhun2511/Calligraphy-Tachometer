import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { PORTRAIT_DRAWERS } from './portraits.js';
import { SPEAKER_META, CUTSCENE_SCRIPTS } from './scripts.js';

const CHARS_PER_SECOND = 42;
const LETTERBOX_H = 92;

export class CutsceneEngine {
    constructor() {
        this.active = false;
        this.script = null;
        this.beatIndex = 0;
        this.beat = null;
        this.time = 0;
        this.beatTime = 0;
        this.typedChars = 0;
        this.finishedTyping = false;
        this.fastForward = false;

        this.letterbox = 0;
        this.camPanX = 0;
        this.camPanY = 0;
        this.camZoom = 1;
        this.camTarget = { panX: 0, panY: 0, zoom: 1, duration: 0.8, t: 1 };
        this.shake = 0;
        this.flash = { color: 'rgba(255,255,255,0)', t: 1, duration: 0.3 };
        this.bgTheme = 'dark';

        this.mouthPhase = 0;
        this.lastSpeaker = null;

        this.onComplete = null;
    }

    play(scriptName, onComplete = null) {
        const script = CUTSCENE_SCRIPTS[scriptName];
        if (!script) {
            console.warn(`[Cutscene] Unknown script: ${scriptName}`);
            return false;
        }
        this.script = script;
        this.beatIndex = 0;
        this.active = true;
        this.time = 0;
        this.onComplete = onComplete;
        this.fastForward = false;
        this.letterbox = 0;
        this.camPanX = 0;
        this.camPanY = 0;
        this.camZoom = 1;
        this.camTarget = { panX: 0, panY: 0, zoom: 1, duration: 0.6, t: 1 };
        this.shake = 0;
        this.flash = { color: 'rgba(255,255,255,0)', t: 1, duration: 0.3 };
        this._enterBeat(script[0]);
        return true;
    }

    isActive() {
        return this.active;
    }

    _enterBeat(beat) {
        this.beat = beat;
        this.beatTime = 0;
        this.typedChars = 0;
        this.finishedTyping = false;
        this.mouthPhase = 0;

        if (beat.type === 'line') {
            this.lastSpeaker = beat.speaker;
        } else if (beat.type === 'camera') {
            this.camTarget = {
                panX: beat.panX ?? this.camPanX,
                panY: beat.panY ?? this.camPanY,
                zoom: beat.zoom ?? this.camZoom,
                duration: beat.duration ?? 0.8,
                t: 0,
            };
        } else if (beat.type === 'shake') {
            this.shake = Math.max(this.shake, beat.intensity ?? 8);
        } else if (beat.type === 'flash') {
            this.flash = {
                color: beat.color ?? 'rgba(255,255,255,0.6)',
                t: 0,
                duration: beat.duration ?? 0.4,
            };
        } else if (beat.type === 'bg') {
            this.bgTheme = beat.theme ?? 'dark';
        }
    }

    _advance() {
        this.beatIndex++;
        if (this.beatIndex >= this.script.length) {
            this.active = false;
            const cb = this.onComplete;
            this.onComplete = null;
            if (cb) cb();
            return;
        }
        this._enterBeat(this.script[this.beatIndex]);
    }

    advance() {
        if (!this.active || !this.beat) return;
        if (this.beat.type !== 'line') {
            this._advance();
            return;
        }
        if (!this.finishedTyping) {
            this.finishedTyping = true;
            this.typedChars = this.beat.text.length;
        } else {
            this._advance();
        }
    }

    skip() {
        if (!this.active) return;
        this.active = false;
        const cb = this.onComplete;
        this.onComplete = null;
        if (cb) cb();
    }

    update(dt) {
        if (!this.active) return;
        this.time += dt;
        this.beatTime += dt;

        this.letterbox = Math.min(1, this.letterbox + dt * 3.5);

        const ct = this.camTarget;
        if (ct.t < 1) {
            ct.t = Math.min(1, ct.t + dt / ct.duration);
            const e = 1 - Math.pow(1 - ct.t, 3);
            this.camPanX += (ct.panX - this.camPanX) * e * 0.5;
            this.camPanY += (ct.panY - this.camPanY) * e * 0.5;
            this.camZoom += (ct.zoom - this.camZoom) * e * 0.5;
        }

        if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);

        if (this.flash.t < 1) {
            this.flash.t = Math.min(1, this.flash.t + dt / this.flash.duration);
        }

        const beat = this.beat;
        if (!beat) return;

        if (beat.type === 'line') {
            const len = beat.text.length;
            const speed = this.fastForward ? CHARS_PER_SECOND * 4 : CHARS_PER_SECOND;
            if (!this.finishedTyping) {
                this.typedChars += speed * dt;
                if (this.typedChars >= len) {
                    this.typedChars = len;
                    this.finishedTyping = true;
                }
            }
            if (!this.finishedTyping) {
                this.mouthPhase += dt * 18;
            } else {
                this.mouthPhase += dt * 3;
            }
        } else if (beat.type === 'wait') {
            if (this.beatTime >= (beat.duration ?? 0.5)) {
                this._advance();
            }
        } else if (beat.type === 'camera' || beat.type === 'bg') {
            if (this.beatTime >= 0.05) {
                this._advance();
            }
        } else if (beat.type === 'shake' || beat.type === 'flash') {
            if (this.beatTime >= 0.05) {
                this._advance();
            }
        }
    }

    render(ctx) {
        if (!this.active) return;

        ctx.save();

        if (this.flash.t < 1) {
            const a = 1 - this.flash.t;
            ctx.globalAlpha = a;
            ctx.fillStyle = this.flash.color;
            ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
            ctx.globalAlpha = 1;
        }

        const bar = LETTERBOX_H * this.letterbox;
        ctx.fillStyle = '#050408';
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, bar);
        ctx.fillRect(0, VIRTUAL_HEIGHT - bar, VIRTUAL_WIDTH, bar);
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, bar);
        ctx.lineTo(VIRTUAL_WIDTH, bar);
        ctx.moveTo(0, VIRTUAL_HEIGHT - bar);
        ctx.lineTo(VIRTUAL_WIDTH, VIRTUAL_HEIGHT - bar);
        ctx.stroke();

        if (!this.beat || this.beat.type !== 'line') {
            ctx.restore();
            return;
        }

        const beat = this.beat;
        const meta = SPEAKER_META[beat.speaker] || SPEAKER_META.narrator;
        const drawer = PORTRAIT_DRAWERS[beat.speaker] || PORTRAIT_DRAWERS.narrator;

        const isNarrator = beat.speaker === 'narrator';
        const side = beat.side || meta.side;
        const portraitMouth = this.finishedTyping
            ? 0.15 + Math.abs(Math.sin(this.mouthPhase)) * 0.5
            : 0.3 + Math.abs(Math.sin(this.mouthPhase)) * 0.7;

        if (!isNarrator) {
            let px, py;
            if (side === 'left') {
                px = 230;
                py = VIRTUAL_HEIGHT - LETTERBOX_H * this.letterbox - 20;
            } else {
                px = VIRTUAL_WIDTH - 230;
                py = VIRTUAL_HEIGHT - LETTERBOX_H * this.letterbox - 20;
            }
            ctx.save();
            drawer(ctx, px, py, this.time, beat.mood || 'neutral', portraitMouth);
            ctx.restore();
        } else {
            drawer(ctx, VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT * 0.5, this.time);
        }

        const boxW = 900;
        const boxH = 150;
        const boxX = (VIRTUAL_WIDTH - boxW) / 2;
        const boxY = VIRTUAL_HEIGHT - LETTERBOX_H * this.letterbox - boxH - 18;

        ctx.save();
        ctx.globalAlpha = 0.92;
        const grad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
        grad.addColorStop(0, 'rgba(20,17,28,0.96)');
        grad.addColorStop(1, 'rgba(11,10,15,0.96)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 14);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 14);
        ctx.stroke();

        ctx.fillStyle = PALETTE.vermilion;
        ctx.beginPath();
        ctx.arc(boxX + 18, boxY + 18, 4, 0, Math.PI * 2);
        ctx.arc(boxX + boxW - 18, boxY + 18, 4, 0, Math.PI * 2);
        ctx.fill();

        if (meta.name) {
            const plateW = Math.max(160, meta.name.length * 16 + 60);
            const plateH = 40;
            const plateX = boxX + 24;
            const plateY = boxY - plateH + 8;
            ctx.fillStyle = '#0d0b13';
            ctx.beginPath();
            ctx.roundRect(plateX, plateY, plateW, plateH, 8);
            ctx.fill();
            ctx.strokeStyle = meta.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(plateX, plateY, plateW, plateH, 8);
            ctx.stroke();

            ctx.fillStyle = meta.color;
            ctx.font = '700 20px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(meta.name, plateX + 20, plateY + plateH / 2 + 1);

            if (meta.title) {
                ctx.fillStyle = 'rgba(246,239,226,0.55)';
                ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
                ctx.fillText(meta.title.toUpperCase(), plateX + plateW + 12, plateY + plateH / 2 + 1);
            }
        }

        const visible = beat.text.slice(0, Math.floor(this.typedChars));
        const textX = boxX + 40;
        const textY = boxY + 44;
        const maxTextW = boxW - 80;

        ctx.fillStyle = PALETTE.washiLight;
        ctx.font = '500 22px "Segoe UI", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const words = visible.split(' ');
        let line = '';
        let ly = textY;
        const lineH = 30;
        for (const w of words) {
            const test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > maxTextW && line) {
                ctx.fillText(line, textX, ly);
                line = w;
                ly += lineH;
            } else {
                line = test;
            }
        }
        if (line) ctx.fillText(line, textX, ly);

        if (this.finishedTyping) {
            const bob = Math.sin(this.time * 6) * 4;
            ctx.fillStyle = PALETTE.gold;
            ctx.beginPath();
            ctx.moveTo(boxX + boxW - 40, boxY + boxH - 32 + bob);
            ctx.lineTo(boxX + boxW - 52, boxY + boxH - 42 + bob);
            ctx.lineTo(boxX + boxW - 28, boxY + boxH - 42 + bob);
            ctx.closePath();
            ctx.fill();
        }

        ctx.fillStyle = 'rgba(246,239,226,0.45)';
        ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('SPACE / CLICK — NEXT   ·   ESC — SKIP', boxX + boxW - 20, boxY + boxH - 8);

        ctx.restore();
        ctx.restore();
    }
}