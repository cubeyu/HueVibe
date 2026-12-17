/**
 * i18n.js — 语言检测、文案字典与静态回填
 *
 * 沿用原型既有口径：?lang=zh|en 覆盖 → 否则 navigator.language，zh* 归 zh，其余 en。
 * 字典按命名空间键取值；HTML 控件挂 data-i18n（文本）/ data-i18n-title（悬停）/
 * data-i18n-placeholder（占位），apply() 统一回填。缺键回退到中文，再回退到键名。
 * 产品名（随光 / HueVibe）走专属映射；包名 / 数据目录固定 HueVibe，LSBridge 标识符不动。
 *
 * 阶段说明：C1a 迁移标题栏、侧边导航、页面标题与托盘头部；C1b 迁移控件标签、分段、
 * 选项、色板 / 缩略图 mock 文案与 JS 动态文案（hero / 胶囊 / 滚动提示）。含硬编码
 * 演示时刻、内嵌产品名或链接的提示语留待后续切片；捐赠弹窗四条既定文案不翻译。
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
      'tray.settings': '设置',

      'appearance.theme': '主题',
      'theme.follow': '跟随系统',
      'theme.light': '浅色',
      'theme.dark': '深色',
      'appearance.style': '界面风格',
      'mock.search': '搜索',
      'mock.docs': '资料',
      'mock.files': '文档',
      'mock.project': '文档 · 项目',
      'mock.work': '最近 · 工作',
      'mock.backpack': '方块 · 背包',
      'mock.workbench': '最近 · 工作台',
      'style.acrylic': '亚克力（半透明）',
      'style.tactile': '轻拟物质感',
      'style.liquid': '液态玻璃',
      'style.mc': '像素方块',
      'appearance.accent': '强调色',
      'accent.system': '跟随系统',
      'accent.blue': '蓝',
      'accent.green': '绿',
      'accent.orange': '橙',
      'accent.purple': '紫',
      'accent.pink': '粉',
      'appearance.material': '材质与圆角',
      'material.acrylic': '亚克力强度',
      'material.radius': '窗口圆角',
      'material.fromWallpaper': '跟随壁纸取色',
      'material.fromWallpaper.sub': '从壁纸自动提取强调色',
      'material.glass': '透明效果',
      'material.glass.sub': '模糊窗口背后内容',
      'common.off': '关',
      'common.on': '开',
      'common.normal': '正常',
      'common.reset': '恢复默认',
      'common.minutes': '分钟',

      'schedule.mode': '调度方式',
      'schedule.switch': '切换方式',
      'schedule.off': '关闭自动调度',
      'schedule.fixed': '固定时间',
      'schedule.sunrise': '日出日落',
      'schedule.windows': '跟随 Windows 夜间模式',
      'schedule.lightTime': '浅色时间',
      'schedule.darkTime': '深色时间',
      'geo.lat': '纬度',
      'geo.lng': '经度',
      'geo.sunriseOffset': '日出偏移（分钟）',
      'geo.sunsetOffset': '日落偏移（分钟）',

      'eyecare.temp': '护眼色温',
      'eyecare.temp.sub': '降低蓝光，偏暖显示',
      'eyecare.night': '夜间暖',
      'eyecare.reading': '阅读柔',
      'eyecare.office': '办公自然',
      'eyecare.strength': '色温强度',
      'eyecare.start': '开始时间',
      'eyecare.end': '结束时间',
      'eyecare.followSchedule': '跟随调度自动开关',
      'eyecare.followSchedule.sub': '深色开护眼色温，浅色关闭',
      'eyecare.temp.hint': '只调色温，不改深浅外观；关闭显示器或锁定后不生效。',
      'brightness.title': '亮度跟随',
      'brightness.dayTarget': '白天亮度目标',
      'brightness.nightTarget': '夜间亮度目标',
      'brightness.hw.sub': '台式显示器受硬件限制，可能仅调节系统夜间亮度，可降级',
      'brightness.day': '白天亮度',
      'brightness.night': '夜间亮度',
      'break.title': '休息提醒',
      'break.pomodoro': '番茄钟',
      'break.pomodoroLen': '番茄钟时长',
      'break.hint': '到点托盘通知 + 远眺提示，只提醒不锁屏。',
      'suspend.title': '暂停挂起',
      'suspend.sub': '临时退出调度，供色敏感工作使用，到时自动恢复',
      'suspend.duration': '暂停时长',
      'suspend.15': '15 分钟',
      'suspend.60': '1 小时',
      'suspend.240': '4 小时',

      'wp.fit': '填充方式',
      'wp.fill': '填充 (Fill)',
      'wp.fitOpt': '适应 (Fit)',
      'wp.stretch': '拉伸 (Stretch)',
      'wp.center': '居中 (Center)',
      'wp.tile': '平铺 (Tile)',
      'wp.span': '跨屏 (Span)',
      'wp.carousel': '幻灯片轮播',
      'wp.interval': '间隔（分钟）',
      'wp.folder': '壁纸源文件夹',
      'wp.pickFolder': '选择文件夹',
      'wp.perMonitor': '多显示器独立壁纸',
      'wp.perMonitor.sub': '每台显示器分别设壁纸',
      'wp.random': '随机选择壁纸',
      'wp.lightCard': '浅色壁纸',
      'wp.darkCard': '深色壁纸',
      'wp.none': '未选择',
      'wp.pick': '选择',
      'wp.apply': '应用',
      'wp.clear': '清除',

      'general.autostart': '开机时自动启动',
      'general.trayClose': '关闭 / 最小化时收进托盘',
      'general.trayClose.sub': '窗口按钮不退出程序',
      'general.hotkeys': '全局快捷键',
      'hk.toggle': '切换深浅色',
      'hk.record': '录制',
      'hk.eyecare': '开关护眼色温',
      'hk.mainWindow': '打开主窗口',
      'general.notif': '通知与行为',
      'general.notifBanner': '切换时通知横幅',
      'general.restoreTheme': '启动时恢复上次外观',
      'general.autoResume': '手动覆盖后自动恢复',
      'general.autoResume.sub': '多久后回到调度',
      'general.export': '导出配置',
      'general.import': '导入配置',
      'general.openLog': '打开日志',
      'general.dataDir': '数据目录',
      'general.openDir': '打开数据目录',
      'about.checkUpdate': '检查更新',
      'about.autoUpdate': '启动时自动检查更新',

      'tray.auto': '恢复自动',
      'tray.eyecare': '护眼档',
      'tray.eyecare.sub': '护眼 / 正常',
      'eyecare.on': '护眼',
      'tray.quit': '退出',

      'hero.light.title': '浅色外观',
      'hero.light.sub': '手动浅色 · 覆盖调度',
      'hero.dark.title': '深色外观',
      'hero.dark.sub': '日出日落 · 目标深色',
      'hero.auto.title': '自动调度',
      'hero.auto.sub': '跟随调度策略 · 手动覆盖已恢复',
      'pill.auto': '自动调度',
      'pill.light': '手动浅色',
      'pill.dark': '手动深色',
      'scroll.hint': '继续滚动，切到「{nav}」'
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
      'tray.settings': 'Settings',

      'appearance.theme': 'Theme',
      'theme.follow': 'Follow system',
      'theme.light': 'Light',
      'theme.dark': 'Dark',
      'appearance.style': 'UI style',
      'mock.search': 'Search',
      'mock.docs': 'Docs',
      'mock.files': 'Files',
      'mock.project': 'Docs · Projects',
      'mock.work': 'Recent · Work',
      'mock.backpack': 'Blocks · Backpack',
      'mock.workbench': 'Recent · Craft',
      'style.acrylic': 'Acrylic (translucent)',
      'style.tactile': 'Soft skeuomorphic',
      'style.liquid': 'Liquid glass',
      'style.mc': 'Pixel blocks',
      'appearance.accent': 'Accent color',
      'accent.system': 'Follow system',
      'accent.blue': 'Blue',
      'accent.green': 'Green',
      'accent.orange': 'Orange',
      'accent.purple': 'Purple',
      'accent.pink': 'Pink',
      'appearance.material': 'Material & corners',
      'material.acrylic': 'Acrylic intensity',
      'material.radius': 'Corner radius',
      'material.fromWallpaper': 'Pick from wallpaper',
      'material.fromWallpaper.sub': 'Auto-pick accent from wallpaper',
      'material.glass': 'Transparency',
      'material.glass.sub': 'Blur content behind the window',
      'common.off': 'Off',
      'common.on': 'On',
      'common.normal': 'Normal',
      'common.reset': 'Restore defaults',
      'common.minutes': 'min',

      'schedule.mode': 'Schedule mode',
      'schedule.switch': 'Switching method',
      'schedule.off': 'Scheduling off',
      'schedule.fixed': 'Fixed time',
      'schedule.sunrise': 'Sunrise & sunset',
      'schedule.windows': 'Follow Windows night mode',
      'schedule.lightTime': 'Light time',
      'schedule.darkTime': 'Dark time',
      'geo.lat': 'Latitude',
      'geo.lng': 'Longitude',
      'geo.sunriseOffset': 'Sunrise offset (min)',
      'geo.sunsetOffset': 'Sunset offset (min)',

      'eyecare.temp': 'Eye-care warmth',
      'eyecare.temp.sub': 'Reduce blue light, warmer display',
      'eyecare.night': 'Warm night',
      'eyecare.reading': 'Reading soft',
      'eyecare.office': 'Office neutral',
      'eyecare.strength': 'Warmth strength',
      'eyecare.start': 'Start time',
      'eyecare.end': 'End time',
      'eyecare.followSchedule': 'Auto follow schedule',
      'eyecare.followSchedule.sub': 'On in dark, off in light',
      'eyecare.temp.hint': 'Only adjusts warmth, not light/dark theme; may not apply when display off or locked.',
      'brightness.title': 'Brightness follow',
      'brightness.dayTarget': 'Daytime target',
      'brightness.nightTarget': 'Night target',
      'brightness.hw.sub': 'Desktop displays are hardware-limited; may adjust system night brightness only, with graceful fallback',
      'brightness.day': 'Daytime brightness',
      'brightness.night': 'Night brightness',
      'break.title': 'Break reminder',
      'break.pomodoro': 'Pomodoro',
      'break.pomodoroLen': 'Pomodoro duration',
      'break.hint': 'Tray notification and eye-distance prompt at due time; reminder only, no lock.',
      'suspend.title': 'Suspend',
      'suspend.sub': 'Temporarily exit scheduling for color-sensitive work; resumes automatically',
      'suspend.duration': 'Suspend duration',
      'suspend.15': '15 min',
      'suspend.60': '1 hour',
      'suspend.240': '4 hours',

      'wp.fit': 'Fit mode',
      'wp.fill': 'Fill',
      'wp.fitOpt': 'Fit',
      'wp.stretch': 'Stretch',
      'wp.center': 'Center',
      'wp.tile': 'Tile',
      'wp.span': 'Span',
      'wp.carousel': 'Slideshow',
      'wp.interval': 'Interval (min)',
      'wp.folder': 'Wallpaper folder',
      'wp.pickFolder': 'Choose folder',
      'wp.perMonitor': 'Per-monitor wallpaper',
      'wp.perMonitor.sub': 'Separate wallpaper per monitor',
      'wp.random': 'Random wallpaper',
      'wp.lightCard': 'Light wallpaper',
      'wp.darkCard': 'Dark wallpaper',
      'wp.none': 'None selected',
      'wp.pick': 'Choose',
      'wp.apply': 'Apply',
      'wp.clear': 'Clear',

      'general.autostart': 'Start with Windows',
      'general.trayClose': 'Close/minimize to tray',
      'general.trayClose.sub': 'Window buttons do not quit the app',
      'general.hotkeys': 'Global hotkeys',
      'hk.toggle': 'Toggle light/dark',
      'hk.record': 'Record',
      'hk.eyecare': 'Toggle eye-care warmth',
      'hk.mainWindow': 'Open main window',
      'general.notif': 'Notifications & behavior',
      'general.notifBanner': 'Show banner on switch',
      'general.restoreTheme': 'Restore last appearance on launch',
      'general.autoResume': 'Auto-resume after manual override',
      'general.autoResume.sub': 'Time before returning to schedule',
      'general.export': 'Export settings',
      'general.import': 'Import settings',
      'general.openLog': 'Open log',
      'general.dataDir': 'Data directory',
      'general.openDir': 'Open data folder',
      'about.checkUpdate': 'Check for updates',
      'about.autoUpdate': 'Check for updates on launch',

      'tray.auto': 'Resume auto',
      'tray.eyecare': 'Eye-care mode',
      'tray.eyecare.sub': 'Eye care / Normal',
      'eyecare.on': 'Eye care',
      'tray.quit': 'Quit',

      'hero.light.title': 'Light appearance',
      'hero.light.sub': 'Manual light · Overrides schedule',
      'hero.dark.title': 'Dark appearance',
      'hero.dark.sub': 'Sunrise & sunset · Dark target',
      'hero.auto.title': 'Scheduled',
      'hero.auto.sub': 'Follows schedule · Manual override restored',
      'pill.auto': 'Scheduled',
      'pill.light': 'Manual light',
      'pill.dark': 'Manual dark',
      'scroll.hint': 'Scroll to {nav} next'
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
