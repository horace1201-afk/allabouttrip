// 1/2 영아 「한 주소로 합치기」: 대문 + 앱 빌드 묶기 · 돌려보낸 글 · 로그인 결과 넘기기
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build, DIARY_JS, USER_JS } from '../scripts/build-one-site.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const shell = (t) => `<!DOCTYPE html><html lang="ko"><head><title>${t}</title><meta property="og:title" content="앱"><meta name="description" content="앱"></head><body><div id="root"></div></body></html>`;
function appBuild(extra = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'app-'));
  const files = { 'version.json': '{"sha":"abc"}', CNAME: 'plan.allabouttrip.app', '_expo/static/js/web/a.js': '1', 'assets/app.png': 'x', ...extra };
  for (const n of ['index', '404', 'start', 'survey', 'diary', 'diary/index', 'diary-view', 'shared', 'shared/osaka']) files[`${n}.html`] ??= shell(n);
  for (const [f, b] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), b); }
  return d;
}
const out = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'site-')), 's');

test('묶은 사이트: / = 대문 · 앱 화면 = 앱 · 카드 글 = 대문 · 앱 바로 열기 파일 · 주소', () => {
  const o = out(), rd = (f) => fs.readFileSync(path.join(o, f), 'utf8'); build(ROOT, appBuild(), o);
  assert.match(rd('index.html'), /const WEB_APP_URL = "https:\/\/allabouttrip\.app"/);
  for (const f of ['index.html', 'u.html', 'app.html', 'course.html', 'place.html', 'map.html', 'diary.html', 'shared/osaka.html', 'shared/seoul.html']) if (fs.existsSync(path.join(o, f))) assert.ok(!rd(f).includes('https://plan.allabouttrip.app'), f);
  assert.match(rd('survey.html'), /<title>survey<\/title>/);
  assert.match(rd('shared/osaka.html'), /id="root"/); assert.match(rd('shared/osaka.html'), /og:title" content="여행 일정이 도착했어요"/); assert.ok(!rd('shared/osaka.html').includes('content="앱"'));
  assert.match(rd('diary/index.html'), /id="root"/); assert.ok(rd('diary.html').includes(DIARY_JS));
  assert.ok(rd('404.html').includes(USER_JS)); assert.match(rd('404.html'), /id="root"/);
  assert.equal(rd('CNAME').trim(), 'allabouttrip.app');
  for (const f of ['.well-known/assetlinks.json', '.well-known/apple-app-site-association', '_expo/static/js/web/a.js', 'assets/app.png', 'assets/icon.png']) assert.ok(fs.existsSync(path.join(o, f)), f);
  for (const f of ['support-admin.html', 'admin.html', 'terms.html', 'privacy.html']) assert.equal(rd(f), fs.readFileSync(path.join(ROOT, f), 'utf8'), f);
  for (const f of ['.github', 'tests', 'scripts', 'CLAUDE.md', '_config.yml']) assert.ok(!fs.existsSync(path.join(o, f)), f);
});
test('새로 겹친 이름 · 합치기 전 앱 빌드 = 멈춤', () => {
  assert.throws(() => build(ROOT, appBuild({ 'course.html': shell('c') }), out()), /같은 이름/);
  const old = appBuild(); fs.rmSync(path.join(old, 'start.html')); assert.throws(() => build(ROOT, old, out()), /start\.html/);
});
const nav = (js, href, extra = {}) => { const u = new URL(href); let to = null; vm.runInNewContext(js, { location: { pathname: u.pathname, search: u.search, hash: u.hash, replace: (x) => { to = x; } }, URLSearchParams, Date, Number, ...extra }); return to; };
test('일기 · 미니홈피 · 여행 지도 갈림', () => {
  assert.equal(nav(DIARY_JS, 'https://a/diary?k=x'), '/diary-view?k=x'); assert.equal(nav(DIARY_JS, 'https://a/diary?tripId=x'), null);
  assert.equal(nav(USER_JS, 'https://a/u/me?t=1'), '/u.html?t=1&h=me'); assert.equal(nav(USER_JS, 'https://a/u/me?view=map'), null); assert.equal(nav(USER_JS, 'https://a/nope'), null);
});
test('앱에서 시작한 로그인 결과만 /start 로 · 한 번 · 30분', () => {
  const js = /<script id="app-oauth-return">([\s\S]*?)<\/script>/.exec(html)[1];
  const run = (at, href) => { const m = { 'aat:oauthApp': at }; const to = nav(js, href, { sessionStorage: { getItem: k => m[k] ?? null, removeItem: k => { delete m[k]; } } }); return [to, 'aat:oauthApp' in m && m['aat:oauthApp'] != null]; };
  assert.deepEqual(run(String(Date.now()), 'https://a/#access_token=t'), ['/start#access_token=t', false]);
  assert.deepEqual(run(null, 'https://a/#access_token=t'), [null, false]);
  assert.deepEqual(run(String(Date.now()), 'https://a/'), [null, true]);
  assert.deepEqual(run(String(Date.now() - 31 * 60000), 'https://a/#access_token=t'), [null, false]);
});
test('돌려보낸 글: 칸 채움 · 안내 · 같은 여행으로 다시 · 대문이 넘긴 글은 안 꺼냄', () => {
  const src = html.slice(html.indexOf('const CARRY_KEY ='), html.indexOf('/* 남은 여행 한 줄'));
  const mk = (box) => { const m = { 'aat:freeformCarry:v1': box && JSON.stringify(box) }, el = { '#q': { value: '' }, '#q-clear': {}, '#q-return': { hidden: true } }, loc = {};
    const f = vm.runInNewContext(src + ';({ takeReturnedText, sendReturnedTrip })', { $: s => el[s], syncGoBtn() {}, WEB_APP_URL: 'https://a', location: loc, Date, JSON, String, Number, encodeURIComponent, sessionStorage: { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; } } });
    f.takeReturnedText(); return { f, m, el, loc }; };
  const a = mk({ text: '오사카', savedAt: Date.now(), from: 'survey', notice: '다시', tripId: 't1' });
  assert.equal(a.el['#q'].value, '오사카'); assert.equal(a.el['#q-return'].textContent, '다시'); assert.equal(a.m['aat:freeformCarry:v1'], undefined);
  assert.equal(a.f.sendReturnedTrip('교토'), true); assert.match(a.loc.href, /^https:\/\/a\/survey\?gateEdit=t1&gateNonce=\d+&resumeTripId=t1$/); assert.equal(JSON.parse(a.m['aat:freeformCarry:v1']).text, '교토');
  assert.equal(mk({ text: 'x', savedAt: Date.now() - 31 * 60000, from: 'survey' }).el['#q'].value, '');
  const c = mk({ text: 'x', savedAt: Date.now(), from: 'web-home' }); assert.equal(c.el['#q'].value, ''); assert.ok(c.m['aat:freeformCarry:v1']);
  assert.equal(mk(null).f.sendReturnedTrip('x'), false);
});
