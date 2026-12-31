// 큰 초대장 보내기(/send) — 카카오톡 공유 재료와 실패 안내
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../send.html', import.meta.url), 'utf8');
const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const load = () => new Function('document', 'console', script + '\nreturn { inviteMessage, sendInvite, KAKAO_JS_KEY, FAIL };')(undefined, { error() {} });

test('보내는 카드 = 큰 그림 + 「앱 받기」·「친구에게 보내기」 · 겹치는 글 ✗ · 그림 파일 크기 일치', () => {
  const m = load().inviteMessage();
  assert.equal(m.objectType, 'feed');
  assert.equal(m.content.title, undefined);
  assert.equal(m.content.description, undefined);
  assert.equal(m.content.link.mobileWebUrl, 'https://allabouttrip.app/invite');
  assert.deepEqual(m.buttons.map(b => [b.title, b.link.webUrl]), [['앱 받기', 'https://allabouttrip.app/invite'], ['친구에게 보내기', 'https://allabouttrip.app/send']]);
  const png = fs.readFileSync(new URL('../' + new URL(m.content.imageUrl).pathname.slice(1), import.meta.url));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [m.content.imageWidth, m.content.imageHeight]);
});

test('처음 한 번만 시작 · 보내기 부름 · 오류면 안내 글', () => {
  const a = load(), shown = [], sent = []; let on = false, inits = 0;
  const k = { isInitialized: () => on, init: key => { assert.equal(key, a.KAKAO_JS_KEY); on = true; inits++; }, Share: { sendDefault: m => sent.push(m) } };
  assert.equal(a.sendInvite(k, t => shown.push(t)), true);
  assert.equal(a.sendInvite(k, t => shown.push(t)), true);
  assert.equal(inits, 1); assert.equal(sent.length, 2);
  k.Share.sendDefault = () => { throw new Error('x'); };
  assert.equal(a.sendInvite(k, t => shown.push(t)), false);
  assert.equal(shown.at(-1), a.FAIL);
});

test('검색 제외 · 카카오 SDK 는 공식 주소', () => {
  assert.ok(html.includes('content="noindex,follow"'));
  assert.ok(html.includes('src="https://t1.kakaocdn.net/kakao_js_sdk/'));
});
