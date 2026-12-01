// Keyboard + mouse input. The game reads a plain object each step; clicks are
// queued as one-frame actions so a click is never eaten by a slow frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CRAFT = 4;
export const ACTION_EAT = 8;

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, rightClicked: false };
  let actions = 0;

  function keyName(event) {
    const k = event.key;
    if (k === ' ') return 'Space';
    if (k.length === 1) return k.toLowerCase();
    return k;
  }

  window.addEventListener('keydown', (event) => {
    const k = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(k);
    if (k === 'Enter' || k === 'Space') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'Escape') actions |= ACTION_PAUSE;
    if (k === 'c') actions |= ACTION_CRAFT;
    if (k === 'e') actions |= ACTION_EAT;
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
    if (event.button === 0) {
      mouse.clicked = true;
      actions |= ACTION_CONFIRM;
    } else if (event.button === 2) mouse.rightClicked = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    mouse,
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    running() {
      return keys.has('Shift');
    },
    toolKey() {
      if (keys.has('1')) return 'axe';
      if (keys.has('2')) return 'spear';
      if (keys.has('3')) return 'torch';
      return null;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    // Return bits the caller did not use (confirm/pause are read in the outer
    // loop; craft/eat belong to the world step and must survive the trip).
    putBack(bits) {
      actions |= bits;
    },
    takeClick() {
      const was = mouse.clicked;
      mouse.clicked = false;
      return was;
    },
    takeRightClick() {
      const was = mouse.rightClicked;
      mouse.rightClicked = false;
      return was;
    },
  };
}
