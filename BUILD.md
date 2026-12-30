# Speed checks

npm run bench recolors every room picture and prints a fingerprint of the result plus the time per picture. The same fingerprint means the pictures did not change. fast.toml holds the settings for fast-anything (github.com/EL4CTEO/fast-anything), a separate tool that is not part of the website. It tests in private copies, so run it from a copy of this project that has its own node_modules folder.

# My plan and PDF (built)

My plan opens from the header. Designs, the home name and notes save in this browser. The free PDF has the house, one page per room with numbered items, before and after pictures, color names and HEX codes, then a measurement checklist and questions for a builder or designer. It is made on the visitor's device with lib/plan/pdf.ts and no added package. Pictures come from public/rooms. After changing a room model, run node tests/plates.mjs with the preview server open. Check the plan with node tests/plan.mjs.

# Responsive walkthrough

Keep the animated percentage loader without a skip control. Use direct room and finish choices with no AI features. Enable the same live walkthrough on WebGL-capable touch screens, with stills available for reduced motion and unsupported devices.

# Walkthrough restoration (takes priority over the earlier stage brief)

Open at the house with the animated percentage intro. Keep the continuous six-room walkthrough, room menu and customization. Scrolling stops at both ends of the route. Home always returns to the overview. Entering the bathroom keeps the same camera and offers shower controls in the room. Open the detailed panorama only on explicit request and return to the same spot. Preserve both earlier builds.

# Make It Home

This is the current project brief. Stop for review at the end of each stage. The original projects and preserved-4180-before-stage-a are reference copies. Edit only the active project in safe-at-home.

Keep the bathroom in the same experience as the house. Move continuously toward the selected room, preserve the view on arrival and place customization directly in the room. Do not replace a visitor's camera at the threshold. Unfinished rooms have no interactive placeholder view.

PRODUCT
A free website where anyone designs their apartment or home in realistic 3D, room by room, and leaves with a PDF plan. The whole home matters equally. The current bathroom on port 4180 is the quality benchmark, not the main feature.

Keep: the realistic bathroom look, 360-degree view, house overview, any-order room menu, undo/redo and tub-to-shower transformation.

NAME AND WORDS
- Working name: Make It Home, stored in one content file.
- Headline: "Design the home you want."
- Text: "Choose every room, see it in 3D, and take your plan with you. Free."
- Main button: "Start designing"
- Read the product name and copy from content/client.json. Keep the bathroom tile free of lettering.
- Replace the medical note with: "For planning only. Confirm measurements, products and prices with a professional."

1. BLENDER LOADER
- Replace the flat house icon with a realistic miniature house made and rendered in Blender.
- As the site loads, it builds itself: floor, walls, doors and windows, furniture, roof, then warm lights.
- At 100% the roof lifts away and it becomes the home-screen house, with matching design, light and camera and no visible cut.
- Use a compressed image sequence or video driven by real loading progress, 500 KB or less. Show the first frame immediately, without waiting for the 3D engine.
- Never add a fake wait. On fast loads finish within 1.5 seconds. Use a shorter version for return visits and a still house for reduced motion.

2. STARTING
Choose Apartment or House, the rooms to include, and a style: Warm, Modern or Classic. Use prepared layouts. No wall moving or floor-plan uploads. Everything can be changed later.

3. ROOMS AND CUSTOMIZATION
Every room has the same realism, the same editor and 3 good choices for each item below.

Entrance: front door, floor, wall finish, bench, coat storage, mirror, rug, lighting
Moment: the wall unfolds into storage and a bench.

Living room: sofa shape, sofa fabric, armchair, coffee table, rug, TV wall or bookshelves, curtains, lighting, wall finish, floor
Moment: a plain wall opens and builds shelves around the TV.

Kitchen: cabinet style, cabinet color, worktop, backsplash, sink and tap, appliances, island or dining table, lighting, floor
Moment: the island rises and the worktop flows across it.

Hallway: floor, wall finish, wall panels, runner rug, artwork, storage, mirror, lighting
Moment: panels travel along the walls as lights turn on one by one.

Bedroom: bed frame, headboard, bedding, bedside tables, wardrobe, desk or dressing table, curtains, rug, lighting, wall finish, floor
Moment: the headboard grows across the wall and the wardrobe unfolds.

Bathroom: tub or shower, shower glass, mirror, vanity, toilet, wall tile, floor, metal finish, lighting, optional grab bars and seat
Moment: the existing tub-to-shower transformation.

- Clicking an object opens its choices as pictures. Nothing important is decoration only.
- Include undo, redo, reset, before/after, "Apply this finish to other rooms", and automatic saving in this browser.
- Moments last 2 to 5 seconds, can be skipped, and respect reduced motion.
- Hide combinations that do not work and explain why simply.
- Labels change only when the picture has changed.
- Mark unfinished rooms "Coming soon". Never show the old cartoon-style rooms beside realistic ones.

4. RENDERING METHOD
- Do not render every combination. Render each empty room, then objects as separate layers with transparency, depth, shadows and reflections. Use masks for colors and materials.
- Rerender only where objects affect each other, such as mirrors and glass.
- Use one shared system and data format for all rooms. No separate editor code per room.
- Load a small preview first, then sharpen it. Load only the current room and likely next choices.
- Before mass production, estimate total render time and file size on this computer, and tell me.

5. MY HOME PLAN
- "My plan" always shows progress, such as "3 of 6 rooms designed".
- When all chosen rooms are designed, or the visitor clicks "Finish my plan", show a popup: "Your home is ready." Include their house and room pictures, "Download my plan" and "Keep designing". Never interrupt an animation.
- The PDF is free, with no account, email or phone number.
- It contains an optional home name, cover picture, one page per room with their exact design, before and after, all selections, material names and color codes, notes, and a checklist of measurements and contractor questions.
- State that it is for visual planning, not construction. Never invent brands, prices or measurements.
- Do not collect personal details. Leave a switched-off place for a future "Get quotes" button.

ORDER OF WORK: STOP AND SHOW ME AFTER EACH
A. New name, Blender loader and its move into the home screen.
B. System proof: one realistic living room view and the bathroom, each with 3 working customizations, using the same code.
C. All six rooms at matching realism, with their default designs.
D. All customizations and special moments, room by room.
E. Start screen, finishing popup and complete PDF.

CHECK EVERY STAGE
- Run type checks, lint, tests and a production build.
- Test at 1366x768, 1440x900 and 1920x1080 in Chrome on this Intel Iris Xe. Target 30 fps or better.
- Compare every room beside the bathroom. If one looks less realistic, fix it before continuing.
- Test slow and fast loading, reload, undo, keyboard use and every choice.
- Confirm the room, overview, popup and PDF always match.
- Fix the five weakest things you see, then look again.
- Report file sizes, fps, and what passed, failed or was not tested.

Work only inside safe-at-home. Keep the current versions safe before changing them. Ask before deploying, buying, downloading or installing anything.
