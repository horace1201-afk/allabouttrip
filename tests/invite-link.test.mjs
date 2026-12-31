// 🆕 12/26 영아 09:39: 카톡 초대 링크 한 주소 /invite — 안드로이드 = 구글 플레이 · 아이폰·아이패드 = 앱스토어 · 그 밖(PC) = 대문
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../invite.html', import.meta.url), 'utf8');
const script = html.slice(html.indexOf('<script>') + '<script>'.length, html.indexOf('</script>'));
const PLAY = 'https://play.google.com/store/apps/details?id=app.allabouttrip';
const APPSTORE = 'https://apps.apple.com/kr/app/id6769257324';
const HOME = 'https://allabouttrip.app/';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const ANDROID_KAKAO = ANDROID + ' KAKAOTALK 11.2.0';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1';
const IPHONE_KAKAO = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 11.2.0';
const IPAD_AS_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15';
const PC = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

function load() {
  const ctx = vm.createContext({ window: { __INVITE_TEST__: true, location: {} } });
  vm.runInContext(script + '\n;globalThis.__api = { inviteTarget, openTarget, externalUrl, goInvite, isIosUa, PLAY_URL, APPSTORE_URL, HOME_URL };', ctx);
  return ctx.__api;
}

test('갈 곳 = 안드로이드 → 구글 플레이 · 아이폰 → 앱스토어 · 그 밖 → 대문', () => {
  const a = load();
  assert.equal(a.PLAY_URL, PLAY);
  assert.equal(a.APPSTORE_URL, APPSTORE);
  assert.equal(a.HOME_URL, HOME);
  assert.equal(a.inviteTarget(ANDROID, 5), PLAY);
  assert.equal(a.inviteTarget(ANDROID_KAKAO, 5), PLAY);
  assert.equal(a.inviteTarget(IPHONE, 5), APPSTORE);
  assert.equal(a.inviteTarget(IPHONE_KAKAO, 5), APPSTORE);
  assert.equal(a.inviteTarget(PC, 0), HOME);
  assert.equal(a.inviteTarget('', 0), HOME);
  assert.equal(a.inviteTarget(undefined, undefined), HOME);
});

test('아이패드(맥처럼 보이는 UA) = 터치가 있으면 앱스토어 · 진짜 맥 = 대문', () => {
  const a = load();
  assert.equal(a.inviteTarget(IPAD_AS_MAC, 5), APPSTORE);
  assert.equal(a.inviteTarget(IPAD_AS_MAC, 0), HOME);
  assert.equal(a.inviteTarget(IPAD_AS_MAC, undefined), HOME);
});

test('goInvite = 고른 곳으로 한 번만 보낸다', () => {
  const a = load();
  const went = [];
  assert.equal(a.goInvite({ ua: IPHONE, touchPoints: 5, go: u => went.push(u) }), APPSTORE);
  assert.equal(a.goInvite({ ua: ANDROID, touchPoints: 5, go: u => went.push(u) }), PLAY);
  assert.equal(a.goInvite({ ua: PC, touchPoints: 0, go: u => went.push(u) }), HOME);
  assert.deepEqual(went, [APPSTORE, PLAY, HOME]);
});

test('카톡 미리보기 재료 = 제목 한 줄·가로 카드 · 검색 제외 · 서버 읽기·쓰기 ✗ · 스크립트 꺼짐 = 직접 고르기', () => {
  assert.ok(html.includes('<meta property="og:image" content="https://allabouttrip.app/assets/invite-card-v3.png">'));
  assert.ok(html.includes('<meta property="og:title" content="초대장이 도착했어요">'));
  assert.ok(!html.includes('<meta property="og:description"'));   // 12/31 영아: 그림과 겹치는 글 ✗
  assert.ok(html.includes('<meta property="og:url" content="https://allabouttrip.app/invite">'));
  assert.ok(html.includes('<meta name="robots" content="noindex,follow" />'));
  assert.ok(!/fetch\s*\(/.test(script));
  assert.ok(!/http-equiv="refresh"/i.test(html));
  const ns = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
  assert.ok(ns.includes(PLAY) && ns.includes(APPSTORE) && ns.includes(HOME));
  assert.ok(fs.existsSync(new URL('../assets/invite-card-v3.png', import.meta.url)));
});

test('카톡 안 = 스토어 앱을 바로 여는 주소 · 카톡 밖 = 종전 그대로 (12/31)', () => {
  const a = load();
  assert.equal(a.openTarget(ANDROID_KAKAO, 5), 'market://details?id=app.allabouttrip');
  assert.equal(a.openTarget(IPHONE_KAKAO, 5), 'itms-apps://apps.apple.com/kr/app/id6769257324');
  assert.equal(a.openTarget(ANDROID, 5), PLAY);
  assert.equal(a.openTarget(IPHONE, 5), APPSTORE);
  assert.equal(a.openTarget(PC + ' KAKAOTALK', 0), HOME);
  assert.equal(a.externalUrl(PLAY), 'kakaotalk://web/openExternal?url=' + encodeURIComponent(PLAY));
});
