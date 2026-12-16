/**
 * state.js — 配置读写 / 前端状态层
 *
 * 前端不直接碰后端：读取 / 保存都经 LSBridge（bridge.js）。
 * 本轮为 M0 原型：mock 下配置保存在 bridge 内存；后续 M1 接真实后端时，
 * 本层接口不变，仅 bridge adapter 替换。
 *
 * 未收口项（见台账「一·二十九」）：部分界面控件的演示状态仍在 app.js 内联，
 * 尚未逐字段回写到 settings 模型；保存链路已打通。
 */
(function (global) {
  'use strict';

  var LSBridge = global.LSBridge;
  var settings = null;
  var ready = false;
  var subs = [];

  function notify() {
    subs.forEach(function (cb) { try { cb(settings); } catch (e) {} });
  }

  var HVState = {
    /** 从 bridge 读取初始配置（mock 内存 / 真实后端） */
    init: function () {
      return LSBridge.invoke('settings.get').then(function (s) {
        settings = s || {};
        ready = true;
        notify();
        return settings;
      });
    },

    /** 当前配置（未 init 时返回空对象，调用方需兜底） */
    get: function () { return settings || {}; },

    /** 是否已加载完成 */
    isReady: function () { return ready; },

    /** 局部合并保存，回写 bridge 后刷新本地缓存 */
    update: function (patch) {
      return LSBridge.invoke('settings.save', patch || {}).then(function (s) {
        settings = s || {};
        notify();
        return settings;
      });
    },

    /** 订阅配置变化；返回退订函数 */
    subscribe: function (cb) {
      subs.push(cb);
      return function () {
        var i = subs.indexOf(cb);
        if (i >= 0) subs.splice(i, 1);
      };
    }
  };

  global.HVState = HVState;
})(window);
