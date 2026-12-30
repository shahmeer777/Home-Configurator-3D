# Safe at Home · Milestone 2

[Local walkthrough](http://127.0.0.1:4179/) · [Watch the tour](walkthrough.mp4) · [Roof open](cutaway.png) · [Phone view](phone.png) · [Editable Blender home](../../blender/Walkable%20Home.blend)

Scroll either way or press Play for the 48-second tour. Choose a room to jump there. Inside, drag to look around, click the floor to walk, or use WASD or the arrows. Q and E turn the view. Scroll or press Escape to return to the path. Choose Bathroom and then Show the fix to see the five-second transformation.

## Review frames

| Progress | Walkthrough | Transformation |
| --- | --- | --- |
| 0% | [Miniature](tour-0.png) | [Tub](fix-0.png) |
| 25% | [Entrance](tour-25.png) | [Floor lifts](fix-25.png) |
| 50% | [Hallway](tour-50.png) | [Tile ribbon](fix-50.png) |
| 75% | [Bathroom approach](tour-75.png) | [Glass and rails](fix-75.png) |
| 100% | [End](tour-100.png) | [Shower](fix-100.png) |

## Results

Chrome on Intel Iris Xe with a 1920 × 1080 drawing buffer, simulated 20 Mbps download and 35 ms latency. [Raw results](checks.json) use changes in the rendered canvas timestamp, sampled on animation frames. The recording is a separate run.

| Measurement | Guided route through entry to bathroom | Five-second fix |
| --- | ---: | ---: |
| Rendered updates per second | 60 in each segment, rounded | 57.6 |
| Peak draw calls | 36 | 7 |
| Peak triangles | 118,102 | 16,588 |

- Initial guided experience including bathroom images transferred 1,825,136 bytes with gzip on scripts. Its estimated equivalent with uncompressed scripts is 2,911,479 bytes, compared with 2,994,834 bytes for the previous proof. Chrome reported first contentful paint at 256 ms. Exact time to readable text was not measured separately.
- First keyboard movement added 1,702,347 bytes for Rapier with gzip. A host serving raw scripts would transfer about 4.34 MB for this optional module. The guided path, drag and floor clicks need no physics download.
- Strict TypeScript, ESLint, nine Vitest tests, production export and Chrome checks passed. Tests cover room pairs, sampled walkable floor points, both directions with Rapier, wheel and small pixel deltas, collisions, rejoining and timeline endpoints.
- Reviewed 1366 × 768, 1440 × 900 and 1920 × 1080. Checked room jumps, dragging, floor clicks, walking, wall sliding, scroll recovery, pause, reverse, skip, Escape and keyboard activation of the vision toggle. No page or console errors. The rendering dependency still logs a Three.Clock deprecation warning.
- Verified still views with reduced motion, at 390 px wide and with WebGL disabled in Chrome at widths of 320, 390 and 1366 px. A physical trackpad, screen reader, dedicated GPU, other browsers and physical phones remain untested.

## Changes after inspection

Mounted wall art now follows the cutaway. Plant shapes vary, contact shading gives furniture depth and the wood grain is softer at a distance. A crossfade eases the switch to the detailed bathroom. The next checks exposed a stool collision and sideways movement of the entire phone page. The camera now passes clear of the stool and only the room list scrolls horizontally.

The walkable rooms are simplified geometry for layout review. The opening miniature and the detailed bathroom still use the original Blender renders. The transformation stays at its authored camera angle. The floor plan uses the same part list for WebGL and the separate Blender project. Blender edits do not automatically update the site.

## Reproduce

Run `npm ci`, `npm run build` and `npm start` from the project root. Run `npm run check` for Chrome checks and `node tests/browser.mjs record` for the recording. Chrome and FFmpeg are required. To regenerate room pictures use `node tests/browser.mjs stills` after building, then rebuild to include the new pictures. The Blender rebuild commands are in [walkthrough.py](../../blender/walkthrough.py).
