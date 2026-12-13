/* Large-grain noise field blocks for tier3 (IUCN extinct) cards.
 *
 * Usage: card.innerHTML += window.BioExtinctNoise.html();
 * Styling lives in assets/css/extinct-noise.css.
 * Blocks jump between discrete positions (CSS steps) instead of drifting,
 * which is what gives the Phigros-style glitch feel.
 */
(function () {
  'use strict';

  var COLORS = ['#c0564c', '#8f3733', '#ddb4aa'];

  // x%, y%, tx(px), ty(px), size(px), duration(s), delay(s), color index
  var SEEDS = [
    [0, 14, -34, -12, 14, 4.2, .1, 0], [13, 0, -20, -36, 11, 5.4, 1.2, 2],
    [34, 0, -6, -44, 16, 4.6, 2.1, 1], [56, 0, 6, -42, 12, 5.8, .5, 0],
    [78, 0, 18, -38, 15, 4.0, 1.8, 2], [94, 10, 34, -30, 11, 5.1, 2.7, 1],
    [100, 34, 44, -8, 17, 4.8, .8, 0], [100, 62, 46, 10, 12, 5.6, 2.3, 2],
    [94, 88, 34, 32, 15, 4.4, 1.4, 1], [76, 100, 16, 42, 11, 5.9, .3, 0],
    [52, 100, 2, 46, 16, 4.9, 2.9, 2], [30, 100, -12, 42, 13, 5.2, 1.0, 1],
    [10, 94, -30, 30, 11, 4.7, 2.5, 0], [0, 72, -40, 16, 15, 5.5, .6, 2],
    [0, 44, -42, -2, 12, 4.1, 1.9, 1], [0, 24, -36, -18, 14, 5.7, 3.1, 0],
    [26, 4, -16, -34, 10, 4.5, 2.2, 2], [64, 4, 12, -36, 13, 5.3, .9, 1],
    [88, 46, 38, 2, 10, 4.3, 2.8, 0], [20, 78, -26, 26, 12, 5.0, 1.6, 2]
  ];

  function html() {
    return '<span class="extinct-noise" aria-hidden="true">' + SEEDS.map(function (s) {
      return '<i style="--x:' + s[0] + '%;--y:' + s[1] + '%;--tx:' + s[2] +
        'px;--ty:' + s[3] + 'px;--s:' + s[4] + 'px;--d:' + s[5] +
        's;--delay:' + s[6] + 's;--nc:' + COLORS[s[7]] + '"></i>';
    }).join('') + '</span>';
  }

  window.BioExtinctNoise = { html: html };
})();
