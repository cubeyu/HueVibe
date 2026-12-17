/**
 * bridge.js — Bridge 抽象层（前端唯一允许依赖的 IPC 接口）
 *
 * 对齐 shared/contract/：
 * - commands.md：命令名 / 载荷 / 返回
 * - events.md：事件名 / 载荷
 * - bridge.d.ts：invoke<T>(cmd, payload) / on(event, cb) / off(event, cb)
 *
 * 探测顺序：
 * 1. 真实后端桥：window.__huevibeBridge（框架 adapter 在 M1 注入，实现同名 invoke/on/off）。
 * 2. 浏览器 mock：无后端时配置保存在内存，命令返回可辨识的演示数据，事件在状态变化时本地派发。
 *
 * mock 边界：不连接真实系统能力，不伪造系统主题 / 色温 / 亮度 / 壁纸 / 提醒 / 自启结果；
 * 返回值仅用于原型演示，字段口径与契约一致。
 */
(function (global) {
  'use strict';

  var REAL_BRIDGE = global.__huevibeBridge || null;

  /* 与 settings.schema.json `default` 一一对应的默认配置（mock 内存初始值） */
  var DEFAULT_SETTINGS = {
    scheduleMode: 0,
    changeSystem: false,
    changeApps: false,
    lightTime: 480,
    darkTime: 1200,
    latitude: '39.9',
    longitude: '116.4',
    sunrise_offset: 0,
    sunset_offset: 0,
    changeWallpaper: false,
    lightWallpaper: '',
    darkWallpaper: '',
    wallpaperPosition: 0,
    runAtStartup: false,
    minimizeToTray: true,
    closeToTray: true,
    hotkeyEnabled: true,
    checkForUpdates: true,
    eyecareEnabled: false,
    eyecarePreset: 'reading',
    eyecareTemperature: 42,
    brightnessEnabled: false,
    brightnessDayTarget: 80,
    brightnessNightTarget: 35,
    breakEnabled: false,
    breakMode: '20-20-20',
    breakIntervalMinutes: 45,
    suspendEnabled: false,
    suspendDurationMinutes: 60,
    language: 'system'
  };

  var SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);

  /* ---- mock 内存 ---- */
  var mockSettings = clone(DEFAULT_SETTINGS);
  var mockState = { lastTheme: 'dark', breakTimer: null, suspendTimer: null, suspend: { active: false, remainingMinutes: 0 } };
  var listeners = Object.create(null);

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  /* 数值兜底：NaN/Infinity 回退 fallback，再按 [min,max] 截断 */
  function clampNum(v, min, max, fallback) {
    var n = Number(v);
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, n));
  }

  /* 枚举兜底：不在允许集合内则回退 fallback */
  function pickEnum(v, allowed, fallback) {
    return allowed.indexOf(v) >= 0 ? v : fallback;
  }

  function emit(event, payload) {
    var subs = listeners[event];
    if (!subs) return;
    subs.forEach(function (cb) {
      try { cb(payload); } catch (err) { /* 单订阅者异常不影响其余 */ }
    });
  }

  function whitelistPatch(patch) {
    var out = {};
    if (!patch || typeof patch !== 'object') return out;
    SETTING_KEYS.forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) out[k] = patch[k];
    });
    return out;
  }

  /* ---- 命令面（commands.md）---- */
  var commands = {
    'settings.get': function () { return clone(mockSettings); },

    'settings.save': function (payload) {
      var patch = whitelistPatch(payload);
      Object.keys(patch).forEach(function (k) { mockSettings[k] = patch[k]; });
      return clone(mockSettings);
    },

    'settings.reset': function () {
      mockSettings = clone(DEFAULT_SETTINGS);
      return clone(mockSettings);
    },

    'appearance.apply': function (payload) {
      var mode = (payload && payload.mode) || 'auto';
      var applied = mode === 'light' || mode === 'dark' ? mode : 'auto';
      var system = applied === 'light' ? 'light' : applied === 'dark' ? 'dark' : 'dark';
      var apps = system;
      mockState.lastTheme = system;
      emit('theme-changed', { system: system, apps: apps });
      emit('tray-quick-toggle', { mode: applied });
      return { mode: applied, system: system, apps: apps };
    },

    'appearance.toggle': function () {
      var next = mockState.lastTheme === 'light' ? 'dark' : 'light';
      mockState.lastTheme = next;
      emit('theme-changed', { system: next, apps: next });
      emit('tray-quick-toggle', { mode: next });
      return { mode: next };
    },

    'schedule.now': function () {
      // mock：无真实调度时钟，nextChange 置 null，reason 标注演示
      var payload = { mode: mockSettings.scheduleMode, nextChange: null, reason: 'prototype-mock' };
      emit('schedule-tick', payload);
      return payload;
    },

    'wallpaper.pick': function () { return { path: '' }; },
    'wallpaper.openFolder': function () { return undefined; },
    'wallpaper.apply': function () {
      // mock：不触碰系统壁纸；ok 仅反映当前配置是否齐备（开关开启且至少一张壁纸路径）
      var ok = mockSettings.changeWallpaper && !!(mockSettings.lightWallpaper || mockSettings.darkWallpaper);
      return { ok: ok };
    },

    'startup.set': function (payload) {
      mockSettings.runAtStartup = !!(payload && payload.enabled);
      return { ok: true };
    },

    'hotkey.status': function () {
      return { enabled: mockSettings.hotkeyEnabled, accel: 'Ctrl+Alt+Shift+D' };
    },

    'update.check': function () {
      var result = { available: false, version: '0.9.x', url: '', notes: '已是最新版本。' };
      // 契约触发时机为「检测到新版本」；mock 下恒为最新，不派发 update-available
      if (result.available) emit('update-available', { version: result.version, url: result.url, notes: result.notes });
      return result;
    },

    'update.install': function () { return { started: false }; },
    'app.quit': function () { return undefined; },
    'app.openMainWindow': function () { return undefined; },
    'app.toggleTrayPanel': function () { return undefined; },

    'app.openExternal': function () {
      // mock：不接管外链导航；捐赠链接由 <a target="_blank"> 直接打开
      return undefined;
    },

    'eyecare.preset': function (payload) {
      var preset = pickEnum(payload && payload.preset, ['night', 'reading', 'office'], mockSettings.eyecarePreset);
      mockSettings.eyecarePreset = preset;
      emit('eyecare-changed', {
        preset: preset,
        temperature: mockSettings.eyecareTemperature,
        enabled: mockSettings.eyecareEnabled
      });
      return { ok: true, preset: preset };
    },

    'eyecare.setTemperature': function (payload) {
      mockSettings.eyecareEnabled = !!(payload && payload.enabled);
      mockSettings.eyecareTemperature = clampNum(payload && payload.temperature, 0, 100, 42);
      emit('eyecare-changed', {
        preset: mockSettings.eyecarePreset,
        temperature: mockSettings.eyecareTemperature,
        enabled: mockSettings.eyecareEnabled
      });
      return {
        ok: true,
        enabled: mockSettings.eyecareEnabled,
        temperature: mockSettings.eyecareTemperature
      };
    },

    'brightness.setTarget': function (payload) {
      var day = clampNum(payload && payload.day, 0, 100, 80);
      var night = clampNum(payload && payload.night, 0, 100, 35);
      mockSettings.brightnessDayTarget = day;
      mockSettings.brightnessNightTarget = night;
      emit('brightness-changed', { day: day, night: night });
      return { ok: true, day: day, night: night };
    },

    'break.config': function (payload) {
      mockSettings.breakEnabled = !!(payload && payload.enabled);
      mockSettings.breakMode = pickEnum(payload && payload.mode, ['20-20-20', 'pomodoro'], mockSettings.breakMode);
      mockSettings.breakIntervalMinutes = clampNum(payload && payload.intervalMinutes, 1, 180, 45);

      // mock 提醒计时器：真实后端由调度服务到期派发；mock 下仅在浏览器内挂一个定时器演示链路。
      if (mockState.breakTimer) { clearTimeout(mockState.breakTimer); mockState.breakTimer = null; }
      if (mockSettings.breakEnabled && mockSettings.breakIntervalMinutes > 0) {
        var ms = mockSettings.breakIntervalMinutes * 60 * 1000;
        // 配置时点快照模式与提示文案；到点派发的载荷按 events.md：{ mode, message }
        var reminderMode = mockSettings.breakMode;
        var reminderMessage = reminderMode === 'pomodoro'
          ? '番茄钟：休息 5 分钟后回到专注'
          : '20-20-20：远眺 20 秒，让眼睛休息一下';
        mockState.breakTimer = setTimeout(function () {
          emit('break-reminder', { mode: reminderMode, message: reminderMessage });
        }, ms);
      }

      return {
        ok: true,
        enabled: mockSettings.breakEnabled,
        mode: mockSettings.breakMode,
        intervalMinutes: mockSettings.breakIntervalMinutes
      };
    },

    'suspend.set': function (payload) {
      var minutes = pickEnum(payload && payload.durationMinutes, [15, 60, 240], mockSettings.suspendDurationMinutes);
      mockSettings.suspendEnabled = true;
      mockSettings.suspendDurationMinutes = minutes;
      mockState.suspend = { active: true, remainingMinutes: minutes };
      emit('suspend-changed', { active: true, remainingMinutes: minutes });

      // mock 自动恢复：真实后端到时由调度服务恢复；mock 内挂定时器演示「恢复」事件链路。
      if (mockState.suspendTimer) { clearTimeout(mockState.suspendTimer); mockState.suspendTimer = null; }
      mockState.suspendTimer = setTimeout(function () {
        mockState.suspend = { active: false, remainingMinutes: 0 };
        emit('suspend-changed', { active: false, remainingMinutes: 0 });
      }, minutes * 60 * 1000);

      return { ok: true, active: true, remainingMinutes: minutes };
    },

    'suspend.status': function () {
      // mock：无真实倒计时，状态在 suspend.set / 恢复前保持当前值
      return clone(mockState.suspend);
    }
  };

  /* ---- 对外接口（bridge.d.ts 口径）---- */
  function invoke(cmd, payload) {
    if (REAL_BRIDGE && typeof REAL_BRIDGE.invoke === 'function') {
      return REAL_BRIDGE.invoke(cmd, payload);
    }
    var handler = commands[cmd];
    if (!handler) {
      return Promise.reject(new Error('Unknown bridge command: ' + cmd));
    }
    return Promise.resolve(handler(payload));
  }

  function on(event, cb) {
    if (typeof cb !== 'function') return function () {};
    if (REAL_BRIDGE && typeof REAL_BRIDGE.on === 'function') {
      return REAL_BRIDGE.on(event, cb);
    }
    if (!listeners[event]) listeners[event] = new Set();
    listeners[event].add(cb);
    return function unsubscribe() { off(event, cb); };
  }

  function off(event, cb) {
    if (REAL_BRIDGE && typeof REAL_BRIDGE.off === 'function') {
      REAL_BRIDGE.off(event, cb);
      return;
    }
    if (listeners[event]) listeners[event].delete(cb);
  }

  var LSBridge = { invoke: invoke, on: on, off: off, isMock: !REAL_BRIDGE };

  global.LSBridge = LSBridge;
  global.HVBridge = LSBridge; // 别名，便于 state/i18n 层引用
})(window);
