/**
 * Friendly assertion: fails with YOUR message only, no diff noise.
 * @param {unknown} condition
 * @param {string} message
 */
export function must(condition, message) {
  if (!condition) {
    const error = new Error(message);
    error.stack = message; // keep the output to one clear sentence
    throw error;
  }
}

/**
 * "1 time" / "3 times"
 * @param {number} count
 */
export function times(count) {
  return count === 1 ? '1 time' : `${count} times`;
}
