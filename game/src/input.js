// Keyboard and pointer input. Held keys give reel state; one-shot presses (cast,
// hook, shop, spots, pause) are queued as named actions and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
// The pointer position is kept in logical 1280x720 coordinates for aiming the cast.

export const ACTION_CONFIRM = 1;
export const ACTION_SHOP = 2;
export const ACTION_PAUSE = 4;
export const ACTION_NEXT_DAY = 8;

export function createInput(target) {
  let actions = 0;
  let hold = false;
  let aimX = 640;
  let aimY = 300;
  let spotKey = 0; // 1..3 when a spot key was pressed
  let buyKey = 0; // 1..9 when a shop number key was pressed

  function toLogical(event) {
    const rect = target.getBoundingClientRect();
    aimX = ((event.clientX - rect.left) / rect.width) * 1280;
    aimY = ((event.clientY - rect.top) / rect.height) * 720;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      if (event.code === 'Space') hold = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyT') {
      if (!event.repeat) actions |= ACTION_SHOP;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyN') {
      if (!event.repeat) actions |= ACTION_NEXT_DAY;
    } else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      if (!event.repeat) spotKey = Number(event.code.slice(-1));
    } else if (/^Digit[1-9]$/.test(event.code)) {
      if (!event.repeat) buyKey = Number(event.code.slice(-1));
    } else {
      return;
    }
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') hold = false;
  });
  window.addEventListener('blur', () => { hold = false; });

  target.addEventListener('pointermove', toLogical);
  target.addEventListener('pointerdown', (event) => {
    toLogical(event);
    actions |= ACTION_CONFIRM;
    hold = true;
  });
  target.addEventListener('pointerup', () => { hold = false; });
  target.addEventListener('pointerleave', () => { hold = false; });

  return {
    /** True while Space or the mouse button is held (reeling). */
    reelHeld() { return hold || false; },
    /** The pointer's logical x, for aiming the cast. */
    aimX() { return aimX; },
    aimY() { return aimY; },
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A spot key (1..3) pressed since the last call, or 0. */
    takeSpotKey() {
      const taken = spotKey;
      spotKey = 0;
      return taken;
    },
    /** A shop number key (1..9) pressed since the last call, or 0. */
    takeBuyKey() {
      const taken = buyKey;
      buyKey = 0;
      return taken;
    },
  };
}
