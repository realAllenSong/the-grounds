<h1 align="center">The Grounds</h1>

<p align="center">
  The University of Virginia's Grounds, rebuilt to scale in a web page.<br/>
  Turn it, walk it, go inside the buildings, change the hour.<br/>
  No account and nothing to install for visitors.
</p>

<p align="center">
  <b>4,199 buildings and 27,829 trees, placed from public survey data.</b><br/>
  <a href="#where-the-shapes-come-from">Where the shapes come from</a>
</p>

<p align="center">
  <a href="https://grounds.entropinia.com/"><b>Open it</b></a> · <a href="README.zh.md">中文文档</a> · <a href="#install">Install</a> · <a href="CONTRIBUTING.md">Fix a building</a> · <a href="docs/WANTED.md">Photos wanted</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue.svg" alt="License: AGPL-3.0" /></a>
  <img src="https://img.shields.io/badge/runs_in-WebGL_2-orange" alt="Runs in any browser with WebGL 2" />
  <a href="https://github.com/realAllenSong/the-grounds/actions/workflows/ci.yml"><img src="https://github.com/realAllenSong/the-grounds/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
</p>

<p align="center">
  <img src="docs/images/hero.jpg" width="800" alt="The Rotunda and the Lawn from the south at dusk" />
  <br/><sub>Every picture here is the page itself, drawn in a browser.</sub>
</p>

---

This is a personal project by an alum. It is not affiliated with or endorsed by the University of Virginia, and it uses no University logos.

| | |
|---|---|
| ![Shannon Library](docs/images/shannon.jpg) | ![Rice Hall](docs/images/rice.jpg) |
| ![The auditorium in Old Cabell Hall](docs/images/cabell.jpg) | ![The mural hall in Clark Hall](docs/images/clark.jpg) |

## What you can do

- **Look from above.** Drag to turn, scroll or pinch to move closer, or type a building's name. Nicknames work: `o-hill`, `afc`, `mem gym`, `clem`.
- **Walk.** W A S D or the arrow keys, Shift to run, drag to look. Clicking the ground walks you there.
- **Go inside.** Click a building, then *Go inside*. Pick a floor, or switch to the cutaway model and the floor plan.
- **Change the hour**, from morning to night.
- English and Chinese.

## Install

You need [Node.js](https://nodejs.org) 22.

```bash
git clone https://github.com/realAllenSong/the-grounds.git
cd the-grounds/web
npm install
npm run dev
```

Open http://localhost:7373. `npm run build` writes a static site to `web/dist` that any web host can serve.

## Fix a building

Most buildings are one line in [`campus/looks.json`](campus/looks.json): the wall, the roof, the windows, the doors. Change the line, run one script, reload the page. [CONTRIBUTING.md](CONTRIBUTING.md) walks through it.

If you are on Grounds, [docs/WANTED.md](docs/WANTED.md) lists the buildings nobody has looked at properly yet.

## Where the shapes come from

| What | Source |
|---|---|
| Outlines, paths, names | OpenStreetMap |
| Ground, heights, roof shapes, trees | US Geological Survey lidar, flown in 2015 |
| The Rotunda | measured from the UVA Library's 3D scan |
| The Pavilions | Historic American Buildings Survey drawings |
| The Aviator | the UVA Library's 3D scan |
| Walls, windows, doors | notes made while looking at photographs, in `campus/looks.json` |

## Limitations

- The sides of a building that no photograph shows are guesses. Houses in town away from the University are guesses too.
- Indoors, about 40 rooms follow photographs or the architects' plans. Another 21 lecture halls and classrooms have their real room number, floor and number of seats, but their shape and finishes are my guess. Every other floor plan is made up, and so is the furniture.
- The people, the cars and the small things along the streets (signs, hydrants, benches) are invented. The faces were made with an image generator and belong to nobody. The sounds are public domain recordings made elsewhere.
- Buildings newer than the 2015 survey have heights estimated from their floors.
- The statues other than the Aviator are simple likenesses.
- The Memorial to Enslaved Laborers is built from its published size. The names and the engraved eyes of Isabella Gibbons are left out, and are best seen in person.
- Phones draw a lighter version: less grass, softer shadows, and window details that appear closer by.

## How the folders are laid out

| Folder | What it holds |
|---|---|
| `web/src` | the page: ground, buildings, trees, light, walking, interiors, people, sound |
| `web/public` | the data and models the page loads |
| `campus` | the building notes, and the scripts that turn survey data into the page's data |
| `rotunda` | the Blender scripts for the Rotunda and the Lawn |

You only need the survey files if you rebuild the ground or the outlines. Set `UVA_DATA` to the folder that holds them.

## FAQ

**Is it official?** No. See the note at the top.

**Can I use it in a class or a student project?** Yes, under the [license](#license). Keep the credits.

**How is it different from Google Earth?** You can go inside, walk at eye level, and correct what is wrong.

**Something is missing or wrong.** Open an issue with the building's name and what it should look like, or send the fix.

## License

The code is under the [GNU AGPL v3](LICENSE). You can use, change and share it. If you publish a changed version, or run one as a website, you publish its source too and keep the credit in [NOTICE](NOTICE). For other terms, write to song@entropinia.com.

The map data comes from OpenStreetMap and stays under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). [NOTICE](NOTICE) says which files.

## Credits

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). US Geological Survey. The University of Virginia Library. The Historic American Buildings Survey, Library of Congress. [three.js](https://threejs.org).
