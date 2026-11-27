// Keyboard + mouse input. One object owns the pressed keys and the
// click position; the game reads it every frame, never the DOM directly.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    click: null, // {x, y} in canvas pixels, consumed by the game once read
    left: false, right: false, jump: false, sprint: false, hide: false,
    anyKey: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyH: 'hide',
  };

  function refresh() {
    state.left = keys.has('left');
    state.right = keys.has('right');
    state.jump = keys.has('jump');
    state.sprint = keys.has('sprint');
    state.hide = keys.has('hide');
  }

  function onKeyDown(event) {
    const name = KEYMAP[event.code];
    if (name) {
      // Prevent page scroll on arrows/space while playing.
      event.preventDefault();
      if (!event.repeat) state.anyKey = true;
      keys.add(name);
      refresh();
    }
    if (event.code === 'KeyR') state.anyKey = true;
  }
  function onKeyUp(event) {
    const name = KEYMAP[event.code];
    if (name) {
      keys.delete(name);
      refresh();
    }
  }
  function toCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function onPointerDown(event) {
    state.click = toCanvas(event.clientX, event.clientY);
    state.anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  return state;
}

// True while the named action key is held this frame.
export function pressed(input, action) {
  return input[action] === true;
}
