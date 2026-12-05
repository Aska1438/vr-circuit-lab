import * as THREE from "three";
import { VRButton } from "three/addons/webxr/VRButton.js";
import {
  minVoltage,
  maxVoltage,
  voltageStep,
  calculateCircuit
} from "./simulation.js";
import { buildLabEnvironment } from "./circuit.js";
import { setupInteractions } from "./interaction.js";

// Алхам 3: Үндсэн 3D орчин ба WebXR
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202b3c);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.xr.enabled = true;

document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.8);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
dirLight.position.set(3, 6, 4);
dirLight.castShadow = true;
scene.add(dirLight);

// Виртуал лаборатори ба элементүүд
const lab = buildLabEnvironment(scene);

// Симуляцийн төлөвийн хувьсагчид (Алхам 6, 7, 8)
let switchOn = false;
let voltage = 6;
let faultMode = false;
let current = 0;
let lampPower = 0;

// Туршилтын хүснэгтийн өгөгдөл (Алхам 19 + Нэмэлт даалгавар)
const experimentRows = [];

// DOM элементүүд
const elVoltage = document.getElementById("val-voltage");
const elCurrent = document.getElementById("val-current");
const elPower = document.getElementById("val-power");
const elSwitch = document.getElementById("val-switch");
const statusBadge = document.getElementById("status-badge");
const warningBanner = document.getElementById("warning-banner");

const switchBtn = document.getElementById("switchBtn");
const increaseBtn = document.getElementById("increaseBtn");
const decreaseBtn = document.getElementById("decreaseBtn");
const faultBtn = document.getElementById("faultBtn");
const logRowBtn = document.getElementById("logRowBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const clearLogBtn = document.getElementById("clearLogBtn");
const logTbody = document.getElementById("log-tbody");

function recordExperimentRow(result) {
  const row = {
    no: experimentRows.length + 1,
    switchState: switchOn ? "ON" : "OFF",
    voltage: voltage,
    current: Number(result.current.toFixed(2)),
    power: Number(result.power.toFixed(2)),
    lampStatus: result.lampStatus
  };
  experimentRows.push(row);

  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td>${row.no}</td>
    <td>${row.switchState}</td>
    <td>${row.voltage}</td>
    <td>${row.current}</td>
    <td>${row.power}</td>
    <td>${row.lampStatus}</td>
  `;
  logTbody.appendChild(tr);
  logTbody.parentElement.parentElement.scrollTop = logTbody.parentElement.parentElement.scrollHeight;
}

// Алхам 11: Симуляцийн утгуудыг шинэчлэх
function updateSimulation(autoRecord = true) {
  const result = calculateCircuit(voltage, switchOn, faultMode);
  current = result.current;
  lampPower = result.power;

  // HTML HUD шинэчлэх
  elVoltage.textContent = `${voltage.toFixed(1)} V`;
  elCurrent.textContent = `${current.toFixed(2)} A`;
  elPower.textContent = `${lampPower.toFixed(2)} W`;

  elSwitch.textContent = switchOn ? "ON" : "OFF";
  elSwitch.className = switchOn ? "state-on" : "state-off";

  switchBtn.textContent = `ON / OFF (Switch: ${switchOn ? "ON" : "OFF"})`;
  switchBtn.classList.toggle("is-on", switchOn);

  // Хэвийн бус төлөвийн анхааруулга
  if (result.isAbnormal) {
    statusBadge.textContent = "⚠ Хэвийн бус";
    statusBadge.className = "badge badge-fault";
    warningBanner.classList.remove("hidden");
  } else {
    statusBadge.textContent = "Хэвийн";
    statusBadge.className = "badge badge-normal";
    warningBanner.classList.add("hidden");
  }

  // 3D орчны дүрслэл ба 3D дэлгэц шинэчлэх
  lab.updateSceneVisuals({
    voltage,
    switchOn,
    current,
    power: lampPower,
    brightness: result.brightness,
    isAbnormal: result.isAbnormal
  });

  if (autoRecord) {
    recordExperimentRow(result);
  }
}

// Алхам 15: Унтраалгыг ON/OFF болгох
function toggleSwitch() {
  switchOn = !switchOn;
  updateSimulation(true);
}

// Алхам 16: Хүчдэл нэмэх, хасах
function changeVoltage(direction) {
  voltage += direction * voltageStep;
  voltage = Math.max(minVoltage, Math.min(maxVoltage, voltage));
  lab.voltageKnob.rotation.y += direction * 0.25;
  updateSimulation(true);
}

// Алхам 18: HTML товчнуудын эвентүүд
switchBtn.addEventListener("click", toggleSwitch);
increaseBtn.addEventListener("click", () => changeVoltage(1));
decreaseBtn.addEventListener("click", () => changeVoltage(-1));

faultBtn.addEventListener("click", () => {
  faultMode = !faultMode;
  faultBtn.textContent = faultMode
    ? "Хэвийн бус төлөв: ИДЭВХТЭЙ (5Ω)"
    : "Хэвийн бус төлөв: Унтраалттай";
  faultBtn.classList.toggle("active", faultMode);
  updateSimulation(true);
});

logRowBtn.addEventListener("click", () => {
  const result = calculateCircuit(voltage, switchOn, faultMode);
  recordExperimentRow(result);
});

clearLogBtn.addEventListener("click", () => {
  experimentRows.length = 0;
  logTbody.innerHTML = "";
});

exportCsvBtn.addEventListener("click", () => {
  const header = "No,Switch,Voltage(V),Current(A),Power(W),LampStatus\n";
  const body = experimentRows
    .map((r) => `${r.no},${r.switchState},${r.voltage},${r.current},${r.power},${r.lampStatus}`)
    .join("\n");
  const blob = new Blob(["\uFEFF" + header + body], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "vr-circuit-experiment.csv";
  a.click();
  URL.revokeObjectURL(url);
});

// Mouse & WebXR Controller интерактив холболт
setupInteractions({
  renderer,
  scene,
  camera,
  interactiveObjects: lab.interactiveObjects,
  onToggleSwitch: toggleSwitch,
  onChangeVoltage: changeVoltage
});

// Анхны төлөв (Алхам 19 хүснэгтийн эхний мөр: OFF, 6V -> I=0, P=0)
updateSimulation(true);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => {
  renderer.render(scene, camera);
});
