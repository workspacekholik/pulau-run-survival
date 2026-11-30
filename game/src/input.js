// input.js — keyboard (WASD/panah, E, Spasi, B, C, P, M, Esc) dan mouse.
// Klik mouse dikirim ke HUD dulu (tombol), sisanya jadi arah serang / gerak.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false },
    clicked: null, // {x, y} sekali pakai, dibaca main.js lalu dihapus
    pressed: new Set(), // tombol keyboard sekali tekan
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (!e.repeat) this.pressed.add(e.key.toLowerCase());
        this.keys.add(e.key.toLowerCase());
      });
      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.key.toLowerCase());
      });
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
        this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      });
      canvas.addEventListener('mousedown', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
        this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
        this.mouse.down = true;
        this.clicked = { x: this.mouse.x, y: this.mouse.y };
      });
      window.addEventListener('mouseup', () => {
        this.mouse.down = false;
      });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    },
    axis() {
      let x = 0;
      let y = 0;
      if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
      if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    consumePressed(key) {
      const k = key.toLowerCase();
      if (this.pressed.has(k)) {
        this.pressed.delete(k);
        return true;
      }
      return false;
    },
    consumeClick() {
      const c = this.clicked;
      this.clicked = null;
      return c;
    },
    endFrame() {
      this.pressed.clear();
    },
  };
  input.attach();
  return input;
}
