// 1/2 영아: 남에게 보내는 주소 = allabouttrip.app — 공유 쪽 292개(shared/<도시> · diary · course · place · map)는 앱 저장소 scripts/make-home-share-pages.mjs 가 만든다
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
function targetOf(f, search) {
  const html = rd(f); let to = null;
  vm.runInNewContext(html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>')), { window: {}, document: { getElementById: () => ({}) }, location: { search, replace: u => { to = u; } }, URLSearchParams, encodeURIComponent });
  return to;
}
test('모든 도시 쪽: 카드 그림과 제목이 있고 코드를 들고 넘어감', () => {
  const files = fs.readdirSync(new URL('../shared/', import.meta.url));
  assert.ok(files.length >= 288 && files.includes('trip.html'));
  for (const f of files) { assert.match(rd('shared/' + f), /og:title" content="여행 일정이 도착했어요"/); assert.match(rd('shared/' + f), /og:image" content="https:/); assert.equal(targetOf('shared/' + f, '?code=AB12CD'), 'https://plan.allabouttrip.app/shared?code=AB12CD'); }
});
test('일기 · 코스 · 장소 · 지도', () => {
  assert.equal(targetOf('diary.html', '?k=a'), 'https://plan.allabouttrip.app/diary-view?k=a');
  assert.equal(targetOf('course.html', '?marketId=a&from=share'), 'https://plan.allabouttrip.app/course-detail?marketId=a&from=share');
  assert.equal(targetOf('place.html', '?seed=a'), 'https://plan.allabouttrip.app/plan/place?seed=a');
  assert.equal(targetOf('map.html', '?h=a'), 'https://plan.allabouttrip.app/u/a');
});
test('앱 바로 열기 파일: 앱 이름과 길이 맞고 Pages 가 빼지 않음', () => {
  const a = JSON.parse(rd('.well-known/assetlinks.json')), i = JSON.parse(rd('.well-known/apple-app-site-association'));
  assert.equal(a[0].target.package_name, 'app.allabouttrip'); assert.match(a[0].target.sha256_cert_fingerprints[0], /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  assert.equal(i.applinks.details[0].appIDs[0], 'TW5BBN8437.app.allabouttrip');
  assert.match(rd('_config.yml'), /include: \["\.well-known"\]/);
});
