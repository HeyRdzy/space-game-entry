// Keyboard + mouse input. The game reads held keys every frame and
// edge-triggered actions (scan, harvest, dock, jump, pause) once per press.
// Mouse: click a site to lock the autopilot onto it.

export function createInput(canvas, hooks) {
  const keys = {};
  const pressed = new Set(); // edge-triggered keys, consumed by the game

  const CODE_TO_KEY = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyS: 'brake', ArrowDown: 'brake',
  };
  const CODE_TO_ACTION = {
    KeyE: 'scan', KeyF: 'act', KeyG: 'jump', KeyP: 'pause',
    Space: 'confirm', Escape: 'escape', Digit1: 'mode1', Digit2: 'mode2',
    Digit3: 'mode3', KeyM: 'mute',
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    const k = CODE_TO_KEY[e.code];
    if (k) { keys[k] = true; e.preventDefault(); }
    const a = CODE_TO_ACTION[e.code];
    if (a) { pressed.add(a); e.preventDefault(); }
  }
  function onKeyUp(e) {
    const k = CODE_TO_KEY[e.code];
    if (k) keys[k] = false;
  }
  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (hooks.onClick) hooks.onClick(x, y);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  return {
    keys,
    // True once per press; the game consumes the action, then it clears.
    take(action) {
      if (pressed.has(action)) { pressed.delete(action); return true; }
      return false;
    },
    peek(action) {
      return pressed.has(action);
    },
    clear(action) {
      pressed.delete(action);
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('click', onClick);
    },
  };
}
