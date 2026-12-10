/* Single source of truth for codex tier mapping. */
(function () {
  'use strict';

  function tierOf(categoryKey) {
    if (categoryKey === 'extinct') return 3;
    if (categoryKey === 'ew') return 4;
    if (categoryKey === 'animal1' || categoryKey === 'plant1') return 1;
    return 2;
  }

  function classes(categoryKey) {
    return 'bio-card tier' + tierOf(categoryKey);
  }

  window.BioCards = {
    tierOf: tierOf,
    classes: classes
  };
})();
