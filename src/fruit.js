// The four fares. The level is what players read. The fruit is only a picture, never the answer. Each is drawn once, as [path, colour]
// layers in a 48 by 48 box, and used on the canvas and in the page.
const oval = (x, y, a, b, f) => [`M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0z`, f];
const guinep = (x, y) => [
  oval(x, y, 6.4, 6.6, '#3f7d2a'),
  oval(x - 0.5, y - 0.7, 5.6, 5.7, '#86bf4a'),
  oval(x - 2, y - 2.4, 1.7, 1.4, '#c6e592'),
];
const bumps = [];
for (let r = 0; r < 6; r++)
  for (let i = 0; i < 7; i++) {
    const x = 5 + i * 6 + (r % 2) * 3,
      y = 16 + r * 5;
    if (((x - 23) / 16) ** 2 + ((y - 28) / 15) ** 2 < 1) bumps.push(oval(x, y, 1.7, 1.4, '#4d7f2c'));
  }
export const FRUIT = [
  null,
  {
    name: 'June plum',
    level: 'Obvious',
    emoji: '🍋',
    art: [
      ['M23 13Q22 7 26 3l3 1q-3 4-3 9z', '#7a4f2c'],
      ['M27 8Q34 0 44 5 38 14 27 10z', '#3c9147'],
      oval(32, 28, 11.5, 14.5, '#b98a12'),
      oval(31.5, 27.5, 10.5, 13.5, '#d9b52c'),
      oval(17, 29, 13, 16, '#c08a10'),
      oval(16.6, 28.4, 12, 15, '#ffcb2e'),
      ['M7 21q4-8 11-8-7 4-9 15-3-3-2-7z', '#fff0a0'],
      ['M19 43q9-3 9-15 4 12-9 15z', '#e2a21a'],
      oval(20, 24, 1.1, 1.1, '#a8741a'),
      oval(23, 31, 1.2, 1.2, '#a8741a'),
      oval(15, 35, 1.1, 1.1, '#a8741a'),
    ],
  },
  {
    name: 'Guinep',
    level: 'Decent',
    emoji: '🫒',
    art: [
      ['M22 2l4 0 1 20-4 0zM23 13L11 20l1 2 13-6zM25 13l13 7-1 2-13-6z', '#7a4f2c'],
      ['M25 6Q34-1 45 4 38 13 26 9z', '#2f8a48'],
      ['M22 7Q12 0 3 6 11 14 22 10z', '#3c9f54'],
      ...guinep(11, 22),
      ...guinep(37, 22),
      ...guinep(24, 20),
      ...guinep(17, 31),
      ...guinep(31, 31),
      oval(24, 40, 6.8, 7, '#3f7d2a'),
      oval(24, 41, 5.6, 5.4, '#ffb98a'),
      oval(22.5, 39.5, 1.8, 1.4, '#ffe0c8'),
    ],
  },
  {
    name: 'Julie mango',
    level: 'Rare',
    emoji: '🥭',
    art: [
      ['M32 10Q32 5 36 2l3 2q-4 3-4 7z', '#7a4f2c'],
      ['M31 8Q23-1 11 3 17 13 30 11z', '#3c9147'],
      ['M31 8C43 7 48 17 45 28 42 40 28 48 15 46 3 44 0 34 5 26 11 17 18 9 31 8z', '#a8431b'],
      [
        'M31 9.5C42 8.500 46.500 17 43.500 27.500 40.500 38.500 27.500 46.400 15.500 44.500 4.500 42.700 1.900 34 6.300 26.800 12 18 19 10.500 31 9.500z',
        '#ffa52e',
      ],
      [
        'M31 9.5C42 8.500 46.500 17 43.500 27.500 42 33 38 37.500 33 40.700 37 30 34 19 22 12.600 25 10.500 28 9.700 31 9.500z',
        '#ea4f38',
      ],
      [
        'M6.300 26.800C1.900 34 4.500 42.700 15.500 44.500 19 45 22.500 44.700 25.500 44 17 41 11 35 10 21.800 8.500 23.500 7.500 25 6.300 26.800z',
        '#9dbb3c',
      ],
      ['M14 24q5-8 11-9-5 5-7 11-3 2-4-2z', '#ffe59a'],
    ],
  },
  {
    name: 'Breadfruit',
    level: 'Genius',
    emoji: '🍈',
    art: [
      ['M21 11L20 2h6l-1 9z', '#7a5a2c'],
      ['M26 9Q30 0 36 2l0 3 5-3 0 4 6 0-3 4 3 3Q36 18 26 11z', '#1f7a3f'],
      oval(23, 28, 19.5, 18.5, '#36611f'),
      oval(22.5, 27.5, 18.3, 17.3, '#7fb23f'),
      ['M8 20q5-9 14-9-9 5-11 14-4 0-3-5z', '#b9dc78'],
      ...bumps,
      ['M25 47Q24 31 45 25 50 42 36 47 30 49 25 47z', '#36611f'],
      ['M27 45.500Q27 33 44 27.500 47 41 35 45.500 31 47 27 45.500z', '#fff0b3'],
      ['M31 43Q32 36 41 32 42 39 35 42.500z', '#ffd75e'],
    ],
  },
];
export const fruitSvg = (r) =>
  `<svg class="fr" viewBox="0 0 48 48" aria-hidden="true">${FRUIT[r].art.map(([d, f]) => `<path d="${d}" fill="${f}"/>`).join('')}</svg>`;
