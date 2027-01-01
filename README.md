# To-Do List Web Application

A simple and elegant to-do list web application built with vanilla HTML, CSS, and JavaScript.

## Features

- Add new tasks
- Mark tasks as completed
- Delete tasks
- Filter tasks (All, Active, Completed)
- Clear all completed tasks
- Persistent storage using localStorage
- Responsive design with smooth animations

## Getting Started

### Prerequisites

- Node.js installed on your system

### Installation & Running

1. Navigate to the project directory
2. Start the server:
   ```bash
   npm start
   ```
   Or directly:
   ```bash
   node server.js
   ```

3. Open your browser and go to: `http://localhost:3000`

## Usage

- Type a task in the input field and click "Add Task" or press Enter
- Click the checkbox to mark a task as completed
- Click "Delete" to remove a task
- Use the filter buttons to view All, Active, or Completed tasks
- Click "Clear Completed" to remove all completed tasks at once

## Files

- `index.html` - Main HTML structure
- `styles.css` - Styling and animations
- `app.js` - JavaScript functionality
- `server.js` - Simple Node.js HTTP server
- `package.json` - Project configuration

## Technologies

- HTML5
- CSS3 (with animations and gradients)
- Vanilla JavaScript (ES6+)
- Node.js HTTP server
- localStorage API for data persistence

## Corniche Rush (racing game)

`racing.html` is an arcade racer, separate from the to-do app. Keep `racing-car.js` (the coast road's car), `racing-track.js` (the circuit's materials) and `racing-trees.js` (its trees) beside it. Run `npm start` and open
`http://localhost:3000/racing.html`, or open the file directly in a browser.

- Arrows or WASD drive, Space nitro, P pause, M sound. Touch controls appear on phones: steer with the joystick (`DEAD`, `CURVE` set its feel), hold Gas, and slide the thumb to Brake or Nitro.
- Two tracks, chosen in the menu: the coast road, and a Grand Prix circuit with grandstands, a crowd that waves and cheers, pits, gravel traps and tyre walls. Each is a list of `part(...)` calls (`TRACKS`, `pick`); `SHAPE` sets the stands, `people` draws the crowd and `ROAR` its volume.
- The circuit's surroundings are a 3D kit drawn with WebGL 2 instancing (this renderer's equivalent of Three.js's `InstancedMesh`), about 69,000 copies round the lap. `fieldModels` builds each piece once: stand bays with separate seats, garages, race control, walls, steel barriers, tyre walls, mesh fence, kerbs, drains, floodlight towers, bridges, hoardings, people, trees. `plant` places them, and the shader bends every piece to the road. `LOD` sets how far away the simpler versions take over. Copies are kept in cells (one segment of track, one side); each picture, `choose` packs the cells that can be seen and draws every version of a model with one call. Without WebGL 2, or on slow devices, the painted stands, crowd and trees take their place.
- Concrete, steel, paint, grass, gravel and tarmac are scans from [Poly Haven](https://polyhaven.com) (public domain CC0): `concrete_wall_008`, `brushed_concrete`, `corrugated_iron_02`, `painted_metal_shutter`, `white_plaster_02`, `leafy_grass`, `gravel_floor_02`, `asphalt_pit_lane`. `tools/track-textures.py` downloads and packs them into `racing-track.js`; `stuff` in the shader lays them by position in metres, and mixes two scales on the ground so they do not look tiled. If the file is missing, plain colours are used.
- The trees are scanned models from [Poly Haven](https://polyhaven.com) (public domain CC0): `jacaranda_tree`, `tree_small_02` and `fir_sapling_medium` (two shapes), by Rob Tuytel and Rico Cilliers. `tools/trees.py` downloads them, simplifies trunk and limbs, turns every frond, leafy twig or needle sprig into one leaf piece in its own place, and packs four trees into `racing-trees.js`. `growTrees` unpacks it and makes four versions of each tree for different distances (`TREELEAVES`, `TREECUT`). If the file is missing, plain shapes stand in and the console says so; `tools/play-check.js` fails.
- All sponsors are made up: `SPONSORS` lists them and `signSheet` prints them on one sheet. Each person gets their own pose (`POSE`), build, clothes and timing.
- `node tools/track-tour.js . <output folder> 60,420,905` photographs the circuit at those places on the lap.
- The circuit races at night under white floodlights, with the last red of a sunset in the clouds. The sky is a real HDRI panorama, [The Sky Is On Fire](https://polyhaven.com/a/the_sky_is_on_fire) by Greg Zaal, from Poly Haven, public domain (CC0). It was photographed after sunset; `tools/sky-map.py` grades it down to night (plain sky to navy, glowing clouds to ember red) and stores it in the page as logarithms: `SKYMAP`, the whole sky, and `SKYFRONT`, the part the camera sees, at 8K sharpness. `SKYLIGHT` sets its brightness against the floodlit ground. `openStorm` draws it and sums up its light (`LIT`, with nine spherical harmonics in `sh`).
- A strip of white light runs along the front edge of every grandstand roof (`PART.strip`), and the seats under it are lit to match (`lightGrid`). The boards beside the track glow a little of their own. The tail lamps of the nearest six cars throw red light on the wet road (`red` in `wetRoad`), stronger under braking.
- The circuit's road has its own shader, `wetRoad`: scanned asphalt (`asphalt_pit_lane`) under water. One water level sets everything: damp film, then ragged puddles. Each floodlight's sheen is worked out from where its mast stands (GGX); puddles mirror the scene sharply, the film blurs it by its roughness. Tyres leave a darker, drier band on the racing line, and rain makes rings in the puddles. Without WebGL 2 the older road is used. The coast road keeps `asphalt`.
- On Ultra and High the circuit's surroundings cast real shadows. `bake` draws a depth map from each of the nearest masts (up to `CASTS`) once, and keeps it while the mast is in range; `shaded` in the shader takes that lamp's light away where something stands in between, softer the further the shadow falls. The same shadows lie on the road. Ambient occlusion (`aoP`, `lastP`) is worked out from the depth of the finished 3D picture. Medium and Low have neither. Cars keep their own shadows (`castBy`).
- `lightGrid` works out the light of every floodlight mast once: aimed beams, inverse square falloff, and the shadow of the grandstand roofs. The road, the venue, the crowd and the cars all read that grid (`floodAt`, `lamps3`). `castBy` gives each car a shadow from the two masts that light it most, and `near` gives its paint a highlight from each of the six nearest. `LAMPS` sets the distance between masts. Every frame a camera at the player's car films six views of its surroundings (`surround`, `film`) and the paint reflects them: clouds, lamps, stands and rivals. Rivals keep a picture taken on the pit straight.
- Each track has its own car. The coast road's is the owner's own 3D model, stored in `racing-car.js` (a compact mesh with its wheels cut free so they turn, plus colour, normal and paint/roughness/metal maps) and loaded by `fetchCar` while the menu is up. The player keeps the model's green paint; rivals wear their own colours. The circuit never waits for that file. If it is missing, a simpler coupe built in `buildCar` is used. The circuit's is a closed-cockpit endurance prototype (our own design), also from `buildCar`. `MODELS` holds their wheel positions, brake lamps and exhausts. They drive the same.
- The prototype is modelled in `prototype()` inside `buildCar`: open tail with LED lamps, gearbox and suspension on show, three-tunnel diffuser, wing with flap and gurney on swan necks, louvres, drilled discs, lettered tyres. Number, sponsors, stripes, team colours and dimensions are those of the first version.
- Its material, `physical` in the shader, does what Three.js's `MeshPhysicalMaterial` does (the game has its own WebGL renderer, not Three.js): base colour, metal, roughness and relief under a clear coat with its own roughness. `paintMaps` draws the paint's maps, `partsSheet` the tyre lettering and number figures.
- The paint mirrors a live picture of the surroundings. `due` decides which of its six faces to film each frame: two or three in turn while driving, all after a jump, none while nothing moves.
- Rivals are live 3D when near (`NEARBY`, `CLOSE`, `MIDDLE`), in a full or a lighter version, and photographs of the same model further away, on phones and on slow devices.
- `node tools/car-studio.js` photographs a car up close, to judge its modelling.
- Sharp turns need braking (five a lap on the coast road, seven on the circuit); a sign gives the speed and gear. The third number of each `part(...)` in the course sets how sharp a bend is.
- Tyres smoke and leave rubber on the road near the limit in sharp turns and under hard braking (`slide`).
- On phones there is no motion blur, and High, Medium and Low drop effects before sharpness (`lighten`).
- Twelve gears. Manual: E shifts up, Q down (buttons on touch); shift up as the needle enters the red and the light comes on (`SHIFT`). The menu also offers an automatic. `GEARS` sets each gear's top speed.
- The engine note is a synthesised big V8 (`engineSound`): pitch follows rpm, upshifts cut and crack, downshifts blip, lifting off pops (`POPS`). `HASTE` sets how fast all cars gain speed. `EASE` slows that further in manual races, and `LONGCUT` is the manual shift time.
- Three laps against eleven rivals, at three difficulty levels. Best times are kept in localStorage.
- The road and rocks use normal maps generated at load. The road's needs WebGL; without it the road keeps its plain texture.
- A wet mask sets the road's roughness: 0.85 dry, 0.06 wet (`DRY` and `WET` in `racing.html`). It is visual only.
- Ambient occlusion is worked out once at load, from a depth map of each sprite (`AO` in `racing.html` sets the strength).
- One sun, 9 degrees up (`SUN_UP` in `racing.html`), drives the sky, road light, puddle reflections and the long soft shadows.
- The cars are 3D meshes. The player's car is drawn live; rivals, and the player's car on slow devices, use stills rendered from the same mesh.
- `weld` merges each car into one mesh, with its moving parts and materials marked on the corners: two draw calls, however many parts. To add a part, add it in `buildCar`; to add a material, add it to `M` and to the shader.
- The paint has a clear coat that mirrors the sky, sun and road markings (`COAT` in `racing.html` sets how glossy).
- Puddles show a planar reflection: `reflectScene` draws the scene mirrored below the road, and the road shader shows it only where the wet mask is wet.
- The circuit is soaked (`soak` in the road shader): two finer octaves of noise give the puddles ragged shores, and the tarmac between them is darker and carries a thin film that mirrors in long streaks. `GRAZE` sets how the mirror grows at low angles, `dry` in `TRACKS` how much water stands on the road. The floodlights are in the mirror too. Without the road shader (a slow device, or no WebGL) `soaked()` draws the same mirror and puddles with plain canvas, so the circuit is always wet. It is visual only: grip is the same.
- Rain, tyre spray and sparks on the circuit are particles worked out entirely in a vertex shader (`openSpray`): each finds its place from its number, the time and the car that threw it, follows bends and hills, and is hidden by nearer cars. `DROPS` sets how many. Every rear tyre throws mist and drops that grow with speed. Cars scrape sparks when they cross a dip or seam (`BUMPS`) above 45% of top speed. Without WebGL 2, or on a slow device, `drizzle()` draws a lighter version. All of it is visual only, and off when the device asks for reduced motion.
- The circuit has its own last pass (`openFilm`), in 16-bit light: motion blur, a faint bloom, automatic exposure, ACES, sRGB, then edge smoothing (FXAA). There is no colour grade. The blur averages `SUBS` moments of each picture (24, or 16 on phones). They are rebuilt from the one drawing with each point's distance and speed, not drawn again. The player's car is masked and stays sharp. `LAMP` and `GLOW` (bloom, one value per track) set the lamps; `METER` and `STOPS` how far the light meter may change the exposure. On a slow device, or without WebGL 2, `plainFilm()` gives a simple glow, without blur. The coast road keeps its own passes.
- Graphics quality is the player's choice in the menu: Ultra (the default), High, Medium or Low (`GRADES`, `STEP`, `setTier`). The game never lowers it by itself. When it runs slowly, `tune` shows a notice that offers the next step down. Only a browser that draws without a graphics chip (`judge`) starts on Low, and the menu says so. The circuit's 3D trackside and new road stay at every quality, that one included: it draws fewer pixels and simpler distant models instead (`lean` 4, `spare` in `wetRoad`). Put `full` in the local storage key `corniche-gfx` for Ultra without the notice, as the tools do; `node tools/play-check.js 1 slow` plays with the choice left to the game.
- The camera is 2.1 m above the road and 3.6 m behind the car, with a 68° view from top to bottom (`CAMH`, `CAMD`, `size`). It opens by up to 6% with speed (`OPEN`, `lens3`). The cars are drawn through a matching lens (`TILT`, `D`), so change them together.
- Height fog is drawn as world-fixed slabs between the scenery layers (`mist`; `FOG` is density, `FOGH` height). Light rays (`shafts`, `RAYPOWER`) are the sky smeared outwards from the sun past whatever blocks it.
- Motion blur (`trace`, `smear`): each pixel is smeared by how far it moved on screen during `SHUTTER` seconds. The player's car is drawn after it. Off for reduced-motion users and on slow devices.
- Nitro flames are computed brighter than white (`HOT` times) and only the part above white blooms (`BLOOM` sets how much).
- Colour rules for every shader are in `COLOUR`, at the top of the script: textures are sRGB, light is worked out in linear values, and exposure, ACES and the way back to sRGB happen once, in the last pass. On computers the main canvas and the reflections are 16-bit where the browser can; otherwise 8-bit.
- On the coast road ACES and edge smoothing run last (`openTone`): the sun, rays and flames are added above white, then rolled off. `EXPOSURE` sets overall brightness, `SUN` the sun's colour. Slow devices skip it and keep the rays off the sun instead.

## Graphics tools

Development only: the game loads none of this.

- `.mcp.json`: three servers for Claude Code. Context7 gives up-to-date library documentation, without an account. Chrome DevTools and Playwright are started by `tools/mcp-browser.js` (pinned versions, usage statistics off).
- `.claude/settings.json`: the Context7 plugin, installed but off, because it needs a sign-in. To use it instead, enable it and remove `context7` from `.mcp.json`.
- `spectorjs` (run `npm install`): records every WebGL call in a picture. Load `node_modules/spectorjs/dist/spector.bundle.js` in the page.
- `tools/gl-probe.js`: FPS, draw calls and triangles. Results in `docs/graphics-baseline.md`.
- `tools/graphics-check.js`: draws ten frozen moments of a race, counts draw calls and triangles, and compares two versions of the game pixel by pixel. Run it before and after any change to the graphics.
- `tools/pipeline-audit.js <folder> <out> <0|1> [scene]`: measures a frozen moment through Chrome DevTools: share of strong purple and blue, burnt white, crushed black, brightness, WebGL errors and console messages.
- `tools/play-check.js`: plays a track from the menu to the results, on a computer or an emulated phone. Both need Playwright, which Claude Code cloud sessions have.
- The game has its own WebGL engine, not Three.js, so `postprocessing` and `three.quarks` are left out: both need Three.js.
