#!/usr/bin/env node
// 기상청 날씨누리의 두 화면(현재 날씨, 동네예보)을 읽어 게임이 쓰는 날씨 문서(JSON)를 만든다.
// 쓰는 법: node tools/wx_kma.js <현재 날씨.html> <동네예보.html>   (받아 오는 것은 tools/wx_kma.sh 가 한다)
// 나온 JSON 을 저장소의 players/_wx 문서에 넣거나(운영자), 시험 서버의 wx.json 으로 둔다.
// 문서 모양: {at, src, now:{w,t,dry,at,mm}, d:{"2026-12-08":{am,pm,pa,pp,lo,hi}}}
const fs = require('fs');
function parse(nowHtml, fctHtml, nowMs) {
  nowMs = nowMs || Date.now();
  const out = { at: nowMs, src: '기상청', d: {} };
  const num = s => { const m = /-?\d+(\.\d+)?/.exec(String(s || '')); return m ? +m[0] : null; };
  // 현재 날씨: 기준 시각, 기온, 1시간 강수량
  const tm = /(\d{1,2})\.(\d{1,2})\.\([^)]*\)\s*(\d{1,2}):(\d{2})/.exec(nowHtml || '');
  const t = /class="tmp">\s*(-?\d+(?:\.\d+)?)/.exec(nowHtml || '');
  const rn = /1시간강수량<\/span>\s*<span class="val">\s*([^<]*)</.exec(nowHtml || '');
  if (tm && t) {
    const kst = new Date(nowMs + 9 * 3600e3); let y = kst.getUTCFullYear();
    let at = Date.UTC(y, +tm[1] - 1, +tm[2], +tm[3] - 9, +tm[4]);
    if (at - nowMs > 2 * 864e5) at = Date.UTC(y - 1, +tm[1] - 1, +tm[2], +tm[3] - 9, +tm[4]);
    if (nowMs - at > 300 * 864e5) at = Date.UTC(y + 1, +tm[1] - 1, +tm[2], +tm[3] - 9, +tm[4]);
    const temp = +t[1], mm = rn ? num(rn[1]) : null, wet = mm != null && mm > 0;
    out.now = { w: wet ? (temp <= 1 ? '눈' : '비') : '', t: temp, dry: wet ? 0 : 1, at };
    if (mm != null) out.now.mm = mm; // 1시간 강수량(mm). 게임이 비와 눈의 세기를 여기서 정한다
  }
  // 동네예보: 날짜마다 오전, 오후 글귀와 강수확률, 최저, 최고
  const re = /data-date="(\d{4}-\d\d-\d\d)"/g; let m;
  const F = fctHtml || '';
  while ((m = re.exec(F))) {
    const seg = F.slice(m.index, m.index + 2200), half = k => { const a = new RegExp('daily-weather-' + k + '[\\s\\S]*?(?:title="[^"]*">([^<]*)<|<div>-</div>)').exec(seg); return a && a[1] ? a[1].trim() : ''; };
    const pop = k => { const a = new RegExp('daily-pop-' + k + '[\\s\\S]*?<span>([^<]*)<').exec(seg); return a ? num(a[1]) : null; };
    const lo = /최저 : <\/strong><span>([^<]*)</.exec(seg), hi = /최고 : <\/strong><span>([^<]*)</.exec(seg);
    const am = half('am'), pm = half('pm'); if (!am && !pm) continue;
    out.d[m[1]] = { am: am || '-', pm: pm || '-', pa: pop('am'), pp: pop('pm'), lo: lo ? num(lo[1]) : null, hi: hi ? num(hi[1]) : null };
    if (Object.keys(out.d).length >= 8) break;
  }
  return out;
}
module.exports = { parse };
if (require.main === module) {
  const [a, b] = process.argv.slice(2);
  if (!a || !b) { console.error('쓰는 법: node tools/wx_kma.js <현재 날씨.html> <동네예보.html>'); process.exit(2); }
  const o = parse(fs.readFileSync(a, 'utf8'), fs.readFileSync(b, 'utf8'));
  if (!o.now && !Object.keys(o.d).length) { console.error('날씨 값을 찾지 못했어요. 기상청 화면의 모양이 바뀌었는지 살펴 주세요.'); process.exit(1); }
  process.stdout.write(JSON.stringify(o) + '\n');
}
