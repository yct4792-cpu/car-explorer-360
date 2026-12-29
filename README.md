# Car Explorer 360

- `dist/car-explorer-360.html`: the whole encyclopedia in one downloadable file.
- `app/` (zipped as `dist/car-explorer-360-app.zip`): the same page as an installable phone app (needs an https host).
- `data/cat*.txt`: brands and cars, one line each (format at the top of `tools/build.py`).
- `data/specs.txt`: specs read from Wikipedia pages by WebFetch, with page name and copy date. Not checked against a second source.
- `data/videos.txt`: YouTube links that a web search listed. They were not opened or watched.
- `src/`: page code. The 3D illustrations: `src/car3d.js` (engine), `src/profiles.js` (body-type shapes), `src/shapes.js` (per-car side lines, windows, faces, tails and wheels, plus brand-style faces), `src/decals.js` (paints lamps, grilles and window outlines).
- To make one more car lifelike, add an entry for its id to `MODELS` in `src/shapes.js`.

## Add a car
Add a line to a `data/cat*.txt` file (and optionally `specs.txt`, `videos.txt`), then:
`npm install three esbuild` somewhere, and `python3 -I tools/build.py <that>/node_modules` (needs Pillow).

## Not checked
Stories, strengths, problems, brand histories, years and body types of cars without sourced specs are AI-written from general
knowledge. Wikipedia photos, infobox loader and pop-up reader were tested only with stand-in data. YouTube playback and a real
phone were not tried. 3D shapes are illustrations drawn by eye, not measured copies. 28 well-known cars have their own design in `src/shapes.js`; only Myvi, Saga, Beetle, Jimny and X50 were held against photos in this pass, the rest were drawn from general knowledge. All other cars use a body-type shape with a brand- and era-style face.
