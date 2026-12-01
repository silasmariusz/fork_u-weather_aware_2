/**
 * Frame clock shared by every animated card on the page.
 *
 * A capped loop (20 or 30 fps) draws only on some display refreshes. Two loops capped on their own
 * (this overlay in its worker, the house card on the main thread) pick different refreshes, so the
 * screen is composited for each of them. FrameClock picks refreshes from a grid in wall-clock time
 * (performance.timeOrigin + rAF time), so every loop that uses it with the same fps draws on the
 * same refresh. The house card carries a copy of the same algorithm.
 */
const TAU = Math.PI * 2;

export class FrameClock {
  constructor() {
    this.vsync = 1000 / 60; // refresh interval, measured from rAF times
    this.blockMin = Infinity;
    this.blockN = 0;
    this.prevTs = 0;
    this.cx = 0; // running circular mean of the refresh phase
    this.cy = 0;
    this.nextK = -Infinity;
  }

  /** True when the refresh at rAF time `ts` is on the grid for `fps`. Call once per rAF. */
  due(ts, fps) {
    if (this.prevTs) {
      const d = ts - this.prevTs;
      if (d > 3 && d < this.blockMin) this.blockMin = d;
      if (++this.blockN >= 60) {
        if (this.blockMin >= 4 && this.blockMin <= 50) this.vsync = this.blockMin;
        this.blockMin = Infinity;
        this.blockN = 0;
      }
    }
    this.prevTs = ts;
    const vs = this.vsync;
    const abs = ((typeof performance !== 'undefined' && performance.timeOrigin) || 0) + ts;
    const a = ((abs % vs) / vs) * TAU;
    this.cx = this.cx * 0.9 + Math.cos(a);
    this.cy = this.cy * 0.9 + Math.sin(a);
    const phase = (((Math.atan2(this.cy, this.cx) / TAU) + 1) % 1) * vs;
    const k = Math.round((abs - phase) / vs); // index of this refresh, the same in every loop
    const m = Math.max(1, Math.round(1000 / fps / vs)); // draw on every m-th refresh
    if (k < this.nextK && this.nextK - k <= m) return false;
    this.nextK = (Math.floor(k / m) + 1) * m;
    return true;
  }
}
