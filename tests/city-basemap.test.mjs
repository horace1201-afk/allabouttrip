// tests/city-basemap.test.mjs — 🆕 12/23 코드창(일감함 58 · 영아 12/23 10:18): 대문 「지금 준비하기 좋은 여행」 한 도시 카드 = 도시 안 바탕(OSM 물·공원)
//   지킴: 앱 lib/home/cityBasemap 과 같은 규칙 — 곳 점 둘 이상인 한 도시 카드만 · 카드 칸을 덮을 때만 · 큰길 없음 · 표기 · 표가 없으면 조용히(다시 안 부름)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('바탕 읽기: 곳 점 둘 이상인 한 도시 카드만 · 표 city_basemap · 실패 = 끄고 다시 안 부름', () => {
  assert.match(html, /sb\.from\("city_basemap"\)\.select\("city, bbox, land, water, rivers, green"\)\.in\("city", want\)/);
  assert.match(html, /ids\.filter\(id => \(coursePlaces\[id\] \|\| \[\]\)\.length >= 2\)/);
  assert.match(html, /if \(r3\.error\) basemapOff = true;/);
  assert.match(html, /const soloCityOf = \(c\) => \{ const l = routeCities\(c\); return l\.length === 1 \? l\[0\] : ""; \};/);
});
test('그리기: 카드 칸을 덮을 때만 · 아니면 지금 그림(나라 땅 모양) · 내륙 = 바탕 전체 땅 · 표기 글자', () => {
  const fn = html.slice(html.indexOf('function basemapLayer('), html.indexOf('let coursePlaces = {};'));
  assert.match(fn, /return "";   \/\/ 칸을 못 덮음 = 지금 그림/);
  assert.match(fn, /landD === null \? "#f1f4e6" : "#dbe9e6"/);
  assert.match(fn, /© OpenStreetMap/);
  assert.doesNotMatch(fn, /roads|highway|motorway/, '큰길 없음');
  assert.match(html, /bm = inCity \? cityBasemap\[soloCityOf\(c\)\] : null, base = bm \? basemapLayer\(bm, proj, W, H\) : "";/);
  assert.match(html, /land = base \|\| `<rect width/);
});
