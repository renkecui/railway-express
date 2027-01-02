/**
 * The home map's 36 cities, each drawn as its landmark: original cartoon drawings on the pad of a plain city,
 * outlined in the map's ink, with one signature colour each. Drawn about the city's point; `at` keeps each clear of its name.
 */
import { cased, flat, INK, LAND, line, oval, pad, shape, type Art, type Part } from "./landmarkKit.ts";

const CREAM = "#f3eedc", CREAM_SHADE = "#cbc7b1", GOLD = "#ffc15e", STONE = "#d9cba6", WATER = "#4f93a0";
const ORANGE = "#d9603b", ORANGE_SHADE = "#a9442b", STEEL = "#eef2ee", STEEL_SHADE = "#a9bcb8";
const PATINA = "#86cbb0", PATINA_SHADE = "#5c9f88", RED = "#d9483b", BRICK = "#b9583f", WOOD = "#7a4e2d";
const ROCK = "#8fa6a8", ROCK_SHADE = "#6c878d", SNOW = "#f4f6f1", SANDSTONE = "#cf7a4f", SANDSTONE_SHADE = "#a95b3b";
const HILL = "#b39a66", HILL_SHADE = "#8f7a4b", ADOBE = "#d6a06f", TURQUOISE = "#3fb0a8", CACTUS = "#79b46b";
const BLUE = "#5c9fe4", BLUE_SHADE = "#3f7fc4", BLUE_LIGHT = "#8dbdf0", GLASS = "#a9d6e2", GLASS_LINE = "#6fa3b0";
const SLATE = "#4b5c66", SLATE_LIGHT = "#7d929c", COPPER = "#cd8742", BROWN = "#7f5634", PINE = "#3d7f5c";
const PINK = "#f2a7b4", YELLOW = "#f4d679", MINT = "#9fdcc3", SKY = "#a8c9f0", PALM = "#4f9a5a", AQUA = "#5fc9c0";
const GRANITE = "#dedbd0", DUSK = "#35575c";

const f = (n: number) => String(Math.round(n * 100) / 100);
const tenth = (n: number) => String(Math.round(n * 10) / 10);

/** Moves path data that uses only absolute M, L, H, V, C, Q and Z. */
function move(d: string, dx: number, dy: number): string {
  return d.replace(/([MLHVCQZ])([^MLHVCQZ]*)/g, (_, op: string, args: string) => {
    const n = args.trim() ? args.trim().split(/[\s,]+|(?=-)/).filter(Boolean).map(Number) : [];
    const shifted = n.map((v, i) => (op === "H" ? v + dx : op === "V" ? v + dy : i % 2 === 0 ? v + dx : v + dy));
    return op + shifted.map(f).join(" ");
  });
}

/** A star of `points` points about cx, cy. */
function star(cx: number, cy: number, points: number, outer: number, inner: number, turn = -90): string {
  return "M" + Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer, a = ((turn + (i * 180) / points) * Math.PI) / 180;
    return `${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`;
  }).join("L") + "Z";
}

/** A shape filled flat, its details drawn over it, and the ink round it last, so that the details keep inside the line. */
const outlined = (d: string, fill: string, details: Part[] = [], width = 1.5): Part[] => [flat(d, fill), ...details, line(d, INK, width)];

/* Seattle: the Space Needle. Legs pinched at the waist, a saucer with a gold roof, a spire. */
const spaceNeedle: Part[] = [
  pad(11.4, 4.2, 9.6),
  shape("M-7.2 9.6C-5 6.2-2.4 3.8-2.1 1.2C-1.9-1.4-2.7-3.8-3.4-6.2H3.4C2.7-3.8 1.9-1.4 2.1 1.2C2.4 3.8 5 6.2 7.2 9.6Z", CREAM),
  shape("M-3.6 9.6Q-1 6.2 0 3.4Q1 6.2 3.6 9.6Z", LAND, 1.1),
  shape("M-1.2-13L0-18L1.2-13Z", CREAM, 1.2),
  shape("M-3.8-6L-8.8-8.6L-10.4-10.8H10.4L8.8-8.6L3.8-6Z", CREAM),
  line("M-8-9H8", INK, 1.2),
  shape("M-10.4-10.8Q-7-13-3-13.6H3Q7-13 10.4-10.8Z", GOLD),
];

/* San Francisco: the Golden Gate Bridge. Two towers with their cross-struts, the cables, the deck, water below. */
const goldenGateTower = (x: number): Part[] => {
  const l = x - 2.3, r = x + 2.3;
  return [
    shape(`M${tenth(l)} 8.4V-13.6L${tenth(l + 0.8)}-16.2H${tenth(r - 0.8)}L${tenth(r)}-13.6V8.4Z`, ORANGE, 1.4),
    line(`M${tenth(l)}-12.2H${tenth(r)}M${tenth(l)}-7H${tenth(r)}M${tenth(x)}-12.2V-7M${tenth(l)}-2H${tenth(r)}M${tenth(x)}-7V-2`, INK, 1),
  ];
};
const goldenGate: Part[] = [
  pad(13.9, 4.2, 9.4),
  flat("M-8.4 9.2C-6.3 7.2 6.3 7.2 8.4 9.2C6.3 11.2-6.3 11.2-8.4 9.2Z", WATER),
  line("M-4.6-5.8V1.4M-2.4-2.6V1.4M0-1.6V1.4M2.4-2.6V1.4M4.6-5.8V1.4M-10.4-6V1.4M10.4-6V1.4M-12.4-1.4V1.4M12.4-1.4V1.4", ORANGE_SHADE, 0.8),
  ...cased("M-7.2-14.4Q-10.6-5.4-13.6 1.4M7.2-14.4Q10.6-5.4 13.6 1.4", ORANGE, 1.1, 1),
  ...cased("M-7.2-14.4Q0 13 7.2-14.4", ORANGE, 1.2, 1),
  ...goldenGateTower(-7.2), ...goldenGateTower(7.2),
  shape("M-14.4 1.2H14.4V3.9H-14.4Z", ORANGE, 1.4),
];

/* Saint Louis: the Gateway Arch on its true weighted catenary, the steel lit on the outer face and shaded inside. */
const gatewayArch: Part[] = (() => {
  const fc = 625.0925, Qb = 1262.6651, Qt = 125.1406, L = 299.2239;
  const A = fc / (Qb / Qt - 1), C = Math.acosh(Qb / Qt);
  const k = 10.2 / L, base = 9.8, thickBase = 5, thickTop = 3.2;
  const centre: number[][] = [], outer: number[][] = [], inner: number[][] = [];
  for (let i = 0; i <= 48; i++) {
    const u = -L + (2 * L * i) / 48, h = fc - A * (Math.cosh((C * u) / L) - 1), slope = -A * (C / L) * Math.sinh((C * u) / L);
    const x = u * k, y = base - h * k, len = Math.hypot(1, slope), nx = -slope / len, ny = -1 / len;
    const t = thickBase + (thickTop - thickBase) * (h / fc);
    centre.push([x, y]); outer.push([x + (nx * t) / 2, y + (ny * t) / 2]); inner.push([x - (nx * t) / 2, y - (ny * t) / 2]);
  }
  const along = (pts: number[][]) => pts.map(([x, y]) => `${tenth(x!)} ${tenth(Math.min(y!, base))}`).join("L");
  const end = (pts: number[][], i: number) => tenth(pts.at(i)![0]!);
  const back = (pts: number[][]) => along([...pts].reverse());
  return [
    pad(13.2, 4.1, 9.9),
    flat(`M${end(outer, 0)} ${base}L${along(outer)}L${end(outer, -1)} ${base}L${back(centre)}Z`, STEEL),
    flat(`M${end(centre, 0)} ${base}L${along(centre)}L${end(inner, -1)} ${base}L${back(inner)}Z`, STEEL_SHADE),
    line(`M${end(outer, 0)} ${base}L${along(outer)}L${end(outer, -1)} ${base}L${back(inner)}Z`, INK, 1.5),
  ];
})();

/* New York: the Statue of Liberty. Torch raised in her right hand, a crown of rays, the tablet, on her pedestal. */
const libertyRays = [-160, -125, -90, -55, -20].map((a) => {
  const r = (a * Math.PI) / 180, s = 0.42, head = -9.6;
  const p = (radius: number, turn: number) => `${tenth(Math.cos(r + turn) * radius)} ${tenth(head + Math.sin(r + turn) * radius)}`;
  return `M${p(1.9, -s)}L${p(4.7, 0)}L${p(1.9, s)}Z`;
}).join("");
const statueOfLiberty: Part[] = [
  pad(11, 3.9, 10.2),
  shape("M-6.4 10L-5.2 2.6H5.2L6.4 10Z", STONE),
  shape("M-6.2 2.6V0.8H6.2V2.6Z", STONE, 1.3),
  flat("M-1.4 4.8H1.4V8.2H-1.4Z", INK),
  ...cased("M-2.4-7L-4.7-14.6", PATINA, 2.3, 1.3),
  shape("M-6.3-15H-3.1L-3.8-16.6H-5.6Z", GOLD, 1.1),
  shape("M-4.7-20.8C-3.1-19.5-2.9-17.9-4.7-16.9C-6.5-17.9-6.3-19.5-4.7-20.8Z", GOLD, 1.1),
  shape(libertyRays, PATINA, 0.9),
  shape("M-4.4 0.8C-4.2-2.6-3.5-5.8-2.9-7.6H2.9C3.5-5.8 4.2-2.6 4.4 0.8Z", PATINA),
  line("M-0.4 0.2Q0.2-3.4 1.3-6.8M-2.4 0.2Q-2-3-1.1-5.6", PATINA_SHADE, 0.9),
  shape("M2.1-5.8L5.5-6.5L6.2-1L2.8-0.3Z", PATINA, 1.2),
  shape(oval(0, -9.6, 2.2, 2.2), PATINA, 1.2),
];

/* Vancouver: Canada Place, its white sails on the pier, water round it. */
const sail = (x: number, top: number) => shape(`M${f(x - 3.6)} 2.6Q${f(x - 1.6)} ${f(top + 3.6)} ${f(x)} ${f(top)}Q${f(x + 1.6)} ${f(top + 3.6)} ${f(x + 3.6)} 2.6Z`, CREAM, 1.3);
const canadaPlace: Part[] = [
  pad(13.6, 4, 9.6),
  flat(oval(0, 9.6, 9.6, 2.3), WATER),
  shape("M-13 7.8V2.4H13L11.6 7.8Z", STONE, 1.4),
  line("M-11.4 5.2H10.6", INK, 1.1),
  sail(-9.6, -6.4), sail(9.6, -6.4), sail(-4.8, -10), sail(4.8, -10), sail(0, -12.8),
];

/* Portland: Mount Hood, snow on its peak and pines at its foot. */
const hood = "M-12.4 9L-2.6-12.4Q0-14.8 2.6-12.4L12.4 9Z";
const pine = (x: number, y: number) => shape(`M${f(x)} ${f(y - 8)}L${f(x + 3.2)} ${f(y - 2.8)}H${f(x + 1.8)}L${f(x + 3.8)} ${f(y + 0.6)}H${f(x - 3.8)}L${f(x - 1.8)} ${f(y - 2.8)}H${f(x - 3.2)}Z`, PINE, 1.1);
const mountHood: Part[] = [
  pad(12.6, 4, 9.8),
  ...outlined(hood, ROCK, [flat("M0-13.6Q1.6-13.6 2.6-12.4L12.4 9H3.8L1.6 2L3-4Z", ROCK_SHADE)]),
  shape("M-6.6-4.6L-2.6-12.4Q0-14.8 2.6-12.4L6.6-4.6L4.4-6L2.6-3.4L0.6-6.6L-1.6-3.6L-3.8-6.4Z", SNOW, 1.1),
  pine(-8.4, 8.4), pine(8.6, 8.6),
];

/* Calgary: the Saddledome, its saddle of a roof over a ring of red. */
const dome = "M-12.4 9.4V-4.4Q0 3.6 12.4-4.4V9.4Z";
const saddledome: Part[] = [
  pad(13.4, 4, 9.8),
  ...outlined(dome, CREAM, [flat("M-12.4-0.6Q0 7.4 12.4-0.6V2.6Q0 10.6-12.4 2.6Z", RED), flat("M-2 9.4V6.8H2V9.4Z", INK)]),
  shape("M-13.4-5.4Q0-9.6 13.4-5.4Q0 3.4-13.4-5.4Z", STEEL_SHADE),
  line("M-6.6-6.6Q-6.2-4.4-6-2.6M0-7.4V-1.2M6.6-6.6Q6.2-4.4 6-2.6", STEEL, 0.8),
];

/* Los Angeles: the Hollywood Sign on its dry hill. */
const GLYPHS: Record<string, string> = {
  H: "M0 0V3.8M2 0V3.8M0 1.9H2",
  O: "M1 0C0.2 0 0 0.8 0 1.9C0 3 0.2 3.8 1 3.8C1.8 3.8 2 3 2 1.9C2 0.8 1.8 0 1 0Z",
  L: "M0 0V3.8H2",
  Y: "M0 0L1 1.9L2 0M1 1.9V3.8",
  W: "M0 0L0.5 3.8L1 1.4L1.5 3.8L2 0",
  D: "M0 0V3.8H0.8C1.7 3.8 2 3 2 1.9C2 0.8 1.7 0 0.8 0Z",
};
const hollywood = [..."HOLLYWOOD"].map((c, i) => move(GLYPHS[c]!, -11.2 + i * 2.55, -1.4 - i * 0.28)).join("");
const hollywoodHill = "M-13.6 9.4C-13.6 1-9-4.4-2-5.6C2-6.4 5-9.4 8.4-9.4C11.4-9.4 13.6-4 13.6 9.4Z";
const hollywoodSign: Part[] = [
  pad(13.8, 4, 9.8),
  ...outlined(hollywoodHill, HILL, [line("M-9 6h.1M-5 4.6h.1M-1 6.4h.1M4 4h.1M9 5.6h.1M6.6 7.6h.1M10.6 -1.6h.1M-10.6 1.8h.1", HILL_SHADE, 1.6)]),
  ...cased(hollywood, CREAM, 0.8, 0.7),
];

/* Las Vegas: the welcome sign, a diamond on two posts with a star on top. */
const welcome = "M-12.6-4.8L0-11.2L12.6-4.8L0 1.6Z";
const vegasSign: Part[] = [
  pad(10.4, 3.8, 10),
  ...cased("M-3.4 0.4V9.6M3.4 0.4V9.6", STEEL_SHADE, 1.3, 1.1),
  ...outlined(welcome, CREAM, [flat("M-8.2-5.9H8.2L9.4-4.8L8.2-3.7H-8.2L-9.4-4.8Z", RED), line("M-2.7-8.1h.01M-0.9-8.1h.01M0.9-8.1h.01M2.7-8.1h.01M-3-2.2H3", RED, 1.1)]),
  shape(star(0, -13.6, 8, 2.9, 1.2), RED, 1.1),
];

/* Salt Lake City: the Salt Lake Temple, its granite spires, the gold figure on the tallest. */
const spire = (x: number, top: number, w: number) => shape(`M${f(x - w)} -2.6L${f(x - w)} ${f(top + 3)}L${f(x)} ${f(top)}L${f(x + w)} ${f(top + 3)}L${f(x + w)} -2.6Z`, GRANITE, 1.2);
const saltLakeTemple: Part[] = [
  pad(12.4, 3.9, 9.8),
  shape("M-11 9.6V-2.6H11V9.6Z", GRANITE),
  spire(-9.4, -9, 1.2), spire(-4.6, -9, 1.2), spire(-7, -14.2, 1.5),
  spire(4.6, -8.4, 1.2), spire(9.4, -8.4, 1.2), spire(7, -11.8, 1.5),
  shape(oval(-7, -15.4, 0.8, 1.2), GOLD, 0.8),
  line("M-1.6 1V6M1.6 1V6M-8.4 0V5M-5.6 0V5M5.6 0V5M8.4 0V5", INK, 1),
];

/* Helena: the Cathedral of St. Helena, two spires and a rose window. */
const stHelena: Part[] = [
  pad(11.2, 3.8, 9.8),
  shape("M-3.2 9.6V-2.4L0-6L3.2-2.4V9.6Z", STONE),
  shape("M-7.8 9.6V-5H-3.2V9.6Z", STONE), shape("M3.2 9.6V-5H7.8V9.6Z", STONE),
  shape("M-7.8-5L-5.5-17L-3.2-5Z", "#b7c3c4"), shape("M3.2-5L5.5-17L7.8-5Z", "#b7c3c4"),
  shape(oval(0, -0.6, 1.7, 1.7), "#5b86c9", 1),
  flat("M-1.6 9.6V5.4Q0 3.4 1.6 5.4V9.6Z", INK),
  line("M-5.5-2.4V2M5.5-2.4V2", INK, 1),
];

/* Phoenix: Camelback Mountain, its head and hump, and a saguaro in front. */
const camelback = "M-13 9.4C-12.6 5-11.2 2.4-9.4 1.6C-8 1-7.2-1.4-5.6-1.8C-4-2.2-3.4-0.4-2.4-1C-0.6-4.6 2.4-9.2 6.2-9.2C10-9.2 12.2-3.4 13 9.4Z";
const camelbackMountain: Part[] = [
  pad(13.4, 3.9, 9.8),
  ...outlined(camelback, SANDSTONE, [flat("M6.2-9.2C10-9.2 12.2-3.4 13 9.4H6.6C8.2-1 8.4-6 6.2-9.2Z", SANDSTONE_SHADE)]),
  ...cased("M-7.2 9V-2.2M-7.2 4.4H-10V0.6M-7.2 2.4H-4.6V-0.6", CACTUS, 1.8, 1.1),
];

/* Santa Fe: an adobe chapel, its bell tower, beam ends and a turquoise door. */
const chapel = "M-11.6 9.4V-1Q-11.6-2.4-10.2-2.4H10.2Q11.6-2.4 11.6-1V9.4Z";
const adobeChapel: Part[] = [
  pad(12.8, 3.9, 9.8),
  ...cased("M0-11.6V-15.4M-1.4-14H1.4", WOOD, 0.8, 0.8),
  shape("M-5-2.4V-6.6H-3.8V-10.4Q-3.8-11.6-2.6-11.6H2.6Q3.8-11.6 3.8-10.4V-6.6H5V-2.4Z", ADOBE),
  flat("M-1.5-5.6V-8.2Q0-9.8 1.5-8.2V-5.6Z", INK), flat(oval(0, -6.6, 0.7, 0.8), GOLD),
  shape(chapel, ADOBE),
  line("M-9.4-1.2h.01M-6.8-1.2h.01M6.8-1.2h.01M9.4-1.2h.01M-3.6-3.2h.01M3.6-3.2h.01", WOOD, 1.4),
  shape("M-2.2 9.4V5.2Q0 2.8 2.2 5.2V9.4Z", TURQUOISE, 1.2),
  shape("M-8.8 2.2H-6.4V5H-8.8Z", TURQUOISE, 1), shape("M6.4 2.2H8.8V5H6.4Z", TURQUOISE, 1),
];

/* Denver: the Big Blue Bear, peering in through the glass of the convention centre. */
const bearBody = "M-8.4 9.4C-9-0.4-7.6-6.4-3.6-8.6C-0.6-10.2 3-9.6 4.4-7.2C5.4-5.4 5-2.4 3.6 0.2C2.4 2.6 2.6 6 3.4 9.4Z";
const blueBear: Part[] = [
  pad(12.4, 3.9, 9.8),
  shape("M5.6-13.6H12.2V9.4H5.6Z", GLASS),
  line("M5.6-6H12.2M5.6 1.6H12.2M8.9-13.6V9.4", GLASS_LINE, 0.8),
  ...outlined(bearBody, BLUE, [flat("M-8.4 9.4C-9-0.4-7.6-6.4-3.6-8.6C-5.2-5-5.6 1-5 9.4Z", BLUE_SHADE), line("M-1.6 9.2V5.4", BLUE_SHADE, 1)]),
  ...cased("M1.4-5.6L5.4-7.4M1.8-2.6L5.4-3.2", BLUE, 2.2, 1.2),
  shape(oval(-1.2, -14, 1.3, 1.3), BLUE, 1.2), shape(oval(3.6, -14.4, 1.3, 1.3), BLUE, 1.2),
  shape(oval(1.6, -11.4, 3.6, 3.2), BLUE),
  shape(oval(4.6, -10.4, 1.9, 1.3), BLUE_LIGHT, 1.1),
  flat(oval(6.1, -10.8, 0.6, 0.5), INK), flat(oval(2.2, -12.3, 0.45, 0.5), INK),
];

/* El Paso: the Star on the Mountain, lit on the face of the Franklin Mountains. */
const franklins = "M-13 9.4L-8.4-1.6L-6-0.2L-1.4-9.6L2-5.4L4.6-7.4L13 9.4Z";
const starOnTheMountain: Part[] = [
  pad(13.4, 3.9, 9.8),
  ...outlined(franklins, "#a8724c", [flat("M-1.4-9.6L2-5.4L4.6-7.4L13 9.4H3L0.6 0Z", "#8a5a3a")]),
  shape(star(-1.4, 0.4, 5, 4.4, 1.9), GOLD, 1.1),
];

/* Winnipeg: the Esplanade Riel, its single white pylon and fan of cables over the river. */
const esplanadeRiel: Part[] = [
  pad(13.6, 4, 9.6),
  flat(oval(0, 9.6, 10, 2.4), WATER),
  line("M0-11.6L-12.6 2M0-10L-8.8 2M0-8.4L-5 2M0-11.6L12.6 2M0-10L8.8 2M0-8.4L5 2", CREAM, 0.8),
  shape("M-1.6 7.6L-0.6-15H0.6L1.6 7.6Z", CREAM, 1.3),
  shape("M-14 2H14V4.4H-14Z", CREAM, 1.4),
  shape("M-4.4 2V-0.4Q0-3 4.4-0.4V2Z", GLASS, 1.2),
];

/* Duluth: the Aerial Lift Bridge, two lattice towers, the truss across their tops, the span raised between. */
const liftTower = (x: number): Part[] => [
  shape(`M${f(x - 1.9)} 8.4V-13.6H${f(x + 1.9)}V8.4Z`, STEEL),
  line(`M${f(x - 1.9)} 3L${f(x + 1.9)}-2.4M${f(x + 1.9)} 3L${f(x - 1.9)}-2.4M${f(x - 1.9)}-2.4L${f(x + 1.9)}-8M${f(x + 1.9)}-2.4L${f(x - 1.9)}-8M${f(x - 1.9)}-8L${f(x + 1.9)}-13.6M${f(x + 1.9)}-8L${f(x - 1.9)}-13.6`, INK, 0.7),
];
const aerialLiftBridge: Part[] = [
  pad(13.6, 4, 9.6),
  flat(oval(0, 9.6, 8.4, 2.3), WATER),
  line("M-7-13.6V-1.4M7-13.6V-1.4M-3.6-13.6V-1.4M3.6-13.6V-1.4", STEEL_SHADE, 0.8),
  ...liftTower(-10.7), ...liftTower(10.7),
  shape("M-12.6-13.6V-17H12.6V-13.6Z", STEEL),
  line("M-11-13.6L-8.4-17L-5.8-13.6L-3.2-17L-0.6-13.6L2-17L4.6-13.6L7.2-17L9.8-13.6", INK, 0.7),
  shape("M-8.8-1.4H8.8V1.4H-8.8Z", STEEL, 1.3),
  line("M-7.4 1.4L-5.6-1.4L-3.8 1.4L-2-1.4L-0.2 1.4L1.6-1.4L3.4 1.4L5.2-1.4L7 1.4", INK, 0.6),
];

/* Omaha: the Desert Dome of the zoo, a geodesic glass dome. */
const geodesic = "M-11.4 6.6C-11.4-1.6-6.3-7.6 0-7.6C6.3-7.6 11.4-1.6 11.4 6.6Z";
const desertDome: Part[] = [
  pad(13.2, 3.9, 9.8),
  shape("M-12.4 9.4V6.6H12.4V9.4Z", STONE, 1.3),
  ...outlined(geodesic, GLASS, [
    line("M-11 3.4Q0 1.4 11 3.4M-9.6-1.4Q0-3.6 9.6-1.4M-5.6-5.6Q0-7 5.6-5.6", GLASS_LINE, 0.8),
    line("M-11.4 6.6L-9.6-1.4L-5.6-5.6L0-7.6L5.6-5.6L9.6-1.4L11.4 6.6M-6 6.6L-9.6-1.4M-6 6.6L-5.6-5.6M0 6.6L-5.6-5.6M0 6.6L5.6-5.6M6 6.6L5.6-5.6M6 6.6L9.6-1.4M-2.8-2.6L0-7.6L2.8-2.6", GLASS_LINE, 0.7),
    line("M-7.6 0.4Q-6.8-3.6-3.8-5.4", "#e6f4f6", 1),
  ]),
];

/* Kansas City: one of the giant shuttlecocks on the museum lawn, standing on its nose. */
const shuttlecock: Part[] = [
  pad(11.6, 3.8, 9.8),
  shape("M-2.8 3.4L-9.6-10.4Q-7.2-12.6-4.8-11Q-2.4-13.2 0-11.2Q2.4-13.2 4.8-11Q7.2-12.6 9.6-10.4L2.8 3.4Z", CREAM),
  line("M-1.6 3L-4.8-10.6M0 3V-10.8M1.6 3L4.8-10.6M-2.4 3L-7.8-9.8M2.4 3L7.8-9.8", CREAM_SHADE, 0.7),
  shape("M-3.6 1.2H3.6L3.3 3.6H-3.3Z", ORANGE, 1.1),
  shape("M-3.4 3.6H3.4V5.4Q3.4 9.4 0 9.4Q-3.4 9.4-3.4 5.4Z", "#f0c98a", 1.4),
];

/* Oklahoma City: the oil derrick on the Capitol grounds, and a storage tank. */
const oilDerrick: Part[] = [
  pad(12.6, 3.9, 9.8),
  shape("M7.6 9.2V4.4Q10 3 12.4 4.4V9.2Z", STEEL, 1.2),
  line("M7.8 6.4Q10 5.4 12.2 6.4", STEEL_SHADE, 0.8),
  ...cased("M-6.4 8.8L-1.6-13.4M6.4 8.8L1.6-13.4", BRICK, 1.3, 1.1),
  ...cased("M-5.4 4.8H5.4M-4.4 0.2H4.4M-3.4-4.4H3.4M-2.5-9H2.5", BRICK, 0.9, 0.8),
  line("M-5.4 4.8L4.4 0.2M5.4 4.8L-4.4 0.2M-4.4 0.2L3.4-4.4M4.4 0.2L-3.4-4.4M-3.4-4.4L2.5-9M3.4-4.4L-2.5-9", BRICK, 0.7),
  shape("M-2.6-13.2H2.6V-15.6H-2.6Z", BRICK, 1.1),
  shape("M-7.8 9.4V7.8H7.8V9.4Z", WOOD, 1.1),
];

/* Dallas: Reunion Tower, its lit ball on a slim shaft. */
const reunionTower: Part[] = [
  pad(10, 3.8, 9.8),
  shape("M-4.6 9.4V7H4.6V9.4Z", STONE, 1.2),
  shape("M-2.4 7V-4.6H2.4V7Z", CREAM),
  line("M-0.8 6.6V-4.4M0.8 6.6V-4.4", CREAM_SHADE, 0.7),
  ...outlined(oval(0, -10.4, 6.4, 6.4), STEEL, [
    line("M-6.1-8.4Q0-7.2 6.1-8.4M-5.6-13.4Q0-14.6 5.6-13.4M-6.4-10.6H6.4M0-16.8Q-3.6-10.4 0-4M0-16.8Q3.6-10.4 0-4M0-16.8V-4", STEEL_SHADE, 0.7),
    line("M-3.4-12h.01M2.6-13.2h.01M-1.2-8.6h.01M3.8-9.2h.01M-4.4-10h.01M1.2-11.4h.01", GOLD, 1.4),
  ]),
];

/* Houston: a rocket of the space centre beside its red launch tower. */
const rocket = "M-4.8 6.6V-8.6Q-4.8-12.8-2.2-16.2Q0.4-12.8 0.4-8.6V6.6Z";
const spaceRocket: Part[] = [
  pad(11.6, 3.8, 9.8),
  shape("M3.8 9.4V-11.4H7.6V9.4Z", ORANGE, 1.3),
  line("M3.8 5.4L7.6 1.4M7.6 5.4L3.8 1.4M3.8 1.4L7.6-2.6M7.6 1.4L3.8-2.6M3.8-2.6L7.6-6.6M7.6-2.6L3.8-6.6M3.8-6.6L7.6-10.6M7.6-6.6L3.8-10.6", ORANGE_SHADE, 0.7),
  ...cased("M0.8-6H3.8M0.8-1H3.8", ORANGE, 0.9, 0.8),
  shape("M-4.8 3.4L-7.2 7.4V9.2H-4.8ZM0.4 3.4L2.8 7.4V9.2H0.4Z", SLATE, 1.1),
  shape("M-4 6.6H-0.4L0 9.2H-4.4Z", SLATE, 1.1),
  ...outlined(rocket, CREAM, [flat("M-4.8 3.4H0.4V4.8H-4.8ZM-4.8-3H0.4V-1.8H-4.8ZM-4.8-8.4H0.4V-7.4H-4.8Z", INK)]),
];

/* Sault Ste. Marie: a lake freighter in the Soo Locks. */
const freighter = "M-13 0.6H12.2L11 5.2H-11.6Z";
const sooLocks: Part[] = [
  pad(14, 4, 9.6),
  flat(oval(0, 9.2, 11, 2.6), WATER),
  ...outlined(freighter, "#b9473a", [flat("M-12.1 3.8H11.4L11 5.2H-11.6Z", "#6e2a22")]),
  shape("M-11.6 0.6V-3.4H-8.2V0.6Z", CREAM, 1.2),
  shape("M6.6 0.6V-4.4H11V0.6Z", CREAM, 1.2),
  shape("M8.2-4.4V-7.6H10.2V-4.4Z", "#b9473a", 1.1),
  line("M-11-1.6H-8.8M7.2-2.4H10.4", INK, 0.9),
  line("M-6.2 0.6V-0.4M-3 0.6V-0.4M0.2 0.6V-0.4M3.4 0.6V-0.4", "#6e2a22", 1),
];

/* Chicago: Willis Tower, its stepped black tubes and two antennas. */
const willis = "M-5.4 9.4V-4H-1.8V-12.6H1.8V-8.6H5.4V9.4Z";
const willisTower: Part[] = [
  pad(10, 3.8, 9.8),
  ...cased("M-1-12.6V-18.2M1-12.6V-17.2", CREAM, 0.7, 0.7),
  ...outlined(willis, SLATE, [
    line("M-1.8 9V-4M1.8 9V-8.6", SLATE_LIGHT, 0.7),
    line("M-4.2 0h.01M-3 4h.01M-0.6-7h.01M0.6-2h.01M3 2h.01M4.2-5h.01M-0.6 6h.01M-3.6-2.4h.01M3.6 6.4h.01M0.6-10.4h.01", GOLD, 1.1),
  ]),
];

/* Little Rock: la petite roche, the little rock on the river bank that named the city. */
const littleRock = "M-11.4 9.4L-10.6 3L-8-0.6L-4.4-3.2L-1-2.6L1.6-4L4.2 0.6L4.6 9.4Z";
const petiteRoche: Part[] = [
  pad(12.6, 3.9, 9.8),
  flat(oval(5, 9.4, 7.2, 2.4), WATER),
  ...cased("M-4.4-2.8V-6.8", WOOD, 0.9, 0.8),
  shape(oval(-4.4, -8.6, 3.2, 2.6), "#79b26b", 1.2),
  ...outlined(littleRock, "#a3aba6", [flat("M1.6-4L4.2 0.6L4.6 9.4H1.4L1.8 2.4L0.2-1.6Z", "#7f8a86"), line("M-10.4 4.4L-6.6 3.6L-2.4 4.2L3.6 3.4M-10.8 7L-4.4 6.4L3.8 7M-4.4-3.2L-3.6 0.4", "#7f8a86", 0.8)]),
  line("M5.6 8.4H8.4M9.4 10.4H11.6", "#a9d0d6", 0.8),
];

/* New Orleans: a paddle steamer on the Mississippi, its tall stacks and red stern wheel. */
const steamer = "M-13.4 1.6H11.2L10.2 5.4H-11.4Z";
const paddleSteamer: Part[] = [
  pad(14, 4, 9.6),
  flat(oval(0, 9.4, 11, 2.5), WATER),
  shape(oval(11.4, 0.8, 2.3, 3.8), RED, 1.3),
  line("M11.4-3V4.6M9.1 0.8H13.7M9.8-1.8L13-0.2M9.8 3.4L13 1.8", "#8f2f26", 0.7),
  ...outlined(steamer, CREAM, [flat("M-13 2.8H11L10.7 3.8H-12.4Z", RED)]),
  shape("M-11 1.6V-2H8.6V1.6Z", CREAM, 1.3),
  line("M-10-0.2H7.6", INK, 0.8),
  shape("M-8.2-2V-5H5.6V-2Z", CREAM, 1.3),
  shape("M-2.6-5V-7.6H1V-5Z", CREAM, 1.2),
  shape("M-10.2-2V-12.4H-8.6V-2ZM-7.2-2V-12.4H-5.6V-2Z", SLATE, 1.1),
  shape("M-10.8-12.4L-10.2-14.2H-8.6L-8-12.4ZM-7.8-12.4L-7.2-14.2H-5.6L-5-12.4Z", GOLD, 0.9),
];

/* Nashville: the Parthenon of Centennial Park, its columns and pediment, the gold Athena inside. */
const parthenon: Part[] = [
  pad(13.8, 4, 9.8),
  shape("M-13 9.4V7H13V9.4Z", STONE, 1.3),
  shape("M-12 7V5.4H12V7Z", STONE, 1.2),
  flat("M-11 5.4V-2.6H11V5.4Z", DUSK),
  shape("M-0.9 5.4V0.6L0-1.4L0.9 0.6V5.4Z", GOLD, 0.8),
  ...[-10, -6, -2, 2, 6, 10].map((x) => shape(`M${x - 1} 5.4V-2.6H${x + 1}V5.4Z`, CREAM, 1.1)),
  shape("M-12.4-2.6V-5H12.4V-2.6Z", CREAM, 1.3),
  shape("M-12.8-5L0-10.6L12.8-5Z", CREAM, 1.3),
];

/* Atlanta: the Georgia State Capitol under its gold dome. */
const goldDome: Part[] = [
  pad(13.2, 3.9, 9.8),
  shape("M-12.4 9.4V1.6H12.4V9.4Z", STONE),
  line("M-10.2 3.8V7.2M-7.8 3.8V7.2M7.8 3.8V7.2M10.2 3.8V7.2", INK, 0.9),
  shape("M-4.4-1.2V-4.6H4.4V-1.2Z", CREAM, 1.2),
  shape("M-5 9.4V2H5V9.4Z", CREAM, 1.2),
  line("M-2.5 3.6V9M0 3.6V9M2.5 3.6V9", INK, 0.7),
  shape("M-5.8 2L0-1.6L5.8 2Z", CREAM, 1.2),
  shape("M-5-4.6C-5-9.8 5-9.8 5-4.6Z", GOLD),
  shape("M-1-8.2V-10.6H1V-8.2Z", GOLD, 1),
  shape("M-0.5-10.6V-12.6H0.5V-10.6Z", GOLD, 0.8),
];

/* Toronto: the CN Tower, its pod with lit windows, the SkyPod and the mast. */
const cnTower: Part[] = [
  pad(9.6, 3.7, 9.8),
  ...cased("M0-14.8V-19.6", CREAM, 0.8, 0.8),
  shape("M-3.6 9.4L-1.2-6H1.2L3.6 9.4Z", CREAM),
  line("M0 9V-5.6", CREAM_SHADE, 0.7),
  shape("M-0.9-9.2L-0.7-13.4H0.7L0.9-9.2Z", CREAM, 1.1),
  shape(oval(0, -13.8, 1.7, 1), CREAM, 1),
  ...outlined("M-5.4-5.4Q-6.4-7.4-4.8-9.2H4.8Q6.4-7.4 5.4-5.4Z", CREAM, [line("M-5.8-7.3H5.8", GOLD, 1.3)]),
];

/* Montréal: the Olympic Stadium and its leaning tower. */
const stadium = "M-13 9.4C-13 3.4-8.4-0.4-1.6-0.4C5.4-0.4 10.4 3 11 9.4Z";
const olympicStadium: Part[] = [
  pad(13.6, 3.9, 9.8),
  ...outlined(stadium, CREAM, [line("M-9.4 9C-9 5-7.6 2-5.6 0.6M-5 9C-4.8 5-4 2-3 0M0 9V-0.4M4.6 9C4.4 5 3.8 2 3 0", CREAM_SHADE, 0.8)]),
  ...outlined("M7.4 9.2C7.4 2 5.4-6 0.4-13.8L2.8-15.2C8.6-8 11 0.8 11 9.2Z", CREAM, [line("M9.2 8.6C9.2 1.6 7.4-6 2.6-13", CREAM_SHADE, 0.8)]),
  shape("M-0.6-12.8L1.6-16.4L4.4-14.6L2.2-11.2Z", "#3f6a76", 1.1),
  line("M0.8-13.2L2.6-15.4", GOLD, 0.9),
];

/* Boston: the Old North Church, brick under a white steeple. */
const oldNorthChurch: Part[] = [
  pad(11, 3.8, 9.8),
  shape("M-9.4 9.4V1.6L0-3.6L9.4 1.6V9.4Z", BRICK),
  line("M-6.6 4.2V7.2M6.6 4.2V7.2", CREAM, 1.2),
  shape("M-1.1-12.2L0-18.2L1.1-12.2Z", CREAM, 1),
  shape("M-1.3-10.4V-12.2H1.3V-10.4Z", CREAM, 1),
  shape("M-1.9-7.8V-10.4H1.9V-7.8Z", CREAM, 1.1),
  shape("M-2.6-3.4V-7.8H2.6V-3.4Z", CREAM, 1.2),
  flat("M-1.2-4.2V-6.2Q0-7.4 1.2-6.2V-4.2Z", INK),
  shape("M-3 9.4V-3.4H3V9.4Z", BRICK),
  line("M0-0.8V2", CREAM, 1.2),
  shape("M-1.4 9.4V6.2Q0 4.6 1.4 6.2V9.4Z", CREAM, 1),
];

/* Pittsburgh: the Duquesne Incline, its car climbing Mount Washington from the river. */
const mountWashington = "M-13 9.4C-10 8-4 4 1-1C5-5 8-9.6 13-10.6V9.4Z";
const duquesneIncline: Part[] = [
  pad(13.4, 3.9, 9.8),
  ...outlined(mountWashington, HILL, [line("M2 6h.1M6 2h.1M10 -3h.1M9 6.6h.1M11.6 1.6h.1M5.6 7.6h.1", HILL_SHADE, 1.6)]),
  flat(oval(-6.4, 9.6, 6.6, 2.2), WATER),
  ...cased("M-9.4 8.6L9.2-9.6", CREAM_SHADE, 0.8, 0.8),
  shape("M-3.6 2.2V-2.2H-0.5V-5.6H2.6V-3.9Z", "#b3443a", 1.2),
  flat("M-3-0.8V-1.7H-1.4V-0.8ZM0.2-3.9V-4.9H1.9V-3.9Z", CREAM),
  shape("M8.4-9.6V-13.2H12.6V-11Z", CREAM, 1.2),
  shape("M7.8-13.2L10.5-15.6L13.2-13.2Z", "#b3443a", 1.1),
];

/* Washington: the Washington Monument in its ring of flags. */
const obelisk = "M-2.6 9.4L-1.7-12.2L0-16.6L1.7-12.2L2.6 9.4Z";
const flag = (x: number): Part[] => [line(`M${x} 9.2V1.6`, CREAM, 0.7), shape(`M${x} 1.6H${f(x + 2.6)}V3.4H${x}Z`, RED, 0.8), flat(`M${x} 1.6H${f(x + 1.1)}V2.4H${x}Z`, "#3d64b0")];
const washingtonMonument: Part[] = [
  pad(12.4, 3.9, 9.8),
  ...flag(-11), ...flag(-7.8), ...flag(5.4), ...flag(8.6),
  ...outlined(obelisk, CREAM, [flat("M0-16.6L1.7-12.2L2.6 9.4H0.3Z", CREAM_SHADE), line("M-2.3 0H2.3", CREAM_SHADE, 0.6)]),
];

/* Raleigh: the giant acorn of the City of Oaks, on its plinth. */
const acorn: Part[] = [
  pad(9.6, 3.6, 9.8),
  shape("M-4.6 9.4V5.6H4.6V9.4Z", STONE, 1.3),
  shape("M-5.4 5.6V4.2H5.4V5.6Z", STONE, 1.2),
  ...outlined("M-6.2-3.6C-6.2 0.8-3.2 3.6 0 4.2C3.2 3.6 6.2 0.8 6.2-3.6Z", COPPER, [line("M-4-1.6Q-3.2 1-1.4 2.4", "#e8b071", 0.9)]),
  ...cased("M0-7.8Q0.2-10.6 2.4-11.6", BROWN, 1, 1),
  ...outlined("M-7.2-3C-7.6-9.4 7.6-9.4 7.2-3Q0-1.4-7.2-3Z", BROWN, [line("M-5-6.4L-3.6-3.2M-2-7.4L-1-2.6M1-7.6L1.6-2.6M3.8-6.8L4-2.8", "#a87a52", 0.8)]),
];

/* Charleston: Rainbow Row, its pastel houses side by side. */
const windows = (x: number) => line(`M${f(x + 1.4)}-4.4V-3.2M${f(x + 4)}-4.4V-3.2M${f(x + 1.4)}-0.6V0.6M${f(x + 4)}-0.6V0.6M${f(x + 1.4)} 3.2V4.4`, CREAM, 1.1);
const rainbowRow: Part[] = [
  pad(13, 3.9, 9.8),
  shape("M-10.8 9.4V-7.6H-5.4V9.4Z", PINK, 1.3), line("M-10.8-5.8H-5.4", INK, 0.8),
  shape("M-5.4 9.4V-6.8L-2.7-10.2L0-6.8V9.4Z", YELLOW, 1.3),
  shape("M0 9.4V-7.2H1.2V-8.6H4.2V-7.2H5.4V9.4Z", MINT, 1.3),
  shape("M5.4 9.4V-6.2L8.1-9.4L10.8-6.2V9.4Z", SKY, 1.3),
  windows(-10.8), windows(-5.4), windows(0), windows(5.4),
  flat("M-6.9 9.4V6.4H-5.4V9.4ZM-1.5 9.4V6.4H0V9.4ZM3.9 9.4V6.4H5.4V9.4ZM9.3 9.4V6.4H10.8V9.4Z", INK),
];

/* Miami: a South Beach lifeguard tower in pastel, and a palm. */
const frond = (d: string) => shape(d, PALM, 0.9);
const lifeguardTower: Part[] = [
  pad(12.8, 3.9, 9.8),
  ...cased("M-4 9.2V2.6M4 9.2V2.6M-4 6.4L4 3.4", WOOD, 0.9, 0.9),
  ...cased("M6 2.2L11 9.2", CREAM, 1, 0.9),
  shape("M-6 2.8V1.4H6V2.8Z", CREAM, 1.1),
  ...outlined("M-4.4 1.4V-5H4.4V1.4Z", AQUA, [flat("M-4.4-3.4H4.4V-2.2H-4.4Z", PINK), flat("M-1.4 1.4V-1.2H1.4V1.4Z", INK)]),
  line("M0-9V-13.4", CREAM, 0.8),
  shape("M0-13.4L3.6-12.4L0-11.4Z", RED, 0.8),
  shape("M-6-5L0-9.2L6-5Z", "#f29a8e", 1.3),
  ...cased("M-9.4 9.2Q-10.6 1.6-8.4-6.6", WOOD, 1.2, 0.9),
  frond("M-8.4-6.6Q-11.6-9.4-13.4-6.2Q-11.2-7.4-8.4-6.6Z"), frond("M-8.4-6.6Q-11.6-5.6-12.2-2.6Q-10.4-5.4-8.4-6.6Z"),
  frond("M-8.4-6.6Q-10.2-10.8-8.2-12.4Q-8.8-9.6-8.4-6.6Z"), frond("M-8.4-6.6Q-5.6-9.8-3.6-7.6Q-6-7.8-8.4-6.6Z"),
  frond("M-8.4-6.6Q-5.4-6.4-4.8-3.6Q-6.4-5.8-8.4-6.6Z"),
];

/** By city id. `at` moves each clear of its name and its routes, worked out with every route claimed. */
export const HOME_LANDMARKS: Art = {
  vancouver: { sight: "Canada Place", parts: canadaPlace, at: [6, -6] },
  seattle: { sight: "Space Needle", parts: spaceNeedle, at: [0, 1] },
  portland: { sight: "Mount Hood", parts: mountHood },
  calgary: { sight: "Scotiabank Saddledome", parts: saddledome },
  sanfrancisco: { sight: "Golden Gate Bridge", parts: goldenGate, at: [-3.4, -0.8] },
  losangeles: { sight: "Hollywood Sign", parts: hollywoodSign, at: [0, -2.8] },
  lasvegas: { sight: "Welcome to Fabulous Las Vegas sign", parts: vegasSign, at: [1.4, -4.6, 0.96] },
  saltlake: { sight: "Salt Lake Temple", parts: saltLakeTemple, at: [0, 2.6] },
  helena: { sight: "Cathedral of St. Helena", parts: stHelena, at: [0.8, -3.8, 0.96] },
  phoenix: { sight: "Camelback Mountain and a saguaro", parts: camelbackMountain },
  santafe: { sight: "Adobe chapel", parts: adobeChapel, at: [1, -0.4] },
  denver: { sight: "Big Blue Bear (I See What You Mean)", parts: blueBear, at: [-1.6, 2.8] },
  elpaso: { sight: "Star on the Mountain", parts: starOnTheMountain, at: [0, -2.6] },
  winnipeg: { sight: "Esplanade Riel", parts: esplanadeRiel, at: [0, 5.2] },
  duluth: { sight: "Aerial Lift Bridge", parts: aerialLiftBridge, at: [-2.4, 2.8, 0.96] },
  omaha: { sight: "Desert Dome", parts: desertDome, at: [1, -0.6] },
  kansascity: { sight: "Shuttlecocks of the Nelson-Atkins Museum", parts: shuttlecock, at: [0, 3] },
  oklahoma: { sight: "Oil derrick of the State Capitol", parts: oilDerrick, at: [-4.6, -5.8, 0.88] },
  dallas: { sight: "Reunion Tower", parts: reunionTower, at: [5.4, -2.6] },
  houston: { sight: "Rocket of Space Center Houston", parts: spaceRocket, at: [0, -2.8] },
  sault: { sight: "Soo Locks", parts: sooLocks, at: [0.8, -0.8] },
  chicago: { sight: "Willis Tower", parts: willisTower },
  saintlouis: { sight: "Gateway Arch", parts: gatewayArch },
  littlerock: { sight: "La Petite Roche, the little rock", parts: petiteRoche, at: [2, 0, 0.84] },
  neworleans: { sight: "Paddle steamer on the Mississippi", parts: paddleSteamer, at: [3, 0, 0.88] },
  nashville: { sight: "The Parthenon", parts: parthenon },
  atlanta: { sight: "Georgia State Capitol", parts: goldDome, at: [0.4, 0] },
  toronto: { sight: "CN Tower", parts: cnTower, at: [-0.2, 0] },
  montreal: { sight: "Olympic Stadium", parts: olympicStadium, at: [-0.4, -1.8] },
  boston: { sight: "Old North Church", parts: oldNorthChurch, at: [5.8, 3.6, 0.92] },
  newyork: { sight: "Statue of Liberty", parts: statueOfLiberty, at: [0, 3.2] },
  pittsburgh: { sight: "Duquesne Incline", parts: duquesneIncline },
  washington: { sight: "Washington Monument", parts: washingtonMonument, at: [4, 3.6, 0.96] },
  raleigh: { sight: "The Acorn", parts: acorn },
  charleston: { sight: "Rainbow Row", parts: rainbowRow, at: [0.2, 0] },
  miami: { sight: "South Beach lifeguard tower", parts: lifeguardTower, at: [0, -3] },
};
