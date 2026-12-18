#!/usr/bin/env node
/**
 * check-dom-smoke.mjs — 共享前端 DOM 冒烟自检（无第三方 npm 依赖，Node 22+，内置全局 WebSocket；本机实测 v22.23.4）
 *
 * 两层：
 * A. 静态层（不依赖浏览器）：
 *    1. 双页本地引用资源（css / js / img）落盘存在，不存在即按 404 计；
 *    2. 双页根节点 data-theme ∈ dark/light、data-style ∈ fluent/tactile/liquid/mc；
 *    3. app.css 覆盖 4 风格 × 2 主题的选择器；
 *    4. app.js 风格清单与 ?style= / ?theme= 查询参数接线在位；
 *    5. 捐赠外链与四条锁定文案在位（回归守卫，红线：原样不动）。
 *
 * B. 浏览器层（无头 Chromium，CDP 直连，不引入 puppeteer 等 npm 包）：
 *    双页 × 4 风格 × 深浅共 16 组，逐组加载，统计：
 *    - JS 异常 / console.error；
 *    - 资源加载失败 / HTTP ≥ 404；
 *    - 横向溢出（documentElement.scrollWidth > innerWidth）；
 *    - 根节点 data-style / data-theme 与请求不符。
 *
 * 用法：node scripts/check-dom-smoke.mjs
 * 环境变量：CHROME_BIN 指定 Chromium 可执行文件；未提供时按候选路径查找。
 * 退出码：0 全部通过；1 检查失败；2 浏览器不可用（浏览器层跳过，结论记「待验」，不记绿）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB_DIR = path.join(root, 'shared', 'web');
const PAGES = ['index.html', 'tray.html'];
const STYLES = ['fluent', 'tactile', 'liquid', 'mc'];
const THEMES = ['dark', 'light'];

const failures = [];
function fail(label, detail) {
  failures.push({ label, detail });
}

/* ---------- A. 静态层 ---------- */

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function stripTags(html) {
  return html.replace(/<[^>]+>/g, '');
}

/* 1. 本地引用资源落盘存在 */
const SKIP_REF = /^(https?:|\/\/|data:|#|mailto:)/i;
for (const page of PAGES) {
  const rel = path.join('shared', 'web', page);
  const doc = read(rel);
  const refs = [
    ...[...doc.matchAll(/<link[^>]+href="([^"]+)"/g)].map((m) => m[1]),
    ...[...doc.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]),
    ...[...doc.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]),
  ];
  for (const ref of refs) {
    if (SKIP_REF.test(ref)) continue;
    const abs = path.normalize(path.join(WEB_DIR, path.dirname(page), ref));
    if (!fs.existsSync(abs)) {
      fail(`${page} 本地资源缺失`, `${ref} → ${path.relative(root, abs)}`);
    }
  }
}

/* 2. 根节点 data-theme / data-style 取值合法 */
for (const page of PAGES) {
  const rel = path.join('shared', 'web', page);
  const doc = read(rel);
  const htmlTag = doc.match(/<html[^>]*>/);
  if (!htmlTag) {
    fail(`${page} 缺少 <html> 根节点`);
    continue;
  }
  const theme = (htmlTag[0].match(/data-theme="([^"]+)"/) || [])[1];
  const style = (htmlTag[0].match(/data-style="([^"]+)"/) || [])[1];
  if (!THEMES.includes(theme)) fail(`${page} data-theme 非法`, String(theme));
  if (!STYLES.includes(style)) fail(`${page} data-style 非法`, String(style));
}

/* 3. CSS 覆盖 4 风格 × 2 主题选择器 */
const css = read(path.join('shared', 'web', 'css', 'app.css'));
for (const style of STYLES) {
  for (const theme of THEMES) {
    const sel = `[data-style="${style}"][data-theme="${theme}"]`;
    if (!css.includes(sel)) fail(`app.css 缺少风格×主题选择器`, sel);
  }
}

/* 4. app.js 风格清单与查询参数接线 */
const appJs = read(path.join('shared', 'web', 'js', 'app.js'));
const styleList = appJs.match(/STYLES\s*=\s*\[([^\]]+)\]/);
const listedStyles = styleList ? [...styleList[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]) : [];
for (const s of STYLES) {
  if (!listedStyles.includes(s)) fail('app.js STYLES 清单缺风格', s);
}
if (!/params\.get\('style'\)/.test(appJs)) fail('app.js 未读取 ?style= 参数');
if (!/params\.get\('theme'\)/.test(appJs)) fail('app.js 未读取 ?theme= 参数');

/* 5. 捐赠外链与锁定文案回归守卫 */
const indexDoc = read(path.join('shared', 'web', 'index.html'));
if (!indexDoc.includes('https://donate.techisle.top/')) {
  fail('捐赠外链缺失', 'https://donate.techisle.top/');
}
const lockedTexts = ['高山流水遇知音', '随意支持，谢君相助', '微信扫一扫', '没有微信？前往我的捐赠页 ↗'];
const plain = stripTags(indexDoc);
for (const text of lockedTexts) {
  if (!plain.includes(text)) fail('锁定文案缺失', text);
}

if (failures.length) {
  for (const f of failures) {
    console.error(`✗ ${f.label}${f.detail ? `：${f.detail}` : ''}`);
  }
  console.error(`\n静态检查未通过：${failures.length} 组问题。`);
  process.exit(1);
}
console.log('✓ 静态层通过：双页资源在位、主题/风格矩阵覆盖、接线与锁定文案在位。');

/* ---------- B. 浏览器层（CDP 直连） ---------- */

function findChrome() {
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  const candidates = [
    '/usr/local/bin/chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chrome',
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

const chromeBin = findChrome();
if (!chromeBin) {
  console.log('⚠ 未找到可执行的 Chromium（可设 CHROME_BIN 指定）；浏览器层跳过，DOM 冒烟结论「待验」。');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function launchBrowser(bin) {
  const child = spawn(bin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=0', '--window-size=780,900', '--about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  let wsUrl = '';
  let stderrBuf = '';
  let exited = false;
  child.stderr.on('data', (d) => {
    stderrBuf += String(d);
    const m = stderrBuf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) wsUrl = m[1];
  });
  child.on('exit', () => { exited = true; });
  return { child, waitForUrl: async () => {
    for (let i = 0; i < 80 && !wsUrl && !exited; i++) await sleep(100);
    return { wsUrl, stderrBuf, exited };
  } };
}

const browser = launchBrowser(chromeBin);
const launch = await browser.waitForUrl();
if (!launch.wsUrl) {
  browser.child.kill();
  const tail = launch.stderrBuf.trim().split('\n').slice(-3).join(' | ');
  console.error(`✗ Chromium 启动后未给出 CDP 监听地址${launch.exited ? '（进程提前退出）' : ''}${tail ? `；stderr：${tail}` : ''}。`);
  process.exit(1);
}
const wsUrl = launch.wsUrl;

const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let msgId = 0;
const pending = new Map();
const events = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else events.push(m);
});

function send(method, params = {}, sessionId) {
  const id = ++msgId;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}

const comboResults = [];

try {
  for (const page of PAGES) {
    for (const style of STYLES) {
      for (const theme of THEMES) {
        const combo = `${page} · ${style} · ${theme}`;
        const target = await send('Target.createTarget', { url: 'about:blank' });
        const targetId = target.result.targetId;
        const attach = await send('Target.attachToTarget', { targetId, flatten: true });
        const sid = attach.result.sessionId;

        await send('Page.enable', {}, sid);
        await send('Runtime.enable', {}, sid);
        await send('Network.enable', {}, sid);

        const url = `file://${path.join(WEB_DIR, page)}?style=${style}&theme=${theme}&lang=zh`;
        await send('Page.navigate', { url }, sid);

        // 等待 load 事件（3s 兜底）
        const loadDeadline = Date.now() + 3000;
        while (Date.now() < loadDeadline) {
          if (events.some((e) => e.sessionId === sid && e.method === 'Page.loadEventFired')) break;
          await sleep(50);
        }
        await sleep(500); // 等脚本初始化与首帧布局稳定

        const reqUrls = new Map();
        const comboNet = events.filter((e) => e.sessionId === sid);
        for (const e of comboNet) {
          if (e.method === 'Network.requestWillBeSent') reqUrls.set(e.params.requestId, e.params.request.url);
        }
        const netIssues = [];
        for (const e of comboNet) {
          if (e.method === 'Network.responseReceived' && e.params.response.status >= 400) {
            netIssues.push(`HTTP ${e.params.response.status} ${reqUrls.get(e.params.requestId) || e.params.requestId}`);
          } else if (e.method === 'Network.loadingFailed') {
            netIssues.push(`资源失败 ${reqUrls.get(e.params.requestId) || e.params.requestId}（${e.params.type}）`);
          }
        }

        const exceptions = comboNet
          .filter((e) => e.method === 'Runtime.exceptionThrown')
          .map((e) => e.params.exceptionDetails.exceptionDescription || e.params.exceptionDetails.text || '未知异常');
        const consoleErrors = comboNet
          .filter((e) => e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')
          .map((e) => (e.params.args || []).map((a) => a.value || a.description || a.type).join(' '));

        const evalRes = await send('Runtime.evaluate', {
          expression: `JSON.stringify({
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
            bw: document.body ? document.body.scrollWidth : -1,
            style: document.documentElement.dataset.style,
            theme: document.documentElement.dataset.theme
          })`,
          returnByValue: true,
        }, sid);
        const metrics = JSON.parse(evalRes.result.result.value || '{}');

        const issues = [];
        if (exceptions.length) issues.push(`JS 异常：${exceptions.join('；')}`);
        if (consoleErrors.length) issues.push(`console.error：${consoleErrors.join('；')}`);
        if (netIssues.length) issues.push(`资源问题：${netIssues.join('；')}`);
        if (metrics.sw > metrics.iw || metrics.bw > metrics.iw) {
          issues.push(`横向溢出：documentElement ${metrics.sw}px > 视口 ${metrics.iw}px`);
        }
        if (metrics.style !== style) issues.push(`根节点 style=${metrics.style}，请求 ${style}`);
        if (metrics.theme !== theme) issues.push(`根节点 theme=${metrics.theme}，请求 ${theme}`);

        comboResults.push({ combo, issues, metrics });
        await send('Target.closeTarget', { targetId });
      }
    }
  }
} finally {
  ws.close();
  browser.child.kill();
}

const failed = comboResults.filter((r) => r.issues.length);
for (const r of comboResults) {
  if (r.issues.length) {
    console.error(`✗ ${r.combo}`);
    for (const i of r.issues) console.error(`  - ${i}`);
  }
}
if (failed.length) {
  console.error(`\n浏览器层未通过：${failed.length}/${comboResults.length} 组有问题。`);
  process.exit(1);
}
console.log(`✓ 浏览器层通过：${comboResults.length} 组（双页 × 4 风格 × 深浅）无 console 错误、无资源 404、无横向溢出。`);
