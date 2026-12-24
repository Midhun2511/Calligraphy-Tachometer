import { VIRTUAL_WIDTH, VIRTUAL_HEIGHT } from '../config.js';

/**
 * Manages a responsive, DPR-aware HTML5 Canvas mapped to a fixed 16:9 virtual coordinate space.
 */
export class ResponsiveCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    const cssWidth = parent ? parent.clientWidth : window.innerWidth;
    const cssHeight = parent ? parent.clientHeight : window.innerHeight;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(cssWidth * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(cssHeight * this.dpr));

    const scaleX = cssWidth / VIRTUAL_WIDTH;
    const scaleY = cssHeight / VIRTUAL_HEIGHT;
    this.scale = Math.min(scaleX, scaleY);

    this.offsetX = (cssWidth - VIRTUAL_WIDTH * this.scale) * 0.5;
    this.offsetY = (cssHeight - VIRTUAL_HEIGHT * this.scale) * 0.5;
  }

  beginFrame() {
    const { ctx, dpr, scale, offsetX, offsetY } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);

    // Letterbox frame with subtle anime night gradient
    const cssW = this.canvas.width / dpr;
    const cssH = this.canvas.height / dpr;
    const bg = ctx.createRadialGradient(
      cssW * 0.5,
      cssH * 0.5,
      Math.min(cssW, cssH) * 0.1,
      cssW * 0.5,
      cssH * 0.5,
      Math.max(cssW, cssH) * 0.75
    );
    bg.addColorStop(0, '#221d2d');
    bg.addColorStop(1, '#0b0a0f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Transform into virtual 1280x720 space
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Clip strictly to the virtual game screen
    ctx.beginPath();
    ctx.rect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.clip();
  }

  endFrame() {
    this.ctx.restore();
  }

  /**
   * Converts client (mouse/touch) coordinates into virtual canvas coordinates.
   */
  toVirtualPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - this.offsetX) / this.scale;
    const y = (clientY - rect.top - this.offsetY) / this.scale;
    return {
      x: Math.max(0, Math.min(VIRTUAL_WIDTH, x)),
      y: Math.max(0, Math.min(VIRTUAL_HEIGHT, y)),
    };
  }

  destroy() {
    window.removeEventListener('resize', this.resize);
  }
}
