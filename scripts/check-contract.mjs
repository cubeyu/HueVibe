#!/usr/bin/env node
/**
 * check-contract.mjs — 共享契约一致性静态检查（无第三方依赖，Node 18+）
 *
 * 核对三方口径：
 * 1. settings.schema.json 的 properties / default 字段集合一致；
 * 2. bridge.js 的 DEFAULT_SETTINGS 字段集合与 schema 一致；
 * 3. commands.md 列出的每条命令在 bridge.js mock 中都有处理器，反之亦然；
 * 4. events.md 列出的每个事件要么被 bridge.js 派发，要么在 PENDING_EVENTS 白名单内
 *    （暂无生产者、待后端链路落地的事件）；
 * 5. index.html / tray.html 上 data-setting 绑定的字段都在 schema 内。
 *
 * 用法：node scripts/check-contract.mjs
 * 退出码：0 全部一致；1 存在不一致（明细打印到 stderr）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function unique(arr) {
  return [...new Set(arr)];
}

const failures = [];
function check(label, actual, expected) {
  const missing = expected.filter((x) => !actual.includes(x));
  const extra = actual.filter((x) => !expected.includes(x));
  if (missing.length || extra.length) {
    failures.push({ label, missing, extra });
  }
}

/* ---- 1. schema 字段集合 ---- */
const schema = JSON.parse(read('shared/contract/settings.schema.json'));
const schemaKeys = Object.keys(schema.properties);
const schemaDefaults = Object.keys(schema.default || {});
check('schema properties ↔ default', schemaKeys, schemaDefaults);

/* ---- 2. bridge.js 默认配置字段 ---- */
const bridge = read('shared/web/js/bridge.js');
const defaultsBlock = bridge.match(/var DEFAULT_SETTINGS\s*=\s*\{([\s\S]*?)\};/);
if (!defaultsBlock) {
  failures.push({ label: 'bridge.js 找不到 DEFAULT_SETTINGS 块', missing: [], extra: [] });
} else {
  const bridgeKeys = unique([...defaultsBlock[1].matchAll(/^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:/gm)].map((m) => m[1]));
  check('schema ↔ bridge DEFAULT_SETTINGS', bridgeKeys, schemaKeys);
}

/* ---- 3. 命令面 ---- */
const commandsDoc = read('shared/contract/commands.md');
const contractCommands = unique(
  [...commandsDoc.matchAll(/`([a-z][a-z0-9]*\.[a-zA-Z][a-zA-Z0-9]*)`/g)].map((m) => m[1])
);
const mockCommands = unique(
  [...bridge.matchAll(/^\s*['"]([a-z][a-z0-9]*\.[a-zA-Z][a-zA-Z0-9]*)['"]\s*:/gm)].map((m) => m[1])
);
check('commands.md ↔ bridge mock 处理器', mockCommands, contractCommands);

/* ---- 4. 事件面 ---- */
const eventsDoc = read('shared/contract/events.md');
const contractEvents = unique(
  [...eventsDoc.matchAll(/`([a-z][a-z0-9-]*-[a-z0-9-]+)`/g)].map((m) => m[1])
);
const emittedEvents = unique([...bridge.matchAll(/emit\(['"]([a-z0-9-]+)['"]/g)].map((m) => m[1]));
// 暂无生产者的事件白名单：后端链路落地后应从这里移除。
const PENDING_EVENTS = ['nightlight-changed'];
const missingEvents = contractEvents.filter(
  (e) => !emittedEvents.includes(e) && !PENDING_EVENTS.includes(e)
);
const extraEvents = emittedEvents.filter((e) => !contractEvents.includes(e));
if (missingEvents.length || extraEvents.length) {
  failures.push({ label: 'events.md ↔ bridge 派发', missing: missingEvents, extra: extraEvents });
}

/* ---- 5. 前端 data-setting 绑定字段 ---- */
for (const html of ['shared/web/index.html', 'shared/web/tray.html']) {
  const doc = read(html);
  const bound = unique([...doc.matchAll(/data-setting="([a-zA-Z0-9_]+)"/g)].map((m) => m[1]));
  const bad = bound.filter((k) => !schemaKeys.includes(k));
  if (bad.length) {
    failures.push({ label: `${html} data-setting ↔ schema`, missing: bad, extra: [] });
  }
}

/* ---- 输出 ---- */
if (failures.length) {
  for (const f of failures) {
    console.error(`✗ ${f.label}`);
    if (f.missing.length) console.error(`  缺失: ${f.missing.join(', ')}`);
    if (f.extra.length) console.error(`  多余: ${f.extra.join(', ')}`);
  }
  console.error(`\n契约检查未通过：${failures.length} 组不一致。`);
  process.exit(1);
}

console.log('✓ 契约一致：' +
  `${schemaKeys.length} 个设置字段、${contractCommands.length} 条命令、` +
  `${contractEvents.length} 个事件（${PENDING_EVENTS.length} 个待后端链路）。`);
