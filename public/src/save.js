// Saved stars and best scores are kept by room number. The first version had five rooms, one for each place,
// and each of those is now the first of the two rooms there. Moves an old save over once.
// It also had one mute button. Whoever used that starts with both the music and the sounds off.
export function upgrade({ muted, ...save }) {
  if (muted) save.music = save.sound = false;
  if (save.rooms === 10) return save;
  const move = list => Object.fromEntries(Object.entries(list || {}).map(([i, v]) => [i * 2, v]));
  return { ...save, stars: move(save.stars), best: move(save.best), rooms: 10 };
}
// A room is open once the one before it is cleared, or if it was cleared itself. before: the place of the last room before it that is not hidden, -1 if there is none
export const isOpen = (save, i, before = i - 1) => before < 0 || !!save.stars[before] || !!save.stars[i];
