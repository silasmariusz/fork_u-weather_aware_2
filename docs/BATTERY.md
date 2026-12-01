# Battery saving

The overlay covers the whole screen on every Home Assistant page, so its drawing loop is the main cost on a phone. Two things keep it down: a frame cap per effect and a pause while the page cannot be seen.

## Frame cap

`updateWeather()` in `src/weather-overlay-three.js` sends `maxFps` with every `START`:

| Device | Effect | FPS |
| --- | --- | --- |
| Touch screen or width < 600 px, `mobile_30fps` on | rain, snow, storm, hail, window droplets, lightning overlay | 30 |
| Touch screen or width < 600 px, `mobile_30fps` on | stars, clouds, fog, sun beams | 20 |
| Anything else | all | up to 60 |

`WeatherEffectsCore.renderFrame()` asks a `FrameClock` (`src/utils/frame-clock.js`) whether the current display refresh is on the grid for `maxFps`. The grid is laid in wall-clock time (`performance.timeOrigin` plus the rAF time), so every loop that uses the same clock and fps draws on the same refresh. The house card ([fork_u-house_card](https://github.com/silasmariusz/fork_u-house_card)) carries a copy of the algorithm and the same 30/20 rule, so both draw on the same refreshes instead of separate ones. On the dashboard measured below the page is composited about 60 times a second anyway (its own CSS animations), so no compositor saving was measured there; the grid helps where nothing else on the page moves. The effects move by the elapsed time (`delta`, at most 50 ms), so a lower frame rate does not slow them down.

## One frame

```mermaid
flowchart TD
  R[rAF in the worker] --> G{FrameClock: refresh on the grid for maxFps?}
  G -- no --> R
  G -- yes --> U[update effects by delta]
  U --> H[hide meshes whose alpha is 0]
  H --> S{frame signature equal to the drawn one?}
  S -- yes: same picture --> R
  S -- no --> L[soft layers: fog, clouds, smog, aurora into quarter-size targets]
  L --> D[draw the scene; soft layers come back as proxy meshes]
  D --> R
```

- **Hidden while transparent.** `hideTransparentObjects()` skips every mesh whose material opacity, `uOpacity` or `uFlash` is 0. Such a mesh adds nothing, but its shader would still run over every pixel it covers: the full-screen lightning bolt and flash between strikes, a layer set to 0 %.
- **No frame without a change.** `frameSignature()` lists everything the draw depends on (visible objects, transforms, opacities, uniforms, buffer and texture versions). When the list equals the one of the frame on screen, no GL call is made and the canvas keeps its picture: a sun that stands still, lightning alone between strikes. Resize, resume and a cleared canvas force the next draw.
- **Soft layers at a quarter size.** Fog, clouds, smog and the northern-gradients aurora are smooth noise fields computed per pixel. `createSoftLayer()` draws their meshes into a render target of a quarter of the canvas width and height and puts it back with a proxy mesh of the same shape, place and draw order (premultiplied blending for normal layers, additive for the aurora). The noise is computed for 1/16 of the pixels and stays current every frame.
- **Rain in one plain buffer.** Rain drops are a single buffer with four vertices per drop (`mergeInstances()`); the vertex shader and its attribute names are the ones the instanced version used.
- **Night glow cropped.** The violet glow has alpha 0 below 28 % of the screen height, so its plane starts there with the same UVs.

Checked frame by frame against v3.0.3 (same random numbers and timestamps, 30 frames per effect at 390×844, smog on): lightning alone and sun give the same pixels, and so does the storm without smog over 6 seconds with flashes; rain, snow and storm differ only where the smog band is; layers drawn at a quarter size differ by at most 1 of 255 levels (fog 3), on average under 0.03 levels; the clear night differs by 1 level in up to 125 pixels of the glow.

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
