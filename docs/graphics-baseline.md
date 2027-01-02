# Graphics baseline, 1 January 2027

`racing.html` at 1280 x 720, all effects on, player at segment 60 doing 240 km/h, all 11 rivals ahead. Averages per picture.

| | Coast road | Grand Prix |
|---|---|---|
| WebGL draw calls | 23 | 249 |
| Triangles | 393,648 | 1,070,197 |
| Instances | 0 | 9,171 |
| 2D canvas images | 558 | 528 |
| Time per picture* | 647 ms | 1,915 ms |
| Live FPS* | 2.1 | 0.9 |

*Measured in a cloud container with no graphics card (SwiftShader, a software renderer). These times only compare one
version with another on the same kind of machine: they say nothing about a real laptop or phone. Live FPS was taken while
the game was already free to drop effects to keep up. Draw calls and triangles do not depend on the machine.

## Measure again

Run `npm start`, open http://localhost:3000/racing.html, paste `tools/gl-probe.js` into the browser console, start a race,
then run `await glProbe.measure(5)`. Or ask Claude to do it with the Playwright or Chrome DevTools server.

## After batching, 1 January 2027

Measured with `tools/graphics-check.js`: the same ten frozen moments of a race on each track, 1280 x 720, all effects on,
old and new version. All 20 pictures are identical to the last pixel. Averages, with the range in brackets.

| | Before | After |
|---|---|---|
| Grand Prix, draw calls | 250 (249-255) | 41 (41-41) |
| Grand Prix, triangles | 1,128,026 (1,035,091-1,314,791) | 938,799 (865,701-1,087,939) |
| Coast road, draw calls | 23 | 7 |
| Coast road, triangles | 393,639 | 328,643 |

Where the Grand Prix calls went (scene 0, the moment of the table at the top):

| | Calls before | Calls after | Triangles before | Triangles after |
|---|---|---|---|---|
| Player's car, its puddle image and the reflection camera | 218 | 12 | 609,570 | 592,222 |
| Crowd, trees, fences, masts | 13 | 13 | 450,924 | 299,938 |
| Rain, spray, sparks | 6 | 4 | 9,044 | 9,044 |
| Film pass | 11 | 11 | 11 | 11 |
| Road | 1 | 1 | 132 | 132 |

Time per picture did not change measurably here (about 1.8 s both ways): there is no graphics card, and software
rendering is limited by pixels, not by calls. The gain on real devices has not been measured.

Still to do: the stands, walls, road edges and rivals are painted on a 2D canvas (about 480 images a picture). That is
now the largest count, and those surfaces cannot take 3D light or shadow until they are drawn by WebGL.

## New endurance cars, 1 January 2027

The same ten frozen moments of the Grand Prix. The coast road is unchanged: all ten pictures identical to the last pixel.

| Grand Prix | Before | After |
|---|---|---|
| Draw calls, average* | 41 | 41 |
| Triangles, average* | 938,799 | 1,318,390 (1,229,563-1,451,257) |
| Player's car, triangles | 149,840 | 238,470 |
| Rival in the middle distance, triangles | a photograph | about 82,400 |
| Reflection faces filmed per picture at speed | 6 | 2.5 |
| Close pack with three live rivals, draw calls* | 41 | 44 |
| Close pack with three live rivals, triangles* | 891,845 | 1,728,329 |

*In these frozen scenes the new version films no reflection faces, because nothing moves. In motion add 2 or 3 draw calls.
The close pack is heavier by design. If a device cannot keep up, `lighten` turns live cars back into photographs. In
software rendering the close pack took about 2.3 s a picture against 1.8 s before; no real graphics card has been measured.

## Neutral colour and light, 1 January 2027

![Before and after](rendering-before-after.jpg)

What the audit found, and what was done:

| Found | Now |
|---|---|
| Colours were decoded four different ways (`c*c`, `pow 2.2`, a blend, or not at all) | One exact sRGB curve each way, shared by every shader |
| The sky's linear light was written to the canvas as if it were sRGB, so clouds were too harsh | Encoded properly |
| Cars were tone mapped twice, in their own shader and again in the last pass | ACES once, in the last pass |
| Reflections were read back with the wrong curve, then multiplied by 1.5 to 2.6 | Linear 16-bit reflections, no multipliers |
| Wet road: reflections multiplied by 1.45 to 1.8, with no Fresnel | Fresnel's law for water (2% straight down) |
| Saturation raised 16 to 30%, bright tones boosted, cool and warm grade, blue multiply over the picture | All removed |
| Pink and cyan sky, searchlights, blue-white lamps, violet shadows, blue spray | Neutral |
| Lamp glare pushed the sky over the level that marks a lamp | Glare stays below it; lamps are 8 times white and bloom is a third of what it was |
| Fixed exposure | A light meter moves it at most 0.7 stops (circuit, where 16-bit light is available) |
| No edge smoothing after tone mapping | FXAA on both tracks |

Measured through Chrome DevTools at 1280 x 720, in one frozen moment (two for the circuit):

| | Circuit before | Circuit after | Coast before | Coast after |
|---|---|---|---|---|
| Strong blue, % of the picture | 46.7 / 36.1 | 0.3 / 0.2 | 0.07 | 0.4 |
| Strong purple, % | 7.5 / 10.8 | 0 / 0 | 0 | 0 |
| Average saturation, % | 55 / 56 | 15 / 18 | 31 | 21 |
| Burnt white, % | 0 / 0 | 0.14 / 0.33 | 0 | 0 |
| WebGL errors, console messages | 0 | 0 | 0 | 0 |

The little burnt white that is new is the face of the floodlights, which used to be tinted.

Cost: two more draw calls on the circuit (41 to 43) and one on the coast (7 to 8); triangles are unchanged. Fastest time per
picture in software rendering, old and new in turn on the same machine: circuit 564 to 689 ms (+22%), coast 357 to 374 ms (+5%).
That is worst case, as every pixel is worked out by the processor. No real graphics card has been measured.

## The circuit as a venue, 1 January 2027

![Before, left, and after](venue-before-after.jpg)

![Six places round the lap](venue-tour.jpg)

Measured in the same frozen scenes at 1280 x 720 (`tools/graphics-check.js`, scenes 0, 4 and 8):

| | Before | After |
|---|---|---|
| Draw calls, whole picture | 43 / 43 / 43 | 68 / 70 / 66 |
| Triangles, whole picture | 1,264,713 / 1,337,133 / 1,229,565 | 1,319,963 / 1,399,989 / 1,283,637 |
| Fastest picture, software rendering | 693 ms | 869 ms (+25%) |
| Coast road | 8 calls, 328,649 triangles | the same, and the picture is identical |

The extra calls are the new kinds of object: one call for each version of a model in view, however many copies. Photographs were
taken from 30 places round the 2,424-segment lap and from beside the barriers, without WebGL errors. Times are worst case, as the
processor works out every pixel; no real graphics card has been measured. Triangles hardly rise because far stands, barriers and
people use simpler versions.

## A real sky and real floodlights, 1 January 2027

![Before, left, and after](sky-before-after.jpg)

![Six places round the lap](sky-tour.jpg)

The sky, its reflections and its light now come from one HDRI (Ingwe Beach Dusk, 8K, CC0), and the floodlights from the places
where the masts stand. Same frozen scenes at 1280 x 720 (scenes 0, 4 and 8):

| | Before | After |
|---|---|---|
| Draw calls, whole picture | 68 / 70 / 66 | 68 / 70 / 66 |
| Triangles, whole picture | 1,319,963 / 1,399,989 / 1,283,637 | 1,315,159 / 1,389,541 / 1,284,937 |
| Fastest picture, software rendering | 942 ms | 962 ms (+2%) |
| Size of racing.html | 642,535 bytes | 573,883 bytes |
| Coast road, scene 2 | 8 calls, 328,649 triangles | the same, and the picture is identical |

The masts stand twice as far apart as before, which saves triangles and lets the light fall off between them. Limits: the grid
holds one direction of light per place, so stands and barriers are shaded by the roofs but cast no sharp shadows; only cars,
posts and signs do. Without WebGL 2 the circuit still has the new sky, with the older painted stands. No real graphics card has
been measured.

## Steps for slow devices, 1 January 2027

Time per picture of the circuit at 760 x 980, software rendering, by step: 805, 512, 462, 245, 181, 139 and 35 ms. Steps 0 to 5
keep the 3D trackside and wet road. In a browser without a graphics chip the last step runs at about 27 pictures a second. Before,
such a device tried the steps one by one at a crawl, and its road reflection had a blue hole in tall windows.

## Overhaul, stage 1: camera, clarity, weather and quality choice, 1 January 2027

`docs/stage1-before-after.jpg`: the same track positions at 1280 x 720, Ultra, before (left) and after (right). Checkpoint before
the work: git tag `before-overhaul`, commit a1f3ab4.

| Scene | Draw calls | Triangles |
| --- | --- | --- |
| Circuit 0 | 68 to 70 | 1,315,159 to 1,738,793 |
| Circuit 4 | 70 to 72 | 1,389,541 to 1,810,019 |
| Circuit 8 | 66 to 64 | 1,284,937 to 1,636,967 |
| Coast 2 | 8 to 8 | 328,649 to 322,915 |

Found in the audit and still to do: trees are smooth lumps without branches or leaves; the 3D trackside neither casts real shadows
nor has screen-space occlusion; puddles and lamp reflections are too smooth and blob-like; tyres and brakes are hard to make out
inside the rear arches; the coast road's scenery is painted pictures; no GPU here, so frame rates on real hardware are unmeasured.

## Overhaul, stage 2: floodlight shadows and ambient occlusion, 1 January 2027

`docs/stage2-before-after.jpg`: same places and settings at 1280 x 720, Ultra, before (left) and after (right). The top row is a
still at segment 420, where a billboard beside a mast throws a shadow across the track. Checkpoint before the work: commit 50e02b6.

| Scene | Draw calls | Triangles |
| --- | --- | --- |
| Circuit 0 | 70 to 73 | 1,738,793 to 1,739,173 |
| Circuit 4 | 72 to 75 | 1,810,019 to 1,810,399 |
| Circuit 8 | 64 to 67 | 1,636,967 to 1,637,347 |
| Coast 2 | 8 | 322,915, and the picture is identical |

These counts leave out the shadow maps, which are drawn once per mast as it comes into range. Time per picture at 960 x 600,
software rendering without a graphics chip: Ultra 807 to 1,380 ms, High 523 to 833 ms. Real graphics cards are unmeasured.

Checked by switching each effect off and comparing: the differences follow the barriers, stands, trees and people.

Limits: Medium and Low have neither effect. The crowd's shadows do not move with its waving. Flags, masts, cables and the wire mesh
cast none. Cars keep their own separate shadows, and neither cast onto nor are darkened by the 3D trackside. Very thin shadows far
away can break into dashes. Ambient occlusion only knows what is in the picture.

## Overhaul, stage 3: wet asphalt, puddles and lamp reflections, 1 January 2027

`docs/stage3-before-after.jpg`: same places and settings at 1280 x 720, Ultra, before (left) and after (right). Checkpoint before the
work: commit 2e1ba5f. Draw calls and triangles are unchanged (73, 75 and 67 calls in scenes 0, 4 and 8), and the coast road's picture
is identical. Time per picture at 960 x 600, software rendering, varies too much between runs to show a difference: Ultra 1,332 and
1,634 ms now, 1,332 and 1,177 ms before.

Also fixed: a browser without a graphics chip lost the 3D stadium and the road shader on the circuit, and showed flat painted stands.
Both now stay. At 1227 x 913 in software such a browser takes about 160 ms a picture here; with the painted stands it took 42 ms.
`tools/play-check.js` fails if the 3D stadium is missing at any quality.

Limits: puddles mirror a flat picture of the scene, in which the stands are simpler than the 3D ones. Rain rings are left out at the lowest
step. The clouds are still a grey dusk, lighter than the reference picture.

## Overhaul, stage 4: night lighting, 1 January 2027

`docs/stage4-before-after.jpg`: same places and settings at 1280 x 720, Ultra, before (left) and after (right). Checkpoint before the
work: the last commit of stage 3. Draw calls are unchanged (73, 75 and 67 in scenes 0, 4 and 8); the roof strips add 384 to 696
triangles. The coast road's picture is identical.

The sky is a new HDRI, graded from just after sunset to night, so its colours are a choice and not a measurement. Everything that
takes light or reflections from the sky follows it.

Time per picture at 960 x 600, Ultra, software rendering: 1,453 ms now, 1,316 ms before, which is within the spread between runs.
Real graphics cards are unmeasured.

Limits: the red light falls on the road only, not on other cars or the barriers. The roof strips light the seats through the
light grid, not as separate lamps with shadows. Puddles do not mirror the strips.

## Overhaul, stage 5: trees, 1 January 2027

`docs/stage5-before-after.jpg`: same places and settings at 1280 x 720, Ultra, before (left) and after (right). Checkpoint before the
work: the last commit of stage 4. The cones and balls that stood for trees are replaced by four scanned trees. Every leaf piece is
geometry with a fixed place and angle; none turns to face the camera. The coast road's picture is identical.

| scene | draw calls before | after | triangles before | after |
|---|---|---|---|---|
| 0 | 73 | 79 | 1,739,605 | 3,191,079 |
| 4 | 75 | 81 | 1,811,095 | 3,103,268 |
| 8 | 67 | 73 | 1,637,731 | 2,348,811 |

Time per picture at 960 x 540, Ultra, software rendering, at one place on the lap: about 1,850 ms now, 1,100 ms before. So the trees
cost about 70% more there. Lighter versions nearer by, lighter shadow maps and drawing trees after solid things were tried; the first
two are kept because they save triangles without a visible change, but none of them removed the cost. Real graphics cards are unmeasured.

`tools/play-check.js`: the pause checks now watch the race clock, since a car that had rolled to a stop failed them or passed them for
nothing. The time allowed for three laps went from 90 to 150 seconds, because Ultra pictures of the circuit take longer.

Limits: a leaf piece is flat and carries several leaves in its picture. The trees are 1.7 to 2 times as tall as the old shapes, in the same places. Their
size relative to each other is a choice: the smallest model is enlarged. Shadows use the third version of each tree and do not move
with the wind. Puddles do not mirror trees, as before. The fine checkered dots near bright lamps in moving pictures were there before.
