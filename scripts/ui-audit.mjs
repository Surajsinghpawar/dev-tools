import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core');

const AUTO_PORT = 4205;
const EXPLICIT_URL = process.env.UI_CHECK_URL || '';
const BASE_URL = EXPLICIT_URL || `http://127.0.0.1:${AUTO_PORT}`;
const OUT_PATH =
  process.env.UI_CHECK_REPORT ||
  path.join(os.tmpdir(), 'dev-tools-ui-audit-report.json');
const SCREENSHOT_DIR = process.env.UI_CHECK_SCREENSHOTS || '';
const VIEWPORTS = (process.env.UI_CHECK_VIEWPORTS || '360,768,1280,1920')
  .split(',')
  .map(v => Number(v.trim()))
  .filter(Boolean);
const THEMES = (process.env.UI_CHECK_THEMES || 'dark,light')
  .split(',')
  .map(t => t.trim())
  .filter(Boolean);
const STRICT_FAIL = process.argv.includes('--strict');
const QUICK_ROUTES = process.argv.includes('--smoke');

function findBrowserExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(
      process.env.LOCALAPPDATA || '',
      'ms-playwright',
      'chromium-1028',
      'chrome-win',
      'chrome.exe'
    ),
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function getCatalogRoutes() {
  if (process.env.UI_CHECK_ROUTES) {
    return process.env.UI_CHECK_ROUTES.split(',').map(r => r.trim()).filter(Boolean);
  }
  const catalogFile = fs.readFileSync(
    path.join(process.cwd(), 'src', 'app', 'shared', 'tool-catalog.ts'),
    'utf8'
  );
  const paths = [];
  const re = /\{\s*path:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(catalogFile))) {
    paths.push(m[1]);
  }
  const unique = Array.from(new Set(['tools', ...paths]));
  if (QUICK_ROUTES) {
    return unique.slice(0, 12);
  }
  return unique;
}

const ROUTES = getCatalogRoutes();

async function auditCurrentDom(page, route, theme, viewport, state) {
  return page.evaluate(
    ({ route, theme, viewport, state }) => {
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const docOverflow =
        document.documentElement.scrollWidth > vw + 1
          ? {
              scrollWidth: document.documentElement.scrollWidth,
              clientWidth: vw,
            }
          : null;

      const isVisible = el => {
        if (!el || !(el instanceof HTMLElement)) return false;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width > 0.5 && rect.height > 0.5;
      };

      const labelFor = el =>
        (
          el.getAttribute('aria-label') ||
          el.getAttribute('title') ||
          el.textContent ||
          ''
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 48);

      // 1. Toolbar / container horizontal overflow
      const rowOverflows = [];
      for (const sel of [
        '.dt-toolbar-row',
        '.opt-group',
        '.dt-panel-header',
        '.dt-panel-actions',
        '.top-bar',
      ]) {
        for (const el of document.querySelectorAll(sel)) {
          if (!isVisible(el)) continue;
          if (el.scrollWidth > el.clientWidth + 2) {
            rowOverflows.push({
              selector: sel,
              scrollWidth: Math.round(el.scrollWidth),
              clientWidth: Math.round(el.clientWidth),
              text: labelFor(el),
            });
          }
        }
      }

      // 2. Clipped / offscreen interactive controls
      const clippedControls = [];
      const interactiveSel =
        'button, a, input, select, textarea, [role="button"], [role="radio"], [role="switch"], [role="tab"]';
      for (const el of document.querySelectorAll(interactiveSel)) {
        if (!isVisible(el)) continue;
        // Skip hidden sidebar links on mobile drawer when drawer is closed, and pan/zoom diagram canvases
        if (el.closest('aside.sidebar') && !document.querySelector('aside.sidebar.open') && vw < 960) {
          continue;
        }
        if (el.closest('.erd-viewport, .graph-viewport')) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.right > vw + 2 || rect.left < -2) {
          clippedControls.push({
            tag: el.tagName.toLowerCase(),
            label: labelFor(el),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            vw,
          });
          continue;
        }
        let p = el.parentElement;
        while (p && p !== document.body) {
          const pcs = getComputedStyle(p);
          if (
            ['hidden', 'clip'].includes(pcs.overflowX) &&
            !p.classList.contains('topbar-nav') &&
            !p.classList.contains('sidebar')
          ) {
            const prect = p.getBoundingClientRect();
            if (rect.right > prect.right + 2 || rect.left < prect.left - 2) {
              clippedControls.push({
                tag: el.tagName.toLowerCase(),
                label: labelFor(el),
                clippedBy: p.className || p.tagName.toLowerCase(),
                elRight: Math.round(rect.right),
                parentRight: Math.round(prect.right),
              });
              break;
            }
          }
          p = p.parentElement;
        }
      }

      // 3. Overlapping interactive siblings in toolbars / headers
      const overlaps = [];
      for (const container of document.querySelectorAll(
        '.dt-toolbar-row, .dt-panel-actions, .dt-header-actions, .top-bar'
      )) {
        if (!isVisible(container)) continue;
        const children = Array.from(container.children).filter(isVisible);
        for (let i = 0; i < children.length; i++) {
          for (let j = i + 1; j < children.length; j++) {
            const a = children[i].getBoundingClientRect();
            const b = children[j].getBoundingClientRect();
            const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ox > 4 && oy > 4) {
              overlaps.push({
                container: container.className,
                a: labelFor(children[i]),
                b: labelFor(children[j]),
                ox: Math.round(ox),
                oy: Math.round(oy),
              });
            }
          }
        }
      }

      // 4. Small fonts (< 12px) and mid-identifier word-break: break-all
      const smallFonts = [];
      const breakAllEls = [];
      for (const el of document.querySelectorAll('main *')) {
        if (!isVisible(el)) continue;
        const cs = getComputedStyle(el);
        const text = Array.from(el.childNodes)
          .filter(n => n.nodeType === 3)
          .map(n => n.textContent.trim())
          .join('');
        if (text) {
          const fsPx = parseFloat(cs.fontSize);
          if (fsPx > 0 && fsPx < 11.9) {
            smallFonts.push({
              tag: el.tagName.toLowerCase(),
              className: String(el.className || '').slice(0, 40),
              fontSize: Math.round(fsPx * 10) / 10,
              text: text.slice(0, 32),
            });
          }
        }
        if (cs.wordBreak === 'break-all' && !el.closest('.monaco-editor')) {
          breakAllEls.push({
            tag: el.tagName.toLowerCase(),
            className: String(el.className || '').slice(0, 40),
          });
        }
      }

      // 5. Text truncation (ellipsis) without tooltip
      const truncatedNoTooltip = [];
      for (const el of document.querySelectorAll('main *, .top-bar *, .sidebar *')) {
        if (!isVisible(el)) continue;
        if (el.closest('.monaco-editor')) continue;
        const cs = getComputedStyle(el);
        if (
          cs.textOverflow === 'ellipsis' &&
          cs.overflowX === 'hidden' &&
          el.scrollWidth > el.clientWidth + 2 &&
          !el.getAttribute('title') &&
          !el.getAttribute('aria-label')
        ) {
          truncatedNoTooltip.push({
            className: String(el.className || '').slice(0, 40),
            text: labelFor(el),
          });
        }
      }

      // 6. Touch targets < 40px on mobile (360px)
      const smallTouchTargets = [];
      if (vw <= 420) {
        for (const el of document.querySelectorAll(
          'header button, header a, main button, main a, main input:not([type="checkbox"]):not([type="radio"]), main select, .dt-toggle'
        )) {
          if (!isVisible(el)) continue;
          if (el.closest('.md-preview, .erd-viewport, .graph-viewport')) continue;
          const rect = el.getBoundingClientRect();
          if (rect.height < 39.5) {
            smallTouchTargets.push({
              tag: el.tagName.toLowerCase(),
              label: labelFor(el),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            });
          }
        }
      }

      // 7. Missing accessible names / missing labels on inputs
      const missingA11yNames = [];
      for (const el of document.querySelectorAll('button, [role="button"], a[href]')) {
        if (!isVisible(el)) continue;
        if (el.closest('.monaco-editor')) continue;
        const aria =
          el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
        if (aria) continue;
        // Strip mat-icon ligature text when checking button visible text
        const clone = el.cloneNode(true);
        clone.querySelectorAll?.('mat-icon, .mat-icon, [aria-hidden="true"]').forEach(n => n.remove());
        const visibleText = (clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (!visibleText) {
          missingA11yNames.push({
            tag: el.tagName.toLowerCase(),
            className: String(el.className || '').slice(0, 40),
            title: el.getAttribute('title') || '',
          });
        }
      }
      for (const el of document.querySelectorAll('input, select, textarea')) {
        if (!isVisible(el)) continue;
        if (el.closest('.monaco-editor')) continue;
        if (el.getAttribute('type') === 'checkbox' && el.closest('.dt-toggle')) continue;
        const hasAria =
          el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
        const id = el.getAttribute('id');
        const hasLabelEl =
          el.closest('label') || (id && document.querySelector(`label[for="${id}"]`));
        if (!hasAria && !hasLabelEl) {
          missingA11yNames.push({
            tag: el.tagName.toLowerCase(),
            placeholder: el.getAttribute('placeholder') || '',
            className: String(el.className || '').slice(0, 40),
          });
        }
      }

      const emptyStates = document.querySelectorAll('main .dt-empty-state, main .empty-state').length;
      const sampleButtons = Array.from(document.querySelectorAll('main button')).filter(b =>
        /sample|example/i.test(b.textContent || '')
      ).length;

      return {
        route,
        theme,
        viewport,
        state,
        docOverflow,
        rowOverflows: rowOverflows.slice(0, 15),
        clippedControls: clippedControls.slice(0, 15),
        overlaps: overlaps.slice(0, 10),
        smallFonts: smallFonts.slice(0, 15),
        breakAllEls: breakAllEls.slice(0, 10),
        truncatedNoTooltip: truncatedNoTooltip.slice(0, 15),
        smallTouchTargets: smallTouchTargets.slice(0, 20),
        missingA11yNames: missingA11yNames.slice(0, 15),
        emptyStates,
        sampleButtons,
      };
    },
    { route, theme, viewport, state }
  );
}

async function isServerUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await isServerUp(BASE_URL)) return null;
  if (EXPLICIT_URL) {
    throw new Error(`UI_CHECK_URL (${EXPLICIT_URL}) is not reachable.`);
  }
  const proc = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['ng', 'serve', '--host', '127.0.0.1', '--port', String(AUTO_PORT), '--no-hmr'],
    { stdio: 'ignore', shell: process.platform === 'win32' }
  );
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await isServerUp(BASE_URL)) return proc;
    await new Promise(r => setTimeout(r, 1000));
  }
  proc.kill();
  throw new Error('Timed out waiting for temporary ng serve instance on port ' + AUTO_PORT);
}

async function run() {
  const serverProc = await ensureServer();
  const executablePath = findBrowserExecutable();
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ['--disable-gpu', '--no-sandbox'],
  });
  try {

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  const consoleIssues = [];
  const failedRequests = [];

  page.on('console', msg => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (text.includes('ERR_NAME_NOT_RESOLVED') || text.includes('fonts.g')) {
        return;
      }
      consoleIssues.push({ route: page.url(), type: msg.type(), text });
    }
  });
  page.on('pageerror', err => {
    consoleIssues.push({ route: page.url(), type: 'pageerror', text: String(err) });
  });
  page.on('requestfailed', req => {
    if (req.url().includes('fonts.g')) return;
    failedRequests.push({
      route: page.url(),
      url: req.url(),
      failure: req.failure()?.errorText || 'failed',
    });
  });
  page.on('response', res => {
    if (res.status() >= 400 && !res.url().includes('fonts.googleapis')) {
      failedRequests.push({
        route: page.url(),
        url: res.url(),
        status: res.status(),
      });
    }
  });

  // Prime app shell and install PerformanceObserver before navigation
  await page.addInitScript(() => {
    window.__dtCls = 0;
    window.__dtLongTasks = 0;
    try {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__dtCls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver(list => {
        window.__dtLongTasks += list.getEntries().length;
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });

  const findings = [];
  const axeViolations = [];
  const perfMetrics = [];

  if (SCREENSHOT_DIR) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  // Prime theme/perf cleanly before loop
  for (const theme of THEMES) {
    // Load shell once per theme
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/#/tools`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('main.outlet', { timeout: 15000 });
    await page.evaluate(t => {
      document.documentElement.classList.toggle('dark-theme', t === 'dark');
      localStorage.setItem('dev-tools-theme', t);
    }, theme);
    await page.waitForTimeout(250);

    for (const route of ROUTES) {
      // Navigate via hash so router activates lazy route without full reload per route
      await page.evaluate(r => {
        window.__dtCls = 0;
        window.__dtLongTasks = 0;
        window.location.hash = `#/${r}`;
      }, route);

      await page.waitForTimeout(250);
      await page.evaluate(t => {
        document.documentElement.classList.toggle('dark-theme', t === 'dark');
      }, theme);

      // Measure CLS & long tasks cleanly
      const perf = await page.evaluate(() => ({
        cls: Math.round((window.__dtCls || 0) * 1000) / 1000,
        longTasks: window.__dtLongTasks || 0,
      }));
      perfMetrics.push({ route, theme, ...perf });

      // Ensure sample data is present first (if button exists and input empty)
      for (const state of ['sample', 'empty']) {
        if (state === 'sample') {
          await page.evaluate(() => {
            const btn = Array.from(document.querySelectorAll('main button')).find(b =>
              /load sample|example/i.test(b.textContent || '')
            );
            if (btn instanceof HTMLButtonElement) btn.click();
          });
          await page.waitForTimeout(100);
        } else {
          await page.evaluate(() => {
            const clr = Array.from(document.querySelectorAll('main button')).find(b =>
              /^\s*clear\s*$/i.test(b.textContent || '')
            );
            if (clr instanceof HTMLButtonElement) clr.click();
          });
          await page.waitForTimeout(80);
        }

        for (const viewport of VIEWPORTS) {
          await page.setViewportSize({ width: viewport, height: 900 });
          await page.waitForTimeout(60);
          const res = await auditCurrentDom(page, route, theme, viewport, state);
          const hasIssues =
            res.docOverflow ||
            res.rowOverflows.length ||
            res.clippedControls.length ||
            res.overlaps.length ||
            res.smallFonts.length ||
            res.breakAllEls.length ||
            res.truncatedNoTooltip.length ||
            res.smallTouchTargets.length ||
            res.missingA11yNames.length;
          if (hasIssues) {
            findings.push(res);
          }

          // Run axe-core once per route+theme+viewport (on sample state at 360 and 1280)
          if (state === 'sample' && (viewport === 360 || viewport === 1280)) {
            const hasAxe = await page.evaluate(() => Boolean(window.axe));
            if (!hasAxe) {
              await page.addScriptTag({ path: axePath });
            }
            const axeRes = await page.evaluate(async () => {
              if (!window.axe) return { violations: [] };
              const out = await window.axe.run(document, {
                runOnly: {
                  type: 'tag',
                  values: ['wcag2a', 'wcag2aa', 'wcag21aa'],
                },
                rules: {
                  // Ignore scrollable-region-focusable warnings on decorative code gutters if needed? Keep ALL enabled first!
                },
              });
              return {
                violations: out.violations.map(v => ({
                  id: v.id,
                  impact: v.impact,
                  description: v.description,
                  nodesCount: v.nodes.length,
                  sampleTargets: v.nodes.slice(0, 3).map(n => ({
                    target: n.target.join(' '),
                    failureSummary: n.failureSummary,
                  })),
                })),
              };
            });
            if (axeRes.violations.length) {
              axeViolations.push({
                route,
                theme,
                viewport,
                violations: axeRes.violations,
              });
            }
          }
        }
      }
    }
  }

  // Test keyboard Tab + focus trap on Command Palette at 1280px
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BASE_URL}/#/converter`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.top-bar', { timeout: 15000 });
  await page.click('.cmd-trigger[aria-label*="Quick jump"]');
  await page.waitForTimeout(150);
  const paletteFocusOk = await page.evaluate(() => {
    const active = document.activeElement;
    return Boolean(active && active.closest('.cmd-palette'));
  });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);

  // Verify Workspace Preferences popover fits within viewport and scrolls cleanly to bottom actions on desktop & mobile
  const prefsAudit = {};
  for (const vp of [
    { name: 'desktop', width: 1280, height: 640 },
    { name: 'mobile', width: 360, height: 640 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(`${BASE_URL}/#/converter`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.prefs-toggle', { timeout: 15000 });
    if (!(await page.locator('.prefs-popover').isVisible().catch(() => false))) {
      await page.click('.prefs-toggle');
    }
    await page.waitForSelector('.prefs-popover', { timeout: 5000 });
    await page.waitForTimeout(100);
    prefsAudit[vp.name] = await page.evaluate(() => {
      const pop = document.querySelector('.prefs-popover');
      if (!pop) return { ok: false, reason: 'missing' };
      const popRect = pop.getBoundingClientRect();
      const segButtons = Array.from(pop.querySelectorAll('.prefs-seg button'));
      const segOverflow = segButtons.some(b => b.scrollWidth > b.clientWidth + 2);
      pop.scrollTop = pop.scrollHeight;
      const exportBtn = Array.from(pop.querySelectorAll('button')).find(b => b.textContent?.includes('Export Settings'));
      const importBtn = Array.from(pop.querySelectorAll('button')).find(b => b.textContent?.includes('Import Settings'));
      const expRect = exportBtn?.getBoundingClientRect();
      const impRect = importBtn?.getBoundingClientRect();
      const withinViewport = popRect.top >= 0 && popRect.bottom <= window.innerHeight + 1;
      const bottomReachable = Boolean(
        expRect &&
          impRect &&
          expRect.bottom <= popRect.bottom + 2 &&
          impRect.bottom <= popRect.bottom + 2 &&
          expRect.top >= popRect.top - 2
      );
      return {
        ok: withinViewport && bottomReachable && !segOverflow,
        withinViewport,
        bottomReachable,
        segOverflow,
        scrollHeight: Math.round(pop.scrollHeight),
        clientHeight: Math.round(pop.clientHeight),
      };
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
  }

  const report = {
    generatedAt: new Date().toISOString(),
    routesTested: ROUTES.length,
    themes: THEMES,
    viewports: VIEWPORTS,
    consoleErrorCount: consoleIssues.length,
    consoleIssues,
    failedRequestsCount: failedRequests.length,
    failedRequests,
    paletteFocusOk,
    prefsAudit,
    findingsCount: findings.length,
    findings,
    axeRouteIssueCount: axeViolations.length,
    axeViolations,
    perfMetrics: perfMetrics.filter(p => p.cls > 0.05 || p.longTasks > 2),
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify(
      {
        routesTested: report.routesTested,
        consoleErrorCount: report.consoleErrorCount,
        failedRequestsCount: report.failedRequestsCount,
        findingsCount: report.findingsCount,
        axeRouteIssueCount: report.axeRouteIssueCount,
        perfAnomalies: report.perfMetrics.length,
        paletteFocusOk,
        prefsAuditOk: Boolean(prefsAudit.desktop?.ok && prefsAudit.mobile?.ok),
        reportPath: OUT_PATH,
      },
      null,
      2
    )
  );

  if (STRICT_FAIL) {
    const fatal =
      report.consoleErrorCount > 0 ||
      report.failedRequestsCount > 0 ||
      report.axeRouteIssueCount > 0 ||
      !report.prefsAudit?.desktop?.ok ||
      !report.prefsAudit?.mobile?.ok ||
      report.findings.some(
        f =>
          f.docOverflow ||
          f.rowOverflows.length ||
          f.clippedControls.length ||
          f.overlaps.length ||
          f.smallFonts.length ||
          f.breakAllEls.length ||
          f.missingA11yNames.length
      );
    if (fatal) {
      throw new Error('UI regression audit failed with blocking issues. Inspect ' + OUT_PATH);
    }
  }
  } finally {
    await browser.close();
    if (serverProc) {
      serverProc.kill();
    }
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
