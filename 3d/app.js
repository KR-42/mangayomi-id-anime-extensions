import * as THREE from "three";
import { RoomEnvironment } from "three/addons/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const DATA = window.EXT_DATA;
const gsap = window.gsap;
const SOURCES = DATA.sources;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const touch = matchMedia("(hover: none)").matches;
const T = (s) => (reduced ? 0.001 : s);
const small = () => innerWidth < 860 || innerHeight < 500;
const coarse = matchMedia("(pointer: coarse)").matches;
const $ = (id) => document.getElementById(id);
const ACCENT = new THREE.Color("#8b6cf6");

/* ---------- renderer ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $("scene"), antialias: true, powerPreference: "high-performance" });
} catch (e) {
  $("nogl").hidden = false;
  $("loader").classList.add("done");
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !small();
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
const NIGHT_BG = new THREE.Color("#0f0d15");
scene.background = NIGHT_BG.clone();
scene.fog = new THREE.Fog("#0f0d15", 9, 20);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.18;

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.02, 40);
let composer = null, aoPass = null, bloomPass = null;
const view = { p: new THREE.Vector3(0, 2.6, 9.5), t: new THREE.Vector3(0, 1.4, -2.5) };
let currentView = "room";

/* ---------- helpers ---------- */
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function tex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }); }
function box(w, h, d, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = b.receiveShadow = true; return b; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function lum(hex) { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }
function mix(a, b, k) { return "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); }
function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/), lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif';
const MONO = '"JetBrains Mono", Consolas, monospace';
const HAND = 'Caveat, "Segoe Print", cursive';

/* ---------- loading ---------- */
const fill = $("loader-fill");
let loaded = 0;
const toLoad = SOURCES.length + 2;
function tick() { loaded++; fill.style.transform = `scaleX(${Math.min(1, loaded / toLoad)})`; }

const icons = await Promise.all(SOURCES.map((s) => new Promise((res) => {
  const img = new Image();
  img.onload = () => { tick(); res(img); };
  img.onerror = () => { tick(); res(null); };
  img.src = s.icon;
})));
await Promise.race([
  Promise.all([
    document.fonts.load(`600 40px ${FONT}`), document.fonts.load(`700 40px ${HAND}`),
    document.fonts.load(`600 20px ${MONO}`), document.fonts.load(`400 20px ${MONO}`),
  ]),
  new Promise((r) => setTimeout(r, 2500)),
]);
const [LOGO, MARK] = await Promise.all(["../brand/logo.png", "../brand/mark-96.png"].map((src) => new Promise((res) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = src; })));
tick();
tick();

/* a small "18+" tag in the icon's corner: the adult sources keep their own
   icon (the same one the repo ships) and are marked instead of hidden */
function adultTag(x, ix, iy, size) {
  const w = size * 0.46, h = size * 0.24, tx = ix + size - w - size * 0.04, ty = iy + size - h - size * 0.04;
  x.save(); x.fillStyle = "#e5485f"; rr(x, tx, ty, w, h, h * 0.35); x.fill();
  x.fillStyle = "#fff"; x.font = `700 ${h * 0.62}px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText("18+", tx + w / 2, ty + h / 2 + 1); x.restore();
}
const iconTex = icons.map((img, i) => {
  const [c, x] = canvas(128, 128);
  rr(x, 0, 0, 128, 128, 30); x.clip();
  if (img) { x.drawImage(img, 0, 0, 128, 128); if (SOURCES[i].nsfw) adultTag(x, 0, 0, 128); }
  else { x.fillStyle = "#3a2030"; x.fillRect(0, 0, 128, 128); x.fillStyle = "#ff6b81"; x.font = `700 48px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("18+", 64, 68); }
  return tex(c);
});

/* ---------- lights ---------- */
RectAreaLightUniformsLib.init();
renderer.localClippingEnabled = true;
const hemi = new THREE.HemisphereLight("#9a8fd6", "#1b1222", 0);
scene.add(hemi);
const led = new THREE.PointLight("#8b6cf6", 0, 7, 1.6);
led.position.set(-0.4, 3.1, -2.25);
scene.add(led);
const ledWarm = new THREE.PointLight("#ff9f6b", 0, 5, 2);
ledWarm.position.set(-2.2, 1.9, -1.2);
scene.add(ledWarm);
const moon = new THREE.DirectionalLight("#a9b8ff", 0);
moon.position.set(2.6, 3.0, -0.2);
moon.target.position.set(0, 0, -1);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -4, right: 4, top: 3.3, bottom: -1, near: 0.5, far: 10 });
moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02; moon.shadow.radius = 4;
scene.add(moon, moon.target);
const winLight = new THREE.RectAreaLight("#8ea2ff", 0, 1.3, 0.9);
winLight.position.set(1.85, 2.0, -2.5); winLight.lookAt(1.85, 1.2, 1);
scene.add(winLight);
const front = new THREE.PointLight("#ffd9b0", 0, 9, 1.6);
front.position.set(0.2, 2.4, 1.6);
scene.add(front);
const LIGHTS = {
  night: { hemi: 0.55, led: 3.4, ledWarm: 2.2, moon: 0.4, front: 2.4, lamp: 2.8, bulb: 1.2, env: 0.16, win: 3, beam: 0.32, art: 1, day: 0 },
  day: { hemi: 1.15, led: 0.6, ledWarm: 0.15, moon: 2.4, front: 3, lamp: 0, bulb: 0, env: 0.45, win: 14, beam: 0, art: 1.6, day: 1 },
};
const THEME = {
  night: { wall: "#231f2e", trim: "#2f2a3b", ceil: "#14121b", bg: "#0f0d15", txt: "#eeeaf6" },
  day: { wall: "#ddd5e6", trim: "#f2edf5", ceil: "#ece7f0", bg: "#e7e1ee", txt: "#2b2140" },
};
let mode = "night";

/* ---------- room shell ---------- */
const room = new THREE.Group();
scene.add(room);
let wallM, trimM, ceilM, floorM;
function heightToNormal(src, strength, repeat) {
  const w = src.width, h = src.height, sd = src.getContext("2d").getImageData(0, 0, w, h).data;
  const [c, x] = canvas(w, h), out = x.createImageData(w, h), o = out.data;
  const H = (i, j) => sd[((((j + h) % h) * w) + ((i + w) % w)) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (H(i - 1, j) - H(i + 1, j)) * strength, dy = (H(i, j + 1) - H(i, j - 1)) * strength, l = Math.hypot(dx, dy, 1), k = (j * w + i) * 4;
    o[k] = (dx / l * 0.5 + 0.5) * 255; o[k + 1] = (dy / l * 0.5 + 0.5) * 255; o[k + 2] = (1 / l * 0.5 + 0.5) * 255; o[k + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}
function linear(c, repeat) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; if (repeat) t.repeat.set(repeat[0], repeat[1]); return t; }
const blobTex = (() => { const [c, x] = canvas(128, 128); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); })();
function contact(w, d, x, y, z, op = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: op }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = -1; m.userData.back = true; room.add(m); return m;
}
{
  /* wood floor: colour, grooves as a normal map, varied roughness */
  const S = 1024, rows = 8, ph = S / rows;
  const [c, x] = canvas(S, S), [hc, hx] = canvas(S, S), [rc, rx] = canvas(S, S);
  hx.fillStyle = "#9a9a9a"; hx.fillRect(0, 0, S, S); rx.fillStyle = "#8c8c8c"; rx.fillRect(0, 0, S, S);
  const draw = (ctx, a, y, len, style) => { ctx.fillStyle = style; const s = ((a % S) + S) % S; ctx.fillRect(s, y, len, ph); if (s + len > S) ctx.fillRect(s - S, y, len, ph); };
  for (let r = 0; r < rows; r++) {
    const y = r * ph; let a = (r * 397) % S, used = 0;
    while (used < S) {
      const len = Math.min(S - used, 300 + ((r * 7 + used) % 4) * 90), sh = 0.82 + ((r * 13 + used) % 9) / 30;
      draw(x, a, y, len, `rgb(${Math.round(74 * sh)},${Math.round(54 * sh)},${Math.round(43 * sh)})`);
      draw(rx, a, y, len, `rgb(${110 + ((r * 31 + used) % 60)},${110 + ((r * 31 + used) % 60)},${110 + ((r * 31 + used) % 60)})`);
      for (let k = 0; k < 22; k++) {
        x.strokeStyle = `rgba(28,16,10,${0.05 + Math.random() * 0.09})`; x.lineWidth = 1 + Math.random() * 1.6;
        const yy = y + 4 + Math.random() * (ph - 8), s = ((a % S) + S) % S;
        x.beginPath(); x.moveTo(s, yy); x.bezierCurveTo(s + len * 0.3, yy + (Math.random() - 0.5) * 6, s + len * 0.7, yy + (Math.random() - 0.5) * 6, s + len, yy); x.stroke();
      }
      const s = ((a % S) + S) % S;
      hx.fillStyle = "#202020"; hx.fillRect(s, y, 3, ph); x.fillStyle = "rgba(12,7,5,0.8)"; x.fillRect(s, y, 2, ph);
      a += len; used += len;
    }
    hx.fillStyle = "#202020"; hx.fillRect(0, y, S, 3); x.fillStyle = "rgba(12,7,5,0.8)"; x.fillRect(0, y, S, 2);
  }
  const rep = [2.6, 2.4];
  floorM = new THREE.MeshStandardMaterial({ map: tex(c, rep), normalMap: heightToNormal(hc, 4, rep), normalScale: new THREE.Vector2(0.8, 0.8), roughnessMap: linear(rc, rep), roughness: 0.9, metalness: 0 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 6.6), floorM);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.68); floor.receiveShadow = true; floor.userData.back = true; room.add(floor);

  /* plaster walls with real thickness, a ceiling and mouldings */
  const [pc, px] = canvas(512, 512);
  px.fillStyle = "#808080"; px.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { px.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.12})`; const r = 1 + Math.random() * 3; px.fillRect(Math.random() * 512, Math.random() * 512, r, r); }
  const plaster = heightToNormal(pc, 2.2, [3, 1.4]);
  wallM = new THREE.MeshStandardMaterial({ color: THEME.night.wall, roughness: 0.93, normalMap: plaster, normalScale: new THREE.Vector2(0.5, 0.5) });
  trimM = new THREE.MeshStandardMaterial({ color: THEME.night.trim, roughness: 0.55 });
  ceilM = new THREE.MeshStandardMaterial({ color: THEME.night.ceil, roughness: 0.95 });
  const shell = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; b.userData.back = true; room.add(b); return b; };
  shell(7.44, 3.4, 0.12, wallM, 0, 1.7, -2.68);
  shell(0.12, 3.4, 6.6, wallM, -3.72, 1.7, 0.68);
  shell(0.12, 3.4, 6.6, wallM, 3.72, 1.7, 0.68);
  shell(7.44, 0.1, 6.6, ceilM, 0, 3.35, 0.68);
  const trim = (w, h, d, x, y, z) => { const b = box(w, h, d, trimM); b.position.set(x, y, z); b.userData.back = true; room.add(b); return b; };
  trim(7.32, 0.12, 0.025, 0, 0.06, -2.608); trim(0.025, 0.12, 6.6, -3.648, 0.06, 0.68); trim(0.025, 0.12, 6.6, 3.648, 0.06, 0.68);
  trim(7.32, 0.035, 0.022, 0, 0.94, -2.609); trim(0.022, 0.035, 6.6, -3.649, 0.94, 0.68); trim(0.022, 0.035, 6.6, 3.649, 0.94, 0.68);
  trim(7.32, 0.08, 0.08, 0, 3.26, -2.58); trim(7.32, 0.03, 0.13, 0, 3.285, -2.555);
  trim(0.08, 0.08, 6.6, -3.62, 3.26, 0.68); trim(0.08, 0.08, 6.6, 3.62, 3.26, 0.68);
  const panel = (x0, x1, y0, y1, z, side) => {
    const t = 0.014, dep = 0.01, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    [[w, t, cx, y1], [w, t, cx, y0], [t, h, x0, cy], [t, h, x1, cy]].forEach(([a, b, px2, py]) => {
      const m = box(side ? dep : a, b, side ? a : dep, trimM);
      if (side) m.position.set(side * 3.655, py, px2); else m.position.set(px2, py, z);
      m.userData.back = true; room.add(m);
    });
  };
  [[-1.52, -0.8], [-0.72, 0.0], [0.08, 0.76]].forEach(([a, b]) => panel(a, b, 0.22, 0.8, -2.612, 0));
  for (let zz = -2.3; zz < 3.4; zz += 0.95) { panel(zz, zz + 0.8, 0.22, 0.8, 0, -1); panel(zz, zz + 0.8, 0.22, 0.8, 0, 1); }

  /* rug with thickness and a soft pile */
  const [rc2, rx2] = canvas(512, 512);
  rx2.fillStyle = "#2b2540"; rx2.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) { rx2.fillStyle = `rgba(${Math.random() < 0.5 ? "20,16,32" : "70,60,104"},${Math.random() * 0.35})`; rx2.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5); }
  rx2.strokeStyle = "rgba(184,164,255,0.32)"; rx2.lineWidth = 5;
  [232, 214].forEach((r) => { rx2.beginPath(); rx2.arc(256, 256, r, 0, 7); rx2.stroke(); });
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.014, 96), [new THREE.MeshStandardMaterial({ color: "#241f36", roughness: 1 }), new THREE.MeshStandardMaterial({ map: tex(rc2), roughness: 1 }), new THREE.MeshStandardMaterial({ color: "#241f36" })]);
  rug.position.set(-0.4, 0.007, 0.1); rug.receiveShadow = true; rug.userData.back = true; room.add(rug);

  const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.34, 48, 24), new THREE.MeshPhysicalMaterial({ color: "#5b4a8c", roughness: 0.85, sheen: 1, sheenColor: "#b8a4ff", sheenRoughness: 0.5 }));
  cushion.scale.set(1, 0.32, 1); cushion.position.set(-0.9, 0.12, 0.4); cushion.castShadow = cushion.receiveShadow = true; cushion.userData.back = true; room.add(cushion);
  const cushion2 = cushion.clone(); cushion2.material = new THREE.MeshPhysicalMaterial({ color: "#c9b8ff", roughness: 0.85, sheen: 1, sheenColor: "#ffffff", sheenRoughness: 0.5 }); cushion2.scale.set(0.7, 0.26, 0.7); cushion2.position.set(-0.45, 0.1, 0.75); room.add(cushion2);

  /* floor plant in the corner */
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 40), new THREE.MeshPhysicalMaterial({ color: "#e9e3d9", roughness: 0.45, clearcoat: 0.4 }));
  pot.position.set(-3.25, 0.18, -1.55); pot.castShadow = pot.receiveShadow = true; pot.userData.back = true; room.add(pot);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.155, 32), new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 1 }));
  soil.rotation.x = -Math.PI / 2; soil.position.set(-3.25, 0.335, -1.55); soil.userData.back = true; room.add(soil);
  /* each leaf is a blade whose base sits in the soil: the geometry is moved up
     so the pivot is its base, then the blade leans out from the pot centre */
  const leafM = new THREE.MeshStandardMaterial({ color: "#3f7a4d", roughness: 0.6, side: THREE.DoubleSide });
  const leafDark = new THREE.MeshStandardMaterial({ color: "#2f6640", roughness: 0.65, side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) {
    const len = 0.42 + (i % 4) * 0.09, a = (i / 16) * Math.PI * 2 + (i % 2) * 0.2;
    const geo = new THREE.SphereGeometry(0.1, 14, 10); geo.scale(0.12, len / 0.2, 0.5); geo.translate(0, len / 2, 0);
    const leaf = new THREE.Mesh(geo, i % 3 ? leafM : leafDark);
    const stem = new THREE.Group();
    stem.position.set(-3.25 + Math.cos(a) * 0.04, 0.33, -1.55 + Math.sin(a) * 0.04);
    stem.rotation.y = -a;
    leaf.rotation.z = -(0.22 + (i % 3) * 0.16);
    leaf.castShadow = true; leaf.userData.back = true; stem.add(leaf); room.add(stem);
  }
  contact(1.7, 0.7, -2.35, 0.002, -2.38, 0.9);
  contact(1.1, 1.1, -0.9, 0.016, 0.4, 0.8); contact(0.8, 0.8, -0.45, 0.016, 0.75, 0.7);
  contact(0.6, 0.6, -3.25, 0.002, -1.55, 0.9);
  [[0.85, -2.52], [2.95, -2.52], [0.85, -1.96], [2.95, -1.96]].forEach(([a, b]) => contact(0.22, 0.22, a, 0.002, b, 0.8));
}

/* LED cove under the crown moulding, with a soft wash on the wall */
const ledStrip = box(7.3, 0.012, 0.012, new THREE.MeshBasicMaterial({ color: "#c7b6ff", toneMapped: false }));
ledStrip.position.set(0, 3.205, -2.56); ledStrip.castShadow = false; room.add(ledStrip);
const washMat = (() => {
  const [c, x] = canvas(16, 256);
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(139,108,246,0.6)"); g.addColorStop(0.35, "rgba(139,108,246,0.18)"); g.addColorStop(1, "rgba(139,108,246,0)");
  x.fillStyle = g; x.fillRect(0, 0, 16, 256);
  return new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
})();
const wash = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 1.3), washMat);
wash.position.set(0, 2.57, -2.6); room.add(wash);

/* ---------- window: sky, moon, sun, skyline, curtains ---------- */
const windowG = new THREE.Group();
windowG.position.set(1.85, 2.0, -2.6);
room.add(windowG);
const WIN = { w: 1.3, h: 0.9 };
const winClip = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), -(1.85 - WIN.w / 2)), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1.85 + WIN.w / 2),
  new THREE.Plane(new THREE.Vector3(0, 1, 0), -(2.0 - WIN.h / 2)), new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.0 + WIN.h / 2),
];
function gradTex(stops) { const [c, x] = canvas(8, 256); const g = x.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 8, 256); return tex(c); }
const skyNight = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.08, WIN.h + 0.08), new THREE.MeshBasicMaterial({ map: gradTex([[0, "#0b1030"], [0.7, "#24194a"], [1, "#3a2459"]]), toneMapped: false }));
const skyDay = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.08, WIN.h + 0.08), new THREE.MeshBasicMaterial({ map: gradTex([[0, "#7fb1ff"], [0.65, "#bcd6ff"], [1, "#ffd7bd"]]), transparent: true, opacity: 0, toneMapped: false }));
/* the sky layers are a little larger than the opening, so their edges end inside the frame */
skyDay.position.z = 0.001;
const starsM = (() => { const [c, x] = canvas(512, 360); for (let i = 0; i < 120; i++) { const r = Math.random() < 0.1 ? 1.6 : 0.9; x.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.65})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 240, r, 0, 7); x.fill(); } return new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, toneMapped: false, depthWrite: false }); })();
const stars = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.08, WIN.h + 0.08), starsM); stars.position.z = 0.002;
windowG.add(skyNight, skyDay, stars);
function bodyTex(sun) {
  const [c, x] = canvas(256, 256);
  if (sun) { const g = x.createRadialGradient(118, 112, 10, 128, 128, 128); g.addColorStop(0, "#fff8e0"); g.addColorStop(0.7, "#ffd27a"); g.addColorStop(1, "#ffb35c"); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); }
  else {
    const g = x.createRadialGradient(100, 100, 10, 128, 128, 128); g.addColorStop(0, "#fffaf0"); g.addColorStop(1, "#d9d0bd"); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
    [[90, 80, 22], [160, 110, 16], [120, 170, 26], [180, 175, 12], [70, 150, 10]].forEach(([a, b, r]) => { x.fillStyle = "rgba(150,140,120,0.35)"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
    const sh = x.createLinearGradient(256, 0, 60, 0); sh.addColorStop(0, "rgba(20,18,40,0.85)"); sh.addColorStop(0.45, "rgba(20,18,40,0.4)"); sh.addColorStop(1, "rgba(20,18,40,0)");
    x.globalCompositeOperation = "source-atop"; x.fillStyle = sh; x.fillRect(0, 0, 256, 256);
  }
  return tex(c);
}
function haloTex(rgb) { const [c, x] = canvas(256, 256); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, `rgba(${rgb},0.55)`); g.addColorStop(0.35, `rgba(${rgb},0.18)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return tex(c); }
function celestial(sun) {
  const g = new THREE.Group();
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(sun ? 0.62 : 0.46, sun ? 0.62 : 0.46), new THREE.MeshBasicMaterial({ map: haloTex(sun ? "255,206,120" : "200,210,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: winClip, toneMapped: false }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(sun ? 0.085 : 0.072, 64), new THREE.MeshBasicMaterial({ map: bodyTex(sun), transparent: true, clippingPlanes: winClip, toneMapped: false }));
  disc.position.z = 0.001; disc.userData.sky = sun ? "sun" : "moon"; halo.userData.sky = disc.userData.sky;
  g.add(halo, disc); g.userData = { halo, disc };
  windowG.add(g); return g;
}
const moonG = celestial(false), sunG = celestial(true);
const SKYPOS = { moon: new THREE.Vector3(0.36, 0.2, 0.003), sun: new THREE.Vector3(-0.3, 0.16, 0.003), moonSet: new THREE.Vector3(0.66, -0.66, 0.003), sunSet: new THREE.Vector3(-0.66, -0.66, 0.003) };
moonG.position.copy(SKYPOS.moon); sunG.position.copy(SKYPOS.sunSet);
function skylineTex(day) {
  const [c, x] = canvas(512, 360);
  /* a far row (lighter, no lights) behind the near buildings */
  x.fillStyle = day ? "#a3b0cf" : "#17162e";
  [[30, 282, 46, 78], [150, 272, 38, 88], [262, 278, 44, 82], [400, 286, 50, 74], [478, 276, 34, 84]].forEach(([a, b, w, h]) => x.fillRect(a, b, w, h));
  const near = [[0, 300, 64, 60], [60, 270, 50, 90], [106, 290, 78, 70], [180, 250, 40, 110], [216, 284, 88, 76], [300, 264, 60, 96], [356, 294, 86, 66], [440, 260, 72, 100]];
  x.fillStyle = day ? "#8292b8" : "#0a0a1a";
  near.forEach(([a, b, w, h]) => x.fillRect(a, b, w, h));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  near.forEach(([a, b, w, h]) => {
    const cols = Math.floor((w - 8) / 10), rows = Math.floor((h - 10) / 12), x0 = a + (w - (cols * 10 - 6)) / 2;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const lit = rnd() < 0.3;
      if (day) { x.fillStyle = "rgba(220,232,255,0.35)"; }
      else if (lit) { x.fillStyle = rnd() < 0.75 ? "rgba(255,214,150,0.92)" : "rgba(200,220,255,0.8)"; }
      else continue;
      x.fillRect(Math.round(x0 + k * 10), b + 8 + r * 12, 4, 5);
    }
  });
  if (day) { x.fillStyle = "rgba(255,255,255,0.85)"; [[110, 70, 34], [145, 62, 44], [182, 74, 30], [380, 120, 26], [410, 112, 34]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }); }
  return tex(c);
}
const skylineN = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.08, WIN.h + 0.08), new THREE.MeshBasicMaterial({ map: skylineTex(false), transparent: true, toneMapped: false, depthWrite: false }));
const skylineD = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w + 0.08, WIN.h + 0.08), new THREE.MeshBasicMaterial({ map: skylineTex(true), transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
skylineN.position.z = 0.006; skylineD.position.z = 0.007;
windowG.add(skylineN, skylineD);
{
  const fm = new THREE.MeshStandardMaterial({ color: "#dcd6cc", roughness: 0.7 });
  /* the thin inner faces of the frame showed jagged curtain shadows, so the
     frame casts but does not receive them */
  const wb = (w, h, d, x, y, z) => { const b = box(w, h, d, fm); b.position.set(x, y, z); b.receiveShadow = false; b.userData.back = true; windowG.add(b); };
  wb(1.42, 0.06, 0.08, 0, 0.48, 0.03); wb(1.42, 0.06, 0.08, 0, -0.48, 0.03); wb(0.06, 1.02, 0.08, -0.68, 0, 0.03); wb(0.06, 1.02, 0.08, 0.68, 0, 0.03);
  wb(0.03, 0.9, 0.04, 0, 0, 0.02); wb(1.3, 0.03, 0.04, 0, 0.05, 0.02);
  wb(1.5, 0.04, 0.18, 0, -0.53, 0.09);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.0, 16), new THREE.MeshStandardMaterial({ color: "#2b2833", metalness: 0.8, roughness: 0.3 }));
  rod.rotation.z = Math.PI / 2; rod.position.set(0, 0.62, 0.27); rod.userData.back = true; windowG.add(rod);
  /* opaque fabric: transmission let the frame show through the curtain edge */
  const curtainM = new THREE.MeshPhysicalMaterial({ color: "#cfc4e3", roughness: 0.95, sheen: 1, sheenColor: "#ffffff", side: THREE.DoubleSide });
  [-1, 1].forEach((sd) => {
    const g = new THREE.PlaneGeometry(0.4, 1.55, 40, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const xx = p.getX(i); p.setZ(i, Math.sin(xx * 46) * 0.022); }
    g.computeVertexNormals();
    const cur = new THREE.Mesh(g, curtainM); cur.position.set(sd * 0.86, -0.15, 0.25); cur.castShadow = true; cur.receiveShadow = true; cur.userData.back = true; windowG.add(cur);
  });
}

/* ---------- title on liquid glass above the board ---------- */
const titleG = new THREE.Group();
titleG.position.set(-0.25, 2.72, -2.555);
room.add(titleG);
let titleArtM, titleShine, titleGlass, titleTextM;
{
  const [c, x] = canvas(1024, 400);
  x.fillStyle = "#000"; x.fillRect(0, 0, 1024, 400);
  [[200, 220, 170, "139,108,246"], [520, 150, 150, "255,126,182"], [800, 250, 180, "90,169,255"], [640, 330, 120, "184,164,255"]].forEach(([a, b, r, col]) => {
    const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${col},0.95)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 1024, 400);
  });
  titleArtM = new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  titleArtM.color = new THREE.Color("#ffffff"); titleArtM.emissiveIntensity = 0;
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.6), titleArtM);
  art.position.z = -0.04; titleG.add(art);
  titleGlass = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.5, 0.05, 8, 0.024), new THREE.MeshPhysicalMaterial({
    color: "#f3efff", roughness: 0.22, metalness: 0, ior: 1.4,
    ...(small() ? { transparent: true, opacity: 0.3 } : { transmission: 0.92, thickness: 0.25 }),
    iridescence: 0.35, iridescenceIOR: 1.3, clearcoat: 0.5, clearcoatRoughness: 0.35, specularIntensity: 0.35,
    attenuationColor: "#efe9ff", attenuationDistance: 2, envMapIntensity: 1.4,
  }));
  titleGlass.castShadow = false; titleGlass.userData.title = true; titleG.add(titleGlass);
  const [tc, tx] = canvas(2048, 632);
  tx.fillStyle = "rgba(255,255,255,0.14)"; rr(tx, 70, 64, 440, 64, 32); tx.fill();
  if (MARK) { tx.save(); rr(tx, 84, 74, 44, 44, 12); tx.clip(); tx.drawImage(MARK, 84, 74, 44, 44); tx.restore(); }
  tx.fillStyle = "#f4f1fb"; tx.font = `600 34px ${FONT}`; tx.textBaseline = "middle"; tx.fillText("ID Anime Extensions", 146, 97);
  tx.textBaseline = "alphabetic";
  tx.shadowColor = "rgba(10,6,24,0.45)"; tx.shadowBlur = 18; tx.shadowOffsetY = 4;
  tx.fillStyle = "#e2d8ff"; tx.font = `700 360px ${FONT}`; tx.fillText(String(SOURCES.length), 56, 520);
  const nw = tx.measureText(String(SOURCES.length)).width;
  tx.fillStyle = "#ffffff"; tx.font = `700 128px ${FONT}`;
  tx.fillText("situs anime sub Indo,", 56 + nw + 48, 330); tx.fillText("satu repo", 56 + nw + 48, 480);
  tx.shadowBlur = 0; tx.shadowOffsetY = 0;
  tx.fillStyle = "rgba(244,241,251,0.78)"; tx.font = `500 34px ${MONO}`; tx.fillText("Mangayomi + AnymeX, sampai 1080p", 56 + nw + 52, 566);
  titleTextM = new THREE.MeshBasicMaterial({ map: tex(tc), transparent: true, depthWrite: false, toneMapped: false, color: "#eeeaf6" });
  const text = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.5), titleTextM);
  text.position.z = 0.027; text.userData.title = true; titleG.add(text);
  const [sc, sx] = canvas(512, 64);
  const sg = sx.createLinearGradient(0, 0, 512, 0); sg.addColorStop(0.35, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,0.55)"); sg.addColorStop(0.65, "rgba(255,255,255,0)");
  sx.fillStyle = sg; sx.fillRect(0, 0, 512, 64);
  const st = tex(sc); st.wrapS = THREE.ClampToEdgeWrapping; st.offset.x = 1;
  titleShine = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.48), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, toneMapped: false }));
  titleShine.position.z = 0.028; titleShine.rotation.z = 0; titleG.add(titleShine);
  titleG.userData.text = text;
}
function shineTitle() { const t = titleShine.material.map; gsap.fromTo(t.offset, { x: 1 }, { x: -1, duration: T(1.1), ease: "power2.inOut" }); }

/* poster above the shelf */
{
  const [c, x] = canvas(600, 760);
  x.fillStyle = "#e5dccb"; x.fillRect(0, 0, 600, 760);
  if (LOGO) x.drawImage(LOGO, 60, 50, 480, 480);
  x.fillStyle = "#1c1c1c"; x.textAlign = "center"; x.font = `700 46px ${FONT}`; x.fillText("ID Anime Extensions", 300, 620);
  x.fillStyle = "#6b3fa0"; x.font = `500 24px ${MONO}`; x.fillText(`${SOURCES.length} sumber sub Indo`, 300, 668);
  x.textAlign = "left";
  const posterG = new THREE.Group(); posterG.position.set(-2.35, 2.62, -2.6); room.add(posterG);
  const frame = box(0.47, 0.59, 0.02, new THREE.MeshPhysicalMaterial({ color: "#1f1b24", roughness: 0.45, clearcoat: 0.4 }));
  frame.position.z = 0.01; frame.userData.back = true; posterG.add(frame);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.545), mat("#ffffff", { map: tex(c), roughness: 0.85 }));
  poster.position.z = 0.021; poster.userData.back = true; posterG.add(poster);
}

/* ---------- shelf and books ---------- */
const shelfWood = new THREE.MeshPhysicalMaterial({ color: "#ddd6ca", roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
const shelf = new THREE.Group();
shelf.position.set(-2.35, 0, -2.44);
room.add(shelf);
const SH = { w: 1.4, h: 2.12, d: 0.34, rows: [0.74, 1.24], deco: 1.74 };
{
  const wood = shelfWood;
  const sideL = box(0.03, SH.h, SH.d, wood); sideL.position.set(-SH.w / 2, SH.h / 2, 0); shelf.add(sideL);
  const sideR = sideL.clone(); sideR.position.x = SH.w / 2; shelf.add(sideR);
  [SH.h - 0.015, SH.deco - 0.0125, SH.rows[1] - 0.0125, SH.rows[0] - 0.0125].forEach((y) => { const b = box(SH.w, 0.025, SH.d, wood); b.position.set(0, y, 0); shelf.add(b); });
  const backP = box(SH.w, SH.h, 0.01, mat("#2a2434")); backP.position.set(0, SH.h / 2, -SH.d / 2); shelf.add(backP);
  const cab = box(SH.w - 0.03, SH.rows[0] - 0.04, 0.02, mat("#cfc7ba", { roughness: 0.6 })); cab.position.set(0, (SH.rows[0] - 0.02) / 2, SH.d / 2 - 0.01); shelf.add(cab);
  const seam = box(0.004, SH.rows[0] - 0.08, 0.022, mat("#a69e91")); seam.position.set(0, (SH.rows[0] - 0.02) / 2, SH.d / 2 - 0.005); shelf.add(seam);
  [-0.07, 0.07].forEach((x) => { const h = box(0.012, 0.12, 0.02, mat("#2b2833", { metalness: 0.6, roughness: 0.3 })); h.position.set(x, 0.42, SH.d / 2 + 0.008); shelf.add(h); });
}
/* deco: plant, clock, cassette stack */
let clockTex, drawClock;
{
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.13, 32), mat("#efe9df", { roughness: 0.5 }));
  pot.position.set(-0.45, SH.deco + 0.065, 0); pot.castShadow = true; shelf.add(pot);
  const leafM = mat("#4f8a5b", { roughness: 0.7 });
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), leafM);
    leaf.scale.set(0.45, 1.6, 0.18);
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(-0.45 + Math.cos(a) * 0.04, SH.deco + 0.21 + (i % 3) * 0.025, Math.sin(a) * 0.04);
    leaf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    leaf.castShadow = true; shelf.add(leaf);
  }
  const [c, x] = canvas(256, 128); clockTex = tex(c);
  drawClock = () => {
    const d = new Date();
    x.fillStyle = "#16131f"; x.fillRect(0, 0, 256, 128);
    x.fillStyle = "#b8a4ff"; x.font = `600 64px ${MONO}`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), 128, 68);
    clockTex.needsUpdate = true;
  };
  drawClock(); setInterval(drawClock, 20000);
  const clock = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.08, 3, 0.015), [mat("#2a2534"), mat("#2a2534"), mat("#2a2534"), mat("#2a2534"), new THREE.MeshBasicMaterial({ map: clockTex }), mat("#2a2534")]);
  clock.position.set(0.05, SH.deco + 0.05, 0.04); clock.castShadow = true; shelf.add(clock);
  ["#8b6cf6", "#e8e2d6", "#f0a05a"].forEach((col, i) => {
    const cas = box(0.16, 0.025, 0.1, mat(col, { roughness: 0.4 }));
    cas.position.set(0.42, SH.deco + 0.0125 + i * 0.026, 0.02); cas.rotation.y = (i - 1) * 0.12; shelf.add(cas);
  });
}

const pagesMat = (() => {
  const [c, x] = canvas(64, 256);
  x.fillStyle = "#f3ede1"; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 64; i += 2) { x.fillStyle = `rgba(120,110,95,${0.08 + Math.random() * 0.1})`; x.fillRect(i, 0, 1, 256); }
  return mat("#ffffff", { map: tex(c), roughness: 0.9 });
})();
const paperMat = mat("#f6f1e7", { roughness: 0.95 });

function spineCanvas(s, i, w, h) {
  const S = 2, W = Math.round(w * 1000 * S * 0.96), H = Math.round(h * 1000 * S * 0.96);
  const [c, x] = canvas(W, H);
  const bg = s.nsfw ? "#2a1d2a" : mix(s.color, "#1a1724", 0.28);
  const light = lum(bg) < 0.45;
  const ink = light ? "#f6f1e7" : "#1a1724";
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "rgba(0,0,0,0.22)"); g.addColorStop(0.18, "rgba(255,255,255,0.06)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,0,0.25)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = light ? "rgba(246,241,231,0.5)" : "rgba(26,23,36,0.45)";
  x.fillRect(0, 30 * S, W, 1.5 * S); x.fillRect(0, H - 30 * S, W, 1.5 * S);
  x.fillStyle = ink; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `600 ${13 * S}px ${MONO}`; x.fillText(String(i + 1).padStart(2, "0"), W / 2, 16 * S);
  const ic = W * 0.66, iy = 44 * S;
  x.save(); rr(x, (W - ic) / 2, iy, ic, ic, ic * 0.28); x.clip();
  if (icons[i]) x.drawImage(icons[i], (W - ic) / 2, iy, ic, ic);
  else { x.fillStyle = "#ff6b81"; x.fillRect((W - ic) / 2, iy, ic, ic); x.fillStyle = "#fff"; x.font = `700 ${ic * 0.36}px ${FONT}`; x.fillText("18+", W / 2, iy + ic / 2 + 2); }
  x.restore();
  if (icons[i] && s.nsfw) adultTag(x, (W - ic) / 2, iy, ic);
  const top = iy + ic + 14 * S, bottom = H - 76 * S, room = bottom - top;
  let fs = 30 * S;
  x.font = `600 ${fs}px ${FONT}`;
  while (x.measureText(s.name).width > room && fs > 14) { fs -= 1; x.font = `600 ${fs}px ${FONT}`; }
  x.save(); x.translate(W / 2, top + room / 2); x.rotate(Math.PI / 2); x.fillText(s.name, 0, 1); x.restore();
  x.font = `600 ${11 * S}px ${MONO}`;
  const q = s.quality || "";
  x.fillStyle = q === "1080p" ? (light ? "#cbbcff" : "#4b32b8") : ink;
  x.fillText(q, W / 2, H - 58 * S);
  x.fillStyle = ink; x.globalAlpha = 0.75; x.font = `400 ${10 * S}px ${MONO}`; x.fillText("v" + s.version, W / 2, H - 42 * S); x.globalAlpha = 1;
  return { tex: tex(c), bg, ink, light };
}

function coverCanvas(s, i, look) {
  const W = 480, H = 680;
  const [c, x] = canvas(W, H);
  x.fillStyle = look.bg; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,255,0.08)"); g.addColorStop(1, "rgba(0,0,0,0.25)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = look.light ? "rgba(246,241,231,0.14)" : "rgba(26,23,36,0.12)";
  x.beginPath(); x.arc(W * 0.78, H * 0.3, 200, 0, 7); x.fill();
  x.save(); rr(x, 48, 64, 150, 150, 40); x.clip();
  if (icons[i]) x.drawImage(icons[i], 48, 64, 150, 150); else { x.fillStyle = "#ff6b81"; x.fillRect(48, 64, 150, 150); x.fillStyle = "#fff"; x.font = `700 54px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("18+", 123, 142); x.textAlign = "left"; x.textBaseline = "alphabetic"; }
  x.restore();
  if (icons[i] && s.nsfw) adultTag(x, 48, 64, 150);
  x.fillStyle = look.ink; x.font = `700 58px ${FONT}`;
  wrap(x, s.name, W - 96).forEach((l, k) => x.fillText(l, 48, 320 + k * 64));
  x.globalAlpha = 0.8; x.font = `400 22px ${FONT}`;
  wrap(x, s.desc, W - 96).slice(0, 4).forEach((l, k) => x.fillText(l, 48, 420 + k * 32));
  x.globalAlpha = 1; x.font = `600 22px ${MONO}`;
  x.fillText(`${s.quality}  ·  v${s.version}`, 48, H - 56);
  x.globalAlpha = 0.6; x.font = `400 16px ${MONO}`; x.fillText("ID ANIME EXTENSIONS", 48, H - 24); x.globalAlpha = 1;
  return tex(c);
}

const books = [];
{
  const perRow = Math.ceil(SOURCES.length / 2), inner = SH.w - 0.06;
  const sizes = SOURCES.map((s, i) => ({ t: 0.088 + ((i * 7) % 5) * 0.004, h: 0.33 + ((i * 3) % 4) * 0.012, d: 0.235 }));
  SOURCES.forEach((s, i) => {
    const grp = Math.floor(i / perRow), row = 1 - grp, col = i % perRow;
    const rowItems = sizes.slice(grp * perRow, grp * perRow + perRow);
    const used = rowItems.reduce((a, b) => a + b.t, 0);
    const gap = Math.min(0.012, (inner - used) / (rowItems.length + 1));
    let x0 = -used / 2 - gap * (rowItems.length - 1) / 2;
    for (let k = 0; k < col; k++) x0 += rowItems[k].t + gap;
    const { t, h, d } = sizes[i];
    const look = spineCanvas(s, i, t, h);
    const colorM = mat(look.bg, { roughness: 0.55 });
    const g = new THREE.Group();
    const spineM = mat("#ffffff", { map: look.tex, roughness: 0.5, emissive: ACCENT.clone(), emissiveIntensity: 0 });
    const block = box(t - 0.008, h - 0.01, d - 0.006, pagesMat);
    block.position.z = -0.003; g.add(block);
    const spine = box(t, h, 0.006, [colorM, colorM, colorM, colorM, spineM, colorM]);
    spine.position.z = d / 2 - 0.003; g.add(spine);
    const backC = box(0.004, h, d, colorM); backC.position.x = -t / 2 + 0.002; g.add(backC);
    const hinge = new THREE.Group(); hinge.position.set(t / 2 - 0.002, 0, d / 2); g.add(hinge);
    const coverM = mat(look.bg, { roughness: 0.5 });
    const endM = mat(mix(look.bg, "#f6f1e7", 0.75), { roughness: 0.9 });
    const cover = box(0.004, h, d, [coverM, endM, colorM, colorM, colorM, colorM]);
    cover.position.z = -d / 2; hinge.add(cover);
    const base = new THREE.Vector3(x0 + t / 2, SH.rows[row] + h / 2, SH.d / 2 - d / 2 - 0.012);
    g.position.copy(base);
    shelf.add(g);
    const b = { i, s, g, base, t, h, d, spineM, colorM, coverM, look, hinge, cover, coverDone: false, free: false,
      st: { x: 0, y: 0, z: 0, ry: 0, rz: 0, glow: 0, dim: 0 } };
    g.traverse((m) => { if (m.isMesh) m.userData.book = b; });
    books.push(b);
  });
}
function applyBook(b) {
  if (b.free) return;
  const st = b.st;
  b.g.position.set(b.base.x + st.x, b.base.y + st.y, b.base.z + st.z);
  b.g.rotation.set(0, st.ry, st.rz);
  b.spineM.emissiveIntensity = st.glow;
  const k = 1 - st.dim * 0.78;
  b.spineM.color.setScalar(k);
  b.colorM.color.set(b.look.bg).multiplyScalar(k);
}

/* ---------- corkboard ---------- */
const boardFrameM = new THREE.MeshPhysicalMaterial({ color: "#7a5b40", roughness: 0.45, clearcoat: 0.3 });
const corkM = mat("#ffffff", { roughness: 1 });
const board = new THREE.Group();
board.position.set(-0.25, 1.75, -2.6);
room.add(board);
const BW = 1.9, BH = 1.1;
{
  const frame = box(BW + 0.06, BH + 0.06, 0.03, boardFrameM); frame.position.z = 0.015; board.add(frame);
  const [c, x] = canvas(512, 300);
  x.fillStyle = "#b98c5d"; x.fillRect(0, 0, 512, 300);
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? "70,40,20" : "240,210,170"},${Math.random() * 0.25})`; x.fillRect(Math.random() * 512, Math.random() * 300, 1.5, 1.5); }
  corkM.map = tex(c); const cork = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), corkM);
  cork.position.z = 0.031; cork.receiveShadow = true; board.add(cork);
}
const PASTEL = ["#fff1a6", "#ffd1dc", "#c9f2d8", "#d9ccff", "#ffd9b8", "#c8e6ff", "#fff1a6", "#e6d9ff"];
const notes = [];
function noteGeo(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 1, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = (h / 2 - y) / h; p.setZ(i, k * k * k * 0.03); }
  g.computeVertexNormals();
  return g;
}
function noteCanvas(title, color, sub, paper) {
  const W = paper ? 400 : 400, H = paper ? 520 : 400;
  const [c, x] = canvas(W, H);
  x.fillStyle = color; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,255,0.2)"); g.addColorStop(1, "rgba(0,0,0,0.06)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (paper) {
    x.fillStyle = "#2a2430"; x.font = `700 46px ${HAND}`;
    wrap(x, title, W - 60).forEach((l, k) => x.fillText(l, 30, 70 + k * 44));
    x.strokeStyle = "rgba(60,90,160,0.18)"; x.lineWidth = 2;
    for (let y = 170; y < H - 20; y += 34) { x.beginPath(); x.moveTo(24, y); x.lineTo(W - 24, y); x.stroke(); }
    x.fillStyle = "#4a4453"; x.font = `500 26px ${HAND}`;
    sub.slice(0, 10).forEach((l, k) => x.fillText(l, 30, 162 + k * 34));
  } else {
    x.fillStyle = "rgba(42,36,48,0.45)"; x.font = `600 22px ${MONO}`; x.fillText(sub, 26, 44);
    x.fillStyle = "#2a2430"; x.font = `700 44px ${HAND}`;
    const lines = wrap(x, title, W - 52);
    let fs = 44;
    while (lines.length > 5 && fs > 30) { fs -= 2; x.font = `700 ${fs}px ${HAND}`; lines.splice(0, lines.length, ...wrap(x, title, W - 52)); }
    lines.slice(0, 6).forEach((l, k) => x.fillText(l, 26, 104 + k * fs * 0.98));
  }
  return tex(c);
}
function addNote(n, i, x, y, w, h, paper) {
  const g = new THREE.Group();
  g.position.set(x, y, 0.035);
  const rz = ((i * 53) % 9 - 4) * 0.018;
  const m = new THREE.Mesh(noteGeo(w, h), mat("#ffffff", { map: noteCanvas(n.title, n.color, n.sub, paper), roughness: 0.95, side: THREE.DoubleSide }));
  m.position.y = -h / 2 + 0.02; m.castShadow = true;
  const pivot = new THREE.Group(); pivot.position.y = h / 2 - 0.02; pivot.rotation.z = rz; pivot.add(m); g.add(pivot);
  let pin;
  if (paper) {
    pin = new THREE.Group();
    [-1, 1].forEach((sd) => { const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.025), new THREE.MeshStandardMaterial({ color: "#efe6c8", transparent: true, opacity: 0.75, roughness: 1 })); tape.position.set(sd * (w / 2 - 0.02), 0, 0.004); tape.rotation.z = sd * 0.5; pin.add(tape); });
    pin.position.set(0, 0, 0.002); pivot.add(pin);
  } else {
    pin = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 12), mat(n.pin, { roughness: 0.3, metalness: 0.1 }));
    head.position.z = 0.016; head.castShadow = true;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.02), mat("#c9c9d1", { metalness: 0.8, roughness: 0.3 }));
    needle.rotation.x = Math.PI / 2; needle.position.z = 0.006;
    pin.add(head, needle); pin.position.set(0, h / 2 - 0.022, 0.003); g.add(pin);
  }
  board.add(g);
  const o = { ...n, i, g, pivot, mesh: m, pin, rz, w, h, paper, free: false, st: { lift: 0, sway: 0 }, home: g.position.clone() };
  g.traverse((k) => { if (k.isMesh) k.userData.note = o; });
  notes.push(o);
}
{
  const pinCols = ["#8b6cf6", "#ff6b81", "#5fd39a", "#f0a05a"];
  DATA.faq.forEach((f, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    addNote({ title: f.q, color: PASTEL[i], sub: "FAQ " + String(i + 1).padStart(2, "0"), pin: pinCols[i % 4], kind: "faq", body: f.a }, i,
      -BW / 2 + 0.17 + col * 0.235, 0.29 - row * 0.49, 0.21, 0.21, false);
  });
  const withIssue = SOURCES.filter((s) => s.issue);
  addNote({ title: "Bug AnymeX 3.2.x", color: "#ffffff", sub: DATA.anymexBugs.map((b) => "• " + b.gejala.slice(0, 26) + "…"), kind: "anymex" }, 8, 0.33, 0.3, 0.27, 0.35, true);
  addNote({ title: "Masalah per sumber", color: "#fbf8f1", sub: withIssue.map((s) => "• " + s.name), kind: "issues" }, 9, 0.7, 0.33, 0.27, 0.35, true);
}

/* ---------- desk, monitor, phone, lamp ---------- */
const steam = [], steamTint = new THREE.Color("#f3efff"), steamDay = new THREE.Color("#a99fbd");
let steamLevel = 0.42;
/* each wisp rises from the coffee, widens, sways and fades, then starts again */
function placeSteam(t) {
  steam.forEach((sp) => {
    const k = reduced ? 0.35 + sp.userData.phase * 0.4 : (t * 0.28 + sp.userData.phase) % 1;
    const ph = sp.userData.phase * 6.283;
    sp.position.set(Math.sin(t * 1.1 + ph) * 0.012 * k, 0.1 + k * 0.17, Math.cos(t * 0.8 + ph) * 0.006 * k);
    sp.scale.set(0.022 + k * 0.05, 0.04 + k * 0.07, 1);
    sp.material.opacity = Math.sin(k * Math.PI) * steamLevel * (reduced ? 0.6 : 1);
  });
}
const deskTopM = new THREE.MeshPhysicalMaterial({ color: "#e6dfd3", roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 });
const desk = new THREE.Group();
room.add(desk);
const DESK_Y = 0.75;
{
  const top = box(2.2, 0.04, 0.72, deskTopM); top.position.set(1.9, DESK_Y - 0.02, -2.24); desk.add(top);
  const legM = mat("#2b2833", { metalness: 0.5, roughness: 0.4 });
  [[0.85, -2.52], [2.95, -2.52], [0.85, -1.96], [2.95, -1.96]].forEach(([x, z]) => { const l = box(0.04, DESK_Y - 0.04, 0.04, legM); l.position.set(x, (DESK_Y - 0.04) / 2, z); desk.add(l); });
  const [c, x] = canvas(512, 160);
  x.fillStyle = "#1d1a26"; x.fillRect(0, 0, 512, 160);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) { x.fillStyle = "#2c2838"; rr(x, 8 + k * 33.2, 10 + r * 29, 29, 25, 5); x.fill(); }
  x.fillStyle = "#2c2838"; rr(x, 140, 126, 230, 24, 5); x.fill();
  const kb = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.016, 0.14, 2, 0.006), [mat("#1d1a26"), mat("#1d1a26"), mat("#ffffff", { map: tex(c), roughness: 0.6 }), mat("#1d1a26"), mat("#1d1a26"), mat("#1d1a26")]);
  kb.position.set(1.95, DESK_Y + 0.008, -1.98); kb.castShadow = true; desk.add(kb);
  /* mouse: a domed shell that narrows to the front, on a cloth pad */
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.003, 0.17, 2, 0.0015), mat("#2a2635", { roughness: 0.92 }));
  pad.position.set(2.33, DESK_Y + 0.0015, -1.98); pad.receiveShadow = true; desk.add(pad);
  const mouseG = new THREE.Group(); mouseG.position.set(2.33, DESK_Y + 0.003, -1.975); mouseG.rotation.y = -0.14; desk.add(mouseG);
  {
    const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i), f = z < 0 ? 1 + 0.24 * z : 1 - 0.04 * z;
      pos.setX(i, pos.getX(i) * f);
      pos.setY(i, pos.getY(i) * (z < 0 ? 1 + 0.3 * z : 1 - 0.12 * z));
    }
    g.computeVertexNormals();
    /* seam between the two buttons and a grip line, drawn on the shell */
    const [mc, mx] = canvas(256, 128);
    mx.fillStyle = "#26222f"; mx.fillRect(0, 0, 256, 128);
    mx.fillStyle = "#0e0c13"; mx.fillRect(190, 14, 3, 114);
    mx.fillStyle = "rgba(255,255,255,0.06)"; mx.fillRect(0, 118, 256, 10);
    const shellM = new THREE.MeshPhysicalMaterial({ map: tex(mc), roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    const shell = new THREE.Mesh(g, shellM); shell.scale.set(0.031, 0.02, 0.054); shell.castShadow = true; mouseG.add(shell);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40), mat("#15131b", { roughness: 0.6 }));
    foot.scale.set(0.03, 0.002, 0.052); foot.position.y = 0.001; mouseG.add(foot);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0045, 20), mat("#8b86a0", { roughness: 0.5, metalness: 0.3 }));
    wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.0128, -0.026); mouseG.add(wheel);
  }
  /* mug: a lathed wall with a real rim and inside, coffee and a curling wisp of steam */
  const mugG = new THREE.Group(); mugG.position.set(2.54, DESK_Y, -2.0); mugG.rotation.y = -0.65; desk.add(mugG);
  {
    const mugM = new THREE.MeshPhysicalMaterial({ color: "#8b6cf6", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
    const prof = [[0, 0], [0.033, 0], [0.0375, 0.003], [0.0395, 0.012], [0.041, 0.1], [0.0398, 0.1035], [0.0378, 0.1], [0.0362, 0.012], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
    const mug = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mugM); mug.castShadow = mug.receiveShadow = true; mugG.add(mug);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0068, 14, 28, Math.PI), mugM);
    handle.rotation.z = -Math.PI / 2; handle.position.set(0.0395, 0.055, 0); handle.castShadow = true; mugG.add(handle);
    const [cc, cx] = canvas(128, 128);
    const cg = cx.createRadialGradient(64, 64, 6, 64, 64, 64);
    cg.addColorStop(0, "#2e1a10"); cg.addColorStop(0.7, "#3d2415"); cg.addColorStop(0.9, "#7a4f2e"); cg.addColorStop(1, "#5c381f");
    cx.fillStyle = cg; cx.fillRect(0, 0, 128, 128);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.0372, 48), new THREE.MeshPhysicalMaterial({ map: tex(cc), roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 }));
    coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.09; mugG.add(coffee);
    const [wc, wx] = canvas(64, 64);
    const wg = wx.createRadialGradient(32, 32, 2, 32, 32, 31); wg.addColorStop(0, "rgba(255,255,255,0.7)"); wg.addColorStop(1, "rgba(255,255,255,0)");
    wx.fillStyle = wg; wx.fillRect(0, 0, 64, 64);
    const wisp = tex(wc);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: wisp, transparent: true, depthWrite: false, opacity: 0, color: steamTint }));
      sp.userData.phase = i / 5; mugG.add(sp); steam.push(sp);
    }
    placeSteam(0);
  }
  ["#e8e2d6", "#ff6b81", "#5b4a8c"].forEach((col, i) => { const mb = box(0.15, 0.022, 0.21, mat(col, { roughness: 0.6 })); mb.position.set(1.08 + i * 0.004, DESK_Y + 0.011 + i * 0.022, -2.44); mb.rotation.y = 0.2 - i * 0.12; desk.add(mb); });
}
/* monitor */
const monitor = new THREE.Group();
monitor.position.set(1.95, DESK_Y, -2.36);
desk.add(monitor);
const PC = { W: 1024, H: 588 };
const [pcC, pcX] = canvas(PC.W, PC.H);
const pcTex = tex(pcC);
let pcScreen;
{
  const dark = mat("#16141c", { roughness: 0.35, metalness: 0.3 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.012, 0.15, 2, 0.005), dark); base.position.y = 0.006; base.castShadow = true; monitor.add(base);
  const neck = box(0.035, 0.17, 0.02, dark); neck.position.set(0, 0.09, -0.02); monitor.add(neck);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.39, 0.024, 3, 0.012), dark); body.position.set(0, 0.36, 0); body.castShadow = true; monitor.add(body);
  pcScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.63, 0.36), new THREE.MeshBasicMaterial({ map: pcTex, toneMapped: false }));
  pcScreen.position.set(0, 0.362, 0.0125); pcScreen.userData.screen = "pc"; monitor.add(pcScreen);
  monitor.traverse((m) => { if (m.isMesh && !m.userData.screen) m.userData.device = "pc"; });
}
const screenGlow = new THREE.PointLight("#9fa8ff", 0.6, 1.6, 2);
screenGlow.position.set(1.95, 1.1, -2.1); desk.add(screenGlow);
/* phone on a stand */
const phoneStand = new THREE.Group();
phoneStand.position.set(1.5, DESK_Y, -2.14);
desk.add(phoneStand);
const phone = new THREE.Group();
const PH = { W: 400, H: 860 };
const [phC, phX] = canvas(PH.W, PH.H);
const phTex = tex(phC);
let phScreen;
{
  const sm = mat("#2b2833", { metalness: 0.5, roughness: 0.35 });
  const plate = box(0.09, 0.006, 0.08, sm); plate.position.y = 0.003; phoneStand.add(plate);
  const rest = box(0.09, 0.07, 0.006, sm); rest.position.set(0, 0.035, -0.02); rest.rotation.x = -0.3; phoneStand.add(rest);
  const lip = box(0.09, 0.012, 0.006, sm); lip.position.set(0, 0.012, 0.022); phoneStand.add(lip);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(0.078, 0.158, 0.009, 4, 0.008), mat("#1a1822", { roughness: 0.3, metalness: 0.4 }));
  shell.castShadow = true; phone.add(shell);
  phScreen = new THREE.Mesh(new RoundedBoxGeometry(0.071, 0.151, 0.0005, 4, 0.00024), new THREE.MeshBasicMaterial({ map: phTex, toneMapped: false }));
  phScreen.position.z = 0.0048; phScreen.userData.screen = "phone"; phone.add(phScreen);
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.001, 16), mat("#000")); cam.rotation.x = Math.PI / 2; cam.position.set(0, 0.07, 0.0052); phone.add(cam);
  phone.traverse((m) => { if (m.isMesh && !m.userData.screen) m.userData.device = "phone"; });
  phone.position.set(0, 0.088, -0.006); phone.rotation.x = -0.3;
  phoneStand.add(phone);
}
const phoneHome = { p: phone.position.clone(), r: phone.rotation.clone(), parent: phoneStand };
/* lamp */
const lampG = new THREE.Group();
lampG.position.set(2.78, DESK_Y, -2.42);
desk.add(lampG);
let bulbM, lampSpot, beamMat, lampHead, shadeInM;
{
  /* an architect lamp: base, two arms on joints, and a shade whose axis is
     the direction the light goes, so the bulb, the shade and the pool agree */
  const V = THREE.Vector3, up = new V(0, 1, 0);
  const m = mat("#efe9df", { roughness: 0.4 });
  const metal = mat("#bdb5a8", { metalness: 0.7, roughness: 0.3 });
  const rod = (a, b, r) => {
    const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), m);
    c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(up, d.normalize()); c.castShadow = true; lampG.add(c);
  };
  const joint = (p, r) => { const j = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), metal); j.position.copy(p); j.castShadow = true; lampG.add(j); };
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.022, 40), m); base.position.y = 0.011; base.castShadow = base.receiveShadow = true; lampG.add(base);
  const P0 = new V(0, 0.03, 0), P1 = new V(0.035, 0.34, -0.01), P2 = new V(-0.19, 0.47, 0.07);
  const target = new V(-0.6, 0, 0.44);
  const dir = target.clone().sub(P2).normalize();
  joint(P0, 0.013); rod(P0, P1, 0.0075); joint(P1, 0.012); rod(P1, P2, 0.0075); joint(P2, 0.011);
  const shadeLen = 0.12, shadeR = 0.068;
  const aim = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().negate());
  lampHead = new THREE.Mesh(new THREE.ConeGeometry(shadeR, shadeLen, 40, 1, true), mat("#efe9df", { roughness: 0.4, side: THREE.FrontSide }));
  lampHead.position.copy(P2).addScaledVector(dir, shadeLen / 2 + 0.006); lampHead.quaternion.copy(aim); lampG.add(lampHead);
  shadeInM = new THREE.MeshStandardMaterial({ color: "#fff4e2", emissive: "#ffcf94", emissiveIntensity: 0, roughness: 0.6, side: THREE.BackSide });
  const inner = new THREE.Mesh(new THREE.ConeGeometry(shadeR - 0.002, shadeLen - 0.003, 40, 1, true), shadeInM);
  inner.position.copy(lampHead.position); inner.quaternion.copy(aim); lampG.add(inner);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(shadeR, 0.0028, 8, 48), metal);
  rim.position.copy(P2).addScaledVector(dir, shadeLen + 0.006); rim.quaternion.setFromUnitVectors(new V(0, 0, 1), dir); lampG.add(rim);
  bulbM = new THREE.MeshStandardMaterial({ color: "#f2ede4", emissive: "#ffd59a", emissiveIntensity: 0, roughness: 0.3 });
  const bulbPos = P2.clone().addScaledVector(dir, 0.062);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.021, 18, 12), bulbM); bulb.position.copy(bulbPos); lampG.add(bulb);
  lampSpot = new THREE.SpotLight("#ffc890", 0, 3, 0.6, 0.75, 1.8);
  lampSpot.position.copy(bulbPos);
  lampSpot.target.position.copy(target);
  lampSpot.castShadow = !small(); lampSpot.shadow.mapSize.set(1024, 1024); lampSpot.shadow.bias = -0.0006;
  lampG.add(lampSpot, lampSpot.target);
  lampG.traverse((k) => { if (k.isMesh) k.userData.lamp = true; });
  const [bc, bx] = canvas(8, 256); const bg = bx.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, "rgba(255,214,160,0.9)"); bg.addColorStop(1, "rgba(255,214,160,0)"); bx.fillStyle = bg; bx.fillRect(0, 0, 8, 256);
  const beamGeo = new THREE.ConeGeometry(Math.tan(0.5), 1, 48, 1, true); beamGeo.translate(0, -0.5, 0);
  beamMat = new THREE.MeshBasicMaterial({ map: tex(bc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.copy(bulbPos); beam.scale.setScalar(target.clone().sub(bulbPos).length() * 0.92);
  beam.quaternion.setFromUnitVectors(new V(0, -1, 0), dir);
  beam.raycast = () => {};
  lampG.add(beam);
}

/* dust in the air */
let dust;
{
  const n = small() ? 120 : 260, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 7; pos[i * 3 + 1] = Math.random() * 2.9; pos[i * 3 + 2] = -2.5 + Math.random() * 4.5; seed[i] = Math.random() * 100; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const [c, x] = canvas(32, 32); const rg = x.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, "rgba(255,236,210,1)"); rg.addColorStop(1, "rgba(255,236,210,0)"); x.fillStyle = rg; x.fillRect(0, 0, 32, 32);
  dust = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.018, map: tex(c), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.userData.seed = seed; dust.userData.base = pos.slice();
  scene.add(dust);
}

/* ---------- screens ---------- */
const phoneState = { phase: "idle", n: 0, press: 0 };
const pcState = { phase: "saver", n: 0, press: 0 };
const PH_BTN = { x: 28, y: 744, w: 344, h: 76 };
const PC_BTN = { x: 690, y: 214, w: 196, h: 50 };
function drawCheck(x, cx, cy, r, color, k = 1) {
  x.strokeStyle = color; x.lineWidth = r * 0.18; x.lineCap = "round"; x.lineJoin = "round";
  x.beginPath(); x.moveTo(cx - r * 0.45, cy + r * 0.02);
  const p1 = [cx - r * 0.12, cy + r * 0.34], p2 = [cx + r * 0.5, cy - r * 0.32];
  if (k < 0.5) { const t = k / 0.5; x.lineTo(cx - r * 0.45 + (p1[0] - (cx - r * 0.45)) * t, cy + r * 0.02 + (p1[1] - (cy + r * 0.02)) * t); }
  else { x.lineTo(...p1); const t = (k - 0.5) / 0.5; x.lineTo(p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t); }
  x.stroke();
}
function drawIconGrid(x, n, cols, x0, y0, size, gap) {
  for (let i = 0; i < SOURCES.length; i++) {
    const cx = x0 + (i % cols) * (size + gap), cy = y0 + Math.floor(i / cols) * (size + gap);
    if (i < n && icons[i]) { x.save(); rr(x, cx, cy, size, size, size * 0.28); x.clip(); x.drawImage(icons[i], cx, cy, size, size); x.restore(); if (SOURCES[i].nsfw) adultTag(x, cx, cy, size); }
    else { x.strokeStyle = "rgba(184,164,255,0.28)"; x.setLineDash([4, 4]); x.lineWidth = 1.5; rr(x, cx + 1, cy + 1, size - 2, size - 2, size * 0.28); x.stroke(); x.setLineDash([]); }
  }
}
function drawPhone() {
  const x = phX, W = PH.W, H = PH.H, s = phoneState;
  x.fillStyle = "#100e16"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#f1eef8"; x.font = `600 20px ${FONT}`; x.textBaseline = "alphabetic";
  const d = new Date(); x.fillText(String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), 30, 44);
  x.fillStyle = "#f1eef8"; rr(x, W - 66, 30, 34, 16, 4); x.fill();
  x.fillStyle = "#8a84a0"; x.font = `500 17px ${FONT}`; x.fillText("Mangayomi", 30, 102);
  x.fillStyle = "#f1eef8"; x.font = `700 34px ${FONT}`; x.fillText("Repo ekstensi", 30, 142);
  x.fillStyle = "#1b1826"; rr(x, 24, 172, W - 48, 250, 26); x.fill();
  if (MARK) { x.save(); rr(x, 46, 196, 70, 70, 18); x.clip(); x.drawImage(MARK, 46, 196, 70, 70); x.restore(); }
  x.fillStyle = "#f1eef8"; x.font = `700 22px ${FONT}`; x.fillText("ID Anime Extensions", 132, 226);
  x.fillStyle = "#8a84a0"; x.font = `500 16px ${FONT}`; x.fillText(`${SOURCES.length} sumber anime sub Indo`, 132, 254);
  x.fillStyle = "#b9b3c9"; x.font = `400 14px ${MONO}`;
  ["raw.githubusercontent.com/KR-42/", "mangayomi-id-anime-extensions/", "main/anime_index.json"].forEach((l, k) => x.fillText(l, 46, 312 + k * 24));
  x.fillStyle = "#8a84a0"; x.font = `500 16px ${FONT}`; x.fillText(s.phase === "done" ? `${SOURCES.length} sumber siap dipasang` : s.phase === "progress" ? `Mengambil sumber ${s.n}/${SOURCES.length}` : "Sumber yang akan ditambahkan", 30, 470);
  drawIconGrid(x, s.n, 6, 32, 492, 46, 12);
  const b = PH_BTN, sc = 1 - s.press * 0.05;
  x.save(); x.translate(b.x + b.w / 2, b.y + b.h / 2); x.scale(sc, sc);
  if (s.phase === "done") { x.fillStyle = "#1f3b2e"; rr(x, -b.w / 2, -b.h / 2, b.w, b.h, 24); x.fill(); drawCheck(x, -86, 0, 30, "#5fd39a", s.check ?? 1); x.fillStyle = "#5fd39a"; x.font = `700 24px ${FONT}`; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText("Repo ditambahkan", -56, 1); }
  else {
    x.fillStyle = "#6e4fe2"; rr(x, -b.w / 2, -b.h / 2, b.w, b.h, 24); x.fill();
    if (s.phase === "progress") { x.fillStyle = "rgba(255,255,255,0.22)"; rr(x, -b.w / 2, -b.h / 2, b.w * (s.n / SOURCES.length), b.h, 24); x.fill(); }
    x.fillStyle = "#fff"; x.font = `700 26px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(s.phase === "progress" ? `Memasang ${Math.round((s.n / SOURCES.length) * 100)}%` : "Tambah repo", 0, 1);
  }
  x.restore(); x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.fillStyle = "rgba(241,238,248,0.5)"; rr(x, W / 2 - 60, H - 22, 120, 6, 3); x.fill();
  phTex.needsUpdate = true;
}
function drawPC() {
  const x = pcX, W = PC.W, H = PC.H, s = pcState;
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1d1730"); g.addColorStop(1, "#0d0b13");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "rgba(139,108,246,0.16)"; x.beginPath(); x.arc(W * 0.82, H * 0.2, 260, 0, 7); x.fill();
  if (s.phase === "saver") {
    const d = new Date();
    x.fillStyle = "#f1eef8"; x.font = `600 120px ${FONT}`; x.textAlign = "center";
    x.fillText(String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), W / 2, H / 2 + 20);
    x.fillStyle = "#b9b3c9"; x.font = `500 26px ${FONT}`; x.fillText(`${touch ? "Ketuk" : "Klik"} layar untuk memasang repo di PC`, W / 2, H / 2 + 80);
    if (LOGO) x.drawImage(LOGO, W / 2 - 60, 46, 120, 120);
    x.textAlign = "left"; pcTex.needsUpdate = true; return;
  }
  x.fillStyle = "#14111c"; rr(x, 70, 40, W - 140, H - 80, 16); x.fill();
  x.strokeStyle = "rgba(255,255,255,0.06)"; x.lineWidth = 2; x.stroke();
  x.fillStyle = "#1b1826"; rr(x, 70, 40, W - 140, 44, [16, 16, 0, 0]); x.fill();
  x.fillStyle = "#b9b3c9"; x.font = `600 17px ${FONT}`; x.fillText("Mangayomi", 100, 68);
  ["#f1eef8", "#f1eef8", "#f1eef8"].forEach((c, k) => { x.strokeStyle = "rgba(241,238,248,0.5)"; x.lineWidth = 2; const cx = W - 160 + k * 30; x.beginPath(); if (k === 0) { x.moveTo(cx - 6, 62); x.lineTo(cx + 6, 62); } else if (k === 1) { x.strokeRect(cx - 6, 56, 12, 12); } else { x.moveTo(cx - 6, 56); x.lineTo(cx + 6, 68); x.moveTo(cx + 6, 56); x.lineTo(cx - 6, 68); } x.stroke(); });
  x.fillStyle = "#18151f"; x.fillRect(70, 84, 190, H - 124);
  ["Perpustakaan", "Terbaru", "Jelajahi", "Unduhan", "Pengaturan"].forEach((t, k) => {
    if (k === 2) { x.fillStyle = "rgba(139,108,246,0.2)"; rr(x, 82, 104 + k * 46, 166, 38, 10); x.fill(); }
    x.fillStyle = k === 2 ? "#cbbcff" : "#8a84a0"; x.font = `${k === 2 ? 600 : 500} 17px ${FONT}`; x.fillText(t, 100, 129 + k * 46);
  });
  x.fillStyle = "#8a84a0"; x.font = `500 16px ${FONT}`; x.fillText("Jelajahi  ›  Ekstensi  ›  Anime", 290, 124);
  x.fillStyle = "#f1eef8"; x.font = `700 30px ${FONT}`; x.fillText("Tambah repo ekstensi", 290, 168);
  x.fillStyle = "#1d1a28"; rr(x, 290, 214, 390, 50, 12); x.fill();
  x.fillStyle = "#b9b3c9"; x.font = `400 14px ${MONO}`; x.fillText("…/KR-42/mangayomi-id-anime-extensions/", 306, 236); x.fillText("main/anime_index.json", 306, 254);
  const b = PC_BTN, sc = 1 - s.press * 0.06;
  x.save(); x.translate(b.x + b.w / 2, b.y + b.h / 2); x.scale(sc, sc);
  if (s.phase === "done") { x.fillStyle = "#1f3b2e"; rr(x, -b.w / 2, -b.h / 2, b.w, b.h, 12); x.fill(); drawCheck(x, -62, 0, 20, "#5fd39a", s.check ?? 1); x.fillStyle = "#5fd39a"; x.font = `700 18px ${FONT}`; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText("Tersimpan", -36, 1); }
  else {
    x.fillStyle = "#6e4fe2"; rr(x, -b.w / 2, -b.h / 2, b.w, b.h, 12); x.fill();
    if (s.phase === "progress") { x.fillStyle = "rgba(255,255,255,0.22)"; rr(x, -b.w / 2, -b.h / 2, b.w * (s.n / SOURCES.length), b.h, 12); x.fill(); }
    x.fillStyle = "#fff"; x.font = `700 18px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(s.phase === "progress" ? `Memasang ${Math.round((s.n / SOURCES.length) * 100)}%` : "Tambah repo", 0, 1);
  }
  x.restore(); x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.fillStyle = "#8a84a0"; x.font = `500 16px ${FONT}`;
  x.fillText(s.phase === "done" ? `${SOURCES.length} sumber siap dipasang dari daftar Ekstensi` : s.phase === "progress" ? `Mengambil sumber ${s.n}/${SOURCES.length}` : "Sumber di repo ini", 290, 316);
  drawIconGrid(x, s.n, Math.ceil(SOURCES.length / 2), 290, 338, 50, 12);
  pcTex.needsUpdate = true;
}
drawPhone(); drawPC();
setInterval(() => { if (phoneState.phase === "idle") drawPhone(); if (pcState.phase === "saver") drawPC(); }, 30000);

/* ---------- camera views ---------- */
const tmpV = new THREE.Vector3();
function frameView(center, w, h, dir, margin = 1.1) {
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(h / 2 / tanV, w / 2 / (tanV * camera.aspect)) * margin;
  return { p: center.clone().add(dir.clone().normalize().multiplyScalar(dist)), t: center.clone() };
}
function viewFor(name) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (name === "room" && small() && camera.aspect > 1.3) return frameView(V(-0.3, 1.75, -2.5), 5.2, 2.6, V(0.06, 0.1, 1), 1.15);
  if (name === "room") return small() ? frameView(V(-0.6, 1.5, -2.5), 3.3, 2.5, V(0.12, 0.1, 1)) : frameView(V(0.1, 1.5, -2.55), 7.3, 2.85, V(0, 0.1, 1));
  if (name === "shelf") return frameView(V(-2.35, 1.32, -2.3), 1.55, small() ? 1.5 : 1.7, V(0.16, 0.06, 1), small() ? 1.02 : 1.1);
  if (name === "board") return frameView(V(-0.25, 1.75, -2.58), 2.02, 1.2, V(0, 0.02, 1));
  if (name === "desk" && small() && camera.aspect > 1.3) return frameView(V(1.68, 0.88, -2.2), 0.95, 0.72, V(-0.05, 0.3, 1));
  if (name === "desk") return small() ? frameView(V(1.57, 0.9, -2.16), 0.52, 0.5, V(-0.02, 0.3, 1)) : frameView(V(1.85, 1.0, -2.25), 2.3, 1.0, V(-0.08, 0.35, 1));
  if (name === "pc") return frameView(V(1.95, DESK_Y + 0.362, -2.35), 0.78, 0.5, V(0, 0.05, 1), small() ? 1.0 : 1.12);
  if (name.startsWith("book:")) { const b = books[+name.slice(5)]; b.g.getWorldPosition(tmpV); return frameView(tmpV.clone(), 0.55, 0.6, V(0.1, 0.05, 1)); }
  return viewFor("room");
}
let viewTween, hintTimer;
function toastHint() {
  if (!small()) return;
  const h = $("hint"); h.classList.add("show");
  clearTimeout(hintTimer); hintTimer = setTimeout(() => h.classList.remove("show"), 3800);
}
function goView(name, dur = 1.4, ease = "power3.inOut") {
  currentView = name;
  const v = viewFor(name);
  viewTween?.kill();
  viewTween = gsap.timeline();
  viewTween.to(view.p, { x: v.p.x, y: v.p.y, z: v.p.z, duration: T(dur), ease }, 0);
  viewTween.to(view.t, { x: v.t.x, y: v.t.y, z: v.t.z, duration: T(dur), ease }, 0);
  const tab = name.startsWith("book:") ? "shelf" : name === "pc" ? "desk" : name;
  const HINTS = touch
    ? { room: "Geser untuk bergerak, cubit untuk zoom. Ketuk rak, papan, atau meja", shelf: "Ketuk buku untuk membuka. Geser dan cubit untuk zoom", board: "Cubit untuk memperbesar tulisan, ketuk catatan untuk membaca", desk: "Ketuk HP atau monitor untuk memasang repo. Cubit untuk zoom" }
    : { room: "Klik rak, papan, atau meja untuk mendekat", shelf: "Klik buku untuk membuka, dinding untuk mundur", board: "Klik catatan untuk membaca, dinding untuk mundur", desk: "Klik HP atau monitor untuk memasang repo" };
  if (HINTS[tab] && !name.startsWith("book:") && name !== "pc") { $("hint").textContent = HINTS[tab]; toastHint(); }
  document.querySelectorAll(".views button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === tab ? "true" : "false"));
  moveThumb(".views", ".views-thumb");
  return viewTween;
}
function moveThumb(group, thumb) {
  const g = document.querySelector(group), t = g.querySelector(thumb), on = g.querySelector('[aria-pressed="true"]');
  if (!on) return;
  t.style.setProperty("--x", on.offsetLeft + "px");
  t.style.setProperty("--w", on.offsetWidth + "px");
}

/* ---------- state ---------- */
let state = "intro";
const hud = { dock: $("dock"), hint: $("hint"), tag: $("tag") };
$("mode-btn").addEventListener("click", () => { if (state === "idle" || state === "intro") toggleMode("sky"); });
function setState(s) {
  state = s;
  document.body.dataset.state = s;
  hud.dock.classList.toggle("away", s !== "idle");
  hud.hint.style.opacity = s === "idle" ? 1 : 0;
  if (s !== "idle") setHover(null);
}

/* ---------- pointer, hover, picking ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2(9, 9);
const par = { x: 0, y: 0, tx: 0, ty: 0 };
let pointerDirty = false, down = null;
const pickables = [];
books.forEach((b) => b.g.traverse((m) => m.isMesh && pickables.push(m)));
notes.forEach((n) => n.g.traverse((m) => m.isMesh && pickables.push(m)));
lampG.traverse((m) => m.isMesh && m.material !== beamMat && pickables.push(m));
monitor.traverse((m) => m.isMesh && pickables.push(m));
phone.traverse((m) => m.isMesh && pickables.push(m));
/* a larger, invisible tap target around the phone on its stand, for fingers */
{
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.16), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.1, 0); hit.userData.device = "phone"; phoneStand.add(hit); pickables.push(hit);
}
shelf.traverse((m) => { if (m.isMesh && !m.userData.book) { m.userData.area = "shelf"; pickables.push(m); } });
board.traverse((m) => { if (m.isMesh && !m.userData.note) { m.userData.area = "board"; pickables.push(m); } });
desk.traverse((m) => { if (m.isMesh && !m.userData.device && !m.userData.screen && !m.userData.lamp && !m.isLight && m.material !== beamMat) { m.userData.area = "desk"; pickables.push(m); } });
[moonG.userData.disc, sunG.userData.disc].forEach((m) => pickables.push(m));
titleG.traverse((m) => { if (m.isMesh && m.userData.title) pickables.push(m); });
room.traverse((m) => { if (m.isMesh && m.userData.back && !pickables.includes(m)) pickables.push(m); });
const AREA = { shelf: { name: "Rak sumber", mats: [shelfWood] }, board: { name: "Papan FAQ", mats: [corkM, boardFrameM] }, desk: { name: "Meja", mats: [deskTopM] } };
Object.values(AREA).forEach((a) => a.mats.forEach((m) => { m.emissive = ACCENT.clone(); m.emissiveIntensity = 0; }));
let pointerX = 0, pointerY = 0;
function pick() {
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pickables, false)[0];
  return hit || null;
}
let hovered = null, hoverKey = "";
function keyOf(t) { return !t ? "" : t.book ? "b" + t.book.i : t.note ? "n" + t.note.i : t.area ? "a" + t.area : t.sky ? "s" + t.sky : t.title ? "title" : t.back ? "back" : "o"; }
function setHover(target) {
  const key = keyOf(target);
  if (key === hoverKey) return;
  const prev = hovered; hovered = target; hoverKey = key;
  if (prev?.book) leaveBook(prev.book);
  if (prev?.note) leaveNote(prev.note);
  if (prev?.area) AREA[prev.area].mats.forEach((m) => gsap.to(m, { emissiveIntensity: 0, duration: T(0.4) }));
  if (prev?.sky) { const g = prev.sky === "moon" ? moonG : sunG; gsap.to(g.scale, { x: 1, y: 1, duration: T(0.4), ease: "power2.out" }); gsap.to(g.userData.halo.material, { opacity: 1, duration: T(0.4) }); }
  if (target?.book) enterBook(target.book);
  if (target?.note) enterNote(target.note);
  if (target?.area) AREA[target.area].mats.forEach((m) => gsap.to(m, { emissiveIntensity: 0.09, duration: T(0.35) }));
  if (target?.sky) { const g = target.sky === "moon" ? moonG : sunG; gsap.to(g.scale, { x: 1.18, y: 1.18, duration: T(0.5), ease: "back.out(3)" }); gsap.fromTo(g.userData.halo.material, { opacity: 1 }, { opacity: 1.6, duration: T(0.5) }); }
  if (target?.title) shineTitle();
  document.body.classList.toggle("hovering", !!target && !target.back);
  document.body.classList.toggle("zoomout", !!target?.back);
  const tag = hud.tag;
  if (target?.area || target?.sky) {
    tag.querySelector("b").textContent = target.area ? AREA[target.area].name : target.sky === "moon" ? "Bulan" : "Matahari";
    tag.querySelector("span").textContent = target.area ? "klik untuk mendekat" : target.sky === "moon" ? "klik untuk mode pagi" : "klik untuk mode malam";
    tag.classList.add("on");
  } else if (!target?.book) tag.classList.remove("on");
}
function enterBook(b) {
  if (b.free) return;
  gsap.to(b.st, { z: 0.075, y: 0.018, ry: -0.12, rz: 0, glow: 0.35, duration: T(0.45), ease: "back.out(2)", overwrite: "auto" });
  [-1, 1].forEach((d) => { const n = books[b.i + d]; if (n && Math.floor(n.i / 10) === Math.floor(b.i / 10) && !n.free) gsap.to(n.st, { x: d * 0.012, rz: -d * 0.06, duration: T(0.5), ease: "back.out(2)", overwrite: "auto" }); });
  const t = hud.tag; t.querySelector("b").textContent = b.s.name; t.querySelector("span").textContent = `${b.s.quality} · v${b.s.version}`; t.classList.add("on");
}
function leaveBook(b) {
  if (b.free) return;
  const dimmed = !matches(b.s);
  gsap.to(b.st, { z: dimmed ? -0.05 : 0, y: 0, ry: 0, rz: 0, glow: 0, duration: T(0.5), ease: "power3.out", overwrite: "auto" });
  [-1, 1].forEach((d) => { const n = books[b.i + d]; if (n && !n.free) gsap.to(n.st, { x: 0, rz: 0, duration: T(0.6), ease: "elastic.out(1, 0.5)", overwrite: "auto" }); });
}
function enterNote(n) {
  if (n.free) return;
  gsap.to(n.st, { lift: 1, duration: T(0.35), ease: "power2.out", overwrite: "auto" });
  gsap.fromTo(n.st, { sway: 0 }, { sway: 1, duration: T(1.4), ease: "elastic.out(1, 0.3)" });
}
function leaveNote(n) { if (!n.free) gsap.to(n.st, { lift: 0, duration: T(0.5), ease: "power2.out", overwrite: "auto" }); }

const canvasEl = $("scene");
canvasEl.addEventListener("pointermove", (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  par.tx = ndc.x; par.ty = ndc.y; pointerDirty = true; pointerX = e.clientX; pointerY = e.clientY;
});
canvasEl.addEventListener("pointerleave", () => { ndc.set(9, 9); pointerDirty = true; });
/* phones: in any tab, drag with one finger to move around and pinch with two to zoom */
const PAN_BOX = {
  room: { x: [-3.2, 3.2], y: [0.3, 3.0] },
  shelf: { x: [-3.0, -1.7], y: [0.2, 2.3] },
  board: { x: [-1.15, 0.65], y: [1.2, 2.9] },
  desk: { x: [0.95, 2.85], y: [0.75, 1.6] },
};
const touches = new Map();
let gest = null;
function gestureOn() { return small() && state === "idle" && PAN_BOX[currentView]; }
function startGesture() {
  const pts = [...touches.values()];
  const mid = pts.reduce((m, q) => ({ x: m.x + q.x / pts.length, y: m.y + q.y / pts.length }), { x: 0, y: 0 });
  const base = viewFor(currentView);
  gest = {
    n: pts.length, mid, t: view.t.clone(), off: view.p.clone().sub(view.t),
    spread: pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0,
    baseLen: base.p.distanceTo(base.t), moved: gest?.moved || false, pinched: gest?.pinched || pts.length > 1,
  };
}
canvasEl.addEventListener("pointerdown", (e) => {
  if (!gestureOn()) return;
  viewTween?.kill();
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvasEl.setPointerCapture?.(e.pointerId);
  startGesture();
});
canvasEl.addEventListener("pointermove", (e) => {
  if (!gest || !touches.has(e.pointerId)) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const pts = [...touches.values()];
  const mid = pts.reduce((m, q) => ({ x: m.x + q.x / pts.length, y: m.y + q.y / pts.length }), { x: 0, y: 0 });
  const dx = mid.x - gest.mid.x, dy = mid.y - gest.mid.y;
  if (!gest.moved && Math.hypot(dx, dy) > 8) { gest.moved = true; $("hint").classList.remove("show"); }
  /* zoom: move the camera along its line of sight, between 35% and 125% of the tab's distance */
  let len = gest.off.length();
  if (pts.length > 1 && gest.spread > 0) {
    const spread = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    len = THREE.MathUtils.clamp(len * (gest.spread / spread), gest.baseLen * 0.35, gest.baseLen * 1.25);
    down = null;
  }
  /* pan: the scene follows the finger, scaled to the current distance */
  const k = 2 * len * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / innerHeight;
  const dir = gest.off.clone().normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
  const up = dir.clone().cross(right).normalize();
  const t = gest.t.clone().addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
  const box = PAN_BOX[currentView];
  t.x = THREE.MathUtils.clamp(t.x, box.x[0], box.x[1]); t.y = THREE.MathUtils.clamp(t.y, box.y[0], box.y[1]);
  view.t.copy(t); view.p.copy(t).addScaledVector(dir, len);
});
const endTouch = (e) => {
  if (!touches.has(e.pointerId)) return;
  touches.delete(e.pointerId);
  if (gest?.pinched) down = null;
  if (touches.size) startGesture(); else gest = null;
};
canvasEl.addEventListener("pointerup", endTouch); canvasEl.addEventListener("pointercancel", endTouch);
canvasEl.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); });
canvasEl.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; }
  down = null;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  onClick(pick());
});
function onClick(hit) {
  const u = hit?.object.userData;
  if (state === "idle") {
    if (!u) return;
    if (u.book) openBook(u.book);
    else if (u.note) openNote(u.note);
    else if (u.lamp) toggleMode("lamp");
    else if (u.sky) toggleMode("sky");
    else if (u.title) { shineTitle(); gsap.fromTo(titleG.scale, { x: 0.97, y: 0.97 }, { x: 1, y: 1, duration: T(0.7), ease: "elastic.out(1, 0.4)" }); }
    else if (u.area && currentView !== u.area) goView(u.area);
    else if (u.back && currentView !== "room") goView("room");
    else if (u.screen === "pc" || u.device === "pc") startDevice("pc");
    else if (u.screen === "phone" || u.device === "phone") startDevice("phone");
  } else if (state === "book") closeBook();
  else if (state === "note") closeNote();
  else if (state === "device") {
    if (u?.screen === device && hit.uv) {
      const W = device === "phone" ? PH.W : PC.W, H = device === "phone" ? PH.H : PC.H, b = device === "phone" ? PH_BTN : PC_BTN;
      const px = hit.uv.x * W, py = (1 - hit.uv.y) * H;
      if (px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h) pressDevice();
    }
  }
}

/* ---------- search and filter ---------- */
let query = "", filter = "all";
function matches(s) {
  const q = query.trim().toLowerCase();
  const fOk = filter === "all" || (filter === "nsfw" ? s.nsfw : s.kind === filter);
  return fOk && (!q || s.name.toLowerCase().includes(q) || s.domain.toLowerCase().includes(q) || s.fullName.toLowerCase().includes(q));
}
const sweeps = SH.rows.map((y) => {
  const [c, x] = canvas(128, 8);
  const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, "rgba(184,164,255,0)"); g.addColorStop(0.5, "rgba(220,210,255,0.9)"); g.addColorStop(1, "rgba(184,164,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 8);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.4), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(-0.8, y + 0.2, SH.d / 2 + 0.01); shelf.add(m); return m;
});
let lastCount = 20, focusTimer;
function applyFilter() {
  const list = books.filter((b) => matches(b.s));
  const n = list.length;
  books.forEach((b) => {
    if (b.free) return;
    const ok = matches(b.s);
    if (ok) {
      const k = list.indexOf(b);
      gsap.timeline({ delay: T(k * 0.035) })
        .to(b.st, { z: 0.06, dim: 0, glow: 0.5, duration: T(0.25), ease: "power2.out" })
        .to(b.st, { z: 0, glow: 0, duration: T(0.55), ease: "back.out(2.2)" });
    } else gsap.to(b.st, { z: -0.05, dim: 1, glow: 0, x: 0, rz: 0, ry: 0, duration: T(0.5), ease: "power3.out", overwrite: "auto" });
  });
  sweeps.forEach((m, r) => {
    gsap.killTweensOf(m.position); gsap.killTweensOf(m.material);
    m.position.x = -0.8;
    gsap.to(m.position, { x: 0.8, duration: T(0.7), delay: T(r * 0.08), ease: "power2.inOut" });
    gsap.fromTo(m.material, { opacity: 0 }, { opacity: 0.85, duration: T(0.35), delay: T(r * 0.08), yoyo: true, repeat: 1, ease: "sine.inOut" });
  });
  const el = $("count-n");
  const counter = { v: lastCount };
  gsap.to(counter, { v: n, duration: T(0.5), ease: "power2.out", onUpdate: () => { el.textContent = Math.round(counter.v); } });
  if (n !== lastCount) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
  lastCount = n;
  const empty = $("empty");
  if (n === 0) {
    empty.textContent = query ? `Tidak ada sumber yang cocok dengan "${query}"` : "Tidak ada sumber di filter ini";
    empty.classList.add("on");
    gsap.to(shelf.position, { keyframes: [{ x: -2.33 }, { x: -2.37 }, { x: -2.34 }, { x: -2.35 }], duration: T(0.45), ease: "none" });
  } else empty.classList.remove("on");
  clearTimeout(focusTimer);
  focusTimer = setTimeout(() => {
    if (state !== "idle") return;
    if (n === 1 && query) goView("book:" + list[0].i, 1.1);
    else if ((query || filter !== "all") && currentView !== "shelf" && currentView !== "room") goView("shelf", 1.1);
    else if (currentView.startsWith("book:")) goView("shelf", 1.1);
  }, 380);
}
const qEl = $("q");
const searchEl = document.querySelector(".search");
searchEl.addEventListener("click", () => { if (small() && !hud.dock.classList.contains("searching")) { hud.dock.classList.add("searching"); qEl.focus(); } });
qEl.addEventListener("blur", () => { if (!qEl.value) hud.dock.classList.remove("searching"); });
qEl.addEventListener("input", () => hud.dock.classList.toggle("has-q", !!qEl.value));
let qTimer;
qEl.addEventListener("input", () => { clearTimeout(qTimer); qTimer = setTimeout(() => { query = qEl.value; applyFilter(); }, 140); });
document.querySelectorAll("[data-f]").forEach((btn) => btn.addEventListener("click", () => {
  filter = btn.dataset.f;
  document.querySelectorAll("[data-f]").forEach((o) => o.setAttribute("aria-pressed", o === btn ? "true" : "false"));
  moveThumb(".chips", ".chips-thumb");
  applyFilter();
}));

/* ---------- open a book ---------- */
const dimMat = new THREE.MeshBasicMaterial({ color: "#07060b", transparent: true, opacity: 0, depthWrite: false });
const dim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), dimMat);
dim.renderOrder = 1; dim.visible = false;
camera.add(dim); scene.add(camera);
function showDim(on, dist) {
  if (on) { const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); dim.position.set(0, 0, -dist); dim.scale.set(dist * tanV * 2 * camera.aspect * 1.2, dist * tanV * 2 * 1.2, 1); dim.visible = true; }
  gsap.to(dimMat, { opacity: on ? 0.62 : 0, duration: T(0.6), ease: "power2.out", onComplete: () => { if (!on) dim.visible = false; } });
}
let openB = null;
const spread = $("spread");
const restCam = camera.clone();
function syncRest() { restCam.aspect = camera.aspect; restCam.updateProjectionMatrix(); restCam.position.copy(view.p); restCam.lookAt(view.t); restCam.updateMatrixWorld(); }
function cameraTarget(w, h, frac) {
  syncRest();
  const camera = restCam;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const d = Math.max(h / (frac * 2 * tanV), w / (frac * 2 * tanV * camera.aspect));
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  return { center: camera.position.clone().add(dir.multiplyScalar(d)), right, up, d };
}
function toWorld(o) { const p = new THREE.Vector3(), q = new THREE.Quaternion(); o.getWorldPosition(p); o.getWorldQuaternion(q); return { p, q }; }
function flyTo(obj, toP, toQ, dur, lift = 0.25, spin = 0, onUpdate) {
  const fromP = obj.position.clone(), fromQ = obj.quaternion.clone();
  const ctrl = fromP.clone().lerp(toP, 0.5); ctrl.y += lift;
  const o = { t: 0 }, sq = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0);
  return gsap.to(o, {
    t: 1, duration: T(dur), ease: "power3.inOut",
    onUpdate: () => {
      const t = o.t, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      obj.position.set(fromP.x * a + ctrl.x * b + toP.x * c, fromP.y * a + ctrl.y * b + toP.y * c, fromP.z * a + ctrl.z * b + toP.z * c);
      obj.quaternion.slerpQuaternions(fromQ, toQ, t);
      if (spin) { sq.setFromAxisAngle(axis, spin * Math.sin(Math.PI * t) ); obj.quaternion.multiply(sq); }
      onUpdate?.(t);
    },
  });
}
function reparentKeep(obj, parent) { const w = toWorld(obj); parent.add(obj); obj.position.copy(w.p); obj.quaternion.copy(w.q); if (parent !== scene) { parent.worldToLocal(obj.position); const pq = new THREE.Quaternion(); parent.getWorldQuaternion(pq); obj.quaternion.premultiply(pq.invert()); } }

function fillSpread(s, i) {
  $("sp-icon").src = s.icon; $("sp-icon").style.visibility = "visible";
  $("sp-kind").innerHTML = (s.kind === "donghua" ? "Donghua" : s.nsfw ? '<span class="adult">18+ · konten dewasa</span>' : "Anime") + ` · sumber ${String(i + 1).padStart(2, "0")} dari ${SOURCES.length}`;
  $("sp-name").textContent = s.name;
  const dom = $("sp-domain"); dom.textContent = s.domain; dom.href = "https://" + s.domain;
  $("sp-desc").textContent = s.desc;
  $("sp-quality").textContent = s.quality || "-"; $("sp-quality").className = s.quality === "1080p" ? "hd" : "";
  $("sp-dl").textContent = s.download || "-";
  $("sp-ver").textContent = s.version;
  $("sp-upd").textContent = s.updated || "-";
  $("sp-servers").textContent = s.servers || "-";
  $("sp-speed").textContent = s.speed ? "Kecepatan terukur: " + s.speed : "";
  $("sp-notes").textContent = s.serverNotes;
  $("sp-issue-wrap").hidden = !s.issue; $("sp-issue").textContent = s.issue;
  $("sp-summary").textContent = s.summary;
  $("sp-log").innerHTML = s.log.length ? s.log.map((e) => `<li><b>v${e.v}</b>${e.title ? `<em>${esc(e.title)}</em>` : ""}<div>${esc(e.text)}</div></li>`).join("") : "<li><b>v" + esc(s.version) + "</b><div>Rilis pertama.</div></li>";
  spread.querySelectorAll(".page > *").forEach((el, k) => el.style.setProperty("--i", k));
  spread.querySelectorAll(".page").forEach((p) => (p.scrollTop = 0));
}
function placeOverlay(el, corners) {
  syncRest();
  const pts = corners.map((c) => c.clone().project(restCam));
  const xs = pts.map((p) => (p.x + 1) / 2 * innerWidth), ys = pts.map((p) => (1 - p.y) / 2 * innerHeight);
  const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
  Object.assign(el.style, { left: l + "px", top: t + "px", width: r - l + "px", height: b - t + "px" });
}
async function openBook(b) {
  if (state !== "idle") return;
  setState("book"); openB = b;
  hud.tag.classList.remove("on");
  gsap.killTweensOf(b.st);
  if (!b.coverDone) { b.coverM.map = coverCanvas(b.s, b.i, b.look); b.coverM.color.set("#ffffff"); b.coverM.needsUpdate = true; b.coverDone = true; }
  b.st.dim = 0; applyBook(b);
  const spreadW = b.d * 2 + b.t, frac = small() ? 0.82 : 0.74;
  const tgt = cameraTarget(spreadW, b.h, frac);
  showDim(true, tgt.d + 0.6);
  await gsap.to(b.st, { z: 0.24, y: 0.03, ry: 0, rz: 0, glow: 0.2, duration: T(0.45), ease: "power2.out" });
  b.free = true;
  reparentKeep(b.g, scene);
  b.g.renderOrder = 2;
  const fwd = new THREE.Vector3(); restCam.getWorldDirection(fwd);
  const center = tgt.center.clone().addScaledVector(tgt.right, b.d / 2).addScaledVector(fwd, b.t / 2);
  const q = restCam.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2));
  b.spineM.emissiveIntensity = 0;
  await flyTo(b.g, center, q, 0.95, 0.35, Math.PI * 2, (t) => { b.g.position.y += Math.sin(t * Math.PI) * 0.02; });
  await gsap.to(b.hinge.rotation, { y: -Math.PI * 0.985, duration: T(0.85), ease: "power3.inOut" });
  fillSpread(b.s, b.i);
  const spine = tgt.center.clone();
  const R = tgt.right, U = tgt.up, hw = b.d * 0.96, hh = b.h / 2 * 0.95;
  placeOverlay(spread, [spine.clone().addScaledVector(R, -hw).addScaledVector(U, hh), spine.clone().addScaledVector(R, hw).addScaledVector(U, -hh)]);
  spread.hidden = false;
  requestAnimationFrame(() => spread.classList.add("on"));
  spread.querySelector(".close").focus({ preventScroll: true });
}
async function closeBook() {
  if (state !== "book" || !openB) return;
  const b = openB; setState("closing");
  spread.classList.remove("on");
  setTimeout(() => (spread.hidden = true), 300);
  await gsap.to(b.hinge.rotation, { y: 0, duration: T(0.6), ease: "power3.inOut" });
  showDim(false);
  reparentKeep(b.g, shelf);
  const homeP = b.base.clone().add(new THREE.Vector3(0, 0.03, 0.24));
  await flyTo(b.g, homeP, new THREE.Quaternion(), 0.85, 0.3, -Math.PI * 2);
  b.free = false; b.g.renderOrder = 0;
  Object.assign(b.st, { z: 0.24, y: 0.03, ry: 0, rz: 0, glow: 0.2, dim: matches(b.s) ? 0 : 1 });
  await gsap.to(b.st, { z: matches(b.s) ? 0 : -0.05, y: 0, glow: 0, duration: T(0.5), ease: "back.out(1.8)" });
  openB = null; setState("idle");
  a11yFocus(b);
}

/* ---------- read a note ---------- */
const noteCard = $("note-card");
let openN = null;
function noteHtml(n) {
  if (n.kind === "faq") return n.body.map((p) => `<p>${esc(p).replace(/(https?:\/\/[^\s]+)/g, "<code>$1</code>")}</p>`).join("");
  if (n.kind === "anymex") return `<p>Bug AnymeX, bukan repo ini. Ekstensi yang terpasang tetap berjalan.</p><table><tr><th>Gejala</th><th>Cara mengatasi</th></tr>${DATA.anymexBugs.map((r) => `<tr><td>${esc(r.gejala)}</td><td>${esc(r.solusi)}</td></tr>`).join("")}</table><p style="margin-top:12px">Varian URL: <code>${esc(DATA.repoUrlAlt)}</code></p>`;
  return `<ul>${SOURCES.filter((s) => s.issue).map((s) => `<li><b>${esc(s.name)}</b>: ${esc(s.issue)}</li>`).join("")}</ul>`;
}
async function openNote(n) {
  if (state !== "idle") return;
  setState("note"); openN = n;
  const frac = small() ? 0.8 : n.paper ? 0.84 : 0.7;
  const tgt = cameraTarget(n.w, n.h, frac);
  showDim(true, tgt.d + 0.5);
  n.free = true;
  await gsap.to(n.pin.position, { z: 0.06, duration: T(0.25), ease: "back.in(2)" });
  gsap.to(n.pin.scale, { x: 0, y: 0, z: 0, duration: T(0.2) });
  gsap.to(n.pivot.rotation, { z: n.rz + 0.35, duration: T(0.3), ease: "power2.out" });
  reparentKeep(n.g, scene);
  n.g.renderOrder = 2;
  const q = restCam.quaternion.clone();
  const center = tgt.center.clone();
  gsap.to(n.pivot.rotation, { z: 0, x: 0, duration: T(0.9), ease: "power2.out" });
  await flyTo(n.g, center, q, 0.9, 0.2, 0, (t) => { n.mesh.rotation.x = Math.sin(t * Math.PI * 3) * 0.35 * (1 - t); n.mesh.rotation.y = Math.sin(t * Math.PI * 2) * 0.25 * (1 - t); });
  $("nc-title").textContent = n.title;
  $("nc-body").innerHTML = noteHtml(n);
  noteCard.style.setProperty("--note", n.color);
  const c = tgt.center, R = tgt.right, U = tgt.up;
  placeOverlay(noteCard, [c.clone().addScaledVector(R, -n.w / 2).addScaledVector(U, n.h / 2), c.clone().addScaledVector(R, n.w / 2).addScaledVector(U, -n.h / 2)]);
  noteCard.hidden = false;
  requestAnimationFrame(() => noteCard.classList.add("on"));
  noteCard.querySelector(".close").focus({ preventScroll: true });
}
async function closeNote() {
  if (state !== "note" || !openN) return;
  const n = openN; setState("closing");
  noteCard.classList.remove("on");
  setTimeout(() => (noteCard.hidden = true), 300);
  showDim(false);
  reparentKeep(n.g, board);
  await flyTo(n.g, n.home.clone().add(new THREE.Vector3(0, 0, 0.05)), new THREE.Quaternion(), 0.8, 0.15, 0, (t) => { n.mesh.rotation.x = Math.sin(t * Math.PI * 2) * 0.2 * (1 - t); });
  gsap.to(n.g.position, { z: n.home.z, duration: T(0.25), ease: "power2.in" });
  gsap.to(n.pin.scale, { x: 1, y: 1, z: 1, duration: T(0.2) });
  await gsap.fromTo(n.pin.position, { z: 0.07 }, { z: n.paper ? 0.002 : 0.003, duration: T(0.45), ease: "bounce.out" });
  await gsap.fromTo(n.pivot.rotation, { z: n.rz - 0.18 }, { z: n.rz, duration: T(0.9), ease: "elastic.out(1, 0.3)" });
  n.free = false; n.g.renderOrder = 0; openN = null; n.st.lift = 0;
  setState("idle");
}

/* ---------- add to Mangayomi: phone and PC ---------- */
const chooser = $("chooser"), deviceUI = $("device-ui"), result = $("result");
let device = null, deviceBusy = false;
function openChooser() {
  if (state !== "idle") return;
  setState("chooser");
  chooser.hidden = false; requestAnimationFrame(() => chooser.classList.add("on"));
  const mine = coarse && small() ? "phone" : "pc";
  chooser.querySelectorAll(".choice").forEach((c) => { c.querySelector(".here").hidden = c.dataset.device !== mine; });
  chooser.querySelector(`[data-device="${mine}"]`).focus();
}
function closeChooser(next) {
  chooser.classList.remove("on");
  setTimeout(() => (chooser.hidden = true), 300);
  if (!next) setState("idle");
}
async function startDevice(kind) {
  if (state === "chooser") closeChooser(true);
  else if (state !== "idle") return;
  device = kind; setState("device");
  if (kind === "phone") {
    phoneState.phase = "idle"; phoneState.n = 0; drawPhone();
    await goView("desk", 1.3);
    reparentKeep(phone, scene);
    const wide = small() && innerWidth > innerHeight;
    const tgt = cameraTarget(0.078, 0.158, wide ? 0.72 : small() ? 0.62 : 0.72);
    const center = tgt.center.clone().addScaledVector(tgt.right, wide ? -0.11 : small() ? 0 : -0.04).addScaledVector(tgt.up, wide ? -0.008 : 0);
    await flyTo(phone, center, restCam.quaternion.clone(), 1.1, 0.12, Math.PI * 2);
    gsap.to(phone.rotation, { keyframes: [{ z: 0.05 }, { z: -0.04 }, { z: 0 }], duration: T(0.5) });
  } else {
    pcState.phase = "ready"; pcState.n = 0; drawPC();
    await goView("pc", 1.4);
    gsap.fromTo(pcScreen.scale, { x: 1, y: 0.02 }, { x: 1, y: 1, duration: T(0.5), ease: "power3.out" });
  }
  $("device-hint").innerHTML = `${touch ? "Ketuk" : "Klik"} tombol <b>Tambah repo</b> di layar ${kind === "phone" ? "HP" : "monitor"}`;
  deviceUI.hidden = false;
}
async function pressDevice() {
  if (state !== "device" || deviceBusy) return;
  deviceBusy = true;
  try { await navigator.clipboard.writeText(DATA.repoUrl); } catch (e) { /* clipboard bisa ditolak; URL tetap ditampilkan */ }
  const st = device === "phone" ? phoneState : pcState, draw = device === "phone" ? drawPhone : drawPC;
  $("device-hint").textContent = `Mengambil ${SOURCES.length} sumber dari rak…`;
  await gsap.to(st, { press: 1, duration: T(0.1), onUpdate: draw });
  gsap.to(st, { press: 0, duration: T(0.35), ease: "back.out(3)", onUpdate: draw });
  st.phase = "progress"; st.n = 0; draw();
  const screen = device === "phone" ? phScreen : pcScreen;
  if (device === "pc") gsap.fromTo(monitor.rotation, { x: 0 }, { x: -0.05, yoyo: true, repeat: 1, duration: T(0.25) });
  const target = new THREE.Vector3(); screen.getWorldPosition(target);
  await Promise.all(books.map((b, k) => new Promise((res) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex[k], transparent: true, depthTest: false }));
    sp.renderOrder = 5;
    const from = new THREE.Vector3(); b.g.getWorldPosition(from); from.z += 0.13;
    sp.position.copy(from); sp.scale.setScalar(0.001); scene.add(sp);
    const ctrl = from.clone().lerp(target, 0.5); ctrl.y += 0.6 + (k % 5) * 0.06; ctrl.z += 0.4;
    const o = { t: 0 };
    gsap.timeline({ delay: T(k * 0.07) })
      .to(sp.scale, { x: 0.07, y: 0.07, z: 0.07, duration: T(0.25), ease: "back.out(3)" })
      .to(o, { t: 1, duration: T(0.9), ease: "power2.in", onUpdate: () => {
        const t = o.t, a = (1 - t) * (1 - t), bb = 2 * (1 - t) * t, c = t * t;
        sp.position.set(from.x * a + ctrl.x * bb + target.x * c, from.y * a + ctrl.y * bb + target.y * c, from.z * a + ctrl.z * bb + target.z * c);
        sp.scale.setScalar(0.07 * (1 - t * 0.75));
        sp.material.rotation = t * 3;
      } }, "<0.1")
      .call(() => { scene.remove(sp); sp.material.dispose(); st.n++; draw(); gsap.fromTo(screen.scale, { x: 1.02, y: 1.02 }, { x: 1, y: 1, duration: T(0.2) }); res(); });
  })));
  st.phase = "done"; st.check = 0;
  await gsap.to(st, { check: 1, duration: T(0.6), ease: "power2.out", onUpdate: draw });
  pulseRing(screen);
  ledFlash();
  if (device === "phone") gsap.fromTo(phone.position, { x: phone.position.x }, { keyframes: [{ x: "+=0.004" }, { x: "-=0.008" }, { x: "+=0.006" }, { x: "-=0.002" }], duration: T(0.35) });
  await new Promise((r) => setTimeout(r, reduced ? 0 : 700));
  showResult();
  deviceBusy = false;
}
function pulseRing(screen) {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(); screen.getWorldPosition(p); screen.getWorldQuaternion(q);
  for (let k = 0; k < 3; k++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.056, 64), new THREE.MeshBasicMaterial({ color: "#5fd39a", transparent: true, opacity: 0.9, depthTest: false }));
    ring.position.copy(p); ring.quaternion.copy(q); ring.renderOrder = 6; scene.add(ring);
    gsap.to(ring.scale, { x: 6, y: 6, duration: T(1.2), delay: T(k * 0.18), ease: "power2.out" });
    gsap.to(ring.material, { opacity: 0, duration: T(1.2), delay: T(k * 0.18), ease: "power2.out", onComplete: () => { scene.remove(ring); ring.geometry.dispose(); } });
  }
}
function ledFlash() {
  const c = { k: 0 };
  gsap.to(c, { k: 1, duration: T(0.25), yoyo: true, repeat: 3, onUpdate: () => { ledStrip.material.color.set("#b8a4ff").lerp(new THREE.Color("#5fd39a"), c.k); led.color.set("#8b6cf6").lerp(new THREE.Color("#5fd39a"), c.k); } });
}
function showResult() {
  deviceUI.hidden = true;
  const phoneFlow = device === "phone";
  $("rs-title").textContent = phoneFlow ? "Repo siap ditambahkan" : "URL repo sudah tersalin";
  $("rs-lead").textContent = phoneFlow
    ? "Ketuk Buka Mangayomi dari HP yang sudah terpasang Mangayomi, lalu pilih OK pada dialog Add Repository."
    : "Tempel URL ini di Mangayomi versi PC. Tombol Buka Mangayomi juga bisa dicoba bila aplikasinya terpasang.";
  $("rs-url").textContent = DATA.repoUrl;
  $("rs-open").href = DATA.deeplink;
  $("rs-steps").innerHTML = (phoneFlow
    ? ["Tutup Mangayomi dulu bila sedang terbuka.", "Ketuk <b>Buka Mangayomi</b>, lalu pilih <b>OK</b>.", "Pasang sumber dari <b>Jelajahi → Ekstensi → Anime</b>.", "Tombol tidak bereaksi? Salin URL di atas dan tempel lewat ikon <b>+</b> (Extension repos)."]
    : ["Buka Mangayomi di PC.", "Masuk ke <b>Jelajahi → Ekstensi → Anime</b>, lalu klik ikon <b>+</b> (Extension repos).", "Tempel URL (sudah tersalin), simpan, lalu pasang sumber yang kamu mau."]).map((s) => `<li>${s}</li>`).join("");
  result.hidden = false; requestAnimationFrame(() => result.classList.add("on"));
  $("rs-copy").focus({ preventScroll: true });
}
async function endDevice() {
  if (deviceBusy) return;
  result.classList.remove("on"); setTimeout(() => (result.hidden = true), 300);
  deviceUI.hidden = true;
  setState("closing");
  if (device === "phone") {
    reparentKeep(phone, phoneStand);
    await Promise.all([flyTo(phone, phoneHome.p, new THREE.Quaternion().setFromEuler(phoneHome.r), 1.0, 0.1, -Math.PI * 2), goView("desk", 1.0)]);
    phoneState.phase = "idle"; phoneState.n = 0; drawPhone();
  } else { pcState.phase = "saver"; drawPC(); await goView("desk", 1.0); }
  device = null; setState("idle");
}
$("add-open").addEventListener("click", () => { if (state === "idle") openChooser(); });
chooser.querySelectorAll(".choice").forEach((c) => c.addEventListener("click", () => startDevice(c.dataset.device)));
$("device-press").addEventListener("click", pressDevice);
$("device-back").addEventListener("click", endDevice);
$("rs-copy").addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText(DATA.repoUrl); e.target.textContent = "Tersalin"; e.target.classList.add("done"); setTimeout(() => { e.target.textContent = "Salin"; e.target.classList.remove("done"); }, 1600); } catch (err) { /* tetap terlihat untuk disalin manual */ }
});

/* ---------- lamp: night and day ---------- */
function setLights(name, dur) {
  const L = LIGHTS[name], C = THEME[name];
  const o = { hemi: hemi.intensity, led: led.intensity, ledWarm: ledWarm.intensity, moon: moon.intensity, front: front.intensity, lamp: lampSpot.intensity, bulb: bulbM.emissiveIntensity, env: scene.environmentIntensity, day: skyDay.material.opacity, win: winLight.intensity, beam: beamMat.opacity / 0.16, art: titleArtM.emissiveIntensity };
  const from = { bg: scene.background.clone(), wall: wallM.color.clone(), trim: trimM.color.clone(), ceil: ceilM.color.clone(), txt: titleTextM.color.clone() };
  const to = { bg: new THREE.Color(C.bg), wall: new THREE.Color(C.wall), trim: new THREE.Color(C.trim), ceil: new THREE.Color(C.ceil), txt: new THREE.Color(C.txt) };
  const mc = { night: new THREE.Color("#a9b8ff"), day: new THREE.Color("#ffe6c4") }, k = { v: 0 };
  const keys = Object.keys(o);
  gsap.to(o, { ...Object.fromEntries(keys.map((key) => [key, L[key]])), duration: T(dur), ease: "power2.inOut", onUpdate: () => {
    hemi.intensity = o.hemi; led.intensity = o.led; ledWarm.intensity = o.ledWarm; moon.intensity = o.moon; front.intensity = o.front; lampSpot.intensity = o.lamp; bulbM.emissiveIntensity = o.bulb; shadeInM.emissiveIntensity = o.bulb * 0.35; scene.environmentIntensity = o.env;
    skyDay.material.opacity = o.day; skylineD.material.opacity = o.day; skylineN.material.opacity = 1 - o.day; winLight.intensity = o.win; beamMat.opacity = o.beam * 0.16; beamMat.visible = o.beam > 0.01; steamLevel = 0.42 + o.day * 0.1; steamTint.set("#f3efff").lerp(steamDay, o.day); steam.forEach((sp) => sp.material.color.copy(steamTint)); titleArtM.emissiveIntensity = o.art; titleArtM.opacity = o.art * 0.32;
    washMat.opacity = o.led / 4 * 0.36; ledStrip.material.color.set("#c7b6ff").multiplyScalar(0.35 + o.led / 4 * 0.65);
    moon.color.copy(mc.night).lerp(mc.day, o.day); winLight.color.set(o.day > 0.5 ? "#fff3e0" : "#8ea2ff");
    if (bloomPass) bloomPass.strength = 0.42 - o.day * 0.22;
    if (aoPass) aoPass.blendIntensity = 0.85 - o.day * 0.15;
  } });
  gsap.to(k, { v: 1, duration: T(dur), ease: "power2.inOut", onUpdate: () => {
    scene.background.copy(from.bg).lerp(to.bg, k.v); scene.fog.color.copy(scene.background);
    wallM.color.copy(from.wall).lerp(to.wall, k.v); trimM.color.copy(from.trim).lerp(to.trim, k.v); ceilM.color.copy(from.ceil).lerp(to.ceil, k.v); titleTextM.color.copy(from.txt).lerp(to.txt, k.v);
  } });
  document.documentElement.dataset.mode = name;
}
/* the sky: moon sinks, sun rises (or back), with a flash across the glass */
let skyBusy = false;
function toggleMode(via) {
  if (skyBusy) return;
  skyBusy = true;
  mode = mode === "night" ? "day" : "night";
  const toDay = mode === "day", D = 1.6;
  const outG = toDay ? moonG : sunG, inG = toDay ? sunG : moonG;
  const outTo = toDay ? SKYPOS.moonSet : SKYPOS.sunSet, inFrom = toDay ? SKYPOS.sunSet : SKYPOS.moonSet, inTo = toDay ? SKYPOS.sun : SKYPOS.moon;
  if (via === "lamp") gsap.to(lampG.rotation, { keyframes: [{ y: 0.08 }, { y: -0.05 }, { y: 0 }], duration: T(0.5) });
  if (via === "lamp" && !toDay) gsap.to(bulbM, { keyframes: [{ emissiveIntensity: 1.6 }, { emissiveIntensity: 0.2 }, { emissiveIntensity: 1.3 }], duration: T(0.3) });
  if (via === "sky") gsap.fromTo(outG.scale, { x: 1.18, y: 1.18 }, { x: 0.86, y: 0.86, duration: T(0.18), yoyo: true, repeat: 1, ease: "power2.inOut" });
  const tl = gsap.timeline({ onComplete: () => { skyBusy = false; pointerDirty = true; } });
  tl.to(outG.position, { x: outTo.x, y: outTo.y, duration: T(D * 0.62), ease: "power2.in" }, via === "sky" ? 0.2 : 0)
    .to(outG.rotation, { z: toDay ? -0.6 : 0.6, duration: T(D * 0.62), ease: "power2.in" }, "<")
    .add(() => setLights(mode, D), "<0.15")
    .set(inG.position, { x: inFrom.x, y: inFrom.y }, "<")
    .set(inG.rotation, { z: toDay ? 0.6 : -0.6 }, "<")
    .set(inG.scale, { x: 1, y: 1 }, "<")
    .to(inG.position, { x: inTo.x, y: inTo.y, duration: T(D * 0.85), ease: "power3.out" }, "<0.35")
    .to(inG.rotation, { z: 0, duration: T(D * 0.85), ease: "power3.out" }, "<");
  /* light sweeps across the window glass and the title glass */
  gsap.fromTo(glint.material, { opacity: 0 }, { keyframes: [{ opacity: 0.85, duration: T(0.35) }, { opacity: 0, duration: T(0.9) }], delay: T(0.35) });
  gsap.fromTo(glint.position, { x: -0.8 }, { x: 0.8, duration: T(1.2), ease: "power2.inOut", delay: T(0.35) });
  gsap.delayedCall(T(0.6), shineTitle);
  toastHint();
  $("hint").textContent = toDay ? `${touch ? "Ketuk" : "Klik"} matahari untuk kembali ke malam` : `${touch ? "Ketuk" : "Klik"} bulan untuk mode pagi`;
  const btn = $("mode-btn"); if (btn) btn.setAttribute("aria-pressed", String(toDay));
}
const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.2), new THREE.MeshBasicMaterial({ map: (() => { const [c, x] = canvas(128, 8); const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.7)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 8); return tex(c); })(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: winClip, toneMapped: false }));
glint.rotation.z = -0.5; glint.position.z = 0.012; windowG.add(glint);

/* ---------- keyboard and a11y lists ---------- */
const a11yBooks = $("a11y-books"), a11yNotes = $("a11y-notes");
a11yBooks.innerHTML = SOURCES.map((s, i) => `<li><button type="button" data-b="${i}">Buka ${esc(s.name)}, ${esc(s.quality)}, versi ${esc(s.version)}${s.nsfw ? ", 18+" : ""}</button></li>`).join("");
a11yNotes.innerHTML = notes.map((n, i) => `<li><button type="button" data-n="${i}">Baca catatan: ${esc(n.title)}</button></li>`).join("");
a11yBooks.addEventListener("focusin", (e) => { const b = books[e.target.dataset.b]; if (b && state === "idle") { if (currentView !== "shelf") goView("shelf", 0.9); setHover({ book: b }); } });
a11yBooks.addEventListener("click", (e) => { const b = books[e.target.dataset.b]; if (b) openBook(b); });
a11yNotes.addEventListener("focusin", (e) => { const n = notes[e.target.dataset.n]; if (n && state === "idle") { if (currentView !== "board") goView("board", 0.9); setHover({ note: n }); } });
a11yNotes.addEventListener("click", (e) => { const n = notes[e.target.dataset.n]; if (n) openNote(n); });
function a11yFocus(b) { a11yBooks.querySelector(`[data-b="${b.i}"]`)?.focus({ preventScroll: true }); }
document.querySelectorAll("[data-view]").forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); if (state === "idle") goView(el.dataset.view); }));
spread.querySelector("[data-close]").addEventListener("click", closeBook);
noteCard.querySelector("[data-close]").addEventListener("click", closeNote);
chooser.querySelector("[data-close]").addEventListener("click", () => closeChooser());
chooser.addEventListener("click", (e) => { if (e.target === chooser) closeChooser(); });
result.querySelector("[data-close]").addEventListener("click", endDevice);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (state === "book") closeBook(); else if (state === "note") closeNote(); else if (state === "chooser") closeChooser();
    else if (state === "device" && !result.hidden) endDevice(); else if (state === "device") endDevice();
    else if (document.activeElement === qEl) { qEl.value = ""; query = ""; applyFilter(); qEl.blur(); }
  }
  if (e.key === "/" && document.activeElement !== qEl && state === "idle") { e.preventDefault(); qEl.focus(); }
  if ((e.key === "m" || e.key === "M") && document.activeElement !== qEl && state === "idle") toggleMode("sky");
});

/* ---------- resize ---------- */
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  if (composer) { composer.setSize(innerWidth, innerHeight); aoPass?.setSize(innerWidth, innerHeight); }
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  if (state === "idle") goView(currentView, 0.4);
  moveThumb(".views", ".views-thumb"); moveThumb(".chips", ".chips-thumb");
});

/* ---------- loop ---------- */
const clock = new THREE.Clock();
const tagPos = new THREE.Vector3();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const followOn = state === "idle" && !touch && !reduced;
  par.x += ((followOn ? par.tx : 0) - par.x) * Math.min(1, dt * 3);
  par.y += ((followOn ? par.ty : 0) - par.y) * Math.min(1, dt * 3);
  const right = tmpV.set(1, 0, 0).applyQuaternion(camera.quaternion);
  camera.position.copy(view.p).addScaledVector(right, par.x * 0.12).add(new THREE.Vector3(0, par.y * 0.06, 0));
  camera.lookAt(view.t);
  books.forEach(applyBook);
  notes.forEach((n) => {
    if (n.free) return;
    n.g.position.z = n.home.z + n.st.lift * 0.03;
    n.pivot.rotation.z = n.rz + Math.sin(n.st.sway * Math.PI * 3) * 0.08 * (1 - n.st.sway) * n.st.lift + n.st.lift * 0.04;
    n.mesh.rotation.x = -n.st.lift * 0.18;
  });
  if (!reduced) placeSteam(t);
  if (!reduced) {
    const p = dust.geometry.attributes.position, base = dust.userData.base, seed = dust.userData.seed;
    for (let i = 0; i < seed.length; i++) {
      p.array[i * 3] = base[i * 3] + Math.sin(t * 0.15 + seed[i]) * 0.15;
      p.array[i * 3 + 1] = ((base[i * 3 + 1] + t * 0.02 * (0.5 + (seed[i] % 1))) % 2.9);
      p.array[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.12 + seed[i]) * 0.12;
    }
    p.needsUpdate = true;
  }
  if (pointerDirty && (state === "idle" || state === "device")) {
    pointerDirty = false;
    const hit = pick(), u = hit?.object.userData;
    if (state === "idle") setHover(u?.book ? { book: u.book } : u?.note ? { note: u.note } : u?.sky ? { sky: u.sky } : u?.title ? { title: true } : u?.lamp || u?.device || u?.screen ? { other: u } : u?.area && u.area !== currentView ? { area: u.area } : u?.back && currentView !== "room" ? { back: true } : null);
    else document.body.classList.toggle("hovering", !!(u?.screen === device));
  }
  if ((hovered?.area || hovered?.sky) && state === "idle") { hud.tag.style.left = pointerX + "px"; hud.tag.style.top = pointerY - 14 + "px"; }
  /* the glass title leans toward the cursor */
  const tHover = hovered?.title && state === "idle";
  titleG.rotation.y += (((tHover ? ndc.x : 0) * 0.16) - titleG.rotation.y) * Math.min(1, dt * 5);
  titleG.rotation.x += (((tHover ? -ndc.y : 0) * 0.12) - titleG.rotation.x) * Math.min(1, dt * 5);
  titleG.userData.text.position.x = titleG.rotation.y * 0.04;
  starsM.opacity = (1 - skyDay.material.opacity) * (0.75 + Math.sin(t * 1.7) * 0.15 + Math.sin(t * 3.1) * 0.1);
  if (hovered?.book && state === "idle") {
    hovered.book.g.getWorldPosition(tagPos); tagPos.y += hovered.book.h / 2 + 0.03;
    tagPos.project(camera);
    hud.tag.style.left = ((tagPos.x + 1) / 2) * innerWidth + "px";
    hud.tag.style.top = ((1 - tagPos.y) / 2) * innerHeight + "px";
  }
  if (composer) composer.render(dt); else renderer.render(scene, camera);
  if (state !== "intro" && perf.left > 0) {
    perf.sum += dt; perf.n++;
    if (perf.sum > 2) {
      const pr = renderer.getPixelRatio();
      if (perf.sum / perf.n > 1 / 40 && pr > 1) { const np = Math.max(1, pr - 0.5); renderer.setPixelRatio(np); if (composer) { composer.setPixelRatio(np); composer.setSize(innerWidth, innerHeight); } perf.left--; }
      else perf.left = 0;
      perf.sum = 0; perf.n = 0;
    }
  }
  requestAnimationFrame(frame);
}

/* ---------- post: ambient occlusion, a soft bloom on light sources ---------- */
if (!small()) {
  try {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.addPass(new RenderPass(scene, camera));
    aoPass = new GTAOPass(scene, camera, innerWidth, innerHeight);
    aoPass.updateGtaoMaterial({ radius: 0.22, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12 });
    aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    aoPass.blendIntensity = 0.85;
    /* light beams, glows and steam are see-through: keep them out of the AO
       normal pass, or their invisible shapes shade the room as solid walls */
    const ov = aoPass.overrideVisibility.bind(aoPass);
    aoPass.overrideVisibility = () => {
      ov();
      scene.traverse((o) => { if (o.isSprite || (o.material && o.material.transparent && o.material.depthWrite === false)) o.visible = false; });
    };
    composer.addPass(aoPass);
    bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.42, 0.55, 0.86);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (e) { console.warn("post-processing off", e); composer = null; }
}

const perf = { sum: 0, n: 0, left: 2 };
/* ---------- intro ---------- */
books.forEach((b) => { b.st.y = 0.6 + Math.random() * 0.2; b.st.dim = 0; });
notes.forEach((n) => n.g.scale.setScalar(0.001));
camera.position.copy(view.p); camera.lookAt(view.t);
frame();
$("loader").classList.add("done");
setLights("night", 2.2);
gsap.fromTo(led, { intensity: 0 }, { keyframes: [{ intensity: 3 }, { intensity: 0.4 }, { intensity: 4 }, { intensity: 1 }, { intensity: LIGHTS.night.led }], duration: T(1.2), delay: T(0.6) });
gsap.to(dust.material, { opacity: 0.55, duration: T(3), delay: T(1) });
const start = "room";
goView(start, 2.6, "power3.inOut");
books.forEach((b, k) => gsap.to(b.st, { y: 0, duration: T(0.9), delay: T(1.1 + k * 0.045), ease: "bounce.out" }));
notes.forEach((n, k) => gsap.to(n.g.scale, { x: 1, y: 1, z: 1, duration: T(0.6), delay: T(1.6 + k * 0.07), ease: "back.out(2.4)" }));
moveThumb(".views", ".views-thumb"); moveThumb(".chips", ".chips-thumb");
document.fonts.ready.then(() => { moveThumb(".views", ".views-thumb"); moveThumb(".chips", ".chips-thumb"); });
setTimeout(() => setState("idle"), reduced ? 0 : 2600);

/* screen position helper for automated checks */
window.__camDist = () => view.p.distanceTo(view.t);
window.__pos = (kind, i) => {
  const v = new THREE.Vector3();
  if (kind === "book") { books[i].g.getWorldPosition(v); v.z += books[i].d / 2; }
  else if (kind === "note") { notes[i].mesh.getWorldPosition(v); }
  else if (kind === "lamp") { lampHead.getWorldPosition(v); }
  else if (kind === "moon") { (mode === "night" ? moonG : sunG).userData.disc.getWorldPosition(v); }
  else if (kind === "title") { titleG.getWorldPosition(v); v.x += 0.4; v.z += 0.03; }
  else if (kind === "area") { const g = { shelf, board, desk }[i]; g.getWorldPosition(v); if (i === "shelf") { v.y = 0.4; v.z += 0.2; } if (i === "board") { v.x -= 0.85; v.y -= 0.45; v.z += 0.03; } if (i === "desk") { v.set(2.85, 0.73, -1.9); } }
  else if (kind === "wall") { v.set(0.75, 1.0, -2.6); }
  else if (kind === "btn") {
    const scr = i === "phone" ? phScreen : pcScreen, W = i === "phone" ? PH.W : PC.W, H = i === "phone" ? PH.H : PC.H, b = i === "phone" ? PH_BTN : PC_BTN;
    const sw = i === "phone" ? 0.071 : 0.63, sh = i === "phone" ? 0.151 : 0.36;
    v.set(((b.x + b.w / 2) / W - 0.5) * sw, (0.5 - (b.y + b.h / 2) / H) * sh, 0.001);
    scr.localToWorld(v);
  }
  v.project(camera);
  return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
};
