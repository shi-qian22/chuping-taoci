import * as THREE from "three";

const COLORS = [0xb07a55, 0xc4a484, 0x8b5a2b, 0xd4c4a8, 0x6b3f2a];
const canvas = document.getElementById("c") as HTMLCanvasElement;
const toolEl = document.getElementById("tool") as HTMLSelectElement;
const swatches = document.getElementById("swatches") as HTMLElement;
const kilnBtn = document.getElementById("kiln") as HTMLButtonElement;
const inventory = document.getElementById("inventory") as HTMLUListElement;
const heatFill = document.getElementById("heat") as HTMLElement;
const crackFill = document.getElementById("crack") as HTMLElement;
const heatVal = document.getElementById("heat-val") as HTMLElement;
const crackVal = document.getElementById("crack-val") as HTMLElement;
const kilnFx = document.getElementById("kiln-fx") as HTMLElement;

let clayColor = COLORS[0];
let pieceCount = 0;
let firing = false;

COLORS.forEach((hex, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.style.background = `#${hex.toString(16).padStart(6, "0")}`;
  if (i === 0) b.classList.add("active");
  b.addEventListener("click", () => {
    clayColor = hex;
    clayMat.color.setHex(hex);
    swatches.querySelectorAll("button").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
  });
  swatches.appendChild(b);
});

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x3d2e24);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2.4, 3.6);
camera.lookAt(0, 0.9, 0);

scene.add(new THREE.HemisphereLight(0xffe8d0, 0x4a3020, 0.9));
const lamp = new THREE.DirectionalLight(0xffd8b0, 0.7);
lamp.position.set(2, 5, 3);
scene.add(lamp);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 12),
  new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.95 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const stain = new THREE.Mesh(
  new THREE.CircleGeometry(1.4, 32),
  new THREE.MeshStandardMaterial({ color: 0x6b4a35, roughness: 1, transparent: true, opacity: 0.5 })
);
stain.rotation.x = -Math.PI / 2;
stain.position.y = 0.01;
scene.add(stain);

const wheelBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.95, 1.05, 0.25, 40),
  new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.6, metalness: 0.2 })
);
wheelBase.position.y = 0.2;
scene.add(wheelBase);

const PROFILE_N = 18;
const radii = new Float32Array(PROFILE_N);
for (let i = 0; i < PROFILE_N; i++) {
  const t = i / (PROFILE_N - 1);
  radii[i] = 0.35 + 0.15 * Math.sin(t * Math.PI) * (1 - t * 0.3);
}

const clayMat = new THREE.MeshStandardMaterial({ color: clayColor, roughness: 0.85, metalness: 0.02 });
let pot: THREE.Mesh = buildPot();
scene.add(pot);

function buildPot(): THREE.Mesh {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < PROFILE_N; i++) {
    const y = (i / (PROFILE_N - 1)) * 1.4;
    pts.push(new THREE.Vector2(radii[i], y));
  }
  const geo = new THREE.LatheGeometry(pts, 48);
  const mesh = new THREE.Mesh(geo, clayMat);
  mesh.position.y = 0.32;
  return mesh;
}

function rebuildPot() {
  scene.remove(pot);
  pot.geometry.dispose();
  pot = buildPot();
  scene.add(pot);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let dragging = false;

function sculpt(clientY: number, prevY: number) {
  const dy = (prevY - clientY) / window.innerHeight;
  const band = Math.min(PROFILE_N - 2, Math.max(1, Math.floor((1 - clientY / window.innerHeight) * PROFILE_N)));
  const tool = toolEl.value;
  const delta = tool === "smooth" ? 0 : dy * (tool === "pull" ? 1.2 : -1.2);
  if (tool === "smooth") {
    const avg = (radii[band - 1] + radii[band] + radii[band + 1]) / 3;
    radii[band] = THREE.MathUtils.lerp(radii[band], avg, 0.35);
  } else {
    radii[band] = THREE.MathUtils.clamp(radii[band] + delta * 0.8, 0.08, 0.85);
  }
  rebuildPot();
  updateCrackPreview();
}

let lastY = 0;
canvas.addEventListener("pointerdown", (e) => {
  dragging = true;
  lastY = e.clientY;
});
canvas.addEventListener("pointermove", (e) => {
  if (!dragging || firing) return;
  sculpt(e.clientY, lastY);
  lastY = e.clientY;
});
window.addEventListener("pointerup", () => {
  dragging = false;
});

function updateCrackPreview() {
  let variance = 0;
  for (let i = 1; i < PROFILE_N; i++) variance += Math.abs(radii[i] - radii[i - 1]);
  const risk = Math.min(100, Math.round(variance * 55));
  crackFill.style.width = `${risk}%`;
  crackVal.textContent = `${risk}%`;
}

kilnBtn.addEventListener("click", () => {
  if (firing) return;
  firing = true;
  kilnFx.classList.remove("hidden");
  kilnFx.textContent = "Kiln robot accepting piece…";
  let heat = 0;
  const tick = setInterval(() => {
    heat += 8;
    heatFill.style.width = `${heat}%`;
    heatVal.textContent = `${heat}%`;
    clayMat.emissive = new THREE.Color().setHSL(0.05, 0.8, heat / 250);
    if (heat >= 100) {
      clearInterval(tick);
      kilnFx.textContent = "Fired!";
      pieceCount += 1;
      const risk = parseInt(crackVal.textContent || "0", 10);
      const li = document.createElement("li");
      li.textContent = `Piece #${pieceCount} — ${risk < 40 ? "sound" : risk < 70 ? "hairline" : "cracked"}`;
      inventory.prepend(li);
      setTimeout(() => {
        kilnFx.classList.add("hidden");
        clayMat.emissive.setHex(0x000000);
        heatFill.style.width = "0%";
        heatVal.textContent = "0%";
        for (let i = 0; i < PROFILE_N; i++) {
          const t = i / (PROFILE_N - 1);
          radii[i] = 0.35 + 0.15 * Math.sin(t * Math.PI) * (1 - t * 0.3);
        }
        rebuildPot();
        updateCrackPreview();
        firing = false;
      }, 900);
    }
  }, 80);
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

updateCrackPreview();

function animate() {
  requestAnimationFrame(animate);
  pot.rotation.y += 0.04;
  wheelBase.rotation.y += 0.04;
  renderer.render(scene, camera);
}
animate();

void raycaster;
void pointer;
