/* Shared taxonomy selector component.
 *
 *   var selector = BioSelector.create(el, {
 *     tree: BIOGUESSR_DATA.tree,
 *     species: BIOGUESSR_DATA.species,
 *     submitText: '确定',
 *     onSubmit: function (selection) { ... }
 *   });
 *
 * The component owns tree navigation, search, sorting and the species input,
 * so every mode can render the exact same selector.
 */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function kidsOf(children, id) {
    return (children[id || 'root'] || []).slice();
  }

  function formatObs(n) {
    n = Number(n) || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'm';
    if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }

  function create(root, opts) {
    opts = opts || {};
    var tree = opts.tree || {};
    var species = opts.species || [];
    var children = {};
    Object.keys(tree).forEach(function (id) {
      var p = tree[id].parent || 'root';
      (children[p] || (children[p] = [])).push(id);
    });
    var bySpeciesId = {};
    species.forEach(function (sp) { bySpeciesId[sp.id] = sp; });

    function rebuildChildren() {
      children = {};
      Object.keys(tree).forEach(function (id) {
        var parent = tree[id].parent || 'root';
        (children[parent] || (children[parent] = [])).push(id);
      });
    }

    var state = {
      current: 'root',
      sort: (function () {
        try {
          var saved = localStorage.getItem('bioguessr_selector_sort');
          if (saved === 'obs' || saved === 'initial') return saved;
        } catch (e) { /* ignore */ }
        return opts.sort || 'initial';
      })(),
      search: '',
      speciesGuess: '',
      locked: false,
      simple: false,
      choices: [],
      onPick: null
    };

    root.classList.add('biosel');
    if (opts.size) root.classList.add('biosel-' + opts.size);
    root.innerHTML =
      '<div class="biosel-crumb"></div>' +
      '<div class="biosel-search"><input type="text" placeholder="' +
        esc(opts.searchPlaceholder || '搜索分类或物种…') + '" autocomplete="off"></div>' +
      '<div class="biosel-sort">' +
        '<button type="button" data-sort="initial">首字母</button>' +
        '<button type="button" data-sort="obs">观察量</button>' +
      '</div>' +
      '<ul class="biosel-options"></ul>' +
      '<div class="biosel-species" hidden><input type="text" placeholder="' +
        esc(opts.speciesPlaceholder || '种名（可选，+200）') + '" autocomplete="off"></div>' +
      '<div class="biosel-foot"><button class="biosel-submit" type="button">' +
        esc(opts.submitText || '确定') + '</button></div>';

    var el = {
      crumb: root.querySelector('.biosel-crumb'),
      search: root.querySelector('.biosel-search input'),
      sort: root.querySelector('.biosel-sort'),
      options: root.querySelector('.biosel-options'),
      species: root.querySelector('.biosel-species'),
      speciesInput: root.querySelector('.biosel-species input'),
      submit: root.querySelector('.biosel-submit')
    };

    function compareName(a, b) {
      return window.BioNameSort ? window.BioNameSort.compare(a, b) : 0;
    }

    function sortedKids(id) {
      var ids = kidsOf(children, id);
      if (state.sort === 'obs') {
        ids.sort(function (a, b) {
          return (tree[b].obs || 0) - (tree[a].obs || 0) || compareName(tree[a].name, tree[b].name);
        });
      } else {
        ids.sort(function (a, b) { return compareName(tree[a].name, tree[b].name); });
      }
      return ids;
    }

    function lineage(id) {
      var out = [], cur = id;
      while (cur && cur !== 'root' && tree[cur]) {
        out.unshift(cur);
        cur = tree[cur].parent || 'root';
      }
      return out;
    }

    function renderCrumb() {
      var path = lineage(state.current);
      var html = '<button type="button" data-go="root"' +
        (state.current === 'root' ? ' class="current"' : '') + '>生物</button>';
      path.forEach(function (id) {
        html += '<span>›</span><button type="button" data-go="' + esc(id) + '"' +
          (id === state.current ? ' class="current"' : '') + '>' + esc(tree[id].name) + '</button>';
      });
      el.crumb.innerHTML = html;
    }

    function renderSearch() {
      var q = state.search.trim().toLowerCase();
      var hits = [];
      Object.keys(tree).forEach(function (id) {
        var name = (tree[id].name || '').toLowerCase();
        if (name.indexOf(q) !== -1) hits.push({ kind: 'taxon', id: id });
      });
      species.forEach(function (sp) {
        if ((sp.name || '').toLowerCase().indexOf(q) !== -1 ||
            (sp.sci || '').toLowerCase().indexOf(q) !== -1) {
          hits.push({ kind: 'species', sp: sp });
        }
      });
      el.options.innerHTML = hits.slice(0, 50).map(function (h) {
        if (h.kind === 'species') {
          return '<li><button class="biosel-option" type="button" data-species="' +
            esc(h.sp.id) + '"><span class="biosel-name">' + esc(h.sp.name) +
            '</span><span class="biosel-meta">种</span></button></li>';
        }
        return '<li><button class="biosel-option" type="button" data-id="' + esc(h.id) +
          '"><span class="biosel-name">' + esc(tree[h.id].name) +
          '</span><span class="biosel-meta">' + esc(tree[h.id].rank) +
          (tree[h.id].obs ? ' · ' + formatObs(tree[h.id].obs) : '') + '</span></button></li>';
      }).join('') || '<li class="biosel-option empty">没有匹配的分类或物种</li>';
    }

    function renderOptions() {
      var ids = sortedKids(state.current);
      el.options.innerHTML = ids.map(function (id) {
        return '<li><button class="biosel-option" type="button" data-id="' + esc(id) +
          '"><span class="biosel-name">' + esc(tree[id].name) +
          '</span><span class="biosel-meta">' + esc(tree[id].rank) +
          (tree[id].obs ? ' · ' + formatObs(tree[id].obs) : '') + '</span></button></li>';
      }).join('') || '<li class="biosel-option empty">已到最低层级，可填写种名</li>';
    }

    function render() {
      if (state.simple) {
        el.options.innerHTML = state.choices.map(function (o) {
          return '<li><button class="biosel-option biosel-choice" type="button" data-choice="' +
            esc(o.id) + '"' + (state.locked ? ' disabled' : '') + '>' +
            '<span class="biosel-name">' + esc(o.name) + '</span>' +
            '<span class="biosel-meta">' + esc(o.sci || '种') + '</span></button></li>';
        }).join('');
        el.submit.disabled = true;
        return;
      }
      renderCrumb();
      if (state.search.trim()) renderSearch(); else renderOptions();
      el.search.value = state.search;
      var isGenus = state.current !== 'root' && tree[state.current] &&
        tree[state.current].rank === '属';
      el.species.hidden = !isGenus;
      el.speciesInput.value = state.speciesGuess;
      el.sort.querySelectorAll('button').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-sort') === state.sort);
      });
      el.submit.disabled = state.locked;
      root.classList.toggle('is-genus', !!isGenus);
      var payload = {
        id: state.current,
        species: isGenus ? state.speciesGuess : '',
        name: state.current === 'root' ? '生物' : (tree[state.current] ? tree[state.current].name : '')
      };
      if (typeof opts.onChange === 'function') opts.onChange(payload);
    }

    el.crumb.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (!b || state.locked) return;
      state.current = b.getAttribute('data-go');
      state.search = '';
      state.speciesGuess = '';
      render();
    });

    el.options.addEventListener('click', function (e) {
      var b = e.target.closest('[data-id],[data-species],[data-choice]');
      if (!b || state.locked) return;
      var choice = b.getAttribute('data-choice');
      if (choice && state.simple && typeof state.onPick === 'function') {
        state.onPick(choice);
        return;
      }
      var spId = b.getAttribute('data-species');
      if (spId) {
        var sp = bySpeciesId[spId];
        if (!sp) return;
        state.current = sp.genus;
        state.speciesGuess = sp.name;
        state.search = '';
        render();
        return;
      }
      state.current = b.getAttribute('data-id');
      state.speciesGuess = '';
      state.search = '';
      render();
    });

    el.search.addEventListener('input', function () {
      state.search = this.value;
      render();
    });

    el.sort.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sort]');
      if (!b || state.locked) return;
      state.sort = b.getAttribute('data-sort') === 'obs' ? 'obs' : 'initial';
      try { localStorage.setItem('bioguessr_selector_sort', state.sort); } catch (e) { /* ignore */ }
      render();
    });

    el.speciesInput.addEventListener('input', function () {
      state.speciesGuess = this.value;
    });
    el.speciesInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });

    function submit() {
      if (state.locked) return;
      var isGenus = state.current !== 'root' && tree[state.current] &&
        tree[state.current].rank === '属';
      var selection = {
        id: state.current,
        species: isGenus ? state.speciesGuess : '',
        name: state.current === 'root' ? '生物' : (tree[state.current] ? tree[state.current].name : '')
      };
      if (typeof opts.onSubmit === 'function') opts.onSubmit(selection);
    }
    el.submit.addEventListener('click', submit);

    function reset() {
      state.simple = false;
      state.choices = [];
      state.onPick = null;
      root.classList.remove('simple');
      state.current = 'root';
      state.search = '';
      state.speciesGuess = '';
      state.locked = false;
      render();
    }

    function setLocked(v) {
      state.locked = !!v;
      render();
    }

    function setSelection(id, species) {
      state.simple = false;
      root.classList.remove('simple');
      state.current = id || 'root';
      state.speciesGuess = species || '';
      state.search = '';
      render();
    }
    function syncSelection(id, species) {
      state.simple = false;
      root.classList.remove('simple');
      state.current = id || 'root';
      state.speciesGuess = species || '';
      render();
    }

    function setChoices(list, onPick) {
      state.simple = true;
      state.choices = Array.isArray(list) ? list.slice() : [];
      state.onPick = typeof onPick === 'function' ? onPick : null;
      root.classList.add('simple');
      render();
    }

    function setTaxonomy() {
      state.simple = false;
      state.choices = [];
      state.onPick = null;
      root.classList.remove('simple');
      render();
    }

    function refresh() {
      rebuildChildren();
      render();
    }

    function getSelection() {
      var isGenus = state.current !== 'root' && tree[state.current] &&
        tree[state.current].rank === '属';
      return {
        id: state.current,
        species: isGenus ? state.speciesGuess : '',
        name: state.current === 'root' ? '生物' : (tree[state.current] ? tree[state.current].name : '')
      };
    }

    render();
    return {
      reset: reset,
      setLocked: setLocked,
      setSelection: setSelection,
      syncSelection: syncSelection,
      setChoices: setChoices,
      setTaxonomy: setTaxonomy,
      getSelection: getSelection,
      render: render,
      refresh: refresh,
      root: root
    };
  }

  window.BioSelector = { create: create };
})();
