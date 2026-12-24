export class InputManager {
  constructor(responsiveCanvas) {
    this.rc = responsiveCanvas;
    this.canvas = responsiveCanvas.canvas;
    this.pointer = {
      x: 640, y: 360,
      prevX: 640, prevY: 360,
      vx: 0, vy: 0,
      speed: 0,
      down: false,
      justPressed: false,
      justReleased: false,
    };
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.wheel = 0;

    this._onWheel = (e) => {
      e.preventDefault();
      this._updatePointer(e.clientX, e.clientY);
      this.wheel = -Math.sign(e.deltaY);
    };
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _updatePointer(clientX, clientY) {
    const pt = this.rc.toVirtualPoint(clientX, clientY);
    this.pointer.prevX = this.pointer.x;
    this.pointer.prevY = this.pointer.y;
    this.pointer.x = pt.x;
    this.pointer.y = pt.y;
    this.pointer.vx = this.pointer.x - this.pointer.prevX;
    this.pointer.vy = this.pointer.y - this.pointer.prevY;
    this.pointer.speed += Math.hypot(this.pointer.vx, this.pointer.vy);
  }

  _onPointerDown(e) {
    this.canvas.focus();
    this._updatePointer(e.clientX, e.clientY);
    this.pointer.down = true;
    this.pointer.justPressed = true;
  }

  _onPointerMove(e) {
    this._updatePointer(e.clientX, e.clientY);
  }

  _onPointerUp(e) {
    if (this.pointer.down) {
      this._updatePointer(e.clientX, e.clientY);
      this.pointer.down = false;
      this.pointer.justReleased = true;
    }
  }

  _onKeyDown(e) {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!this.keys.has(e.code)) {
      this.justPressedKeys.add(e.code);
    }
    this.keys.add(e.code);
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  wasKeyJustPressed(code) {
    return this.justPressedKeys.has(code);
  }

  endFrame() {
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
    this.pointer.vx = 0;
    this.pointer.vy = 0;
    this.pointer.speed = 0;
    this.justPressedKeys.clear();
    this.wheel = 0;
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }
}