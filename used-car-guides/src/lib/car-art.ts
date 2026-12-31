/**
 * Original studio illustrations used wherever a guide has no licensed photo yet.
 * Shapes are generic per body type; they are placeholders, not accurate drawings
 * of a specific model. Everything here is original artwork, free to use with the site.
 */
export type ArtBody = "sedan" | "coupe" | "wagon" | "hatchback" | "suv";

type Shape = {
  /** Nose → hood → roof → tail, ending at the rear bumper. */
  upper: string;
  glass: string;
  /** Pillars drawn over the glass, in body colour. */
  pillars: string;
  /** Door shut lines. */
  seams: string;
  shoulder: string;
  handles: [number, number][];
  wheels: [number, number];
  radius: number;
  sill: number;
  headlamp: string;
  taillamp: string;
};

const shapes: Record<ArtBody, Shape> = {
  sedan: {
    upper:
      "M46 304 C40 274 42 246 58 224 C112 192 214 172 352 160 C424 112 500 66 592 48 C684 34 786 40 858 70 C918 96 964 124 1014 138 L1122 146 C1146 152 1150 186 1154 226 C1160 276 1156 308 1138 328",
    glass:
      "M384 164 C446 122 516 80 600 64 C684 52 776 58 836 82 C884 102 922 126 950 146 Z",
    pillars: "M640 56 L650 156 M826 74 L872 150",
    seams: "M392 166 C384 220 392 284 402 326 M650 158 C654 220 652 280 646 328 M872 152 C862 190 836 214 822 262",
    shoulder: "M78 232 C260 196 560 186 760 180 C920 176 1060 176 1142 184",
    handles: [[590, 196], [800, 190]],
    wheels: [235, 905],
    radius: 78,
    sill: 332,
    headlamp: "M62 228 C96 212 132 204 170 202 C160 218 128 232 72 242 Z",
    taillamp: "M1144 176 C1112 176 1078 180 1056 188 C1078 202 1116 208 1152 208 Z",
  },
  coupe: {
    upper:
      "M50 306 C42 280 44 254 60 236 C120 200 232 176 384 168 C452 120 528 82 612 70 C704 60 796 76 880 112 C940 138 990 150 1040 154 L1110 158 C1134 164 1142 192 1148 230 C1154 280 1150 310 1130 330",
    glass: "M416 172 C476 132 542 98 618 86 C702 78 786 92 856 122 C886 136 908 148 922 160 Z",
    pillars: "M768 82 L806 164",
    seams: "M420 174 C408 230 416 288 428 330 M790 166 C800 220 786 280 770 330",
    shoulder: "M80 242 C260 206 520 200 740 196 C880 180 1020 178 1138 192",
    handles: [[716, 206]],
    wheels: [232, 900],
    radius: 80,
    sill: 334,
    headlamp: "M64 240 C98 218 140 208 188 206 C172 226 132 242 74 252 Z",
    taillamp: "M1138 184 C1104 180 1074 186 1054 198 C1080 212 1116 214 1146 214 Z",
  },
  wagon: {
    upper:
      "M46 304 C40 274 42 246 58 224 C112 192 214 172 352 160 C424 110 500 64 592 46 C720 28 900 32 1034 52 C1076 60 1096 96 1118 146 C1146 160 1150 190 1154 226 C1160 276 1156 308 1138 328",
    glass:
      "M384 164 C446 120 516 78 600 62 C720 46 900 50 1016 68 C1044 76 1060 104 1074 142 Z",
    pillars: "M640 54 L650 156 M862 48 L886 150",
    seams: "M392 166 C384 220 392 284 402 326 M650 158 C654 220 652 280 646 328 M886 150 C872 190 840 214 824 262",
    shoulder: "M78 232 C260 196 560 186 760 180 C920 176 1060 172 1138 176",
    handles: [[590, 196], [806, 190]],
    wheels: [235, 905],
    radius: 78,
    sill: 332,
    headlamp: "M62 228 C96 212 132 204 170 202 C160 218 128 232 72 242 Z",
    taillamp: "M1138 160 C1116 164 1096 174 1086 190 C1104 204 1128 208 1152 208 Z",
  },
  hatchback: {
    upper:
      "M60 306 C52 276 54 246 72 226 C126 188 206 166 304 150 C400 90 500 46 604 38 C736 30 880 56 1010 104 C1052 116 1080 124 1096 134 C1106 172 1118 212 1122 246 C1126 286 1120 312 1104 330",
    glass: "M340 156 C424 104 514 62 606 54 C720 46 840 66 940 102 C968 114 988 126 1002 140 Z",
    pillars: "M430 100 L446 154 M640 46 L654 150 M860 66 L902 146",
    seams: "M400 158 C392 216 398 282 408 328 M654 152 C660 216 656 280 650 330 M896 146 C884 190 850 214 832 262",
    shoulder: "M92 236 C270 196 560 186 760 176 C900 168 1010 160 1100 160",
    handles: [[596, 192], [808, 182]],
    wheels: [242, 902],
    radius: 74,
    sill: 334,
    headlamp: "M76 226 C112 200 152 186 200 180 C186 204 146 226 88 240 Z",
    taillamp: "M1098 140 C1076 150 1062 172 1064 206 C1084 210 1104 208 1116 202 Z",
  },
  suv: {
    upper:
      "M50 292 C44 254 46 214 60 188 C120 158 220 142 338 132 C404 80 474 30 566 14 C700 -4 880 0 1006 20 C1050 30 1078 74 1102 130 C1126 144 1134 176 1138 212 C1144 262 1140 296 1122 316",
    glass: "M372 136 C430 90 498 46 576 30 C700 14 870 18 984 34 C1016 42 1036 78 1052 122 Z",
    pillars: "M632 20 L642 130 M850 16 L876 126",
    seams: "M382 138 C374 198 382 268 392 314 M642 132 C646 200 644 268 638 318 M876 126 C864 172 832 200 816 252",
    shoulder: "M76 200 C260 168 560 160 760 154 C920 150 1060 148 1122 154",
    handles: [[582, 172], [796, 166]],
    wheels: [238, 898],
    radius: 86,
    sill: 318,
    headlamp: "M62 192 C96 176 132 170 172 168 C164 188 130 204 68 212 Z",
    taillamp: "M1120 142 C1092 146 1070 156 1058 170 C1080 186 1108 190 1134 190 Z",
  },
};

const GROUND = 374;

function mix(hex: string, target: string, amount: number): string {
  const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = parse(hex);
  const b = parse(target);
  return (
    "#" +
    a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, "0")).join("")
  );
}

function wheel(cx: number, r: number): string {
  const cy = GROUND - r;
  const rim = r * 0.74;
  const spokes = Array.from({ length: 5 }, (_, i) => {
    const a = i * 72 - 90;
    return `<g transform="rotate(${a})"><path d="M${rim * 0.16} ${-rim * 0.16} L${rim * 0.94} ${-rim * 0.24} L${rim * 0.94} ${-rim * 0.05} L${rim * 0.3} 0 L${rim * 0.94} ${rim * 0.05} L${rim * 0.94} ${rim * 0.24} L${rim * 0.16} ${rim * 0.16} Z"/></g>`;
  }).join("");
  return `<g transform="translate(${cx} ${cy})"><g class="wheel wheel-${Math.round(r)}">
<circle r="${r}" fill="#08090a"/>
<circle r="${r - 2}" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>
<circle r="${rim}" fill="#121416"/>
<circle r="${rim * 0.66}" fill="#24282a"/><circle r="${rim * 0.62}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2"/>
<g fill="url(#rim)">${spokes}</g>
<circle r="${rim}" fill="none" stroke="url(#rim)" stroke-width="4"/>
<circle r="${rim * 0.2}" fill="#1a1d1f" stroke="#8b9296" stroke-width="1.5"/>
</g></g>`;
}

/**
 * still:   the full studio scene (the default)
 * arrive:  the same scene, with the car driving in and switching its headlamps on
 * car:     the car alone on a transparent background
 * rolling: the car alone, wheels turning
 */
export const artVariants = ["still", "arrive", "car", "rolling"] as const;
export type ArtVariant = (typeof artVariants)[number];

/** How far the car drives in, in drawing units. The wheels turn by exactly this distance. */
const DRIVE_IN = 1500;

function motionStyles(variant: ArtVariant, radius: number): string {
  if (variant === "arrive") {
    const turn = Math.round((DRIVE_IN / radius) * (180 / Math.PI));
    return `<style>@media (prefers-reduced-motion:no-preference){
.wheel{transform-origin:0 0;animation:turn 2.4s cubic-bezier(.12,.6,.25,1) backwards}
.drive{animation:drive 2.4s cubic-bezier(.12,.6,.25,1) backwards}
.settle{transform-origin:435px 640px;animation:settle .9s 1.75s ease-out}
.beam{animation:lamps 1s 2.3s linear backwards}
@keyframes turn{from{transform:rotate(${turn}deg)}}
@keyframes drive{from{transform:translateX(${DRIVE_IN}px)}}
@keyframes settle{35%{transform:rotate(-.7deg)}70%{transform:rotate(.25deg)}}
@keyframes lamps{0%,28%,42%{opacity:0}30%,40%{opacity:.8}50%,60%{opacity:.35}}
}</style>`;
  }
  if (variant === "rolling") {
    return `<style>.wheel{transform-origin:0 0;animation:turn .45s linear infinite}@keyframes turn{to{transform:rotate(-360deg)}}@media (prefers-reduced-motion:reduce){.wheel{animation:none}}</style>`;
  }
  return "";
}

export function renderCarArt({ body, paint, variant = "still" }: { body: ArtBody; paint: string; variant?: ArtVariant }): string {
  const s = shapes[body];
  const arch = s.radius + 9;
  const cy = GROUND - s.radius;
  const dx = Math.sqrt(arch * arch - (s.sill - cy) ** 2);
  const [front, rear] = s.wheels;
  const lower = `L${rear + dx} ${s.sill} A${arch} ${arch} 0 1 0 ${rear - dx} ${s.sill} L${front + dx} ${s.sill} A${arch} ${arch} 0 1 0 ${front - dx} ${s.sill} L74 ${s.sill - 6} C58 ${s.sill - 10} 50 ${s.sill - 18} ${s.upper.slice(1, s.upper.indexOf(" C"))} Z`;
  const outline = `${s.upper} ${lower}`;

  const wallLight = mix(paint, "#ffffff", 0.08);
  const wallMid = mix(paint, "#0b0e10", 0.5);
  const wallDark = mix(paint, "#0b0e10", 0.84);
  const bodyLight = mix(paint, "#ffffff", 0.45);
  const bodyMid = mix(paint, "#000000", 0.12);
  const bodyDark = mix(paint, "#000000", 0.78);

  const car = `
<path d="M${front} ${s.sill - 90} H${rear} V${s.sill + 8} H${front} Z" fill="#050607"/>
<circle cx="${front}" cy="${cy}" r="${arch - 1}" fill="#050607"/><circle cx="${rear}" cy="${cy}" r="${arch - 1}" fill="#050607"/>
<path d="${outline}" fill="url(#body)"/>
<g clip-path="url(#shell)">
<path d="${s.shoulder} L1200 180 V420 H0 V${s.shoulder.split(" ")[1]} Z" fill="url(#flank)"/>
<path d="${s.shoulder}" fill="none" stroke="${bodyLight}" stroke-opacity=".75" stroke-width="3"/>
<path d="M30 ${s.sill - 34} C300 ${s.sill - 62} 860 ${s.sill - 62} 1170 ${s.sill - 40} V${s.sill + 20} H30 Z" fill="url(#bounce)"/>
</g>
<path d="${s.glass}" fill="#161b1f"/><path d="${s.glass}" fill="url(#glass)"/>
<g clip-path="url(#glazing)"><path d="M520 0 L640 0 L520 200 L400 200 Z M668 0 L692 0 L572 200 L548 200 Z" fill="#fff" fill-opacity=".07"/>
<path d="${s.pillars}" stroke="${mix(paint, "#000000", 0.72)}" stroke-width="15" fill="none"/></g>
<path d="${s.glass}" fill="none" stroke="#dfe5e8" stroke-opacity=".5" stroke-width="2.5"/>
<path d="${s.seams}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2.2"/>
${s.handles.map(([x, y]) => `<rect x="${x}" y="${y}" width="40" height="6" rx="3" fill="${bodyLight}" fill-opacity=".7"/>`).join("")}
<path d="${s.headlamp}" fill="#fdf3c4"/><path d="${s.headlamp}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>
<path d="${s.taillamp}" fill="#a81c25"/>
<path d="${s.upper}" fill="none" stroke="url(#edge)" stroke-width="3.5"/>
${wheel(front, s.radius)}${wheel(rear, s.radius)}`;

  const alone = variant === "car" || variant === "rolling";
  const size = alone ? 'viewBox="20 -10 1160 396" width="1160" height="396"' : 'viewBox="0 0 1600 900" width="1600" height="900"';

  return `<svg xmlns="http://www.w3.org/2000/svg" ${size}>
${motionStyles(variant, s.radius)}<defs>
<radialGradient id="wall" cx=".46" cy=".4" r=".72"><stop offset="0" stop-color="${wallLight}"/><stop offset=".42" stop-color="${wallMid}"/><stop offset="1" stop-color="${wallDark}"/></radialGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(paint, "#0b0e10", 0.72)}"/><stop offset="1" stop-color="#0b0e10"/></linearGradient>
<linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bodyLight}"/><stop offset=".28" stop-color="${paint}"/><stop offset=".6" stop-color="${bodyMid}"/><stop offset="1" stop-color="${bodyDark}"/></linearGradient>
<linearGradient id="flank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".12"/><stop offset=".55" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></linearGradient>
<linearGradient id="bounce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bodyLight}" stop-opacity=".22"/><stop offset=".5" stop-color="${bodyLight}" stop-opacity="0"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#39424a"/><stop offset="1" stop-color="#0b0e11"/></linearGradient>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".45" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
<linearGradient id="rim" x1="0" y1="-60" x2="0" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e6eaec"/><stop offset="1" stop-color="#6b7276"/></linearGradient>
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="shadow"><stop offset="0" stop-color="#000" stop-opacity=".9"/><stop offset=".7" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<mask id="mirror" maskUnits="userSpaceOnUse" x="0" y="640" width="1600" height="260"><rect x="0" y="640" width="1600" height="260" fill="url(#fade)"/></mask>
<clipPath id="shell"><path d="${outline}"/></clipPath><clipPath id="glazing"><path d="${s.glass}"/></clipPath>
<linearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fdf3c4" stop-opacity=".6"/><stop offset="1" stop-color="#fdf3c4" stop-opacity="0"/></linearGradient>
<g id="car">${car}</g>
</defs>
${alone ? '<use href="#car"/>' : `
<rect width="1600" height="900" fill="url(#wall)"/>
<rect y="596" width="1600" height="304" fill="url(#floor)"/>
<g mask="url(#mirror)"><g class="drive"><use href="#car" transform="translate(200 1014) scale(1 -1)"/></g></g>
<g class="drive"><ellipse cx="780" cy="642" rx="600" ry="26" fill="url(#shadow)"/>
<g class="settle"><use href="#car" transform="translate(200 266)"/></g></g>
${variant === "arrive" ? `<path class="beam" d="M292 ${s.sill + 148} L-60 ${s.sill + 90} V650 L292 ${s.sill + 178} Z" fill="url(#beam)"/>` : ""}`}
</svg>`;
}
