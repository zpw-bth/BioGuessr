/* Shared browser helpers. Loaded before page scripts. */
(function () {
  'use strict';

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function formatObs(n) {
    n = Number(n) || 0;
    if (n >= 1000000000) return (n / 1000000000).toFixed(1).replace(/\.0$/, '') + 'b';
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'm';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }

  function baseScore(levels) {
    if (levels <= 0) return 0;
    if (levels >= 6) return 1000;
    return Math.round(100 + 900 * Math.pow((levels - 1) / 5, 1.3));
  }

  function timeFactor(seconds) {
    if (seconds <= 25) return 1;
    if (seconds >= 60) return 0.5;
    return 1 - 0.5 * (seconds - 25) / 35;
  }

  function simpleTimeFactor(seconds) {
    if (seconds <= 5) return 1;
    if (seconds >= 30) return 0.5;
    return 1 - 0.5 * (seconds - 5) / 25;
  }

  function lineageIds(tree, id) {
    var out = [], cur = id;
    while (cur && cur !== 'root' && tree[cur]) {
      out.unshift(cur);
      cur = tree[cur].parent || 'root';
    }
    return out;
  }

  var childrenCache = new WeakMap();
  function childrenIndex(tree) {
    var cached = childrenCache.get(tree);
    if (cached) return cached;
    var index = {};
    Object.keys(tree).forEach(function (id) {
      var p = tree[id].parent;
      if (p) (index[p] || (index[p] = [])).push(id);
    });
    childrenCache.set(tree, index);
    return index;
  }

  function childrenOf(tree, id, sortMode) {
    var root = id === 'root';
    var index = childrenIndex(tree);
    var ids = root
      ? Object.keys(tree).filter(function (k) { return tree[k].parent === null; })
      : (index[id] || []).slice();
    if (sortMode === 'obs') {
      ids.sort(function (a, b) {
        var d = (tree[b].obs || 0) - (tree[a].obs || 0);
        return d || (window.BioNameSort ? window.BioNameSort.compare(tree[a].name, tree[b].name) : 0);
      });
    } else if (window.BioNameSort) {
      ids.sort(function (a, b) { return window.BioNameSort.compare(tree[a].name, tree[b].name); });
    }
    return ids;
  }

  var PALETTE = ['#3a7d5c', '#b06a3b', '#5b6fb0', '#8a5ca8', '#a8455e', '#3f8a8a'];
  function colorFor(name) {
    var h = 0;
    name = String(name || '');
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return PALETTE[h % PALETTE.length];
  }

  function initialOf(name) {
    return String(name || '?').trim().slice(0, 1) || '?';
  }

  window.BioUtil = {
    escapeHtml: escapeHtml,
    escapeXml: escapeHtml,
    formatObs: formatObs,
    baseScore: baseScore,
    baseScoreForLevels: baseScore,
    timeFactor: timeFactor,
    simpleTimeFactor: simpleTimeFactor,
    lineageIds: lineageIds,
    childrenOf: childrenOf,
    colorFor: colorFor,
    initialOf: initialOf
  };
})();
