// Percentages indexed by the number of red faces, from zero to six.
export const chances = Object.freeze([2, 14, 16, 19, 19, 16, 14]);

// Discard the incomplete final range so each choice is equally likely.
function randomBelow(limit) {
  const sample = new Uint16Array(1);
  const cutoff = 65536 - (65536 % limit);
  do { crypto.getRandomValues(sample); } while (sample[0] >= cutoff);
  return sample[0] % limit;
}

export function castSticks(draw = randomBelow) {
  let ticket = draw(100);
  let score = 0;
  while (ticket >= chances[score]) {
    ticket -= chances[score];
    score++;
  }

  // Shuffle the faces once. The animation and movement use the same six sticks.
  const faces = Array.from({length: 6}, (_, i) => i < score);
  for (let i = faces.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  return faces;
}
