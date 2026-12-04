// Word Forge — keyboard and pointer input as a small event queue.
// main.js takes the events once a frame, so a press between frames is never
// lost and never counted twice.

export function createInput(canvas) {
  const events = [];
  const rect = () => canvas.getBoundingClientRect();

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (/^Key[A-Z]$/.test(event.code)) {
      events.push({ kind: 'letter', letter: event.code.slice(3) });
      event.preventDefault();
    } else if (event.code === 'Backspace') {
      events.push({ kind: 'back' });
      event.preventDefault();
    } else if (event.code === 'Enter') {
      events.push({ kind: 'forge' });
      event.preventDefault();
    } else if (event.code === 'KeyM') {
      events.push({ kind: 'mulligan' });
    } else if (event.code === 'Space') {
      events.push({ kind: 'confirm' });
      event.preventDefault();
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const r = rect();
    events.push({
      kind: 'click',
      x: ((event.clientX - r.left) / r.width) * 1280,
      y: ((event.clientY - r.top) / r.height) * 720,
    });
  });

  window.addEventListener('blur', () => {
    events.length = 0;
  });

  return {
    /** The events since the last call, in order. */
    takeEvents() {
      return events.splice(0, events.length);
    },
  };
}
