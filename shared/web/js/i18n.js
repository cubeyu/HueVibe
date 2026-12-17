/**
 * i18n.js — 语言检测、文案字典与静态回填
 *
 * 沿用原型既有口径：?lang=zh|en 覆盖 → 否则 navigator.language，zh* 归 zh，其余 en。
 * 字典按命名空间键取值；HTML 控件挂 data-i18n（文本）/ data-i18n-title（悬停）/
 * data-i18n-placeholder（占位），apply() 统一回填。缺键回退到中文，再回退到键名。
 * 产品名（随光 / HueVibe）走专属映射；包名 / 数据目录固定 HueVibe，LSBridge 标识符不动。
 *
 * 阶段说明：C1a 仅迁移标题栏、侧边导航、页面标题与托盘头部；控件标签、分段、选项与
 * JS 动态文案（hero / 提示等）在后续切片补齐，未迁移文案暂保留中文。
 */
(function (global) {
  'use strict';

  var APP_NAME = { zh: '随光', en: 'HueVibe' };

  var DICT = {
    zh: {
      'title.prototype': '界面原型',
      'title.settings': '设置 · {app}',
      'chrome.back': '后退',
      'chrome.forward': '前进',
      'chrome.minimize': '最小化',
      'chrome.maximize': '最大化',
      'chrome.close': '关闭',
      'chrome.donate': '捐赠',
      'group.core': '核心设置',
      'group.tools': '工具',
      'nav.appearance': '外观',
      'nav.schedule': '调度',
      'nav.eye': '护眼',
      'nav.wallpaper': '壁纸',
      'nav.general': '通用',
      'nav.about': '关于与更新',
      'nav.placeholder': '更多工具即将接入',
      'sidebar.note': '修改会自动保存，立即生效',
      'page.appearance': '外观',
      'page.schedule': '调度',
      'page.eye': '护眼',
      'page.wallpaper': '壁纸',
      'page.general': '通用',
      'page.about': '关于与更新',
      'tray.refresh': '刷新状态',
      'tray.settings': '设置'
    },
    en: {
      'title.prototype': 'Prototype',
      'title.settings': 'Settings · {app}',
      'chrome.back': 'Back',
      'chrome.forward': 'Forward',
      'chrome.minimize': 'Minimize',
      'chrome.maximize': 'Maximize',
      'chrome.close': 'Close',
      'chrome.donate': 'Donate',
      'group.core': 'Core',
      'group.tools': 'Tools',
      'nav.appearance': 'Appearance',
      'nav.schedule': 'Schedule',
      'nav.eye': 'Eye Care',
      'nav.wallpaper': 'Wallpaper',
      'nav.general': 'General',
      'nav.about': 'About & Updates',
      'nav.placeholder': 'More tools coming soon',
      'sidebar.note': 'Changes save automatically and take effect right away',
      'page.appearance': 'Appearance',
      'page.schedule': 'Schedule',
      'page.eye': 'Eye Care',
      'page.wallpaper': 'Wallpaper',
      'page.general': 'General',
      'page.about': 'About & Updates',
      'tray.refresh': 'Refresh status',
      'tray.settings': 'Settings'
    }
  };

  function detectLang() {
    var params = new URLSearchParams(location.search);
    var q = params.get('lang');
    if (q === 'zh' || q === 'en') return q;
    return (navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  }

  var lang = detectLang();
  var appName = APP_NAME[lang] || APP_NAME.zh;

  function t(key, vars) {
    var dict = DICT[lang] || DICT.zh;
    var str = dict[key] || DICT.zh[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = String(str).replace('{' + k + '}', vars[k]);
      });
    }
    return str;
  }

  function applyI18n() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = appName + ' ' + t('title.prototype');

    var tray = document.getElementById('appNameTray');
    if (tray) tray.textContent = appName;
    var tb = document.getElementById('tbTitle');
    if (tb) tb.textContent = t('title.settings', { app: appName });
    var ver = document.getElementById('appVersion');
    if (ver) ver.textContent = appName + ' v0.9.x';
    document.querySelectorAll('.app-name').forEach(function (el) { el.textContent = appName; });

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      el.title = t(el.getAttribute('data-i18n-title'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
    });
  }

  global.HVi18n = {
    lang: lang,
    appName: appName,
    apply: applyI18n,
    t: t
  };
})(window);
