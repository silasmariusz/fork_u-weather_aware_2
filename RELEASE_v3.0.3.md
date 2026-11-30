# Release v3.0.3

## Battery: fewer frames, no drawing when nobody looks

### Changes

- **Frame cap per effect** – with *Limit animation to ~30 FPS on mobile* on (the option did nothing before), touch screens draw rain, snow, storm and window droplets at 30 FPS and stars, clouds, fog and sun at 20 FPS; desktop stays at up to 60 FPS. Motion follows elapsed time, so effects move at the same speed.
- **Pause when hidden** – the overlay stops drawing when the page is hidden (screen off, app in the background, another tab) or the overlay is no longer in the page, and resumes without rebuilding the effect.
- **Low-power GPU** – the WebGL renderer asks for `powerPreference: 'low-power'` instead of `'high-performance'`.
- **Aurora** – the K-index fallback from v3.0.1/v3.0.2 is now in the built file (those tags still carried the v3.0.0 bundle).

Measured on the same dashboard in a phone-sized browser (390×844, touch), CPU seconds per minute: clear night 91 → 43, rain 217 → 122, snow 149 → 86, hidden page 92 → 14.

### Upgrade

1. Update via HACS (or re-download `fork_u-weather_aware.js`)
2. Hard-refresh the browser or the Home Assistant app (Ctrl+F5)
