// 12/16 영아 07:48(안 가): 대문 「시작하기」(#go-btn) = 빈 칸(공백만 포함) 꺼짐 · 적으면 켜짐 · Enter 멈춤 · 음성 입력 중 = 켜 둠
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const voice = fs.readFileSync(new URL('../assets/home/voice-input.js', import.meta.url), 'utf8');
const line = (re) => { const m = html.match(re); assert.ok(m, String(re)); return m[0]; };

function page(value = '', voicePressed = 'false') {
  const el = {
    q: { value, focused: 0, focus() { this.focused++; } },
    'go-btn': { disabled: true },
    'q-voice': { getAttribute: (k) => (k === 'aria-pressed' ? voicePressed : null) },
  };
  const ctx = { toasts: [], href: null };
  const src = [
    line(/^function goBtnOff\(\)\{.*\}$/m), line(/^function syncGoBtn\(\)\{.*\}$/m),
    line(/^const GATE_Q_SEARCH_MAX = \d+;$/m), line(/^function goGate\(\)\{.*\}$/m),
  ].join('\n') + '\n;({ goBtnOff, syncGoBtn, goGate })';
  const env = {
    $: (s) => el[s.replace(/^#/, '')], toast: (m) => ctx.toasts.push(m), WEB_APP_URL: 'https://plan.example',
    document: { documentElement: { lang: 'ko' } }, location: { set href(v) { ctx.href = v; } },
  };
  const fns = vm.runInNewContext(src, env);
  return { el, ctx, ...fns };
}

test('처음 = 꺼짐(HTML disabled) · :disabled 흐림 · hover 는 켜졌을 때만', () => {
  assert.match(html, /<button type="submit" class="go4" id="go-btn" disabled>/);
  assert.match(html, /#home4 \.go4:disabled\{opacity:\.5;cursor:not-allowed\}/);
  assert.match(html, /#home4 \.go4:hover:not\(:disabled\)\{/);
});

test('빈 칸·공백 = 꺼짐 · 글 = 켜짐 · 음성 입력 중 = 켜짐', () => {
  for (const [v, mic, off] of [['', 'false', true], ['   \n', 'false', true], ['교토 2박', 'false', false], ['', 'true', false]]) {
    const p = page(v, mic);
    p.syncGoBtn();
    assert.equal(p.el['go-btn'].disabled, off, `${JSON.stringify(v)} mic=${mic}`);
  }
});

test('input·지우기·bfcache 복원 때 다시 맞춤 · Enter = 빈 칸이면 멈춤', () => {
  assert.match(html, /\$\("#q"\)\.addEventListener\("input", \(\) => \{ \$\("#q-clear"\)\.hidden = !\$\("#q"\)\.value; syncGoBtn\(\); \}\);/);
  assert.match(html, /renderSearch\(\); syncGoBtn\(\); \$\("#q"\)\.focus\(\); return; \}/, '#q-clear');
  assert.match(html, /window\.addEventListener\("pageshow", syncGoBtn\);/);
  assert.match(html, /e\.preventDefault\(\); if \(!goBtnOff\(\)\) goGate\(\);/, 'Enter');
});

test('goGate: 빈 칸 = 이동 ✗ + 안내(안전망) · 글 = 서베이로', () => {
  const empty = page('  ');
  empty.goGate();
  assert.equal(empty.ctx.href, null);
  assert.equal(empty.ctx.toasts.length, 1);
  assert.equal(empty.el.q.focused, 1);
  const full = page('제주 3박');
  full.goGate();
  assert.equal(full.ctx.href, 'https://plan.example/survey?q=' + encodeURIComponent('제주 3박') + '&from=gate');
});

test('voice-input.js render = 같은 규칙(말하기 중 켜 둠 · 끝나고 빈 칸이면 꺼짐)', () => {
  assert.match(voice, /submit\.disabled = !active && !input\.value\.trim\(\);/);
  assert.doesNotMatch(voice, /submit\.disabled = false;/);
});
