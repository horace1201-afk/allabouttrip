// tests/golf-theme-only.test.mjs — 12/31 영아 10:35 「골프는 테마를 선택해야지만 추천」: 대문 목록·지구본·추천에는 골프 태그 코스가 없고, 골프를 직접 찾을 때만 나온다
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cut = (start, end) => { const a = html.indexOf(start), b = html.indexOf(end, a + start.length); assert.ok(a >= 0 && b > a, start); return html.slice(a, b); };
const ctx = vm.createContext({ currentUser: null, ringOf: () => 'm', CITY_DICT: [], coursePlace: {}, worldPlace: () => null, titleOf: c => c.market_title, firstCity: c => c.region, SEASONS: [], WHO: [],
  courses: [{ id: 'a', market_title: '다낭 4박', region: '다낭', tags: ['휴양'] }, { id: 'g', market_title: '다낭 골프 4박', region: '다낭', tags: ['골프'] }, { id: 'n', market_title: '방콕 3박', region: '방콕', tags: null }] });
vm.runInContext(cut('const marketCourses =', '\n') + '\n' + cut('function interpret(q){', '\n}') + '\n}\nthis.out = { marketCourses, interpret };', ctx);
const ids = list => Array.from(list, c => c.id);

test('목록 = 골프 태그 코스 없음', () => assert.deepEqual(ids(ctx.out.marketCourses()), ['a', 'n']));
test('도시 검색 = 골프 없음 · 골프 검색 = 골프 나옴', () => {
  assert.deepEqual(ids(ctx.out.interpret('다낭').matches), ['a']);
  assert.deepEqual(ids(ctx.out.interpret('골프').matches), ['g']);
});
test('대문은 코스 목록을 marketCourses 로만 꺼낸다', () => assert.ok(!/[^.\w]courses\.(slice|sort|filter)\(/.test(html.replace(/const marketCourses = [^\n]+/, ''))));
