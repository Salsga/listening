// Оценка тонов по высоте голоса (основная частота). Работает только для коротких слов.
// analyseTones(samples, sampleRate, expected[], ref?) ; expected: 1-4 или 0 (нейтральный, не оценивается)
// ref: {x, sr, cut:[начала слогов в секундах]} запись диктора, по ней находим границы слогов в голосе ученика
// -> {ok:false, why} | {ok:true, sure, syl:[{want, got, state:'ok'|'bad'|'unsure'|'skip', p, curve:[полутоны]}]}
const to16 = (x, sr) => { const k = sr / 16000, n = Math.floor(x.length / k), y = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.floor(i * k); j < Math.floor((i + 1) * k) || !c; j++) { s += x[j] || 0; c++; } y[i] = s / c; } return y; };
// Спектральные приметы кадра: 14 полос, шаг 10 мс
function bands(y) {
  const N = 512, H = 160, o = [], w = Array.from({ length: 400 }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / 399)), mel = f => 1127 * Math.log(1 + f / 700), edge = Array.from({ length: 16 }, (_, i) => Math.round((Math.exp((mel(120) + (mel(7000) - mel(120)) * i / 15) / 1127) - 1) * 700 * N / 16000));
  const co = [], si = []; for (let i = 0; i < N / 2; i++) { co[i] = Math.cos(2 * Math.PI * i / N); si[i] = -Math.sin(2 * Math.PI * i / N); }
  for (let a = 0; a + 400 <= y.length; a += H) {
    const re = new Float32Array(N), im = new Float32Array(N); for (let i = 0; i < 400; i++) re[i] = (y[a + i] - 0.95 * (y[a + i - 1] || 0)) * w[i];
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (let L = 2; L <= N; L <<= 1) for (let i = 0; i < N; i += L) for (let k = 0; k < L / 2; k++) { const c = co[k * N / L], s = si[k * N / L], p = i + k, q = p + L / 2, r = re[q] * c - im[q] * s, m = re[q] * s + im[q] * c; re[q] = re[p] - r; im[q] = im[p] - m; re[p] += r; im[p] += m; }
    const v = []; for (let b = 0; b < 14; b++) { let e = 1e-7; for (let k = edge[b]; k < edge[b + 2]; k++) e += re[k] * re[k] + im[k] * im[k]; v.push(Math.log(e / (edge[b + 2] - edge[b]))); } o.push(v);
  }
  return o;
}
// Речь без тишины по краям и выравнивание двух записей одного слова -> границы слогов во второй
function speech(B) { const e = B.map(v => v.reduce((a, b) => a + b, 0) / 14), s = [...e].sort((a, b) => a - b), hi = s[Math.floor(s.length * 0.97)], lo = s[Math.floor(s.length * 0.05)], th = lo + (hi - lo) * 0.35; let a = 0, b = e.length - 1; const on = i => e[i] > th && (e[i + 1] > th || e[i - 1] > th); while (a < b && !on(a)) a++; while (b > a && !on(b)) b--; return [Math.max(0, a - 4), Math.min(e.length, b + 5)]; }
function alignCuts(ref, cut, usr) {
  const A = bands(ref), U = bands(usr), [a0, a1] = speech(A), [u0, u1] = speech(U), nz = (M, a, b) => { const q = M.slice(a, b), m = q[0].map((_, k) => q.reduce((s, v) => s + v[k], 0) / q.length), d = q[0].map((_, k) => Math.sqrt(q.reduce((s, v) => s + (v[k] - m[k]) ** 2, 0) / q.length) + 0.3); return q.map(v => v.map((x, k) => (x - m[k]) / d[k])); };
  const X = nz(A, a0, a1), Y = nz(U, u0, u1), n = X.length, m = Y.length, D = Array.from({ length: n }, () => new Float32Array(m).fill(1e9)), P = Array.from({ length: n }, () => new Uint8Array(m));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { let d = 0; for (let k = 0; k < 14; k++) d += Math.abs(X[i][k] - Y[j][k]); if (!i && !j) { D[0][0] = d; continue; } const p = i && j ? D[i - 1][j - 1] : 1e9, q = i ? D[i - 1][j] + d * 0.35 : 1e9, r = j ? D[i][j - 1] + d * 0.35 : 1e9, z = Math.min(p, q, r); D[i][j] = z + d; P[i][j] = z === p ? 0 : z === q ? 1 : 2; }
  const map = []; let i = n - 1, j = m - 1; while (i > 0 || j > 0) { map[i] = j; const p = P[i][j]; if (p === 0) { i--; j--; } else if (p === 1) i--; else j--; } map[0] = 0;
  return { cut: cut.map((c, k) => k ? (u0 + (map[Math.max(0, Math.min(n - 1, Math.round(c * 100) - a0))] ?? 0)) : u0), end: u1, cost: D[n - 1][m - 1] / (n + m) };
}
// Высота голоса по кадрам 10 мс
function track(y, need) {
  const F = 16000, n = y.length;
  const W = 480, H = 160, fr = [];
  let top = 0;
  for (let a = 0; a + W * 2 < n; a += H) { let e = 0; for (let i = a; i < a + W; i++) e += y[i] * y[i]; e = Math.sqrt(e / W); top = Math.max(top, e); fr.push({ a, e }); }
  if (top < 0.006) return { ok: false, why: 'Слишком тихо. Говори ближе к микрофону.' };
  for (const f of fr) {
    f.p = 0; if (f.e < top * 0.07) continue;
    const lo = Math.floor(F / 450), hi = Math.floor(F / 70), r = new Float32Array(hi + 2); let best = 0;
    for (let L = lo; L <= hi + 1; L++) { let s = 0, p = 0, q = 0; for (let i = 0; i < W; i += 2) { const u = y[f.a + i], v = y[f.a + i + L]; s += u * v; p += u * u; q += v * v; } r[L] = s / (Math.sqrt(p * q) + 1e-9); best = Math.max(best, r[L]); }
    if (best < 0.5) continue;
    for (let L = lo + 1; L <= hi; L++) if (r[L] > best * 0.9 && r[L] >= r[L - 1] && r[L] >= r[L + 1]) { const d = (r[L - 1] - r[L + 1]) / (2 * (r[L - 1] - 2 * r[L] + r[L + 1]) - 1e-9); f.p = 12 * Math.log2(F / (L + (Math.abs(d) < 1 ? d : 0))); break; }
  }
  // убрать скачки на октаву и одиночные выбросы
  const v = fr.filter(f => f.p).map(f => f.p).sort((a, b) => a - b), med = v[v.length >> 1];
  if (v.length < need * 6) return { ok: false, why: 'Голос слышен слишком коротко. Скажи слово чуть медленнее.' };
  for (const f of fr) if (f.p) { if (f.p - med > 9) f.p -= 12; else if (med - f.p > 10) f.p += 12; }
  const sm = fr.map((f, i) => { if (!f.p) return 0; const w = fr.slice(Math.max(0, i - 2), i + 3).map(g => g.p).filter(Boolean).sort((a, b) => a - b); return w[w.length >> 1]; });
  return { ok: true, sm, fr, med };
}
function analyseTones(x, sr, want, ref) {
  const y = to16(x, sr), t0 = track(y, want.length); if (!t0.ok) return t0; const { sm, fr, med } = t0;
  if (ref && toneNet) { const r = byRef(y, sm, want, ref, med); if (r) return r; }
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
// Приметы слогов: форма высоты голоса внутри слога, соседи и длина
function sylFeat(sm, cut, end) {
  const N = cut.length, C = cut.map((a, i) => { const b = i + 1 < N ? cut[i + 1] : end, v = []; for (let k = a; k < b; k++) if (sm[k]) v.push([k, sm[k]]); return v.length < 5 ? null : v; });
  if (C.some(c => !c)) return null; const all = C.flat().map(c => c[1]), mu = all.reduce((a, b) => a + b, 0) / all.length, tot = end - cut[0];
  const P = C.map(v => { const q = v.slice(Math.floor(v.length * 0.08)); return Array.from({ length: 10 }, (_, j) => { const f = j * (q.length - 1) / 9, a = Math.floor(f), b = Math.min(q.length - 1, a + 1); return q[a][1] + (q[b][1] - q[a][1]) * (f - a) - mu; }); });
  return P.map((p, i) => ({ curve: p, f: [...p.map(v => v / 5), (p[9] - p[0]) / 5, (Math.min(...p) - Math.min(p[0], p[9])) / 3, i ? P[i - 1][9] / 5 : 0, i ? P[i - 1][4] / 5 : 0, i + 1 < N ? P[i + 1][0] / 5 : 0, i + 1 < N ? P[i + 1][5] / 5 : 0, i ? 1 : 0, i + 1 < N ? 1 : 0, C[i].length / tot, C[i].length / 40, N === 1 ? 1 : 0] }));
}
let toneNet = null; const setTone = n => { toneNet = n; };
const netRun = f => { let v = f; toneNet.forEach((L, k) => { v = L.b.map((b, j) => { let s = b; for (let i = 0; i < v.length; i++) s += v[i] * L.w[i][j]; return k < toneNet.length - 1 ? Math.max(0, s) : s; }); }); const m = Math.max(...v), e = v.map(x => Math.exp(x - m)), t = e.reduce((a, b) => a + b, 0); return e.map(x => x / t); };
function byRef(y, sm, want, ref, med) {
  const R = to16(ref.x, ref.sr), al = ref.cut.length === want.length ? alignCuts(R, ref.cut, y) : null; if (!al) return null;
  const S = sylFeat(sm, al.cut, al.end); if (!S) return null;
  return { ok: true, sure: true, cost: al.cost, syl: S.map((s, i) => { const p = netRun(s.f), t = want[i], g = p.indexOf(Math.max(...p)); return { want: t, got: g + 1, p, state: !t ? 'skip' : p[t - 1] >= 0.5 ? 'ok' : p[t - 1] < 0.015 && p[g] > 0.95 ? 'bad' : 'unsure', curve: Array.from({ length: 16 }, (_, j) => +s.curve[Math.round(j * 9 / 15)].toFixed(2)) }; }) };
}
if (typeof module !== 'undefined') module.exports = { analyseTones, alignCuts, sylFeat, to16, setTone, track, netRun };
