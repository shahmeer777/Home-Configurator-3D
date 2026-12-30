# Safe at Home · Milestones 0 and 1

[Watch the recording](walkthrough.mp4) or open the [local preview](http://127.0.0.1:4178). For a fresh preview in the project folder, use `npm ci`, `npm run build`, then `npm start`. Use `npm run check` for the Chrome checks and `node tests/browser.mjs record` for the recording. Both use installed Chrome and FFmpeg.

| Progress | Full tour | Tub to shower |
| --- | --- | --- |
| 0% | [Dawn](tour-0.png) | [Tub](fix-0.png) |
| 25% | [Hallway](tour-25.png) | [Floor lifts](fix-25.png) |
| 50% | [Doorway](tour-50.png) | [Ribbon](fix-50.png) |
| 75% | [Bathroom](tour-75.png) | [Glass and bars](fix-75.png) |
| 100% | [End](tour-100.png) | [Shower](fix-100.png) |

## Measurements

Chrome on Intel Iris Xe, ANGLE D3D11, 1920 × 1080 drawing buffer. The final run averaged 57.0 rendered updates per second during the five-second fix. The peak during the fix was seven draw calls and 16,588 triangles. Chrome reported 2,994,834 bytes transferred in total and first contentful paint at 332 ms with 20 Mbps download and 35 ms simulated latency. The proof preloads all three scenes within this total. See [raw measurements](checks.json). The recording is a separate capture at 30 fps with a brief hold at each end.

## Checks

- Passed strict TypeScript, ESLint, three Vitest tests, static production build and Playwright checks. Inspected captures at 1366 × 768, 1440 × 900 and 1920 × 1080.
- Checked wheel movement, arrow keys, Enter on the vision control, Escape, playback, reverse, room jump, skip and the reduced-motion still sequence. The 390 px and reduced-motion cases used no WebGL canvas. Chrome logged a Three.Clock deprecation warning from the rendering dependency and zero page or console errors.
- The first visual review identified duplicated porch edges, stretched hanging lights, obscured lettering, excess floor glow and bunched water. Adjusted the projection, modeled the lights separately, rerouted the tiles and glass, darkened the opening and changed droplet spacing. The second review also caught a repeated mobile backdrop and a visible seam at the bathroom threshold. Both were corrected.
- The design-taste-frontend service-page checker reported 29 findings on the intermediate build. It expects a conventional multi-section services page. Its heading, fact, CTA, WebGL, overlay, spacing, wrapper, empty-area and section checks conflict with the full-screen walkthrough. It also flags the Three.js shader include for common as a reserved identifier. Shaders compiled and displayed in Chrome. Added an explicit range label after its field-label finding. The generic gate remains open.
- Unverified items include physical trackpad behavior, dedicated GPU performance, screen-reader testing, other browsers and a device with WebGL unavailable. Visual parity with the reference remains a judgment for review.

## Rendering scope

The browser moves through projected Cycles renders on a fixed camera path. The raised letters are Blender geometry baked into the bathroom view, with an HTML equivalent. The basin, glass, rain and instanced floor tiles move in WebGL. The grab bars and seat use a timed reveal of the finished render. The effect is designed for this viewpoint. Close views of the miniature soften during the dive. Full, freely navigable room assets and collision handling are later work.

Rebuild the images from the project directory with Blender 5.3.1 and the supplied scripts. Use the same flags for all three jobs, changing the arguments after the separator to `home 1920 12` or `hall 1920 9` for the arrival scenes.

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -t 6 --python-exit-code 1 -P blender/proof.py -- bath 2304 24
```
