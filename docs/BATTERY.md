# Battery saving

The overlay covers the whole screen on every Home Assistant page, so its drawing loop is the main cost on a phone. Two things keep it down: a frame cap per effect and a pause while the page cannot be seen.

## Frame cap

`updateWeather()` in `src/weather-overlay-three.js` sends `maxFps` with every `START`:

| Device | Effect | FPS |
| --- | --- | --- |
| Touch screen or width < 600 px, `mobile_30fps` on | rain, snow, storm, hail, window droplets, lightning overlay | 30 |
| Touch screen or width < 600 px, `mobile_30fps` on | stars, clouds, fog, sun beams | 20 |
| Anything else | all | up to 60 |

`WeatherEffectsCore.renderFrame()` skips an animation frame until `1000 / maxFps - 3` ms have passed since the last drawn one. The effects move by the elapsed time (`delta`, at most 50 ms), so a lower frame rate does not slow them down.

## Pause

```mermaid
flowchart TD
  T[every 1 s, visibilitychange, force-update] --> H{page hidden or overlay not in the page?}
  H -- yes --> P[engine.pause] --> W[worker: PAUSE] --> C1[core.pauseLoop: stop the frame loop, keep the effect]
  H -- no --> R{was paused?}
  R -- yes --> U[engine.resume] --> W2[worker: RESUME] --> C2[core.resumeLoop: start the loop again]
  R -- no --> N[normal update: effect, options, maxFps]
  U --> N
```

While paused, `startLoop()` does nothing, so the regular `START` from the 1-second update cannot restart drawing. Without an OffscreenCanvas worker the same calls go to the fallback core on the main thread.

## GPU

The WebGL renderer is created with `powerPreference: 'low-power'`, so a device with two GPUs may use the integrated one.
