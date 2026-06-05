import { examples } from "./examples.js";

const THREE_VERSION = "0.160.0";

const $code = document.getElementById("code");
const $stage = document.getElementById("stage");
const $run = document.getElementById("run");
const $reset = document.getElementById("reset");
const $examples = document.getElementById("examples");
const $status = document.getElementById("status");
const $error = document.getElementById("error");

let currentBlobUrl = null;

/**
 * iframe 内で動かす「ランタイム」HTML を組み立てる。
 * THREE / scene / camera / renderer / controls / setUpdate を用意し、
 * ユーザー（= AI生成）コードを差し込んで描画する。
 */
function buildRuntime(userCode) {
  // import 文は事前に提供するため除去（AI生成コードが import を含んでも動くように）
  const sanitized = userCode.replace(/^\s*import\s.*$/gm, "");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: transparent; }
  canvas { display: block; }
</style>
<script type="importmap">
{ "imports": {
  "three": "https://esm.sh/three@${THREE_VERSION}",
  "three/addons/": "https://esm.sh/three@${THREE_VERSION}/examples/jsm/"
}}
<\/script>
</head>
<body>
<script type="module">
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

function report(kind, message) {
  parent.postMessage({ source: "cg-vibe-canvas", kind, message }, "*");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0d13);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(4, 3.5, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);

// 既定のライティング
scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const key = new THREE.DirectionalLight(0xffffff, 1.1);
key.position.set(5, 9, 6);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 40;
scene.add(key);

// 影を受ける地面 + グリッド
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(14, 64),
  new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(28, 28, 0x2a3344, 0x1a2030);
grid.position.y = 0.001;
scene.add(grid);

let userUpdate = null;
function setUpdate(fn) { userUpdate = fn; }

// ---- ユーザー（AI生成）コード ----
try {
${sanitized}
  report("ok", "OK");
} catch (e) {
  report("error", (e && e.stack) ? e.stack : String(e));
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  if (userUpdate) {
    try { userUpdate(t); }
    catch (e) { report("error", "update(): " + (e.message || e)); userUpdate = null; }
  }
  controls.update();
  renderer.render(scene, camera);
}
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
<\/script>
</body>
</html>`;
}

function setStatus(kind, label) {
  $status.textContent = label;
  $status.className = "status " + (kind === "error" ? "status-err" : kind === "run" ? "status-run" : "status-ok");
}

function run() {
  const code = $code.value;
  setStatus("run", "描画中…");
  $error.hidden = true;
  $error.textContent = "";

  const html = buildRuntime(code);
  const blob = new Blob([html], { type: "text/html" });
  if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
  currentBlobUrl = URL.createObjectURL(blob);
  $stage.src = currentBlobUrl;
}

// iframe からのメッセージ（成功 / エラー）を受信
addEventListener("message", (ev) => {
  const d = ev.data;
  if (!d || d.source !== "cg-vibe-canvas") return;
  if (d.kind === "ok") {
    setStatus("ok", "描画成功");
  } else if (d.kind === "error") {
    setStatus("error", "エラー");
    $error.hidden = false;
    $error.textContent = "⚠ " + d.message;
  }
});

// サンプルを <select> に流し込む
examples.forEach((ex, i) => {
  const opt = document.createElement("option");
  opt.value = String(i);
  opt.textContent = ex.name;
  $examples.appendChild(opt);
});

function loadExample(i) {
  $code.value = examples[i].code;
  run();
}

$examples.addEventListener("change", (e) => loadExample(Number(e.target.value)));
$run.addEventListener("click", run);
$reset.addEventListener("click", () => loadExample(Number($examples.value || 0)));

// Ctrl/Cmd + Enter で描画
$code.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    run();
  }
});

// 初期表示
loadExample(0);
