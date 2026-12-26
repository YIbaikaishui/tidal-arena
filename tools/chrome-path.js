'use strict';
/*
 * 统一的 Chromium 可执行文件解析（探针脚本共用）。
 * 优先级：CHROME_PATH 环境变量 → Playwright 自带浏览器 → 常见安装位置。
 * 不硬编码任何本机用户名/路径。
 */
const fs = require('fs');
const path = require('path');

const CANDIDATES = [
  process.env.CHROME_PATH,
  process.env.CHROME_BIN,
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
];

// 1) Playwright 自己下载的 Chromium：让 playwright-core 报出它当前注册的路径
function fromPlaywright() {
  try {
    const { chromium } = require('playwright-core');
    const p = chromium.executablePath();
    return p && fs.existsSync(p) ? p : null;
  } catch {
    return null;
  }
}

// 2) 常见本机安装位置（用系统环境变量拼，不写死用户名）
function fromKnownLocations() {
  const roots = [
    process.env.LOCALAPPDATA,
    process.env.PROGRAMFILES,
    process.env['PROGRAMFILES(X86)'],
  ].filter(Boolean);
  const rels = [
    path.join('ms-playwright'),
    path.join('Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join('Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ];
  const found = [];
  for (const root of roots) {
    for (const rel of rels) {
      const p = path.join(root, rel);
      if (rel === 'ms-playwright') {
        // ms-playwright 下是 chromium-<rev>/chrome-win64/chrome.exe
        if (!fs.existsSync(p)) continue;
        for (const dir of fs.readdirSync(p)) {
          if (!dir.startsWith('chromium-')) continue;
          const exe = path.join(p, dir, 'chrome-win64', 'chrome.exe');
          if (fs.existsSync(exe)) found.push(exe);
        }
      } else if (fs.existsSync(p)) {
        found.push(p);
      }
    }
  }
  return found[0] || null;
}

function resolveChrome() {
  for (const c of CANDIDATES) if (c && fs.existsSync(c)) return c;
  return fromPlaywright() || fromKnownLocations();
}

const CHROME = resolveChrome();

if (!CHROME) {
  console.error('找不到 Chromium/Chrome，请设置环境变量 CHROME_PATH 指向浏览器可执行文件。');
  process.exit(1);
}

module.exports = CHROME;
