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
