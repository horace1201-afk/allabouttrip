// tests/course-family.test.mjs — 12/23 코드창 68·69(영아 19:11·19:58 「추천코스가 너무 비슷해 · 지역별로 추천」)
//   같은 지역 박 수 판 = 한 줄/한 장 · 숫자 = 여행지 수 · 대문 줄 = 권역마다 한 장씩 먼저 · 같은 나라 연달아 ✗ (앱 lib/marketplace/courseFamily.ts 와 같은 규칙)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function slice(start, end) { const a = html.indexOf(start), b = html.indexOf(end, a + start.length); assert.ok(a >= 0 && b > a, `source boundaries: ${start}`); return html.slice(a, b); }
const C = (id, region, nights, extra = {}) => ({ id, region, nights, is_sample: true, ...extra });
function setup(courses, place) {
  const ctx = vm.createContext({ coursePlace: place, A2_KO: { AE: '아랍에미리트', TH: '태국', JP: '일본', FR: '프랑스' }, REGION_OF_GROUP: { '중동·아프리카': 'mea', '동남아': 'sea', '일본': 'ea', '유럽': 'eu' },
    S: { tab: 'modni', load: 'ok' }, marketCourses: () => courses, titleOf: c => c.market_title || c.id, globeTab: () => 'modni' });
  vm.runInContext([slice('const FAM_COUNTRY_HEADS =', '/** 🆕 12/23 코드창 69 ③'), slice('function familyNameOf(c){', 'function pickReady('),
    slice('function pickReady(', '/** 동선 선 그림'), slice('function tabItems(){', 'function regionCounts(')].join('\n') + '\nthis.out = { familyNameOf, familiesOf, pickByRegionRounds, pickReady, tabItems, courseFamilyKey, readyRegionOf };', ctx);
  return ctx.out;
}
const P = (a2, g) => ({ a2, g, city: 'x', at: [0, 0] });

test('family: 두바이·아부다비 4·5·6박 = 한 가족 · 이름은 첫날 도시부터', () => {
  const cs = [C('d5', '아부다비·두바이', 5, { first_city: '두바이' }), C('d4', '아부다비·두바이', 4), C('d6', '아부다비·두바이', 6), C('bk', '방콕', 3)];
  const F = setup(cs, {});
  const fams = F.familiesOf(cs);
  assert.equal(fams.length, 2);
  assert.deepEqual(Array.from(fams[0].members, m => m.nights), [4, 5, 6]);
  assert.equal(F.familyNameOf(cs[0]), '두바이·아부다비');
  assert.equal(F.courseFamilyKey(C('a', '한국·서울', 3)), F.courseFamilyKey(C('b', '서울', 4)));
});

test('지구본 옆 목록: 가족 = 한 줄(큰 글 = 지역 이름 · 박 수 모음) · 숫자 = 여행지 수', () => {
  const cs = [C('d4', '아부다비·두바이', 4, { first_city: '두바이', download_count: 1 }), C('d5', '아부다비·두바이', 5, { first_city: '두바이', download_count: 9 }), C('d6', '아부다비·두바이', 6, { first_city: '두바이' }), C('bk', '방콕', 3)];
  const F = setup(cs, { d4: P('AE', '중동·아프리카'), d5: P('AE', '중동·아프리카'), d6: P('AE', '중동·아프리카'), bk: P('TH', '동남아') });
  const items = Array.from(F.tabItems());
  assert.equal(items.length, 2);
  const dubai = items.find(it => it.region === 'mea');
  assert.equal(dubai.id, 'd5');                                  // 얼굴 = 담기 많은 판
  assert.equal(dubai.label, '두바이·아부다비');
  assert.deepEqual(Array.from(dubai.fam.nights), [4, 5, 6]);
  assert.equal(items.find(it => it.region === 'sea').fam, null);  // 판 하나 = 종전 줄
});

test('대문 줄: 권역마다 한 장씩 먼저 → 남으면 둘째 장 · 같은 나라 연달아 ✗', () => {
  const place = { s1: P('TH', '동남아'), s2: P('TH', '동남아'), s3: P('TH', '동남아'), j1: P('JP', '일본'), e1: P('FR', '유럽'), m1: P('AE', '중동·아프리카') };
  const cs = ['s1', 's2', 's3', 'j1', 'e1', 'm1'].map((id, i) => C(id, '도시' + i, 3));
  const F = setup(cs, place);
  const got = Array.from(F.pickReady(cs.map(c => ({ c })), 5)).map(x => x.c.id);
  assert.deepEqual(got.slice(0, 4).sort(), ['e1', 'j1', 'm1', 's1']);   // 넷 권역 한 장씩 먼저
  assert.equal(got.length, 5);
  assert.ok(got.filter(id => id.startsWith('s')).length === 2);
  for (let i = 1; i < got.length; i++) assert.notEqual(place[got[i]].a2, place[got[i - 1]].a2);
});

test('지구본 칸 줄 오른쪽 = 가족이면 「4·5·6박」', () => {
  const row = slice('function discoveryRowHtml(it, L){', 'function renderGlobeState(');
  assert.ok(row.includes('c && it.fam ? it.fam.nights.join("·")'));
});
