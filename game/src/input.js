export function createInputController(canvas, onAction, onFirstInteraction) {
  const keys = new Set();
  const mouse = {
    x: 640,
    y: 400,
    leftDown: false,
    rightDown: false,
    activeInCanvas: false,
  };

  let hitBoxes = [];

  function canvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function findHit(x, y) {
    for (let i = hitBoxes.length - 1; i >= 0; i--) {
      const box = hitBoxes[i];
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        return box.id;
      }
    }
    return null;
  }

  window.addEventListener('keydown', (e) => {
    onFirstInteraction();
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    if (!keys.has(code)) {
      if (code === 'KeyP' || code === 'Escape') onAction('toggle-pause');
      else if (code === 'KeyR') onAction('restart-race');
      else if (code === 'KeyM') onAction('toggle-mute');
      else if (code === 'Enter') onAction('confirm-primary');
    }
    keys.add(code);
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
    mouse.leftDown = false;
    mouse.rightDown = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const pt = canvasCoords(e);
    mouse.x = pt.x;
    mouse.y = pt.y;
    mouse.activeInCanvas = true;
    const hit = findHit(pt.x, pt.y);
    canvas.style.cursor = hit ? 'pointer' : 'crosshair';
  });

  canvas.addEventListener('mouseleave', () => {
    mouse.activeInCanvas = false;
    mouse.leftDown = false;
    mouse.rightDown = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    onFirstInteraction();
    const pt = canvasCoords(e);
    mouse.x = pt.x;
    mouse.y = pt.y;
    const hitId = findHit(pt.x, pt.y);
    if (hitId) {
      onAction(hitId);
      return;
    }
    if (e.button === 0) mouse.leftDown = true;
    if (e.button === 2) mouse.rightDown = true;
  });

  canvas.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.leftDown = false;
    if (e.button === 2) mouse.rightDown = false;
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  function setHitBoxes(boxes) {
    hitBoxes = boxes;
  }

  function readDrivingControls(mouseSteerEnabled, playerCar, cameraTransform) {
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    const driftKey = keys.has('Space');
    const boostKey = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyE');

    let throttle = up ? 1 : 0;
    let brake = down ? 1 : 0;
    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    let drift = driftKey;
    const boost = boostKey;

    // Mouse driving support: left-click accelerates, right-click brakes/drifts, cursor steers when enabled
    if (mouse.leftDown) throttle = 1;
    if (mouse.rightDown) {
      brake = 0.85;
      drift = true;
    }

    if (mouseSteerEnabled && mouse.activeInCanvas && steer === 0 && playerCar && cameraTransform) {
      const worldMouseX = (mouse.x - cameraTransform.halfW) / cameraTransform.zoom + cameraTransform.x;
      const worldMouseY = (mouse.y - cameraTransform.halfH) / cameraTransform.zoom + cameraTransform.y;
      const targetAngle = Math.atan2(worldMouseY - playerCar.y, worldMouseX - playerCar.x);
      let err = targetAngle - playerCar.angle;
      while (err > Math.PI) err -= Math.PI * 2;
      while (err < -Math.PI) err += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, err * 2.1));
    }

    return { throttle, brake, steer, drift, boost };
  }

  return {
    setHitBoxes,
    readDrivingControls,
  };
}
