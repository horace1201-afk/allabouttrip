// 🆕 12/13 영아 19:18: 앱 설치 링크 한 주소 /app — 안드로이드 = 구글 플레이 · 아이폰 = 앱스토어(12/26) · 그 밖 = 플랜 웹 · 스토어 스위치 OFF = 모두 플랜 웹
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const script = html.slice(html.indexOf('<script>') + '<script>'.length, html.indexOf('</script>'));
const PLAY = 'https://play.google.com/store/apps/details?id=app.allabouttrip';
const APPSTORE = 'https://apps.apple.com/kr/app/id6769257324';
const PLAN = 'https://plan.allabouttrip.app';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

function load() {
  const ctx = vm.createContext({ window: { __APP_INSTALL_TEST__: true, location: {} }, setTimeout, clearTimeout, AbortController });
  vm.runInContext(script + '\n;globalThis.__api = { appInstallTarget, storeLiveOf, readStoreLive, goInstall, PLAY_URL, APPSTORE_URL, PLAN_URL };', ctx);
  return ctx.__api;
}
const resp = (rows, ok = true) => async () => ({ ok, json: async () => rows });

test('갈 곳 = 스위치 ON 일 때 안드로이드 → 구글 플레이 · 아이폰 → 앱스토어 · 나머지 전부 플랜 웹', () => {
  const a = load();
  assert.equal(a.PLAY_URL, PLAY);
  assert.equal(a.PLAN_URL, PLAN);
  assert.equal(a.appInstallTarget(ANDROID, true), PLAY);
  assert.equal(a.appInstallTarget(ANDROID, false), PLAN);
  assert.equal(a.APPSTORE_URL, APPSTORE);
  assert.equal(a.appInstallTarget(IPHONE, true), APPSTORE);
  assert.equal(a.appInstallTarget(IPHONE, false), PLAN);
  assert.equal(a.appInstallTarget(IPHONE, 'true'), PLAN);
  assert.equal(a.appInstallTarget(MAC, true, 5), APPSTORE);
  assert.equal(a.appInstallTarget(MAC, true, 0), PLAN);
  assert.equal(a.appInstallTarget(PC, true), PLAN);
  assert.equal(a.appInstallTarget('', true), PLAN);
  assert.equal(a.appInstallTarget(ANDROID, 'true'), PLAN);
});

test('스위치 = 값이 정확히 true 인 store_live 줄만 ON', () => {
  const a = load();
  assert.equal(a.storeLiveOf([{ key: 'store_live', value: true }]), true);
  assert.equal(a.storeLiveOf([{ key: 'store_live', value: false }]), false);
  assert.equal(a.storeLiveOf([{ key: 'store_live', value: 'true' }]), false);
  assert.equal(a.storeLiveOf([]), false);
  assert.equal(a.storeLiveOf(null), false);
  assert.equal(a.storeLiveOf({ message: 'error' }), false);
});

test('읽기 실패·오류 응답·시간 넘김 = OFF(플랜 웹)', async () => {
  const a = load();
  assert.equal(await a.readStoreLive(resp([{ key: 'store_live', value: true }]), 1500), true);
  assert.equal(await a.readStoreLive(resp([{ key: 'store_live', value: true }], false), 1500), false);
  assert.equal(await a.readStoreLive(async () => { throw new Error('offline'); }, 1500), false);
  const hang = (_url, opt) => new Promise((_, rej) => opt.signal.addEventListener('abort', () => rej(new Error('aborted'))));
  assert.equal(await a.readStoreLive(hang, 30), false);
});

test('goInstall: 폰이 아니면 읽지 않고 바로 플랜 웹 · 안드로이드·아이폰은 스위치 따라', async () => {
  const a = load();
  let calls = 0, went = null;
  const counting = async () => { calls++; return { ok: true, json: async () => [{ key: 'store_live', value: true }] }; };
  assert.equal(await a.goInstall({ ua: PC, fetch: counting, go: (u) => { went = u; } }), PLAN);
  assert.equal(calls, 0);
  assert.equal(went, PLAN);
  assert.equal(await a.goInstall({ ua: IPHONE, fetch: counting, go: (u) => { went = u; } }), APPSTORE);
  assert.equal(calls, 1);
  assert.equal(went, APPSTORE);
  assert.equal(await a.goInstall({ ua: IPHONE, fetch: resp([{ key: 'store_live', value: false }]), go: () => {} }), PLAN);
  assert.equal(await a.goInstall({ ua: ANDROID, fetch: counting, go: (u) => { went = u; } }), PLAY);
  assert.equal(calls, 2);
  assert.equal(went, PLAY);
  assert.equal(await a.goInstall({ ua: ANDROID, fetch: resp([{ key: 'store_live', value: false }]), go: () => {} }), PLAN);
});

test('스크립트 꺼짐 = 플랜 웹으로(noscript) · 읽기는 store_live 한 줄만 · 쓰기 ✗', () => {
  assert.ok(html.includes('<noscript><meta http-equiv="refresh" content="0; url=https://plan.allabouttrip.app"></noscript>'));
  assert.ok(html.includes("app_config?key=eq.store_live&select=key,value"));
  assert.ok(!/method\s*:\s*['"](POST|PATCH|PUT|DELETE)/i.test(script));
  assert.ok(html.includes('<meta name="robots" content="noindex,follow" />'));
});
