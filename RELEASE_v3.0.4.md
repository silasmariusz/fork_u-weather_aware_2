# Release v3.0.4

## Same effects, less work per frame

### Changes

- **No work for invisible layers** – meshes whose alpha is 0 are skipped: the full-screen lightning bolt and flash between strikes, any layer set to 0 %.
- **No frame without a change** – when nothing in the picture changed (a still sun, lightning alone between strikes), the overlay makes no GL calls and the screen keeps the last frame.
- **Soft layers at a quarter size** – fog, clouds, smog and the northern-gradients aurora are computed in a buffer of a quarter of the width and height and scaled up; at most 1 of 255 levels apart from v3.0.3 (fog 3).
- **Rain in one buffer** – drops are drawn from one plain vertex buffer instead of instancing, with the same shader.
- **Shared frame clock** – the overlay and the house card (v1.666.4) pick their frames from the same wall-clock grid, so they draw on the same display refreshes instead of separate ones.
- **Night glow** – the plane covers only the part of the screen where the glow is visible.

Measured on the same dashboard in a phone-sized headless browser (390×844, touch, software GPU), CPU seconds per minute for the whole dashboard with this card and the house card: clear night 48 → 45, rain 105 → 62, snow 81 → 57, storm 143 → 69 (an earlier run; in the later one the old version could not keep 30 FPS, 101 → 61), fog 93 → 52, clouds 91 → 51. The time spent executing GL commands fell by about two thirds (rain 313 → 106 ms per second). On a phone the GPU does this work, so the battery gain there is smaller than these numbers.

Details and a diagram of one frame: [docs/BATTERY.md](docs/BATTERY.md).

### Upgrade

1. Update via HACS (or re-download `fork_u-weather_aware.js`)
2. Hard-refresh the browser or the Home Assistant app (Ctrl+F5)
