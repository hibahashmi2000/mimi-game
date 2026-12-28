// Saved stars and best scores are kept by room number. The first version had five rooms, one for each place,
// and each of those is now the first of the two rooms there. Moves an old save over once.
export function upgrade(save) {
  if (save.rooms === 10) return save;
  const move = list => Object.fromEntries(Object.entries(list || {}).map(([i, v]) => [i * 2, v]));
  return { ...save, stars: move(save.stars), best: move(save.best), rooms: 10 };
}
// A room is open once the one before it is cleared, or if it was cleared itself.
export const isOpen = (save, i) => !i || !!save.stars[i - 1] || !!save.stars[i];
