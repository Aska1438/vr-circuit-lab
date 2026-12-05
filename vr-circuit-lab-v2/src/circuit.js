import * as THREE from "three";

export function createBox(width, height, depth, color, x, y, z, scene) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const material = new THREE.MeshStandardMaterial({ color });
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  scene.add(object);
  return object;
}

function createLabelSprite(text, bgColor = "#0f172a", textColor = "#f8fafc", scaleX = 1.05, scaleY = 0.38) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 12, 240, 72, 14);
  ctx.fill();

  ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = "bold 25px sans-serif";
  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 48);

  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

function createWire(points, color, scene) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(curve, 24, 0.025, 10, false);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.4 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}

/**
 * Нэмэлт даалгавар: Аналог Вольтметр (0-12V) ба Амперметр (0-0.5A / 2.5A) үүсгэгч
 */
function createAnalogMeter({ title, unit, maxVal, x, y, z, accentColor, scene }) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  scene.add(group);

  // Хайрцаг
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.62, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.2 })
  );
  housing.castShadow = true;
  group.add(housing);

  // Хуваарь бүхий нүүр (CanvasTexture)
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 256;
  faceCanvas.height = 256;
  const ctx = faceCanvas.getContext("2d");

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  // Нуман хуваарь (-60° .. +60°)
  const cx = 128;
  const cy = 195;
  const radius = 125;

  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI * 0.82, -Math.PI * 0.18);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4;
  ctx.stroke();

  const ticks = 6;
  ctx.font = "bold 18px sans-serif";
  ctx.fillStyle = "#0f172a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i <= ticks; i++) {
    const ratio = i / ticks;
    const angle = -Math.PI * 0.82 + ratio * (Math.PI * 0.64);
    const x1 = cx + Math.cos(angle) * (radius - 12);
    const y1 = cy + Math.sin(angle) * (radius - 12);
    const x2 = cx + Math.cos(angle) * (radius + 6);
    const y2 = cy + Math.sin(angle) * (radius + 6);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = 3;
    ctx.stroke();

    const lx = cx + Math.cos(angle) * (radius - 32);
    const ly = cy + Math.sin(angle) * (radius - 32);
    const labelNum = (ratio * maxVal).toFixed(maxVal <= 1 ? 2 : 0);
    ctx.fillText(labelNum, lx, ly);
  }

  ctx.font = "bold 26px sans-serif";
  ctx.fillStyle = accentColor;
  ctx.fillText(`${title} (${unit})`, 128, 152);

  const faceTex = new THREE.CanvasTexture(faceCanvas);
  const faceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.52),
    new THREE.MeshBasicMaterial({ map: faceTex })
  );
  faceMesh.position.set(0, 0, 0.112);
  group.add(faceMesh);

  // Хөдөлгөөнт зүү (Needle)
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, -0.14, 0.12);
  group.add(needlePivot);

  const needleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.27, 0.01),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  needleMesh.position.set(0, 0.135, 0);
  needlePivot.add(needleMesh);

  const capMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  capMesh.rotation.x = Math.PI / 2;
  needlePivot.add(capMesh);

  function setValue(val) {
    const clamped = Math.max(0, Math.min(maxVal, val));
    const ratio = clamped / maxVal;
    // Зүүний өнцөг: +0.58 rad (зүүн) -> -0.58 rad (баруун)
    needlePivot.rotation.z = 0.58 - ratio * 1.16;
  }

  setValue(0);
  return { group, setValue };
}

export function buildLabEnvironment(scene) {
  // Шал ба координатын тор
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.85 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(18, 18, 0x334155, 0x222938);
  scene.add(grid);

  // Алхам 4: Лабораторийн ширээ
  const table = createBox(4.4, 0.2, 2.2, 0x8b5a2b, 0, 0.8, -1, scene);
  createBox(0.14, 0.8, 0.14, 0x334155, -1.95, 0.4, -1.9, scene);
  createBox(0.14, 0.8, 0.14, 0x334155, 1.95, 0.4, -1.9, scene);
  createBox(0.14, 0.8, 0.14, 0x334155, -1.95, 0.4, -0.1, scene);
  createBox(0.14, 0.8, 0.14, 0x334155, 1.95, 0.4, -0.1, scene);

  const topY = 0.9;

  // Алхам 5: Battery (0-12V)
  const battery = createBox(0.7, 0.5, 0.5, 0x333333, -1.4, 1.15, -1, scene);
  createBox(0.1, 0.12, 0.1, 0xef4444, -1.2, 1.46, -1, scene); // (+)
  createBox(0.1, 0.12, 0.1, 0x3b82f6, -1.6, 1.46, -1, scene); // (-)
  const batLabel = createLabelSprite("BATTERY (0-12V)");
  batLabel.position.set(-1.4, 1.72, -1);
  scene.add(batLabel);

  // Алхам 6: Унтраалга (Switch суурь + эргэдэг хөшүүрэг)
  const switchBase = createBox(0.56, 0.12, 0.44, 0x1e293b, -0.45, topY + 0.06, -1, scene);
  const switchPivot = new THREE.Group();
  switchPivot.position.set(-0.62, topY + 0.14, -1);
  scene.add(switchPivot);

  const switchLever = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.07, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
  );
  switchLever.position.set(0.19, 0, 0);
  switchLever.castShadow = true;
  switchLever.name = "switchLever";
  switchPivot.add(switchLever);

  // Raycast барихад хялбар тунгалаг бүс
  const switchHitArea = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.45, 0.55),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  switchHitArea.position.set(-0.45, topY + 0.22, -1);
  switchHitArea.name = "switchLever";
  scene.add(switchHitArea);

  const switchLabel = createLabelSprite("SWITCH (OFF)");
  switchLabel.position.set(-0.45, 1.52, -1);
  scene.add(switchLabel);

  // Алхам 5: Resistor (10 Ω)
  const resistor = createBox(0.7, 0.2, 0.2, 0xd2a04a, 0.4, 1.1, -1, scene);
  createBox(0.05, 0.21, 0.21, 0x78350f, 0.18, 1.1, -1, scene);
  createBox(0.05, 0.21, 0.21, 0x0f172a, 0.35, 1.1, -1, scene);
  createBox(0.05, 0.21, 0.21, 0xd97706, 0.52, 1.1, -1, scene);
  const resLabel = createLabelSprite("RESISTOR 10Ω");
  resLabel.position.set(0.4, 1.5, -1);
  scene.add(resLabel);

  // Алхам 5 & 10: Lamp (20 Ω чийдэн)
  const lampSocket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.16, 24),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 })
  );
  lampSocket.position.set(1.4, topY + 0.08, -1);
  lampSocket.castShadow = true;
  scene.add(lampSocket);

  const lampGeometry = new THREE.SphereGeometry(0.24, 32, 32);
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.15,
    transparent: true,
    opacity: 0.94
  });
  const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
  lamp.position.set(1.4, 1.28, -1);
  scene.add(lamp);

  const lampPointLight = new THREE.PointLight(0xffdd44, 0, 7);
  lampPointLight.position.set(1.4, 1.45, -1);
  scene.add(lampPointLight);

  const lampLabel = createLabelSprite("LAMP 20Ω");
  lampLabel.position.set(1.4, 1.72, -1);
  scene.add(lampLabel);

  // Алхам 7 & 16: Хүчдэл тохируулах товч (voltageKnob + виртуал Voltage + / - товчнууд)
  const knobGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 32);
  const knobMaterial = new THREE.MeshStandardMaterial({ color: 0x2255aa, roughness: 0.35 });
  const voltageKnob = new THREE.Mesh(knobGeometry, knobMaterial);
  voltageKnob.position.set(-1.4, topY + 0.06, -0.45);
  voltageKnob.castShadow = true;
  voltageKnob.name = "voltageKnob";
  scene.add(voltageKnob);

  // Виртуал самбар дээрх Voltage - ба Voltage + 3D товчнууд (Алхам 16)
  const voltMinusBtn = createBox(0.26, 0.14, 0.22, 0xd97706, -1.72, topY + 0.07, -0.45, scene);
  voltMinusBtn.name = "voltageMinus";

  const voltPlusBtn = createBox(0.26, 0.14, 0.22, 0x059669, -1.08, topY + 0.07, -0.45, scene);
  voltPlusBtn.name = "voltagePlus";

  const minusSprite = createLabelSprite("-1V", "#78350f", "#fef3c7", 0.45, 0.2);
  minusSprite.position.set(-1.72, topY + 0.24, -0.45);
  scene.add(minusSprite);

  const plusSprite = createLabelSprite("+1V", "#064e3b", "#d1fae5", 0.45, 0.2);
  plusSprite.position.set(-1.08, topY + 0.24, -0.45);
  scene.add(plusSprite);

  // Нэмэлт даалгавар: Аналог Вольтметр & Амперметр
  const analogVoltmeter = createAnalogMeter({
    title: "VOLTMETER",
    unit: "V",
    maxVal: 12,
    x: -1.35,
    y: topY + 0.35,
    z: -1.78,
    accentColor: "#0284c7",
    scene
  });

  const analogAmmeter = createAnalogMeter({
    title: "AMMETER",
    unit: "A",
    maxVal: 0.5,
    x: 1.35,
    y: topY + 0.35,
    z: -1.78,
    accentColor: "#dc2626",
    scene
  });

  // Алхам 17 & Нэмэлт даалгавар: 3D Дижитал Дэлгэц (CanvasTexture)
  createBox(1.75, 0.68, 0.08, 0x0f172a, 0, topY + 0.42, -1.82, scene);
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 512;
  screenCanvas.height = 220;
  const screenCtx = screenCanvas.getContext("2d");
  const screenTexture = new THREE.CanvasTexture(screenCanvas);

  const displayMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 0.6),
    new THREE.MeshBasicMaterial({ map: screenTexture })
  );
  displayMesh.position.set(0, topY + 0.42, -1.775);
  scene.add(displayMesh);

  // Холбогч утаснууд (Цуваа хэлхээ)
  createWire(
    [
      [-1.2, 1.46, -1],
      [-0.95, 1.22, -1],
      [-0.62, topY + 0.14, -1]
    ],
    0xef4444,
    scene
  );
  createWire(
    [
      [-0.24, topY + 0.14, -1],
      [0.05, 1.1, -1]
    ],
    0xef4444,
    scene
  );
  createWire(
    [
      [0.75, 1.1, -1],
      [1.22, topY + 0.08, -1]
    ],
    0xef4444,
    scene
  );
  // Буцах хөх утас (Lamp -> Battery)
  createWire(
    [
      [1.4, topY + 0.04, -1],
      [1.4, topY + 0.03, -1.42],
      [-1.6, topY + 0.03, -1.42],
      [-1.6, 1.46, -1]
    ],
    0x3b82f6,
    scene
  );

  // Алхам 13: Интерактив объектууд
  const interactiveObjects = [
    switchLever,
    switchHitArea,
    voltageKnob,
    voltPlusBtn,
    voltMinusBtn
  ];

  // Төлөв шинэчлэх функц (Алхам 10, 11, 17 + Нэмэлт даалгаврууд)
  function updateSceneVisuals({ voltage, switchOn, current, power, brightness, isAbnormal }) {
    // 1. Унтраалгын хөшүүрэг ба өнгө (ON үед ногоон, OFF үед улаан)
    switchPivot.rotation.z = switchOn ? -0.35 : 0.35;
    switchLever.material.color.setHex(switchOn ? 0x22c55e : 0xef4444);

    // 2. Чийдэнгийн гэрэлтэлт ба өнгө өөрчлөлт (Хүчдэл нэмэгдэхэд дулаан шар -> тод цагаан/алтлаг, хэт ачаалалд улаан)
    if (!switchOn || power <= 0) {
      lamp.material.emissive.setHex(0x000000);
      lamp.material.emissiveIntensity = 0;
      lampPointLight.intensity = 0;
    } else if (isAbnormal) {
      lamp.material.emissive.setHex(0xff2200);
      lamp.material.emissiveIntensity = 2.8;
      lampPointLight.color.setHex(0xff3300);
      lampPointLight.intensity = 5.0;
    } else {
      // Бага хүчдэлд улбар шар (0xff8800), өндөр хүчдэлд тод шар-цагаан (0xffffaa)
      const colorMix = new THREE.Color(0xff7700).lerp(new THREE.Color(0xffffbb), brightness);
      lamp.material.emissive.copy(colorMix);
      lamp.material.emissiveIntensity = brightness * 2.4;
      lampPointLight.color.copy(colorMix);
      lampPointLight.intensity = brightness * 4.2;
    }

    // 3. Аналог хэмжүүрийн зүүнүүд
    analogVoltmeter.setValue(voltage);
    analogAmmeter.setValue(current);

    // 4. 3D дэлгэц шинэчлэлт (Алхам 17)
    screenCtx.fillStyle = isAbnormal ? "#2a0808" : "#020617";
    screenCtx.fillRect(0, 0, screenCanvas.width, screenCanvas.height);

    screenCtx.strokeStyle = isAbnormal ? "#ef4444" : switchOn ? "#22c55e" : "#64748b";
    screenCtx.lineWidth = 6;
    screenCtx.strokeRect(6, 6, screenCanvas.width - 12, screenCanvas.height - 12);

    screenCtx.font = "bold 28px monospace";
    screenCtx.fillStyle = "#f8fafc";
    screenCtx.fillText(`VOLTAGE : ${voltage.toFixed(1)} V`, 28, 48);

    screenCtx.fillStyle = isAbnormal ? "#fca5a5" : "#38bdf8";
    screenCtx.fillText(`CURRENT : ${current.toFixed(2)} A`, 28, 92);

    screenCtx.fillStyle = "#fbbf24";
    screenCtx.fillText(`POWER   : ${power.toFixed(2)} W`, 28, 136);

    screenCtx.fillStyle = switchOn ? "#4ade80" : "#f87171";
    screenCtx.fillText(
      `SWITCH  : ${switchOn ? "ON" : "OFF"}${isAbnormal ? "  [⚠ ХЭТ АЧААЛАЛ]" : ""}`,
      28,
      182
    );

    screenTexture.needsUpdate = true;
  }

  return {
    table,
    battery,
    resistor,
    lamp,
    switchLever,
    voltageKnob,
    interactiveObjects,
    updateSceneVisuals
  };
}
