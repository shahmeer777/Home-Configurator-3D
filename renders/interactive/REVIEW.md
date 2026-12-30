# Interactive home

[Open the local build](http://127.0.0.1:4179/) · [Overview](overview.png) · [Bed linen](bed-1920.png) · [Sofa](sofa-1920.png) · [Bathroom](shower.png) · [Phone layout](bed-390.png)

Choose a room and select furniture directly, or open Customize to browse the available items. Try a swatch or a custom color. Undo and redo include changes between tub and shower. Reset home restores the original choices. The design is temporary and clears on reload.

In desktop 3D, drag to turn, use WASD or the arrows to walk, and click a clear spot on the floor to approach it. Shift-click a customizable floor or rug to walk there. Scroll to return to the route. Keep scrolling through the bathroom to rise above the house. Try shower replaces the tub while leaving the camera free. The water can be switched off separately.

The mobile, reduced-motion and WebGL fallback views use 2D color masks. They support color changes and still views of both bathroom layouts. Lighting and color are approximations. The desktop model is simplified compared with the former fixed Blender close-up.

## Verification

- Typecheck, ESLint, twelve unit tests and static export passed. The tests include every editable model group, room paths, furniture clearance, return to the overview and the shower footprint.
- Chrome ran at 1920 × 1080, 1440 × 900, 1366 × 768, 390 × 844 and a reduced-motion 1280 × 800. Checked object selection, custom colors, swatches, undo, redo, retaining edits across rooms, shower controls and navigation. The rendering library emits a Three.Clock deprecation warning. See [measurements](checks.json).
- The first transfer includes the interactive model under simulated 20 Mbps download and 35 ms latency. Keyboard walking loads a separate compressed physics module. The frame rate measurement covers the live transformation on Intel Iris Xe.
- Physical phone, trackpad, dedicated GPU and screen-reader testing remain open.

Run `npm run build` and `npm start` to preview. Run `npm run check` to verify with Chrome and FFmpeg. After changing the model or camera, run `node tests/plates.mjs` against a built export and rebuild for the new picture views.
