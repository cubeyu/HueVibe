/**
 * app.js — 界面交互：导航 / 滑块 / 色板 / 分段吸附 / 捐赠弹窗 / 风格联动
 *
 * 分层：后端读写走 LSBridge（bridge.js）→ HVState（state.js）；本层只处理 DOM 交互。
 * 所有主窗专属元素（侧栏、分组、壁纸卡等）在 tray.html 缺失时一律空守卫，不抛错。
 * 设置绑定层（data-setting）逐字段回写 settings 模型；纯展示态（强调色色板、亚克力
 * 强度 / 圆角滑块、透明效果分段、跟随壁纸取色等）不在 schema 内，仅作演示，见台账。
 */
(function (global) {
  'use strict';

  var root = document.documentElement;
  var STYLES = ['fluent', 'tactile', 'liquid', 'mc'];

  // 截图/演示入口：?style=fluent|tactile|liquid|mc&theme=dark|light
  var params = new URLSearchParams(location.search);
  var initStyle = params.get('style');
  if (initStyle && STYLES.indexOf(initStyle) >= 0) root.dataset.style = initStyle;
  var initTheme = params.get('theme');
  if (initTheme === 'dark' || initTheme === 'light') root.dataset.theme = initTheme;

  function $(id) { return document.getElementById(id); }

  /* ---- 导航：平滑滚动到对应分组（分段吸附由 CSS scroll-snap 完成）---- */
  function goNav(name) {
    var sec = document.querySelector('.section[data-section="' + name + '"]');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---- 滚动监听：侧栏高亮跟随当前分组，底部胶囊提示下一段 ---- */
  var contentEl = document.querySelector('.content');
  if (contentEl) {
    var snapSections = Array.prototype.slice.call(document.querySelectorAll('.section'));
    var snapHint = $('snapHint');
    var snapHintText = $('snapHintText');

    function labelOfNav(name) {
      var n = document.querySelector('.nav-item[data-nav="' + name + '"] span');
      return n ? n.textContent : name;
    }
    function spy() {
      if (!snapSections.length) return;
      var top = contentEl.scrollTop + 24;
      var current = snapSections[0];
      snapSections.forEach(function (s) { if (s.offsetTop <= top) current = s; });
      document.querySelectorAll('.nav-item').forEach(function (n) {
        n.classList.toggle('active', n.dataset.nav === current.dataset.section);
      });
      var idx = snapSections.indexOf(current);
      if (idx === snapSections.length - 1) {
        if (snapHint) snapHint.classList.add('hide');
      } else {
        if (snapHint) snapHint.classList.remove('hide');
        if (snapHintText) {
          var navLabel = labelOfNav(snapSections[idx + 1].dataset.section);
          snapHintText.textContent = global.HVi18n
            ? global.HVi18n.t('scroll.hint', { nav: navLabel })
            : navLabel;
        }
      }
    }
    contentEl.addEventListener('scroll', spy);
    spy();
  }

  /* ---- 捐赠弹窗（焦点管理 / Esc·Enter·遮罩关闭 / 可见性守卫）---- */
  var donateMask = $('donateMask');
  var lastFocus = null;

  function openDonate() {
    if (!donateMask) return;
    lastFocus = document.activeElement;
    donateMask.style.display = 'grid';
    var kb = donateMask.querySelector('.donate-key');
    if (kb) kb.focus();
  }

  function closeDonate() {
    if (!donateMask || donateMask.style.display === 'none') return;
    donateMask.style.display = 'none';
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  if (donateMask) {
    donateMask.addEventListener('click', function (e) {
      if (e.target === donateMask) closeDonate();
    });
    document.addEventListener('keydown', function (e) {
      if (donateMask.style.display === 'none') return;
      if (e.key === 'Escape') closeDonate();
      else if ((e.key === 'Enter' || e.key === 'Return') && e.target.closest('.modal')) closeDonate();
    });
  }

  /* ---- 捐赠卡四角像素花藤 / 音符（数据见 vines.js）---- */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function paintVines() {
    if (!donateMask || !global.HVVines) return;
    var modal = donateMask.querySelector('.modal');
    if (!modal) return;
    var inks = global.HVVines.INKS[root.dataset.theme === 'light' ? 'light' : 'dark'];
    global.HVVines.VINES.forEach(function (v) {
      var wrap = document.createElement('div');
      wrap.className = 'vine ' + v.pos;
      var svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + v.cols + ' ' + v.rows);
      svg.setAttribute('width', v.cols * 2);
      svg.setAttribute('height', v.rows * 2);
      svg.setAttribute('shape-rendering', 'crispEdges');
      var addRect = function (parent, c) {
        var r = document.createElementNS(SVG_NS, 'rect');
        r.setAttribute('x', c[0]); r.setAttribute('y', c[1]);
        r.setAttribute('width', c[2]); r.setAttribute('height', c[3]);
        r.setAttribute('fill', inks[c[4]]);
        parent.appendChild(r);
      };
      v.stem.forEach(function (c) { addRect(svg, c); });
      v.flowers.forEach(function (f, fi) {
        var g = document.createElementNS(SVG_NS, 'g');
        g.classList.add('flower');
        g.style.animationDelay = (((v.first + fi) * 5) % 12) * 0.2 + 's';
        f.forEach(function (c) { addRect(g, c); });
        svg.appendChild(g);
      });
      wrap.appendChild(svg);
      modal.appendChild(wrap);
    });
  }

  function paintNotes() {
    var h = $('donateTitle');
    if (!h || !global.HVVines) return;
    var inks = global.HVVines.INKS[root.dataset.theme === 'light' ? 'light' : 'dark'];
    var notes = [
      { cells: [[2,0,1,6],[3,1,1,1],[4,2,1,2],[0,5,3,2]], ink: 'var(--donate-gold-strong)', left: -14, top: 2, delay: 0 },
      { cells: [[2,1,1,5],[6,0,1,5],[2,1,2,1],[4,0,3,1],[0,5,3,2],[4,4,3,2]], ink: inks[3], left: 30, top: 0, delay: 0.6 },
      { cells: [[2,0,1,6],[3,1,1,1],[4,2,1,2],[0,5,3,2]], ink: inks[5], left: 8, top: -4, delay: 1.2 }
    ];
    notes.forEach(function (n) {
      var svg = document.createElementNS(SVG_NS, 'svg');
      svg.classList.add('note');
      svg.setAttribute('width', 12); svg.setAttribute('height', 14);
      svg.setAttribute('viewBox', '0 0 7 8');
      svg.setAttribute('shape-rendering', 'crispEdges');
      svg.style.left = n.left + 'px';
      svg.style.top = n.top + 'px';
      svg.style.animationDelay = n.delay + 's';
      n.cells.forEach(function (c) {
        var r = document.createElementNS(SVG_NS, 'rect');
        r.setAttribute('x', c[0]); r.setAttribute('y', c[1]);
        r.setAttribute('width', c[2]); r.setAttribute('height', c[3]);
        r.setAttribute('fill', n.ink);
        svg.appendChild(r);
      });
      h.appendChild(svg);
    });
  }
  paintVines();
  paintNotes();

  /* ---- 主题英雄区联动（面板 + 设置窗同步）---- */
  var HERO = {
    light: { titleKey: 'hero.light.title', subKey: 'hero.light.sub', ico: 'sun' },
    dark:  { titleKey: 'hero.dark.title', subKey: 'hero.dark.sub', ico: 'moon' },
    auto:  { titleKey: 'hero.auto.title', subKey: 'hero.auto.sub', ico: 'auto' }
  };
  var SVG = {
    sun: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
    moon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
    auto: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/><circle cx="12" cy="12" r="3.2"/></svg>'
  };
  function setHero(mode) {
    var h = HERO[mode];
    var i18n = global.HVi18n;
    var title = $('quickTitle');
    if (title) title.textContent = i18n ? i18n.t(h.titleKey) : h.titleKey;
    var sub = $('quickSub');
    if (sub) sub.textContent = i18n ? i18n.t(h.subKey) : h.subKey;
    var pill = $('quickPill');
    if (pill) {
      var pillKey = mode === 'auto' ? 'pill.auto' : (mode === 'light' ? 'pill.light' : 'pill.dark');
      pill.textContent = i18n ? i18n.t(pillKey) : pillKey;
    }
    var ico = $('quickHeroIco'); if (ico) ico.innerHTML = SVG[h.ico];
    var seg = $('quickSeg');
    if (seg) seg.querySelectorAll('.seg-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.theme === mode);
    });
  }

  /* ---- 主题三枚 radio 组内委托联动 ---- */
  var CHECK_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  document.querySelectorAll('.preview-row').forEach(function (row) {
    row.addEventListener('click', function (e) {
      var prev = e.target.closest('.preview');
      if (!prev) return;
      row.querySelectorAll('.preview').forEach(function (p) {
        var on = p === prev;
        p.querySelector('.radio').classList.toggle('active', on);
        var mock = p.querySelector('.mock');
        var check = mock.querySelector('.check');
        if (on) {
          if (!check) { check = document.createElement('span'); check.className = 'check'; check.innerHTML = CHECK_SVG; mock.appendChild(check); }
        } else if (check) { check.remove(); }
      });
    });
  });

  /* ---- 风格缩略图 ↔ 文字 radio 双向同步；同步根节点 data-style ---- */
  function syncStyle(i, row, radios) {
    Array.prototype.slice.call(row.children).forEach(function (t, j) { t.classList.toggle('active', j === i); });
    Array.prototype.slice.call(radios).forEach(function (r, j) { r.classList.toggle('active', j === i); });
    root.dataset.style = STYLES[i] || 'liquid';
  }

  /* 初始化：按根节点 data-style（含 ?style= 参数）回填缩略图 / 单选高亮，避免与标记默认态错位 */
  function syncActiveStyleToDOM() {
    var i = STYLES.indexOf(root.dataset.style);
    if (i < 0) return;
    document.querySelectorAll('.style-row').forEach(function (row) {
      Array.prototype.slice.call(row.children).forEach(function (t, j) { t.classList.toggle('active', j === i); });
    });
    document.querySelectorAll('.style-radios').forEach(function (group) {
      Array.prototype.slice.call(group.children).forEach(function (r, j) { r.classList.toggle('active', j === i); });
    });
  }
  document.querySelectorAll('.style-row').forEach(function (row) {
    var radios = row.parentElement.querySelector('.style-radios').children;
    row.addEventListener('click', function (e) {
      var t = e.target.closest('.thumb'); if (!t) return;
      syncStyle(Array.prototype.slice.call(row.children).indexOf(t), row, radios);
    });
  });
  document.querySelectorAll('.style-radios').forEach(function (group) {
    var row = group.parentElement.querySelector('.style-row');
    group.addEventListener('click', function (e) {
      var r = e.target.closest('.radio'); if (!r) return;
      syncStyle(Array.prototype.slice.call(group.children).indexOf(r), row, group.children);
    });
  });

  /* ---- 其余 seg 组内委托联动（#quickSeg 走 setHero，不重复处理）---- */
  document.querySelectorAll('.seg').forEach(function (seg) {
    if (seg.id === 'quickSeg') return;
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b || b.disabled) return;
      seg.querySelectorAll('.seg-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      if (seg.closest('.quick-mode')) {
        var lbl = $('quickFootLabel');
        if (lbl) lbl.textContent = b.textContent.trim();
      }
    });
  });

  /* ---- 壁纸开关下游禁用态 ---- */
  var wpSwitch = $('wallpaperSwitch');
  var wpBody = $('wallpaperBody');
  if (wpSwitch && wpBody) {
    function syncWallpaper() {
      var off = !wpSwitch.checked;
      wpBody.classList.toggle('disabled', off);
      wpBody.querySelectorAll('select,button').forEach(function (el) { el.disabled = off; });
    }
    wpSwitch.addEventListener('change', syncWallpaper);
    syncWallpaper();
  }

  /* ---- 滑块数值标签联动 ---- */
  document.querySelectorAll('input[type=range]').forEach(function (r) {
    var val = r.closest('.slider-row') ? r.closest('.slider-row').querySelector('.slider-val') : null;
    var suffix = r.dataset.suffix || '';
    var paint = function () { if (val) val.textContent = r.value + suffix; };
    r.addEventListener('input', paint);
    paint();
  });

  /* ---- 强调色色板选中 ---- */
  document.querySelectorAll('#accentSwatches .swatch').forEach(function (sw) {
    sw.addEventListener('click', function () {
      document.querySelectorAll('#accentSwatches .swatch').forEach(function (s) { s.classList.remove('active'); });
      sw.classList.add('active');
    });
  });

  /* ---- 轮播下游禁用态 ---- */
  var carSwitch = $('carouselSwitch');
  var carBody = $('carouselBody');
  if (carSwitch && carBody) {
    function syncCar() {
      var off = !carSwitch.checked;
      carBody.classList.toggle('disabled', off);
      carBody.querySelectorAll('input,button').forEach(function (el) { el.disabled = off; });
    }
    carSwitch.addEventListener('change', syncCar);
    syncCar();
  }

  /* ============================================================
   * 设置绑定层：DOM 控件 ↔ HVState（经 bridge 读写）
   * 控件以 data-setting 标注契约字段；data-type: bool/number/string/minutes/seg。
   * 未在 schema 内的纯展示态（风格缩略图、强调色、亚克力强度等）不在此绑定。
   * ============================================================ */
  function minutesToTime(min) {
    var m = Math.max(0, Number(min) || 0);
    var hh = String(Math.floor(m / 60)).padStart(2, '0');
    var mm = String(m % 60).padStart(2, '0');
    return hh + ':' + mm;
  }
  function timeToMinutes(t) {
    var parts = String(t || '').split(':');
    return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
  }

  function readControlValue(el) {
    var type = el.dataset.type || 'string';
    if (type === 'bool') return el.checked;
    if (type === 'number') return Number(el.value);
    if (type === 'minutes') return timeToMinutes(el.value);
    return el.value;
  }

  function writeControlValue(el, val) {
    var type = el.dataset.type || 'string';
    if (type === 'bool') { el.checked = !!val; return; }
    if (type === 'number') { el.value = val; return; }
    if (type === 'minutes') { el.value = minutesToTime(val); return; }
    el.value = val == null ? '' : String(val);
  }

  function persist(field, value) {
    if (!global.HVState) return;
    global.HVState.update({ [field]: value });
  }

  function bindControls() {
    // 复选框 / 输入 / 下拉
    document.querySelectorAll('[data-setting]:not(.seg)').forEach(function (el) {
      var field = el.dataset.setting;
      var ev = (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT') ? 'change' : 'input';
      el.addEventListener(ev, function () { persist(field, readControlValue(el)); });
    });

    // 分段组（data-type=seg，按钮 data-value）
    document.querySelectorAll('.seg[data-setting]').forEach(function (seg) {
      var field = seg.dataset.setting;
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('.seg-btn');
        if (!b || !b.dataset.value) return;
        persist(field, b.dataset.value);
      });
    });

    // 主题三枚 radio：走 appearance.apply 命令（外观模式不属于 settings 字段）
    document.querySelectorAll('.preview-row').forEach(function (row) {
      row.addEventListener('click', function (e) {
        var prev = e.target.closest('.preview');
        if (!prev) return;
        var idx = Array.prototype.slice.call(row.children).indexOf(prev);
        var mode = idx === 0 ? 'auto' : idx === 1 ? 'light' : 'dark';
        if (global.LSBridge) global.LSBridge.invoke('appearance.apply', { mode: mode });
      });
    });
  }

  function hydrateControls() {
    if (!global.HVState) return;
    var s = global.HVState.get();
    document.querySelectorAll('[data-setting]:not(.seg)').forEach(function (el) {
      var field = el.dataset.setting;
      if (Object.prototype.hasOwnProperty.call(s, field)) writeControlValue(el, s[field]);
    });
    document.querySelectorAll('.seg[data-setting]').forEach(function (seg) {
      var field = seg.dataset.setting;
      var val = s[field];
      seg.querySelectorAll('.seg-btn').forEach(function (b) {
        b.classList.toggle('active', b.dataset.value === val);
      });
    });
  }

  bindControls();

  /* ---- 主题事件闭环：订阅 theme-changed，根节点 data-theme 跟随事件重绘 ---- */
  function applyThemeToRoot(payload) {
    var p = payload || {};
    var next = p.apps || p.system;
    if (next !== 'light' && next !== 'dark') return;
    if (root.dataset.theme !== next) root.dataset.theme = next;
    // 托盘英雄区跟随（主窗无对应元素时空守卫）
    if (p.apps) setHero(next);
  }
  if (global.LSBridge) {
    global.LSBridge.on('theme-changed', applyThemeToRoot);
  }

  /* ---- 启动：语言名落位 + 配置经 bridge 读取后回填控件 ---- */
  syncActiveStyleToDOM();
  if (global.HVi18n) global.HVi18n.apply();
  // 语言回填后，按当前选中分段重绘托盘英雄区 / 胶囊，并刷新滚动提示文案
  var activeHero = document.querySelector('#quickSeg .seg-btn.active');
  setHero(activeHero && activeHero.dataset.theme ? activeHero.dataset.theme : 'dark');
  if (contentEl) contentEl.dispatchEvent(new Event('scroll'));
  if (global.HVState) {
    global.HVState.init().then(function () { hydrateControls(); });
  }

  /* 暴露给内联 onclick */
  global.goNav = goNav;
  global.setHero = setHero;
  global.openDonate = openDonate;
  global.closeDonate = closeDonate;
})(window);
