// scripts/build-one-site.mjs — 🆕 1/2 영아 「한 주소로 합치기」: 앱 웹 빌드(allabouttrip-plan 저장소) 위에 대문을 덮어 한 사이트로 만든다
//   node scripts/build-one-site.mjs <대문 폴더> <앱 빌드 폴더> <나갈 폴더>   (.github/workflows/one-site.yml)
//   · `/` · 약관 · 안내 · 관리 화면 = 대문 파일 그대로 · `/survey` `/market` `/mytrips` … = 앱
//   · 이름이 겹치는 곳(미리 정한 것만 · 새로 겹치면 멈춤):
//     /shared/<도시> = 앱 화면 + 대문의 카톡 카드 글·그림(한 번 더 넘어가지 않음)
//     /diary = 앱 여행 일기(?tripId=) · 보낸 일기 링크(?k=)면 /diary-view 로 + 대문의 카드
//     /u/<이름> = 대문 미니홈피(종전) · ?view=map 이면 앱 여행 지도 · 404.html = 앱(새로고침해도 앱 화면)
//   · 대문 글 안의 plan 주소는 이 주소로 바꿔 올린다(원본은 그대로 · support-admin.html 은 손대지 않음)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const PLAN = 'https://plan.allabouttrip.app', SITE = 'https://allabouttrip.app';
const SKIP = new Set(['CLAUDE.md', 'README.md', '_config.yml', 'scripts', 'tests', 'node_modules', 'package.json', 'package-lock.json']);
const KEEP_AS_IS = new Set(['support-admin.html', 'admin.html']);

const list = (root, rel = '') => fs.readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap(e => {
  if (!rel && (SKIP.has(e.name) || (e.name.startsWith('.') && e.name !== '.well-known'))) return [];   // 점 폴더 = 앱 바로 열기 파일만
  const r = rel ? `${rel}/${e.name}` : e.name;
  return e.isDirectory() ? list(root, r) : [r];
});

/** 머리에서 카드 글(제목 · og · twitter · 설명)만 골라냄 */
const CARD = /<title>[\s\S]*?<\/title>|<meta (?:property="og:[^>]*|name="(?:twitter:|description")[^>]*)>/g;
/** 앱 html 에 대문의 카드 글을 옮겨 심음 */
export function graftCard(appHtml, gateHtml) {
  const card = (gateHtml.split('</head>')[0].match(CARD) || []).join('');
  if (!/og:title/.test(card)) throw new Error('카드 글이 없는 대문 파일');
  const i = appHtml.indexOf('</head>');
  if (i < 0) throw new Error('앱 html 에 </head> 없음');
  return appHtml.slice(0, i).replace(CARD, '') + card + appHtml.slice(i);
}
const inHead = (html, js) => { if (!html.includes('<head>')) throw new Error('<head> 없음'); return html.replace('<head>', () => `<head><script>${js}</script>`); };
export const DIARY_JS = '(function(){if(new URLSearchParams(location.search).get("k"))location.replace("/diary-view"+location.search+location.hash);})();';
export const USER_JS = '(function(){var m=location.pathname.match(/^\\/u\\/([^\\/?#]+)/);if(!m)return;var q=new URLSearchParams(location.search);if(q.get("view")==="map")return;q.set("h",decodeURIComponent(m[1]).replace(/^@/,""));location.replace("/u.html?"+q.toString()+location.hash);})();';
/** 대문 글 안의 plan 주소 → 이 주소 · 여행 지도 링크는 지도 표시를 달아 */
export const toOneSite = (rel, text) => {
  let t = text.split(PLAN).join(SITE);
  if (rel === 'map.html') {
    const a = "encodeURIComponent(new URLSearchParams(q).get('h') || '')";
    if (!t.includes(a + ';')) throw new Error('map.html 꼴이 바뀜');
    t = t.replace(a + ';', () => a + " + '?view=map';");
  }
  return t;
};

export function build(gate, app, out) {
  const rd = (root, f) => fs.readFileSync(path.join(root, f), 'utf8');
  for (const f of ['index.html', '404.html', 'start.html', 'survey.html', 'diary.html', 'diary-view.html', 'version.json']) {
    if (!fs.existsSync(path.join(app, f))) throw new Error(`앱 빌드에 ${f} 가 없어요 — 합치기 전의 앱 빌드예요`);
  }
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(app, out, { recursive: true, filter: s => path.basename(s) !== '.git' });
  const put = (rel, body) => { const p = path.join(out, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
  const appFiles = new Set(list(app)), clash = [];
  let n = 0;
  for (const rel of list(gate)) {
    n++;
    if (rel === '404.html') continue;                                                    // 앱 404(아래) — 앱 화면의 새로고침
    if (/^shared\/[^/]+\.html$/.test(rel)) { if (!appFiles.has(rel)) { put(rel, graftCard(rd(app, 'shared.html'), rd(gate, rel))); continue; } put(rel, graftCard(rd(app, rel), rd(gate, rel))); continue; }
    if (rel === 'diary.html') { const h = inHead(graftCard(rd(app, rel), rd(gate, rel)), DIARY_JS); put(rel, h); put('diary/index.html', h); continue; }
    if (appFiles.has(rel) && !['index.html', 'CNAME'].includes(rel)) { clash.push(rel); continue; }
    if (/\.(html|js|webmanifest|xml|txt)$/.test(rel) && !KEEP_AS_IS.has(rel)) put(rel, toOneSite(rel, rd(gate, rel)));
    else { const p = path.join(out, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.copyFileSync(path.join(gate, rel), p); }
  }
  // 대문 페이지 이름과 같은 앱 화면(예: /course)이 새로 생겨도 멈춤 — 둘 중 무엇을 보일지 사람이 정해야 함
  for (const rel of list(gate)) if (/^[^/]+\.html$/.test(rel) && !['index.html', '404.html', 'diary.html'].includes(rel) && appFiles.has(rel.replace(/\.html$/, '/index.html'))) clash.push(rel);
  if (clash.length) throw new Error(`대문과 앱에 같은 이름이 새로 생겼어요: ${[...new Set(clash)].join(' ')} — build-one-site.mjs 에 어느 쪽을 쓸지 적어 주세요`);
  put('404.html', inHead(rd(app, '404.html'), USER_JS));
  put('.nojekyll', '');
  if (fs.readFileSync(path.join(out, 'CNAME'), 'utf8').trim() !== 'allabouttrip.app') throw new Error('CNAME 이 allabouttrip.app 이 아님');
  if (!rd(out, 'index.html').includes(`const WEB_APP_URL = "${SITE}"`)) throw new Error('대문의 앱 주소가 안 바뀜');
  return { gateFiles: n, sha: JSON.parse(rd(app, 'version.json')).sha };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [gate, app, out] = process.argv.slice(2);
  if (!gate || !app || !out) { console.error('사용: node scripts/build-one-site.mjs <대문> <앱 빌드> <나갈 폴더>'); process.exit(2); }
  const r = build(gate, app, out);
  console.log(`[one-site] 대문 파일 ${r.gateFiles}개 + 앱 ${String(r.sha).slice(0, 7)}`);
}
