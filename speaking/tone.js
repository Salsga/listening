// Оценка тонов по высоте голоса (основная частота). Работает только для коротких слов.
// analyseTones(Float32Array samples, sampleRate, expected[]) ; expected: 1-4 или 0 (нейтральный, не оценивается)
// -> {ok:false, why} | {ok:true, sure, syl:[{want, got, state:'ok'|'bad'|'unsure'|'skip', curve:[полутоны]}]}
function analyseTones(x, sr, want) {
  const F = 16000, k = sr / F, n = Math.floor(x.length / k), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.floor(i * k); j < Math.floor((i + 1) * k) || !c; j++) { s += x[j] || 0; c++; } y[i] = s / c; }
  const W = 640, H = 160, fr = [];
  let top = 0;
  for (let a = 0; a + W * 2 < n; a += H) { let e = 0; for (let i = a; i < a + W; i++) e += y[i] * y[i]; e = Math.sqrt(e / W); top = Math.max(top, e); fr.push({ a, e }); }
  if (top < 0.006) return { ok: false, why: 'Слишком тихо. Говори ближе к микрофону.' };
  for (const f of fr) {
    f.p = 0; if (f.e < top * 0.12) continue;
    const lo = Math.floor(F / 450), hi = Math.floor(F / 70), r = new Float32Array(hi + 2); let best = 0;
    for (let L = lo; L <= hi + 1; L++) { let s = 0, p = 0, q = 0; for (let i = 0; i < W; i += 2) { const u = y[f.a + i], v = y[f.a + i + L]; s += u * v; p += u * u; q += v * v; } r[L] = s / (Math.sqrt(p * q) + 1e-9); best = Math.max(best, r[L]); }
    if (best < 0.6) continue;
    for (let L = lo + 1; L <= hi; L++) if (r[L] > best * 0.9 && r[L] >= r[L - 1] && r[L] >= r[L + 1]) { const d = (r[L - 1] - r[L + 1]) / (2 * (r[L - 1] - 2 * r[L] + r[L + 1]) - 1e-9); f.p = 12 * Math.log2(F / (L + (Math.abs(d) < 1 ? d : 0))); break; }
  }
  // убрать скачки на октаву и одиночные выбросы
  const v = fr.filter(f => f.p).map(f => f.p).sort((a, b) => a - b), med = v[v.length >> 1];
  if (v.length < want.length * 6) return { ok: false, why: 'Голос слышен слишком коротко. Скажи слово чуть медленнее.' };
  for (const f of fr) if (f.p) { if (f.p - med > 9) f.p -= 12; else if (med - f.p > 10) f.p += 12; }
  const sm = fr.map((f, i) => { if (!f.p) return 0; const w = fr.slice(Math.max(0, i - 2), i + 3).map(g => g.p).filter(Boolean).sort((a, b) => a - b); return w[w.length >> 1]; });
  // звонкие куски
  let seg = [], s = -1;
  for (let i = 0; i <= sm.length; i++) { if (i < sm.length && sm[i]) { if (s < 0) s = i; } else if (s >= 0) { if (seg.length && s - seg[seg.length - 1][1] < 3) seg[seg.length - 1][1] = i; else seg.push([s, i]); s = -1; } }
  seg = seg.filter(q => q[1] - q[0] >= 5);
  let sure = true; const N = want.length;
  if (!seg.length) return { ok: false, why: 'Не удалось выделить голос. Попробуй в тишине.' };
  while (seg.length > N) { let b = 1e9, bi = 1; for (let i = 1; i < seg.length; i++) if (seg[i][0] - seg[i - 1][1] < b) { b = seg[i][0] - seg[i - 1][1]; bi = i; } seg.splice(bi - 1, 2, [seg[bi - 1][0], seg[bi][1]]); sure = false; }
  while (seg.length < N) { // делим самый длинный кусок по спаду громкости у середины
    let li = 0; seg.forEach((q, i) => { if (q[1] - q[0] > seg[li][1] - seg[li][0]) li = i; });
    const [a, b] = seg[li], L = b - a; if (L < 12) return { ok: false, why: 'Слоги слились. Скажи слово медленнее, по слогам.' };
    const parts = N - seg.length + 1, c0 = a + L / (seg.length === 1 ? parts : 2); let m = Math.round(c0), me = 1e9;
    for (let i = Math.max(a + 5, Math.round(c0 - L * 0.17)); i < Math.min(b - 5, c0 + L * 0.17); i++) if (fr[i].e < me) { me = fr[i].e; m = i; }
    const side = Math.min(Math.max(...fr.slice(a, m).map(f => f.e)), Math.max(...fr.slice(m, b).map(f => f.e)));
    if (me > side * 0.7) sure = false; seg.splice(li, 1, [a, m], [m, b]);
  }
  const avg = a => a.reduce((p, q) => p + q, 0) / a.length;
  const means = seg.map(([a, b]) => avg(sm.slice(a, b).filter(Boolean)));
  const syl = seg.map(([a, b], i) => {
    let c = sm.slice(a, b).filter(p => p && Math.abs(p - means[i]) < 7); const cut = Math.floor(c.length * 0.1); c = c.slice(cut, c.length - cut);
    const t = want[i], q = Math.max(1, Math.round(c.length * 0.2)), st = avg(c.slice(0, q)), en = avg(c.slice(-q)), mn = Math.min(...c), mi = c.indexOf(mn) / c.length, sl = en - st, dip = Math.min(st, en) - mn, last = i === N - 1;
    const curve = Array.from({ length: 16 }, (_, j) => +(c[Math.min(c.length - 1, Math.round(j * (c.length - 1) / 15))] - med).toFixed(2));
    // «bad» ставим только при явном противоречии, всё спорное остаётся «unsure»
    const got = dip >= 1.3 && mi > 0.2 && mi < 0.85 ? 3 : sl >= 1.8 ? 2 : sl <= -2.6 ? 4 : Math.abs(sl) < 1.5 ? 1 : 0;
    const lowest = N > 1 && means[i] <= Math.min(...means) + 0.5;
    let state;
    if (!t) state = 'skip';
    else if (c.length < 7) state = 'unsure';
    else if (t === 1) state = Math.abs(sl) < 1.8 && dip < 1.3 ? 'ok' : Math.abs(sl) > 3 || dip > 2 ? 'bad' : 'unsure';
    else if (t === 2) state = sl >= 1.4 && (dip < 1.3 || sl > 2.5) ? 'ok' : sl < 0.5 ? 'bad' : 'unsure';
    else if (t === 3) state = got === 3 || (lowest && !last && sl < 0.8 && sl > -7) ? 'ok' : sl >= 2.8 && dip < 0.6 ? 'bad' : 'unsure';
    else state = sl <= -2.6 || (!last && sl <= -1.5) ? 'ok' : sl > -0.5 ? 'bad' : 'unsure';
    if (state === 'bad' && !sure) state = 'unsure';
    return { want: t, got, state, curve };
  });
  return { ok: true, sure, syl };
}
if (typeof module !== 'undefined') module.exports = analyseTones;
