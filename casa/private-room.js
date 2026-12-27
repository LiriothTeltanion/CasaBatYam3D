// private-room.js · one room of the design is private. Its furniture, light and textures are not part of
// this edition. A solid block fills the space, with a closed door, closed shutters and a label in the plan.
import { batch } from './enlaces.js';

const ROOM = { x0: -7.24, x1: -3.29, z0: -5.13, z1: -1.42, top: 2.68 }, DOOR = { x: -3.875, w: .77, h: 2.12, z: -1.325 }, CAP = 1.5;

/** True inside the closed volume, with an optional margin in metres. */
export const insideSealed = (x, z, m = 0) => x > ROOM.x0 - .10 - m && x < ROOM.x1 + .10 + m && z > ROOM.z0 - .08 - m && z < ROOM.z1 + .10 + m;

/** Last step of every camera: a point inside the closed room moves out through the nearest wall. */
export function keepOut(p) {
  if (p.y > 2.9 || !insideSealed(p.x, p.z, .16)) return;
  const south = ROOM.z1 + .28 - p.z, north = p.z - (ROOM.z0 - .52), west = p.x - (ROOM.x0 - .42), east = ROOM.x1 + .28 - p.x, m = Math.min(south, north, west, east);
  if (m === south) p.z += south; else if (m === north) p.z -= north; else if (m === west) p.x -= west; else p.x += east;
}

function sign(E, w, h, lines, { ink = '#f7ead0', ground = '#173f45', size = 60, lock = true } = {}) {
  const { T } = E, c = document.createElement('canvas'), W = 512, H = Math.round(W * h / w); c.width = W; c.height = H; const g = c.getContext('2d');
  if (ground) { g.fillStyle = ground; g.fillRect(0, 0, W, H); g.strokeStyle = '#d6a256'; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24); }
  g.fillStyle = g.strokeStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let y = H / 2 - (lines.length - 1) * size * .58 + (lock ? size * .62 : 0);
  if (lock) { const s = size * .5, t = y - size * 1.35; g.lineWidth = s * .28; g.beginPath(); g.arc(W / 2, t, s * .55, Math.PI, 0); g.stroke(); g.fillRect(W / 2 - s * .9, t, s * 1.8, s * 1.3); }
  g.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`; for (const l of lines) { g.fillText(l, W / 2, y); y += size * 1.16; }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: !ground }));
  m.onBeforeRender = () => m.material.color.setScalar(.34 + .5 * Math.min(1, E.estado.dia)); E.scene.add(m); return m;
}

export function sealPrivateRoom(E) {
  const b = batch(E), { box, teak, gold, bronze, sand } = b, { x0, x1, z0, z1, top } = ROOM, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, plaster = [226, 217, 199];
  // the solid block and, for the open plan, its cap just under the cutting height
  box('stucco', plaster, cx, top / 2 + .02, cz, x1 - x0, top - .04, z1 - z0);
  box('stucco', [214, 205, 186], cx, CAP, cz, x1 - x0 + .16, .04, z1 - z0 + .16);
  // closed walnut door towards the living room
  const { x, w, h, z } = DOOR;
  box('walnut', teak, x, h / 2, z, w, h, .046);
  for (let i = 0; i < 9; i++) box('oak', teak.map((v) => v * (.93 + .06 * Math.sin(i * 5))), x + (i - 4) * (w - .06) / 9, h / 2, z + .026, (w - .06) / 9 - .008, h - .10, .014);
  for (const s of [-1, 1]) box('walnut', teak, x + s * (w / 2 + .025), h / 2, z + .03, .06, h + .05, .10);
  box('walnut', teak, x, h + .03, z + .03, w + .11, .06, .10);
  box('metal', bronze, x + .29, 1.03, z + .044, .05, .20, .012); box('metal', gold, x + .25, 1.05, z + .075, .13, .02, .02);
  box('metal', bronze, x + .29, .90, z + .044, .034, .06, .012);
  // closed shutters behind the window of the jasmine court
  box('walnut', teak, -4.148, 1.65, -5.15, 1.46, 1.74, .03);
  for (let i = 0; i < 24; i++) box('teak', teak.map((v) => v * (.9 + .07 * Math.sin(i * 7))), -4.148, .82 + i * .071, -5.175, 1.42, .062, .022);
  b.finish('Private room · closed volume', false, 'salon');
  const front = sign(E, .34, .17, ['Private room'], { size: 62, lock: false }); front.position.set(x, 1.44, z + .047);
  const bath = sign(E, .34, .17, ['Private room'], { size: 62, lock: false }); bath.rotation.y = Math.PI; bath.position.set(-6.37, 1.44, -5.305);
  const plan = sign(E, 2.6, 1.5, ['Private room'], { size: 66 }); plan.rotation.x = -Math.PI / 2; plan.position.set(cx, CAP + .03, cz);
}
