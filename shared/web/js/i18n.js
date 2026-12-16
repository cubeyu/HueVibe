/**
 * i18n.js — 语言检测与产品名映射
 *
 * 沿用原型既有口径：?lang=zh|en 覆盖 → 否则 navigator.language，zh* 归 zh，其余 en。
 * 本轮只切产品名（随光 / HueVibe）；其余界面文案仍以中文为准。
 * 包名 / 数据目录固定 HueVibe，LSBridge 标识符不动。
 */
(function (global) {
  'use strict';

  var I18N = {
    appName: { zh: '随光', en: 'HueVibe' }
  };

  function detectLang() {
    var params = new URLSearchParams(location.search);
    var q = params.get('lang');
    if (q === 'zh' || q === 'en') return q;
    return (navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  var lang = detectLang();
  var appName = I18N.appName[lang] || I18N.appName.zh;

  function applyI18n() {
    document.title = appName + ' 界面原型';
    var tray = document.getElementById('appNameTray');
    if (tray) tray.textContent = appName;
    var tb = document.getElementById('tbTitle');
    if (tb) tb.textContent = '设置 · ' + appName;
    var ver = document.getElementById('appVersion');
    if (ver) ver.textContent = appName + ' v0.9.x';
    document.querySelectorAll('.app-name').forEach(function (el) { el.textContent = appName; });
  }

  global.HVi18n = {
    lang: lang,
    appName: appName,
    apply: applyI18n
  };
})(window);
