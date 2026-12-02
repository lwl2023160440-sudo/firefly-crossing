// input.js — keyboard + mouse input for Firefly Crossing.
// Movement: mouse (the firefly follows it) or WASD / arrow keys.
// Dash: Space or a mouse click — a short burst of speed + invincibility.
// P pauses, M mutes, R restarts from the game-over screen.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    // Mouse position in canvas pixels (1280x720 space), or null until moved.
    mouseX: null,
    mouseY: null,
    mouseActive: false,
    // Edge-triggered actions, consumed by the game loop each frame.
    dashPressed: false,
    pausePressed: false,
    mutePressed: false,
    restartPressed: false,
    anyKeyPressed: false,
    clickPressed: false,
  };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function isDashKey(code) {
    return code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight';
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    state.anyKeyPressed = true;
    if (isDashKey(event.code)) state.dashPressed = true;
    if (event.code === 'KeyP') state.pausePressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
    if (event.code === 'KeyR') state.restartPressed = true;
    // Keep the page from scrolling on game keys.
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event.clientX, event.clientY);
    state.mouseX = point.x;
    state.mouseY = point.y;
    state.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event.clientX, event.clientY);
    state.mouseX = point.x;
    state.mouseY = point.y;
    state.mouseActive = true;
    state.clickPressed = true;
    state.dashPressed = true;
    state.anyKeyPressed = true;
  });

  // Movement vector from the held keys, normalised so diagonals are not faster.
  state.moveVector = function moveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  };

  state.hasKeyboardMove = function hasKeyboardMove() {
    return keys.has('ArrowLeft') || keys.has('ArrowRight') || keys.has('ArrowUp') || keys.has('ArrowDown')
      || keys.has('KeyA') || keys.has('KeyD') || keys.has('KeyW') || keys.has('KeyS');
  };

  // Clear the edge-triggered flags after the game loop has read them.
  state.consumeFrame = function consumeFrame() {
    state.dashPressed = false;
    state.pausePressed = false;
    state.mutePressed = false;
    state.restartPressed = false;
    state.anyKeyPressed = false;
    state.clickPressed = false;
  };

  return state;
}
