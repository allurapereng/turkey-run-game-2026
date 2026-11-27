// Keyboard and mouse input, with edge detection: an action fires once per
// press, not once per frame the key is held. The game reads this every step.

export const ACTION_JUMP = 'jump';
export const ACTION_HIDE = 'hide';
export const ACTION_DASH = 'dash';
export const ACTION_START = 'start';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const HIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight']);
const RING_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'KeyB']);
const START_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const RESTART_KEYS = new Set(['KeyR']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseDown = false;
  let mousePressed = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    // Space and arrows scroll the page: the game owns them.
    if (JUMP_KEYS.has(event.code) || HIDE_KEYS.has(event.code)) event.preventDefault();
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseDown(event) {
    event.preventDefault();
    mouseDown = true;
    mousePressed = true;
  }
  function onMouseUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  function anyPressed(codes) {
    for (const code of codes) if (pressed.has(code)) return true;
    return false;
  }

  return {
    get left() {
      return held.has('ArrowLeft') || held.has('KeyA');
    },
    get right() {
      return held.has('ArrowRight') || held.has('KeyD');
    },
    get hiding() {
      return HIDE_KEYS.size > 0 && [...HIDE_KEYS].some((c) => held.has(c));
    },
    /** Held, not pressed: the Pardon Bell rings while the button is held. */
    get ring() {
      return [...RING_KEYS].some((c) => held.has(c)) || mouseDown;
    },
    get mouseHeld() {
      return mouseDown;
    },
    jumpPressed() {
      return anyPressed(JUMP_KEYS) || mousePressed;
    },
    dashPressed() {
      return anyPressed(DASH_KEYS);
    },
    startPressed() {
      return anyPressed(START_KEYS) || mousePressed;
    },
    pausePressed() {
      return anyPressed(PAUSE_KEYS);
    },
    restartPressed() {
      return anyPressed(RESTART_KEYS) || mousePressed;
    },
    mutePressed() {
      return anyPressed(MUTE_KEYS);
    },
    /** Call once per frame after the game has read the presses. */
    endFrame() {
      pressed.clear();
      mousePressed = false;
    },
  };
}
