// Kata 11 · Solution

export function createHistory(initial, { groupMs = 1000, limit = 100 } = {}) {
  let states = [initial];
  let index = 0;
  let lastPushAt = -Infinity;

  return {
    get current() {
      return states[index];
    },
    get canUndo() {
      return index > 0;
    },
    get canRedo() {
      return index < states.length - 1;
    },

    push(value) {
      if (Object.is(value, states[index])) return;
      const now = Date.now();
      const grouped = now - lastPushAt < groupMs;

      states = states.slice(0, index + 1);
      if (grouped) states[index] = value;
      else states.push(value);
      states = states.slice(-limit);
      index = states.length - 1;
      lastPushAt = now;
    },

    undo() {
      if (index > 0) index--;
      lastPushAt = -Infinity;
      return states[index];
    },

    redo() {
      if (index < states.length - 1) index++;
      lastPushAt = -Infinity;
      return states[index];
    },
  };
}
