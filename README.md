# Car Explorer 360 — Discover the World's Cars

362 cars from 71 brands, English and 中文, with 3D body-type illustrations you can rotate, sit inside, walk around and X-ray.

The files at the top level are the built app (GitHub Pages serves them). To install on a phone: make the repo public,
turn on Pages (branch main, folder / root), open the page in Chrome (Android) or Safari (iPhone) and add it to the home screen.

- `dist/car-explorer-360.html`: the whole thing as one downloadable file.
- `data/cat*.txt`: brands and cars, one line each (format at the top of `tools/build.py`).
- `data/specs.txt`: specs read from Wikipedia pages (73 cars), with page name and copy date; not checked against a second source.
- `data/videos.txt`: YouTube links listed by a web search; not watched.
- `src/`: page code; `src/car3d.js` and `src/profiles.js` draw the 3D illustrations (three.js, MIT).

## Rebuild
`npm install three esbuild` in another folder, then `python3 -I tools/build.py <that folder>/node_modules` (needs Pillow),
and copy `app/*` to the top level.

## Not checked
Stories, strengths, problems, brand histories, and years and body types of cars without sourced specs are AI-written from
general knowledge. Wikipedia photos and pop-ups were tested only with stand-in data; YouTube playback and a real phone were
not tried. 3D shapes are illustrations, not the cars' real shapes.
