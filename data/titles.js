/* Shared title label used by profile, public profile, friends and rankings. */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function label(title, role) {
    if (title) return title;
    if (role === 'dev') return '开发者';
    if (role === 'admin') return '管理员';
    return '观察员';
  }

  function cls(text) {
    if (text === '开发者') return 'bio-title-dev';
    if (text === '管理员') return 'bio-title-admin';
    return 'bio-title-observer';
  }

  function html(title, role) {
    var text = label(title, role);
    return '<span class="bio-title ' + cls(text) + '">' + esc(text) + '</span>';
  }

  window.BioTitles = { label: label, html: html };
})();
