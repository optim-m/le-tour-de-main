'use strict'
// Linocut plates. Paths and hatching are drawn in the same coordinate system.
function plate(i, p = 0) {
  const path = (d, fill = 'none', width = 1.6) =>
    '<path d="' + d + '" fill="' + fill + '" stroke-width="' + width + '"/>'
  const group = (t, v) => '<g transform="' + t + '">' + v + '</g>'
  const seq = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('')
  const ink = 'currentColor',
    paper = 'var(--paper)',
    red = 'var(--red)'
  function leaf(x, y, angle, z = 1) {
    return group(
      'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + z + ')',
      path('M0 0Q7 -23 28 -19L34 -20L32 -17Q24 6 0 0Z', ink) +
        '<g stroke="' +
        paper +
        '">' +
        path(
          'M1 -1L28 -17' + seq(5, (j) => 'M' + (6 + 4 * j) + ' ' + (-4 - 2.35 * j) + 'l1 -7m-1 7l7 1'),
          'none',
          1.05,
        ) +
        '</g>',
    )
  }
  function pear(x, y, z) {
    return group(
      'translate(' + x + ' ' + y + ') scale(' + z + ')',
      path('M0 0Q-1 -8 6 -13', 'none', 2.4) +
        path('M0 0C11 -3 8 10 16 19C31 43 -26 46 -17 22C-15 17 -10 15 -8 7Q-6 -1 0 0', red) +
        seq(6, (j) =>
          path('M' + (6 - j) + ' ' + (6 + j * 2) + 'q' + (22 - j) + ' 25 -1 ' + (29 - 2 * j), 'none', 0.85),
        ) +
        '<g stroke="' +
        paper +
        '">' +
        path('M-6 12q-1 4 -5 8M-13 25l0 2', 'none', 2.5) +
        '</g>',
    )
  }
  const earth = seq(6, (k) =>
    path('M' + (24 + 7 * k) + ' ' + (104 + 3 * k) + 'h' + (146 - k * 13), 'none', k ? 0.8 : 2),
  )
  const stem =
    path('M78 122L85 72L76 49L84 47L95 68L108 65L113 70L99 80L99 119', paper, 2.5) +
    seq(5, (k) => path('M' + (80 + 3 * k) + ' ' + (119 - k * 3) + 'l5 -39', 'none', 1))
  const wrap = seq(6, (k) => path('M82 ' + (71 + k * 4) + 'l20 -4l0 5l-20 4Z', k % 2 ? paper : red, 1.3))
  const plants = [
    stem +
      path('M90 73Q102 51 84 19L89 19Q104 40 95 70Z', ink) +
      path('M96 49Q114 25 139 20M94 54L60 37M90 31L114 12', 'none', 2.2) +
      leaf(85, 26, -100, 0.68) +
      leaf(90, 35, -148, 1.15) +
      leaf(93, 52, 225, 0.75) +
      leaf(68, 40, 186, 1.1) +
      leaf(62, 37, 206, 1) +
      leaf(98, 39, -24, 0.9) +
      leaf(111, 33, 12, 1) +
      leaf(121, 25, 48, 1.1) +
      leaf(139, 20, 20, 0.8) +
      pear(132, 36, 0.98) +
      wrap +
      path('M100 84q17 -21 19 -10t-19 10q8 17 20 17M98 84q-30 -24 -34 -13t34 13L62 99', 'none', 2),
    earth +
      path('M89 102Q106 66 82 20M96 67L62 47M96 54L127 34', 'none', 4) +
      leaf(86, 28, 246, 1) +
      leaf(90, 35, 194, 1.4) +
      leaf(92, 43, -35, 1) +
      leaf(98, 53, 28, 1.5) +
      leaf(121, 38, 53, 0.88) +
      leaf(68, 51, 182, 1) +
      leaf(70, 50, 235, 0.8) +
      path('M65 70h58l-9 37h-41Z', red) +
      path('M60 67h68v9H60Z', paper) +
      seq(9, (j) => path('M' + (90 + j * 3) + ' 78l-6 27', 'none', 1)),
    earth +
      path('M33 105Q33 -6 92 77T147 42', 'none', 5) +
      leaf(41, 52, 233, 1) +
      leaf(49, 44, 260) +
      leaf(55, 43, -35) +
      leaf(58, 45, 21, 0.9) +
      leaf(146, 66, 217, 0.7) +
      leaf(148, 49, -21, 0.9) +
      leaf(145, 76, 15, 0.9) +
      path('M72 103Q110 70 145 103Z', red) +
      seq(6, (j) => path('M101 80q' + j * 5 + ' 20 ' + (j * 6 - 10) + ' 36', 'none', 1.2)) +
      path('M99 97V77h16v20', 'none', 2.2),
  ]
  const bloom = group(
    'translate(95 64)',
    seq(5 + 2 * i, (k) =>
      group(
        'rotate(' + (k * 360) / (5 + 2 * i) + ')',
        path('M0 0C-50 -54 48 -63 0 0', paper) + path('M0 -10l0 -22m0 22l6 -18m-6 18l-7 -18'),
      ),
    ) +
      '<circle r="13" fill="' +
      red +
      '"/>' +
      seq(13, (k) => group('rotate(' + k * 28 + ')', path('M0 -6v-5'))),
  )
  const tree =
    path('M96 101L92 49M96 81L62 47M95 79L129 50', 'none', 4) +
    seq(9, (k) => leaf(59 + 9 * k, 54 - Math.sin(k * 0.39) * 23, k * 18 - 138, 0.86)) +
    [
      pear(72, 55, 0.72) + pear(116, 56, 0.66),
      pear(95, 40, 1.1),
      pear(116, 46, 0.49) + pear(75, 48, 0.5) + pear(90, 60, 0.5),
    ][i] +
    earth
  return (
    '<svg aria-hidden="true" viewBox="0 0 190 130" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
    (p === 3 ? bloom : p === 2 ? tree : p === 4 ? [plants[1], tree, bloom][i] : plants[i]) +
    '</svg>'
  )
}
