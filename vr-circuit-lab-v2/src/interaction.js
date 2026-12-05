import * as THREE from "three";

export function setupInteractions({
  renderer,
  scene,
  camera,
  interactiveObjects,
  onToggleSwitch,
  onChangeVoltage
}) {
  const raycaster = new THREE.Raycaster();
  const tempMatrix = new THREE.Matrix4();
  const pointer = new THREE.Vector2();

  // Desktop Mouse Orbit удирдлага
  let isDragging = false;
  let prevX = 0;
  let prevY = 0;
  let downX = 0;
  let downY = 0;

  let yaw = 0;
  let pitch = 0.34;
  let radius = 4.5;
  const target = new THREE.Vector3(0, 1.15, -1.0);

  function updateOrbitCamera() {
    const clampedPitch = Math.max(0.08, Math.min(1.25, pitch));
    camera.position.x = target.x + radius * Math.sin(yaw) * Math.cos(clampedPitch);
    camera.position.y = target.y + radius * Math.sin(clampedPitch);
    camera.position.z = target.z + radius * Math.cos(yaw) * Math.cos(clampedPitch);
    camera.lookAt(target);
  }

  updateOrbitCamera();

  const dom = renderer.domElement;

  dom.addEventListener("pointerdown", (e) => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    downX = e.clientX;
    downY = e.clientY;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;

    yaw -= dx * 0.007;
    pitch += dy * 0.006;
    updateOrbitCamera();
  });

  window.addEventListener("pointerup", (e) => {
    if (!isDragging) return;
    isDragging = false;

    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved < 6) {
      const rect = dom.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveObjects, false);
      if (hits.length > 0) {
        handleSelectedObject(hits[0].object);
      }
    }
  });

  dom.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      radius = Math.max(2.2, Math.min(8.5, radius + e.deltaY * 0.003));
      updateOrbitCamera();
    },
    { passive: false }
  );

  function handleSelectedObject(selected) {
    if (!selected) return;
    if (selected.name === "switchLever") {
      onToggleSwitch();
    } else if (selected.name === "voltagePlus" || selected.name === "voltageKnob") {
      onChangeVoltage(1);
    } else if (selected.name === "voltageMinus") {
      onChangeVoltage(-1);
    }
  }

  // Алхам 12 & 14: WebXR контроллер холбох болон контроллерын туяагаар (laser ray) объект сонгох
  function getSelectedObject(hand) {
    tempMatrix.identity().extractRotation(hand.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(hand.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

    const hits = raycaster.intersectObjects(interactiveObjects, false);
    return hits.length > 0 ? hits[0].object : null;
  }

  const controllers = [];
  for (let i = 0; i < 2; i++) {
    const controller = renderer.xr.getController(i);

    // Контроллерын лазер туяаны дүрслэл (WebXR Emulator болон VR headset дээр харагдана)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -4)
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
    const laserLine = new THREE.Line(lineGeo, lineMat);
    controller.add(laserLine);

    // Алхам 15: selectstart event (trigger дарах үед)
    controller.addEventListener("selectstart", () => {
      const selected = getSelectedObject(controller);
      handleSelectedObject(selected);
    });

    scene.add(controller);
    controllers.push(controller);
  }

  return { controllers };
}
