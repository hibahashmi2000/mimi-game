// Rooms are 15 x 11 tiles. f: furniture [type, x, y, w, h]. knocks: things Mimi can push off furniture.
// max: how many critters are out at once. par: seconds for the speed star.
export const W = 15, H = 11;
export const LEVELS = [
  { name: 'The kitchen', tip: 'Hold Space to lay yarn, then walk back onto your own trail to close the loop.',
    floor: 'wood', wall: '#d8d2c6', mimi: [7, 9], mice: 6, flies: 0, max: 3, par: 50,
    f: [['counter', 2, 2, 4, 1], ['counter', 9, 2, 4, 1], ['counter', 6, 5, 3, 2], ['blanket', 2, 6, 2, 2], ['plant', 12, 7, 1, 1]],
    knocks: [['roses', 3, 2], ['coffee', 11, 2]], dogs: [['bulldog', 7, 0]], boxes: [], nip: false },
  { name: 'The living room', tip: 'Butterflies fly over furniture. Only a yarn loop can catch them.',
    floor: 'rug', wall: '#d9d4c8', mimi: [7, 9], mice: 5, flies: 3, max: 4, par: 65,
    f: [['table', 5, 4, 5, 2], ['chair', 2, 2, 2, 2], ['chair', 11, 2, 2, 2], ['blanket', 2, 7, 3, 1], ['shelf', 10, 8, 3, 1]],
    knocks: [['books', 6, 5], ['tissue', 9, 4], ['soap', 5, 4], ['bottle', 11, 8]], dogs: [['bulldog', 7, 1]], boxes: [[1, 5], [13, 6]], nip: false },
  { name: 'The bedroom', tip: 'The dachshund runs ahead to cut you off. Double back!',
    floor: 'wood', wall: '#c9c6d6', mimi: [7, 9], mice: 7, flies: 3, max: 4, par: 75,
    f: [['bed', 6, 2, 3, 3], ['shelf', 2, 2, 2, 1], ['shelf', 11, 2, 2, 1], ['table', 2, 5, 2, 2], ['chair', 11, 5, 2, 2], ['plant', 5, 7, 1, 1], ['plant', 9, 7, 1, 1]],
    knocks: [['books', 3, 2], ['soap', 11, 2], ['tissue', 2, 6]], dogs: [['bulldog', 1, 0], ['dachshund', 13, 0]], boxes: [[7, 7]], nip: true },
  { name: 'The garden', tip: 'The puppy loves yarn and will bite straight through your trail.',
    floor: 'grass', wall: '#9ccbe0', mimi: [7, 9], mice: 7, flies: 4, max: 5, par: 85,
    f: [['hedge', 2, 2, 3, 1], ['hedge', 10, 2, 3, 1], ['pond', 6, 4, 3, 2], ['hedge', 2, 4, 1, 3], ['hedge', 12, 4, 1, 3], ['pot', 4, 8, 1, 1], ['pot', 10, 8, 1, 1]],
    knocks: [['roses', 4, 8], ['roses', 10, 8]], dogs: [['bulldog', 7, 0], ['puppy', 13, 1]], boxes: [[4, 5], [10, 5]], nip: true },
  { name: 'Everyone is home', tip: 'All three dogs. Swish your tail when they corner you.',
    floor: 'rug', wall: '#dcc3bd', mimi: [7, 9], mice: 8, flies: 4, max: 5, par: 100,
    f: [['counter', 2, 2, 3, 1], ['table', 6, 3, 3, 2], ['shelf', 10, 2, 3, 1], ['chair', 2, 5, 2, 2], ['chair', 11, 5, 2, 2], ['blanket', 6, 7, 3, 1], ['plant', 2, 9, 1, 1], ['plant', 12, 9, 1, 1]],
    knocks: [['coffee', 3, 2], ['tissue', 6, 4], ['books', 8, 3], ['bottle', 11, 2]], dogs: [['bulldog', 7, 0], ['dachshund', 1, 0], ['puppy', 13, 0]], boxes: [[5, 6], [9, 6]], nip: true },
];
