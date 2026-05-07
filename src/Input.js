export class Input {
  constructor() {
    this._held = new Set();
    this._justPressed = new Set();
    this._consumed = new Set();

    window.addEventListener('keydown', (e) => {
      const k = this._map(e.code);
      if (k) {
        if (!this._held.has(k)) this._justPressed.add(k);
        this._held.add(k);
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      const k = this._map(e.code);
      if (k) {
        this._held.delete(k);
        this._justPressed.delete(k);
        this._consumed.delete(k);
      }
    });
  }

  _map(code) {
    const m = {
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
      KeyE: 'interact', Space: 'interact',
    };
    return m[code] || null;
  }

  isDown(key) { return this._held.has(key); }

  wasPressed(key) {
    if (this._justPressed.has(key) && !this._consumed.has(key)) {
      this._consumed.add(key);
      return true;
    }
    return false;
  }

  flushPressed() {
    this._justPressed.clear();
    this._consumed.clear();
  }
}
