import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT, PALETTE } from '../config.js';
import { ScrollTowerPressure } from './scrollTowerPressure.js';
import { TowerInstability } from './towerInstability.js';

/**
 * Clockwork Scroll Tower — Level 3.
 *
 * Now includes the TowerInstability system:
 *   - Automatic shaft drift (each wheel breathes ±14% out of phase)
 *   - Synchronized SURGE / CALM events (drive ×1.5 / ×0.5)
 *   - Fast hazard clock (gyroscope + armatures speed up, reverse)
 *   - Pressure ripple added to every stage gauge
 */
export class ClockworkScrollTower {
    constructor() {
        this.time = 0;

        this.smallWheel = {
            id: 'small', x: 360, y: 470, r: 34,
            angle: 0, omega: 0, maxOmega: 18, inertia: 0.35, friction: 0.5,
            heat: 0, overheated: false, baseFriction: 0.5,
        };
        this.mediumWheel = {
            id: 'medium', x: 520, y: 470, r: 48,
            angle: 0, omega: 0, maxOmega: 14, inertia: 0.7, friction: 0.42,
            heat: 0, overheated: false, baseFriction: 0.42,
        };
        this.largeWheel = {
            id: 'large', x: 720, y: 470, r: 66,
            angle: 0, omega: 0, maxOmega: 10, inertia: 1.4, friction: 0.34,
            heat: 0, overheated: false, baseFriction: 0.34,
        };
        this.colossalWheel = {
            id: 'colossal', x: 920, y: 470, r: 92,
            angle: 0, omega: 0, maxOmega: 7, inertia: 2.8, friction: 0.28,
            heat: 0, overheated: false, baseFriction: 0.28,
        };
        this.wheelChain = [this.smallWheel, this.mediumWheel, this.largeWheel, this.colossalWheel];

        this.beltRatios = [
            this.smallWheel.r / this.mediumWheel.r,
            this.mediumWheel.r / this.largeWheel.r,
            this.largeWheel.r / this.colossalWheel.r,
        ];
        this.beltWhips = [0, 0, 0];
        this.driveInput = 0;

        this.pressure = new ScrollTowerPressure();
        this.pressure.bindWheels(this.wheelChain);

        // ---------- Dynamic instability ----------
        this.instability = new TowerInstability();

        this.gyroscope = {
            x: 640, y: 470, r: 210,
            angle: 0, speed: 0.35,
            ringCount: 3,
            ringAngles: [0, Math.PI / 3, Math.PI * 2 / 3],
        };
        this.ringGears = [
            { x: 640, y: 200, r: 130, teeth: 22, angle: 0, speed: 0.28, color: '#4a5a7a', rim: '#9ab0d0' },
            { x: 640, y: 640, r: 90, teeth: 16, angle: 0, speed: -0.42, color: '#3a4a6a', rim: '#8aa0c0' },
        ];
        this.orbitArmatures = [
            { cx: 640, cy: 470, orbitR: 260, angle: 0, speed: 0.6, armLen: 46, phase: 0 },
            { cx: 640, cy: 470, orbitR: 260, angle: Math.PI, speed: -0.5, armLen: 46, phase: 2 },
        ];

        this.platforms = [
            { x: 280, y: 560, w: 720, h: 28 },
            { x: 40, y: 420, w: 180, h: 22 },
            { x: 1060, y: 420, w: 180, h: 22 },
            { x: 160, y: 260, w: 160, h: 20 },
            { x: 960, y: 260, w: 160, h: 20 },
            { x: 0, y: 660, w: 1280, h: 60 },
        ];

        this.towerSilhouette = this._buildTowerSilhouette();
        this.windows = this._buildWindows();
        this.lightShafts = [
            { x: 220, w: 180, alpha: 0.08, phase: 0 },
            { x: 620, w: 220, alpha: 0.07, phase: 2 },
            { x: 1000, w: 160, alpha: 0.08, phase: 4 },
        ];
        this.clouds = this._buildClouds();
        this.scrolls = this._buildScrolls();
        this.petals = this._buildPetals();
        this.stars = this._buildStars();
        this.moon = { x: 980, y: 120, r: 70 };

        this.shake = 0;

        // Event edge tracking
        this._lastEventPhase = 'idle';
        this._eventFlash = 0;
    }

    _buildTowerSilhouette() {
        const blocks = [];
        let y = 0;
        let width = 220;
        for (let i = 0; i < 9; i++) {
            blocks.push({ x: 640 - width / 2, y, w: width, h: 90 });
            y += 80;
            width *= 0.82;
        }
        return blocks;
    }

    _buildWindows() {
        const windows = [];
        for (let i = 0; i < 24; i++) {
            windows.push({
                x: 560 + (i % 6) * 26 + (i % 2) * 6,
                y: 100 + Math.floor(i / 6) * 70 + (i % 3) * 12,
                w: 8, h: 14,
                phase: Math.random() * Math.PI * 2,
                lit: Math.random() > 0.3,
            });
        }
        return windows;
    }

    _buildClouds() {
        const clouds = [];
        for (let i = 0; i < 7; i++) {
            clouds.push({
                x: Math.random() * VIRTUAL_WIDTH,
                y: 60 + Math.random() * 220,
                w: 160 + Math.random() * 200,
                h: 40 + Math.random() * 40,
                speed: 6 + Math.random() * 12,
                alpha: 0.12 + Math.random() * 0.1,
            });
        }
        return clouds;
    }

    _buildScrolls() {
        const scrolls = [];
        for (let i = 0; i < 8; i++) {
            scrolls.push({
                x: Math.random() * VIRTUAL_WIDTH,
                y: Math.random() * VIRTUAL_HEIGHT,
                w: 18 + Math.random() * 14,
                h: 28 + Math.random() * 22,
                vx: -8 - Math.random() * 16,
                vy: 4 + Math.random() * 10,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 1.2,
                phase: Math.random() * Math.PI * 2,
            });
        }
        return scrolls;
    }

    _buildPetals() {
        const petals = [];
        for (let i = 0; i < 18; i++) {
            petals.push({
                x: Math.random() * VIRTUAL_WIDTH,
                y: Math.random() * VIRTUAL_HEIGHT,
                r: 4 + Math.random() * 5,
                vx: -12 - Math.random() * 20,
                vy: 10 + Math.random() * 20,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 2.2,
                phase: Math.random() * Math.PI * 2,
                alpha: 0.5 + Math.random() * 0.4,
            });
        }
        return petals;
    }

    _buildStars() {
        const stars = [];
        for (let i = 0; i < 80; i++) {
            stars.push({
                x: Math.random() * VIRTUAL_WIDTH,
                y: Math.random() * 420,
                r: 0.8 + Math.random() * 1.6,
                phase: Math.random() * Math.PI * 2,
                speed: 1 + Math.random() * 2,
            });
        }
        return stars;
    }

    setDrive(amount) {
        this.driveInput = Math.max(0, Math.min(1, amount));
    }

    impulseSmall(deltaOmega) {
        const w = this.smallWheel;
        w.omega += deltaOmega / w.inertia;
        w.omega = Math.max(-w.maxOmega * 1.5, Math.min(w.maxOmega * 1.5, w.omega));
        for (let i = 0; i < this.beltWhips.length; i++) {
            this.beltWhips[i] = Math.min(1.4, this.beltWhips[i] + 0.35 / (i + 1));
        }
        this.shake = Math.min(1, this.shake + 0.25);
    }

    impulseWheel(id, deltaOmega) {
        const w = this.wheelChain.find(w => w.id === id);
        if (!w) return;
        w.omega += deltaOmega / w.inertia;
        w.omega = Math.max(-w.maxOmega * 1.5, Math.min(w.maxOmega * 1.5, w.omega));
    }

    update(dt) {
        this.time += dt;
        this.shake = Math.max(0, this.shake - dt * 2.2);
        this._eventFlash = Math.max(0, this._eventFlash - dt * 1.6);

        // ---------- Instability clock ----------
        this.instability.update(dt);

        // Detect event-phase edge (for flash feedback)
        if (this.instability.eventPhase !== this._lastEventPhase) {
            if (this.instability.eventPhase === 'surge' || this.instability.eventPhase === 'calm') {
                this._eventFlash = 1;
                this.shake = Math.min(1, this.shake + 0.35);
            }
            this._lastEventPhase = this.instability.eventPhase;
        }

        const [sw, mw, lw, cw] = this.wheelChain;
        const driveMult = this.instability.driveMultiplier;

        // ---------- Automatic shaft drift ----------
        // Each wheel receives a sinusoidal bias on top of its omega. This is
        // applied BEFORE friction so the drift pushes against the friction.
        for (let i = 0; i < this.wheelChain.length; i++) {
            const w = this.wheelChain[i];
            const drift = this.instability.driftFor(i, w.maxOmega, this.instability.eventPhase);
            // Drift adds velocity, but clamped so it can't push far past redline
            const ceiling = w.maxOmega * 1.35;
            w.omega += drift * dt * 3.2;
            if (w.omega > ceiling) w.omega = ceiling;
            if (w.omega < -ceiling) w.omega = -ceiling;
        }

        // ---------- Drive ----------
        if (this.driveInput > 0) {
            sw.omega += this.driveInput * 30 * dt * driveMult;
        }

        // ---------- Friction ----------
        for (const w of this.wheelChain) {
            w.omega *= Math.max(0, 1 - w.friction * dt);
        }

        // ---------- Belt coupling ----------
        for (let iter = 0; iter < 3; iter++) {
            this._couple(sw, mw, this.beltRatios[0]);
            this._couple(mw, lw, this.beltRatios[1]);
            this._couple(lw, cw, this.beltRatios[2]);
        }

        // ---------- Heat / redline ----------
        for (const w of this.wheelChain) {
            const over = Math.max(0, Math.abs(w.omega) - w.maxOmega) / w.maxOmega;
            if (over > 0) w.heat = Math.min(1, w.heat + over * dt * 1.4);
            else w.heat = Math.max(0, w.heat - dt * 0.6);
            w.overheated = w.heat > 0.75;
            if (w.overheated) w.omega *= Math.max(0, 1 - dt * 1.5);
            w.angle += w.omega * dt;
        }

        for (let i = 0; i < this.beltWhips.length; i++) {
            this.beltWhips[i] *= Math.max(0, 1 - dt * 4);
        }

        // ---------- Pressure (with ripple) ----------
        this.pressure.update(dt);
        for (let i = 0; i < this.pressure.stages.length; i++) {
            const stage = this.pressure.stages[i];
            const ripple = this.instability.rippleFor(i);
            // Apply ripple as a temporary bias on displayPressure so needles
            // visibly wobble without corrupting the underlying history
            stage.displayPressure = Math.max(
                0,
                Math.min(1.15, stage.displayPressure + ripple * dt * 6)
            );
        }

        // ---------- Rotating structures (fast hazard clock) ----------
        const cwSpeed = Math.min(1, Math.abs(cw.omega) / cw.maxOmega);
        const hazardMult = this.instability.hazardMultiplier;

        this.gyroscope.angle += dt * (this.gyroscope.speed + cwSpeed * 1.2) * hazardMult;
        for (let i = 0; i < this.gyroscope.ringAngles.length; i++) {
            this.gyroscope.ringAngles[i] += dt * (0.4 + cwSpeed * 0.8) * (i % 2 === 0 ? 1 : -1) * hazardMult;
        }

        for (const g of this.ringGears) {
            g.angle += dt * (g.speed + cwSpeed * 0.4 * Math.sign(g.speed)) * Math.abs(hazardMult);
        }

        for (const arm of this.orbitArmatures) {
            arm.angle += dt * arm.speed * (0.6 + cwSpeed * 0.6) * hazardMult;
            arm.phase += dt * 2;
        }

        // ---------- Background ----------
        for (const c of this.clouds) {
            c.x += c.speed * dt;
            if (c.x > VIRTUAL_WIDTH + 200) c.x = -200;
        }
        for (const s of this.scrolls) {
            s.phase += dt * 1.4;
            s.x += (s.vx + Math.sin(s.phase) * 6) * dt;
            s.y += (s.vy + Math.cos(s.phase * 0.7) * 4) * dt;
            s.rot += s.rotSpeed * dt;
            if (s.x < -40) { s.x = VIRTUAL_WIDTH + 40; s.y = Math.random() * VIRTUAL_HEIGHT; }
            if (s.y > VIRTUAL_HEIGHT + 40) s.y = -40;
            if (s.y < -40) s.y = VIRTUAL_HEIGHT + 40;
        }
        for (const p of this.petals) {
            p.phase += dt * 1.8;
            p.x += (p.vx + Math.sin(p.phase) * 8) * dt;
            p.y += p.vy * dt;
            p.rot += p.rotSpeed * dt;
            if (p.x < -20 || p.y > VIRTUAL_HEIGHT + 20) {
                p.x = VIRTUAL_WIDTH + 20;
                p.y = -20 + Math.random() * 200;
            }
        }
        for (const st of this.stars) {
            st.phase += dt * st.speed;
        }
    }

    _couple(a, b, ratio) {
        const targetB = a.omega * ratio;
        const err = targetB - b.omega;
        const invA = 1 / a.inertia;
        const invB = 1 / b.inertia;
        const total = invA + invB;
        const slip = 0.6;
        b.omega += err * (invB / total) * slip;
        a.omega -= err * (invA / total) * slip;
    }

    render(ctx) {
        this._renderSky(ctx);
        this._renderStars(ctx);
        this._renderMoon(ctx);
        this._renderClouds(ctx);
        this._renderTowerSilhouette(ctx);
        this._renderLightShafts(ctx);
        this._renderScrolls(ctx);

        ctx.save();
        if (this.shake > 0.01) {
            ctx.translate(
                (Math.random() - 0.5) * 4 * this.shake,
                (Math.random() - 0.5) * 4 * this.shake
            );
        }

        this._renderPlatforms(ctx);
        this._renderGyroscope(ctx);
        this._renderRingGears(ctx);
        this._renderOrbitArmatures(ctx);
        this._renderBeltChain(ctx);
        this._renderWheels(ctx);
        this.pressure.render(ctx);
        this._renderPetals(ctx);
        this._renderEventOverlay(ctx);

        ctx.restore();
    }

    _renderEventOverlay(ctx) {
        // Edge flash on event transitions
        if (this._eventFlash > 0) {
            const isSurge = this.instability.eventPhase === 'surge';
            const color = isSurge ? '255, 99, 82' : '62, 198, 216';
            const grad = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(0.7, 'rgba(0,0,0,0)');
            grad.addColorStop(1, `rgba(${color}, ${this._eventFlash * 0.45})`);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
        }
    }

    _renderSky(ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
        g.addColorStop(0, '#0a0e22');
        g.addColorStop(0.45, '#1a1632');
        g.addColorStop(0.75, '#2a1a3a');
        g.addColorStop(1, '#0e0a16');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

        const glow = ctx.createRadialGradient(640, 520, 40, 640, 520, 500);
        glow.addColorStop(0, 'rgba(217, 164, 65, 0.12)');
        glow.addColorStop(0.5, 'rgba(160, 90, 200, 0.06)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    _renderStars(ctx) {
        ctx.save();
        for (const s of this.stars) {
            const tw = 0.4 + Math.sin(s.phase) * 0.4 + 0.2;
            ctx.globalAlpha = tw;
            ctx.fillStyle = '#fff8e0';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _renderMoon(ctx) {
        const m = this.moon;
        ctx.save();
        const halo = ctx.createRadialGradient(m.x, m.y, m.r * 0.5, m.x, m.y, m.r * 3);
        halo.addColorStop(0, 'rgba(255, 245, 220, 0.35)');
        halo.addColorStop(1, 'rgba(255, 245, 220, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f4e8c4';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(200, 180, 140, 0.5)';
        ctx.beginPath();
        ctx.arc(m.x - 20, m.y - 10, 12, 0, Math.PI * 2);
        ctx.arc(m.x + 18, m.y + 14, 8, 0, Math.PI * 2);
        ctx.arc(m.x - 4, m.y + 26, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _renderClouds(ctx) {
        ctx.save();
        for (const c of this.clouds) {
            ctx.globalAlpha = c.alpha;
            const g = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.h);
            g.addColorStop(0, 'rgba(180, 160, 220, 0.8)');
            g.addColorStop(1, 'rgba(180, 160, 220, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(c.x + c.w / 2, c.y + c.h / 2, c.w / 2, c.h / 2, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    _renderTowerSilhouette(ctx) {
        ctx.save();
        for (const b of this.towerSilhouette) {
            ctx.fillStyle = 'rgba(20, 16, 40, 0.85)';
            ctx.fillRect(b.x, b.y + 40, b.w, b.h);
        }
        for (const w of this.windows) {
            if (!w.lit) continue;
            const flicker = 0.5 + Math.sin(this.time * 2 + w.phase) * 0.5;
            ctx.fillStyle = `rgba(255, 220, 140, ${0.5 + flicker * 0.5})`;
            ctx.fillRect(w.x, w.y + 40, w.w, w.h);
        }
        ctx.fillStyle = 'rgba(20, 16, 40, 0.85)';
        ctx.beginPath();
        ctx.moveTo(600, 60);
        ctx.lineTo(640, 20);
        ctx.lineTo(680, 60);
        ctx.closePath();
        ctx.fill();
        const pulse = 0.5 + Math.sin(this.time * 3) * 0.5;
        ctx.fillStyle = `rgba(255, 99, 82, ${0.6 + pulse * 0.4})`;
        ctx.beginPath();
        ctx.arc(640, 22, 5 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _renderLightShafts(ctx) {
        ctx.save();
        for (const s of this.lightShafts) {
            const flicker = 0.8 + Math.sin(this.time * 0.8 + s.phase) * 0.2;
            const g = ctx.createLinearGradient(s.x, 0, s.x + s.w * 0.3, VIRTUAL_HEIGHT);
            g.addColorStop(0, `rgba(255, 240, 200, ${s.alpha * flicker})`);
            g.addColorStop(0.6, `rgba(255, 240, 200, ${s.alpha * 0.4 * flicker})`);
            g.addColorStop(1, 'rgba(255, 240, 200, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(s.x, 0);
            ctx.lineTo(s.x + s.w, 0);
            ctx.lineTo(s.x + s.w * 1.5, VIRTUAL_HEIGHT);
            ctx.lineTo(s.x + s.w * 0.3, VIRTUAL_HEIGHT);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    _renderScrolls(ctx) {
        ctx.save();
        for (const s of this.scrolls) {
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rot);
            ctx.fillStyle = 'rgba(230, 210, 160, 0.85)';
            ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
            ctx.fillStyle = 'rgba(120, 90, 50, 0.9)';
            ctx.fillRect(-s.w / 2 - 2, -s.h / 2 - 3, s.w + 4, 4);
            ctx.fillRect(-s.w / 2 - 2, s.h / 2 - 1, s.w + 4, 4);
            ctx.fillStyle = 'rgba(60, 40, 20, 0.6)';
            ctx.fillRect(-s.w / 4, -s.h / 4, s.w / 2, 2);
            ctx.fillRect(-s.w / 4, 0, s.w / 2, 2);
            ctx.restore();
        }
        ctx.restore();
    }

    _renderPlatforms(ctx) {
        ctx.save();
        for (const p of this.platforms) {
            const isMain = p.y === 560;
            if (isMain) {
                ctx.fillStyle = '#3a4a6a';
                ctx.beginPath();
                ctx.roundRect(p.x, p.y, p.w, 12, 4);
                ctx.fill();
                ctx.fillStyle = '#1e2a44';
                ctx.fillRect(p.x, p.y + 12, p.w, p.h - 12);
                ctx.fillStyle = '#b9a06a';
                for (let rx = p.x + 24; rx < p.x + p.w; rx += 48) {
                    ctx.beginPath();
                    ctx.arc(rx, p.y + 6, 2.5, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.strokeStyle = 'rgba(180, 160, 110, 0.5)';
                ctx.lineWidth = 2;
                for (let tx = p.x + 12; tx < p.x + p.w - 12; tx += 40) {
                    ctx.beginPath();
                    ctx.moveTo(tx, p.y + 12);
                    ctx.lineTo(tx + 20, p.y + p.h);
                    ctx.lineTo(tx + 40, p.y + 12);
                    ctx.stroke();
                }
            } else {
                ctx.fillStyle = '#4a3a5a';
                ctx.beginPath();
                ctx.roundRect(p.x, p.y, p.w, 10, 3);
                ctx.fill();
                ctx.fillStyle = '#2a1e38';
                ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10);
                ctx.strokeStyle = 'rgba(120, 100, 150, 0.3)';
                ctx.lineWidth = 1.5;
                for (let sx = p.x + 30; sx < p.x + p.w; sx += 44) {
                    ctx.beginPath();
                    ctx.moveTo(sx, p.y);
                    ctx.lineTo(sx, p.y + 10);
                    ctx.stroke();
                }
                ctx.strokeStyle = 'rgba(200, 170, 220, 0.25)';
                ctx.beginPath();
                ctx.moveTo(p.x + 4, p.y + 2);
                ctx.lineTo(p.x + p.w - 4, p.y + 2);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    _renderGyroscope(ctx) {
        const g = this.gyroscope;
        ctx.save();
        ctx.translate(g.x, g.y);

        ctx.strokeStyle = 'rgba(120, 140, 190, 0.55)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, 0, g.r, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < g.ringCount; i++) {
            const r = g.r - 30 - i * 34;
            ctx.save();
            ctx.rotate(g.ringAngles[i]);
            ctx.strokeStyle = `rgba(${180 - i * 20}, ${150 + i * 20}, ${220 - i * 10}, ${0.7 - i * 0.15})`;
            ctx.lineWidth = 5 - i;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
            const spokes = 6;
            for (let s = 0; s < spokes; s++) {
                const a = (s / spokes) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * (r - 20), Math.sin(a) * (r - 20));
                ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6));
                ctx.stroke();
            }
            ctx.restore();
        }

        const glow = ctx.createRadialGradient(0, 0, g.r * 0.3, 0, 0, g.r);
        glow.addColorStop(0, 'rgba(160, 120, 220, 0.15)');
        glow.addColorStop(1, 'rgba(160, 120, 220, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, g.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    _renderRingGears(ctx) {
        ctx.save();
        for (const g of this.ringGears) {
            ctx.save();
            ctx.translate(g.x, g.y);
            ctx.rotate(g.angle);
            ctx.fillStyle = g.color;
            ctx.strokeStyle = g.rim;
            ctx.lineWidth = 2.5;
            const outer = g.r + 12;
            const inner = g.r - 6;
            ctx.beginPath();
            for (let i = 0; i < g.teeth; i++) {
                const a0 = (i / g.teeth) * Math.PI * 2;
                const step = (Math.PI * 2) / g.teeth;
                ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
                ctx.lineTo(Math.cos(a0 + step * 0.18) * outer, Math.sin(a0 + step * 0.18) * outer);
                ctx.lineTo(Math.cos(a0 + step * 0.48) * outer, Math.sin(a0 + step * 0.48) * outer);
                ctx.lineTo(Math.cos(a0 + step * 0.66) * inner, Math.sin(a0 + step * 0.66) * inner);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, g.r * 0.62, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = Math.max(3, g.r * 0.06);
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * g.r * 0.2, Math.sin(a) * g.r * 0.2);
                ctx.lineTo(Math.cos(a) * g.r * 0.62, Math.sin(a) * g.r * 0.62);
                ctx.stroke();
            }
            ctx.fillStyle = g.rim;
            ctx.beginPath();
            ctx.arc(0, 0, g.r * 0.18, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    _renderOrbitArmatures(ctx) {
        ctx.save();
        for (const arm of this.orbitArmatures) {
            const x = arm.cx + Math.cos(arm.angle) * arm.orbitR;
            const y = arm.cy + Math.sin(arm.angle) * arm.orbitR;
            ctx.strokeStyle = 'rgba(120, 140, 190, 0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(arm.cx, arm.cy);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(arm.angle);
            ctx.fillStyle = '#2a3454';
            ctx.beginPath();
            ctx.roundRect(-arm.armLen / 2, -10, arm.armLen, 20, 6);
            ctx.fill();
            ctx.strokeStyle = '#9ab0d0';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#e6d2a0';
            ctx.fillRect(-8, -16, 16, 12);
            ctx.fillStyle = '#8a6a3e';
            ctx.fillRect(-10, -18, 20, 3);
            ctx.fillRect(-10, -6, 20, 3);
            ctx.restore();
        }
        ctx.restore();
    }

    _renderBeltChain(ctx) {
        for (let i = 0; i < 3; i++) {
            this._renderBelt(ctx, this.wheelChain[i], this.wheelChain[i + 1], this.beltWhips[i]);
        }
    }

    _renderBelt(ctx, a, b, whip) {
        ctx.save();
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx);
        const rA = a.r + 5;
        const rB = b.r + 5;
        const offset = Math.asin(Math.max(-1, Math.min(1, (rA - rB) / dist)));
        const t1 = angle + Math.PI / 2 - offset;
        const t2 = angle - Math.PI / 2 + offset;
        const p1a = { x: a.x + Math.cos(t1) * rA, y: a.y + Math.sin(t1) * rA };
        const p1b = { x: b.x + Math.cos(t1) * rB, y: b.y + Math.sin(t1) * rB };
        const p2a = { x: a.x + Math.cos(t2) * rA, y: a.y + Math.sin(t2) * rA };
        const p2b = { x: b.x + Math.cos(t2) * rB, y: b.y + Math.sin(t2) * rB };
        const wobble = Math.sin(this.time * 26) * whip * 5;
        const nx = Math.cos(angle + Math.PI / 2) * wobble;
        const ny = Math.sin(angle + Math.PI / 2) * wobble;

        ctx.strokeStyle = 'rgba(40, 30, 60, 0.9)';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1a.x, p1a.y);
        ctx.quadraticCurveTo((p1a.x + p1b.x) / 2 + nx, (p1a.y + p1b.y) / 2 + ny, p1b.x, p1b.y);
        ctx.moveTo(p2a.x, p2a.y);
        ctx.quadraticCurveTo((p2a.x + p2b.x) / 2 + nx, (p2a.y + p2b.y) / 2 + ny, p2b.x, p2b.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(180, 200, 255, 0.6)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 14]);
        ctx.lineDashOffset = -this.time * 60 * Math.sign(a.omega || 1);
        ctx.beginPath();
        ctx.moveTo(p1a.x, p1a.y);
        ctx.quadraticCurveTo((p1a.x + p1b.x) / 2 + nx, (p1a.y + p1b.y) / 2 + ny, p1b.x, p1b.y);
        ctx.moveTo(p2a.x, p2a.y);
        ctx.quadraticCurveTo((p2a.x + p2b.x) / 2 + nx, (p2a.y + p2b.y) / 2 + ny, p2b.x, p2b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    _renderWheels(ctx) {
        for (const w of this.wheelChain) {
            this._renderWheel(ctx, w);
        }
    }

    _renderWheel(ctx, w) {
        const rpm = Math.abs(w.omega) / w.maxOmega;
        const redline = rpm > 1;
        const colors = {
            small: { color: '#3a4a7a', rim: '#8aa0d0' },
            medium: { color: '#2e3a6a', rim: '#7a90c0' },
            large: { color: '#243058', rim: '#6a80b0' },
            colossal: { color: '#1a2448', rim: '#5a70a0' },
        };
        const c = colors[w.id];

        ctx.save();
        ctx.translate(w.x, w.y);

        if (w.heat > 0.05) {
            const hg = ctx.createRadialGradient(0, 0, w.r * 0.4, 0, 0, w.r * 1.7);
            hg.addColorStop(0, `rgba(255, 99, 82, ${Math.min(0.5, w.heat * 0.6)})`);
            hg.addColorStop(1, 'rgba(255, 99, 82, 0)');
            ctx.fillStyle = hg;
            ctx.beginPath();
            ctx.arc(0, 0, w.r * 1.7, 0, Math.PI * 2);
            ctx.fill();
        }
        if (rpm > 0.5) {
            const intensity = Math.min(1, (rpm - 0.5) * 2);
            const g = ctx.createRadialGradient(0, 0, w.r * 0.5, 0, 0, w.r * 1.9);
            g.addColorStop(0, redline
                ? `rgba(255, 99, 82, ${0.3 * intensity})`
                : `rgba(120, 160, 255, ${0.22 * intensity})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, w.r * 1.9, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.rotate(w.angle);
        const teeth = Math.round(w.r / 5);
        const outer = w.r + 8;
        const inner = w.r - 4;
        ctx.fillStyle = c.color;
        ctx.strokeStyle = redline ? '#ff6352' : c.rim;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < teeth; i++) {
            const a0 = (i / teeth) * Math.PI * 2;
            const step = (Math.PI * 2) / teeth;
            ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
            ctx.lineTo(Math.cos(a0 + step * 0.18) * outer, Math.sin(a0 + step * 0.18) * outer);
            ctx.lineTo(Math.cos(a0 + step * 0.48) * outer, Math.sin(a0 + step * 0.48) * outer);
            ctx.lineTo(Math.cos(a0 + step * 0.66) * inner, Math.sin(a0 + step * 0.66) * inner);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = c.rim;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, w.r * 0.66, 0, Math.PI * 2);
        ctx.stroke();

        ctx.lineWidth = Math.max(3, w.r * 0.1);
        for (let i = 0; i < 5; i++) {
            const sa = (i / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(sa) * w.r * 0.2, Math.sin(sa) * w.r * 0.2);
            ctx.lineTo(Math.cos(sa) * w.r * 0.66, Math.sin(sa) * w.r * 0.66);
            ctx.stroke();
        }
        ctx.fillStyle = c.rim;
        ctx.beginPath();
        ctx.arc(0, 0, w.r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0a0e22';
        ctx.beginPath();
        ctx.arc(0, 0, w.r * 0.09, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(-w.angle);
        ctx.strokeStyle = redline ? '#ff6352' : '#d63b2f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, w.r + 12, -Math.PI * 0.5 - 0.12, -Math.PI * 0.5 + 0.12);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(w.x, w.y + w.r + 18);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = redline ? '#ff6352' : '#c9d6ff';
        ctx.fillText(`${w.id.toUpperCase()}  ${Math.round(Math.abs(w.omega) * 100)} RPM`, 0, 0);
        ctx.restore();
    }

    _renderPetals(ctx) {
        ctx.save();
        for (const p of this.petals) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = '#ffdbe6';
            ctx.beginPath();
            ctx.moveTo(0, -p.r);
            ctx.bezierCurveTo(p.r * 0.8, -p.r * 0.5, p.r * 0.8, p.r * 0.6, 0, p.r);
            ctx.bezierCurveTo(-p.r * 0.8, p.r * 0.6, -p.r * 0.8, -p.r * 0.5, 0, -p.r);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }
}