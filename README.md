# Home Configurator 3D

### [▶ Live demo: home-configurator-3d.vercel.app](https://home-configurator-3d.vercel.app)

**Design a home in 3D, room by room, then download a free PDF plan for your builder or interior designer.**

Make It Home runs entirely in the browser. There is no account, no server and no AI.

[![House overview in Make It Home](docs/home.jpg)](https://home-configurator-3d.vercel.app)

## What you can do

- Walk through six rooms in any order: entrance, living room, kitchen, hallway, bedroom and bathroom.
- Click furniture, cabinets, tiles or fittings to change their color. There are 23 items to customize.
- Turn the bathtub into a step-free shower with grab bars and a folding seat.
- Undo, redo or reset. Your design saves in your own browser.
- Use it on a phone with touch gestures.

![Changing the bathroom tiles](docs/customize.jpg)

## The PDF plan

The plan is a 10-page brochure made on your device. It has:

- a cover with your home name and your version of the house
- a page for each room with numbered items, color names and HEX codes
- before pictures for the rooms you changed
- a measurement checklist and questions to ask a builder

![Pages from the PDF plan](docs/plan.jpg)

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 or newer.

```bash
git clone https://github.com/shahmeer777/Home-Configurator-3D.git
cd Home-Configurator-3D
npm ci
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the site while you edit |
| `npm run build` | Build the static site into `out/` |
| `npm start` | Serve `out/` at http://127.0.0.1:4180 |
| `npm test` | Run the unit tests |
| `npm run typecheck` | Check the types |
| `npm run lint` | Check the code style |
| `npm run check` | Test the built site in Chrome (run `npm start` first) |
| `npm run bench` | Measure how fast rooms are recolored |

## How it works

- **3D:** [Three.js](https://threejs.org) and [React Three Fiber](https://github.com/pmndrs/react-three-fiber) draw the house and rooms. Some assets and panoramas come from Blender scripts in `blender/`.
- **Fast recoloring:** each room picture has a mask that says which item every pixel belongs to. Changing a color takes one lookup per color channel.
- **PDF:** `lib/plan/pdf.ts` is a small PDF writer with no PDF library. It embeds the fonts and draws names in scripts such as Urdu and Arabic.
- **Hosting:** Next.js exports plain static files, so any static host can serve `out/`.

The browser test measured 60 FPS on a laptop with Intel Iris Xe graphics.

## Folders

| Folder | Contents |
| --- | --- |
| `app/`, `components/` | Pages, 3D scenes and controls |
| `lib/home/` | Items, colors and room pictures |
| `lib/plan/` | Saved designs and the PDF |
| `public/` | Pictures, models and fonts used by the site |
| `blender/` | Scripts and source files for the renders |
| `tests/` | Unit, browser and speed tests |
| `renders/` | Earlier review pictures and videos |

## Good to know

This is a planning tool. The rooms are a sample layout, not your measurements, and the PDF is not a construction drawing. Confirm sizes, products and prices with a professional.

Font and icon licenses are in [LICENSES.md](LICENSES.md).
