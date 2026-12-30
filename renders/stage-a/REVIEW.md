# Stage A review

Use the root URL on port 4180. Start designing, click the bathroom in the model or room list, scroll forward, or press W. In the room, drag or focus the panorama and press an arrow key. Select the tub or shower picture. Reverse, Skip, Escape, Undo, Redo, the water control and Overview are available according to the current state.

## Measurements

Chrome on Intel Iris Xe, using the static production export. See checks.json for the recorded measurements. Times run from navigation to the final house with the roof clear. FPS during the shower uses frames in which transformation progress changed. Intro FPS is browser animation callback cadence while the loader is visible. The construction sequence itself uses eight compressed assets including the final overview.

|Viewport|First visit|Return|Intro fps|Shower fps|
|---|---:|---:|---:|---:|
|1366 × 768|1.207 s|115 ms|57|60|
|1440 × 900|1.257 s|143 ms|57|60|
|1920 × 1080|1.228 s|124 ms|54|58.4|
|1366 × 768, 2 Mbps, 120 ms latency|3.371 s|1.021 s|60|—|
|1440 × 900, reduced motion|306 ms|123 ms|still|instant|
|390 × 844 phone layout in Chrome|1.223 s|92 ms|56|still images|

The construction sequence totals 338,544 bytes with its final frame. The alternate shower overview adds 112,048 bytes only when selected. Desktop transfer on a fresh visit was 594,784 bytes including the site. Entering the bathroom brought it to 2,410,016 bytes. Observed peaks during the transformation were 7 draw calls and 20,554 triangles.

## Checks

- Verified the first floor, ordered assembly, faster return, navigation to the in-room editor, both picture choices, drag and keys, forward, reverse, skip, undo, redo, water, overview and restoration on reload. No browser errors in the final run.
- Improved the time to reveal the house, kept the Bathroom label off the tub, brought the working room into view on narrow screens, corrected the mobile brand wrap and stopped hidden shower rendering. Rechecked the screenshots.
- The old site and exports are preserved in the sibling folder preserved-4180-before-stage-a. The current miniature source is blender/Miniature.blend. The operating system thumbnail cache was unavailable to Blender. The project file and all nine renders were saved.
- Only the bathroom is available for this review. The model is an overview, not an exact rendering of every fitting. The room opens with a zoom and blend to a single calibrated 360° viewpoint. Mobile uses stills. No physical phone or trackpad check, other-room comparison, final plan popup or PDF test at this stage.

## Early production estimate

The nine miniature renders took 234 seconds total. Three 448 × 256 patches of the bathroom took 17 seconds. A previously rendered 4096 × 2048 Cycles room plate took approximately 5 minutes and about 0.55 MB as a WebP. These are different workloads.

For budgeting only, assume two viewpoints per room, six empty rooms, about 56 groups of choices and three variants per group. That yields roughly 348 base and object views before masks. At 5 minutes and 0.55 MB per full frame the naive equivalent is about 29 CPU hours and 191 MB. At an assumed one fifth of a frame per cropped variant plus full empty views, the simple area estimate is about 6.6 hours and 44 MB. These estimates omit setup, alpha, depth maps, shadow and reflection passes, interaction rerenders, style variations and special moments. Actual totals can exceed them. Measure real object layers and mirrors in Stage B before committing to production. Never render the Cartesian product of choices.

