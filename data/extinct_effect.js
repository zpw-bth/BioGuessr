/* Non-blocking large-grain noise field for extinct species in matches. */
(function () {
  'use strict';
  var el = null;
  var timer = null;
  var lastKey = '';
  var colors = ['#f8fbfd', '#dbe6ee', '#aebec9'];
  // x%, y%, tx(px), ty(px), size(px), duration(s), delay(s), color index
  var seeds = [
    [7, 16, -92, -48, 22, 5.4, .1, 0], [22, 7, -56, -88, 17, 6.1, 1.3, 2],
    [42, 3, -14, -98, 26, 4.9, 2.2, 1], [64, 5, 26, -94, 19, 5.8, .7, 0],
    [84, 14, 74, -70, 24, 6.3, 1.8, 2], [94, 34, 102, -28, 17, 5.2, 2.6, 1],
    [96, 56, 106, 14, 26, 6.5, .4, 0], [90, 78, 84, 46, 19, 5.5, 1.5, 2],
    [74, 92, 44, 82, 24, 6.2, 2.7, 1], [54, 96, 6, 100, 20, 5.0, .9, 0],
    [34, 94, -36, 90, 27, 6.6, 1.9, 2], [16, 86, -76, 62, 17, 5.3, 2.8, 1],
    [6, 66, -104, 22, 24, 6.0, .2, 0], [4, 44, -108, -10, 19, 5.6, 1.3, 2],
    [11, 24, -80, -50, 26, 6.4, 2.4, 1], [26, 6, -44, -88, 17, 5.4, .6, 0],
    [46, 4, -8, -104, 23, 6.3, 1.7, 2], [66, 6, 28, -96, 19, 5.9, 2.9, 1]
  ];

  function build() {
    if (el) return;
    el = document.createElement('div');
    el.className = 'extinct-encounter';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = seeds.map(function (s) {
      return '<i style="--x:' + s[0] + '%;--y:' + s[1] + '%;--tx:' + s[2] +
        'px;--ty:' + s[3] + 'px;--s:' + s[4] + 'px;--d:' + s[5] +
        's;--delay:' + s[6] + 's;--nc:' + colors[s[7]] + '"></i>';
    }).join('');
    document.body.appendChild(el);
  }

  function play(key) {
    key = String(key || 'extinct');
    if (lastKey === key) return;
    lastKey = key;
    build();
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(function () {
      el.classList.remove('on');
      lastKey = '';
    }, 4200);
  }

  window.BioExtinctEffect = { play: play };
})();
