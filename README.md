<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/banner.svg">
    <img src="docs/readme/banner-animated.svg" alt="Casa Bat Yam 3D: a Mediterranean home you can walk through" width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://liriothteltanion.github.io/CasaBatYam3D/"><img alt="Live demo" src="https://img.shields.io/website?url=https%3A%2F%2Fliriothteltanion.github.io%2FCasaBatYam3D%2F&label=live%20demo&up_message=open&style=flat-square&color=17505c"></a>
  <img alt="Repository size" src="https://img.shields.io/github/repo-size/LiriothTeltanion/CasaBatYam3D?style=flat-square&color=2f7f8f">
  <img alt="Last commit" src="https://img.shields.io/github/last-commit/LiriothTeltanion/CasaBatYam3D?style=flat-square&color=2f7f8f">
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-173842?style=flat-square&logo=threedotjs">
  <img alt="JavaScript, ES modules" src="https://img.shields.io/badge/JavaScript-ES%20modules-e8875b?style=flat-square&logo=javascript&logoColor=white">
</p>

# Casa Bat Yam 3D

A seaside house you can walk through in the browser: garden, pool, living room, kitchen, bedrooms, garage, roof terrace, promenade, beach and a small lagoon.

**[Open the house](https://liriothteltanion.github.io/CasaBatYam3D/)**

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/poster.jpg">
    <img src="docs/demo.gif" alt="An orbit around the house, a walk from the living room to the kitchen, and the terrace at sunset" width="760">
  </picture>
</p>

> This is a design concept, not the plan of a real home. One room is private and is left out of this edition: its furniture, light and textures are not in the repository, and its door stays closed.

## At a glance

<p align="center"><sub>Refined mechanical illustration, V2.</sub></p>
<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/v2/seaside-still.svg">
    <img src="docs/readme/chapters/v2/seaside.svg" width="100%" alt="A fictional coastal model with a courtyard pool and windows; it is a concept illustration, not a real house plan. Refined dimensional V2 with a mechanical teaching animation; concept illustration.">
  </picture>
</p>
<p align="center"><sub>Earlier V1 study, preserved.</sub></p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/seaside-still.svg">
    <img src="docs/readme/chapters/seaside.svg" width="100%" alt="A fictional coastal model with a courtyard pool and windows; it is a concept illustration, not a real house plan.">
  </picture>
</p>

| | |
| --- | --- |
| Views | 15, each with its own link, for example [`#living`](https://liriothteltanion.github.io/CasaBatYam3D/#living), [`#interior`](https://liriothteltanion.github.io/CasaBatYam3D/#interior) or [`#laguna`](https://liriothteltanion.github.io/CasaBatYam3D/#laguna) |
| Walking | WASD or arrow keys, mouse, touch stick, or a standard gamepad |
| Things to use | Taps, lamps, record player, tea, car and gate, kitchen drawers, drum kit, curtains, wall colours and furniture |
| Light | Follows the time of day in Israel, or any time you choose |
| Weather | Demo values for the current month, not live data |
| Quality | Light, Medium, High and Ultra, chosen automatically or by hand |
| Language | English |
| Code | Three.js r187 and plain ES modules, with no bundler and no build step |
| Network | Only files from this repository are requested |

## How it works

<p align="center"><sub>Refined mechanical illustration, V2.</sub></p>
<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/v2/geometry-still.svg">
    <img src="docs/readme/chapters/v2/geometry.svg" width="100%" alt="Three isometric sampling blocks increase mesh density, illustrating progressive loading, not actual room geometry. Refined dimensional V2 with a mechanical teaching animation; concept illustration.">
  </picture>
</p>
<p align="center"><sub>Earlier V1 study, preserved.</sub></p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/geometry-still.svg">
    <img src="docs/readme/chapters/geometry.svg" width="100%" alt="Three isometric sampling blocks increase mesh density, illustrating progressive loading, not actual room geometry.">
  </picture>
</p>

- **Levels of detail.** The house is stored at four mesh densities. The renderer picks one per zone, based on camera distance and the room you are in, and skips zones that cannot be seen from there.
- **Compact geometry.** Positions are 16-bit integers, delta encoded, split into byte planes and compressed with gzip. A worker downloads and unpacks the Ultra file so the page keeps drawing.
- **Baked light.** Indoor light is precomputed in two sets of lightmaps: one for daylight and one for lamps. The shader mixes them, so changing the hour or the dimmer does not need a new bake.
- **Courtyard materials.** High and Ultra load a local 4K teak colour map and four 2K maps for wood grain, limestone and limewash. The optional set adds 20.2 MB. A missing map or a smaller GPU keeps the original materials. Folded leaves, flowering window boxes and woven pendant lights share the existing garden batches.
- **Progressive loading.** The first picture uses the lighter files. In Ultra, 2K materials, finer lightmaps and denser meshes arrive in the background, one step between frames.
- **Collision map.** Each floor has a bitmap with 8 cm cells that marks where you can stand. The same grid is used to find a route (A*) when you tap a point on the plan.
- **Closed room.** The private room is a solid block with a closed door and closed shutters. Its cells are not walkable, and a final camera step moves any viewpoint out of that volume.
- **Surroundings.** Sea, sky, clouds, plants, traffic and people are generated in code and animated in shaders.

## Run it locally

You need Node.js 18 or newer and a browser with WebGL 2. There is nothing to install.

```bash
git clone https://github.com/LiriothTeltanion/CasaBatYam3D.git
cd CasaBatYam3D
node tools/serve.mjs 8080
```

Then open <http://127.0.0.1:8080/>. Opening `index.html` directly from disk does not work, because browsers block modules on `file://`. Python's built-in server can refuse connections here: the page asks for many small modules at once and that server keeps a very short queue.

Useful parameters: `?calidad=baja|media|alta|ultra` sets the quality, `?noche=1` shows the night, `?weather=rain` shows rain.

## One codebase, with an optional local pack

<p align="center"><sub>Refined mechanical illustration, V2.</sub></p>
<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/v2/boundary-still.svg">
    <img src="docs/readme/chapters/v2/boundary.svg" width="100%" alt="Abstract boundary illustration, not a floor plan. The excluded region is locked and the visible path never enters it. Refined dimensional V2 with a mechanical teaching animation; concept illustration.">
  </picture>
</p>
<p align="center"><sub>Earlier V1 study, preserved.</sub></p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/boundary-still.svg">
    <img src="docs/readme/chapters/boundary.svg" width="100%" alt="Abstract boundary illustration, not a floor plan. The excluded region is locked and the visible path never enters it.">
  </picture>
</p>

The house I use at home has one more room. It is not a second project: it is this repository plus a folder called `local-pack/`, which Git ignores and which never leaves my computer.

```bash
node tools/local-edition.mjs pack ../my-house        # save only what differs from this repository
node tools/local-edition.mjs build ../my-house-next  # put both together again
```

The pack remembers the commit it was made from. A later build does a three-way merge, so an improvement made here reaches the house at home and the private room stays. If both sides changed the same lines, the build stops, names the files and writes nothing. Without a pack, the website works as it is.

## Checks

<p align="center"><sub>Refined mechanical illustration, V2.</sub></p>
<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/v2/lightmaps-still.svg">
    <img src="docs/readme/chapters/v2/lightmaps.svg" width="100%" alt="Fictional interior cutaway showing a sun patch through a window and a warm lamp that changes brightness. Refined dimensional V2 with a mechanical teaching animation; concept illustration.">
  </picture>
</p>
<p align="center"><sub>Earlier V1 study, preserved.</sub></p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/readme/chapters/lightmaps-still.svg">
    <img src="docs/readme/chapters/lightmaps.svg" width="100%" alt="Fictional interior cutaway showing a sun patch through a window and a warm lamp that changes brightness.">
  </picture>
</p>

```bash
node tools/check.mjs
node --test tools/local-edition.test.mjs
```

GitHub runs both on every pull request, and a pull request merges only when they pass. The second command tests the local pack with throwaway repositories. The first reads the data files without a browser. It confirms that no furnished zone has geometry inside the closed room, that no walkable cell exists there, that all imported modules exist, that the code makes no absolute request to another host, that no file is over 20 MB, and that no local pack is tracked by Git.

The 15 views were also opened in headless Chromium at 1440 × 900 and 390 × 844. There were no console errors, no missing files and no requests to other hosts. Attempts to enter the closed room by walking, orbiting, cutting the house open and using direct links all stayed outside.

## Known limits

- It was tested in Chromium only. Firefox, Safari and physical phones have not been checked.
- Phones use the Light quality by default.
- The garden bathroom and the jasmine court open onto the closed room, so you can only reach them from the map.
- Text is in English only. The shop signs in the park are in Hebrew because they are part of the scene.
- Many identifiers in the code are in Spanish, the language the project started in.
- Settings are saved only in the browser that you use.

## Credits and licences

| Part | Origin | Licence |
| --- | --- | --- |
| Three.js r187, in `vendor/` | [three.js authors](https://github.com/mrdoob/three.js) | MIT, see `vendor/LICENSE` |
| House, furniture and scenery geometry | Made for this project with modelling scripts and code | No licence granted yet |
| Close-up surfaces in `casa/datos/mineral/` | Poly Haven [teak veneer](https://polyhaven.com/a/teak_veneer), [plaster](https://polyhaven.com/a/white_plaster_rough_01) and [sandstone](https://polyhaven.com/a/white_sandstone_blocks_02) | [CC0](https://polyhaven.com/license) |
| Base house materials, lightmaps, noise and clouds | Generated by the project's own scripts | No licence granted yet |
| Paintings, posters, and some ground and leaf textures | Made for this project with a locally run image generator, then edited | No licence granted yet |
| Sounds | Synthesised in the browser with Web Audio | No licence granted yet |

There are no third-party models, real book covers or brand logos in the repository. The book titles and tea labels are invented.

## What I learned

- Leaving a room out properly means removing it from the data: meshes, lightmaps, textures, collision maps and labels. Hiding it in the view is not enough.
- Baked light gives a warm interior at low cost, but every wall shared by two rooms ties their lightmaps together.
- Loading order matters as much as total size. A complete, lighter first picture feels better than a long wait for the best one.

Built with AI-assisted tooling; I reviewed, tested and can explain every change.

Made by [Kevin Cusnir](https://github.com/LiriothTeltanion).

---

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/LiriothTeltanion/LiriothTeltanion/bf431e9359c02235126bd863726f793f1b528e57/assets/brand/kc-lt-signature-v3b-on-dark.svg">
    <img src="https://raw.githubusercontent.com/LiriothTeltanion/LiriothTeltanion/bf431e9359c02235126bd863726f793f1b528e57/assets/brand/kc-lt-signature-v3b-on-light.svg" width="160" alt="Kevin Cusnir / Lirioth Teltanion signature">
  </picture>
</div>
