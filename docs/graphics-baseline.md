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
