// 🆕 12/16 코드창2 #23(영아 23:03 「추천대로」): 관리 화면 「플레이 설치」 카드 — admin_dashboard_stats().play 한 줄 → KPI 한 칸
//   값 없음(표 비었음·RPC 옛 판) = 칸 없음 · 빈 숫자 = 「-」(0 지어내기 ✗) · 날짜 꼴이 아니면 칸 없음(글을 그대로 넣지 않음)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const fn = html.match(/^function playKpi\(p\)\{[\s\S]*?^\}$/m);
assert.ok(fn, 'playKpi 함수');
const raw = vm.runInNewContext(`${fn[0]}\n;playKpi`, { nf: new Intl.NumberFormat('ko-KR'), isFinite, Number });
const playKpi = p => JSON.parse(JSON.stringify(raw(p)));   // vm 객체 = 다른 realm → 평범한 객체로

test('마지막 날짜 한 줄 → 「플레이 설치 N명 · 활성 기기 M · 12/14 기준」', () => {
  assert.deepEqual(playKpi({ date: '2026-12-14', total_user_installs: 1046, active_device_installs: 35 }),
    { lb: '플레이 설치', v: '1,046', sub: '명', v2: '활성 기기 35 · 12/14 기준' });
});

test('값 없음 = 칸 없음 · 빈 숫자 = 「-」 · 날짜 꼴 아님 = 칸 없음', () => {
  assert.equal(playKpi(null), null); assert.equal(playKpi(undefined), null); assert.equal(playKpi({}), null);
  assert.equal(playKpi({ date: '<img src=x>', total_user_installs: 1 }), null, '날짜 칸에 글 = 칸 없음(innerHTML 로 들어가므로)');
  assert.deepEqual(playKpi({ date: '2027-01-02', total_user_installs: null, active_device_installs: undefined }),
    { lb: '플레이 설치', v: '-', sub: '', v2: '활성 기기 - · 1/2 기준' });
});

test('렌더: 기존 KPI 뒤에 붙음 · 값 없으면 안 붙음', () => {
  assert.match(html, /const pk = playKpi\(s\.play\);[^\n]*\n\s*if \(pk\) kpis\.push\(pk\);\n\s*\$\("kpiRow"\)\.innerHTML = kpis\.map/);
});
