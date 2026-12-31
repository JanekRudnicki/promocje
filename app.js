'use strict';
const P = Promo, WER = 4, KL = 'promocje', $ = q => document.querySelector(q);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = x => x.toLocaleString('pl-PL', { maximumFractionDigits: 2, useGrouping: 'always' }), zl = x => nf(x) + ' zł';
const licz = s => { s = String(s).replace(/\s/g, '').replace(',', '.'); return s === '' || isNaN(s) ? null : +s; }, wej = x => x == null || x === '' ? '' : String(x).replace('.', ',');
const dzis = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const MCD = ['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
const dl = d => +d.slice(8) + ' ' + MCD[+d.slice(5, 7) - 1] + (d.slice(0, 4) === dzis().slice(0, 4) ? '' : ' ' + d.slice(0, 4));
const odm = (n, a, b, c) => n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? b : c;
const za = d => { const n = P.diffD(d, dzis()); return n === 0 ? 'dziś' : n === 1 ? 'jutro' : n > 0 ? `za ${n} dni` : `${-n} ${odm(-n, 'dzień', 'dni', 'dni')} temu`; };
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const D = /^\d{4}-\d\d-\d\d$/, M = /^\d{4}-(0[1-9]|1[0-2])$/, KOL = ['#4F6BD8', '#0F8A63', '#D9641E', '#8B45C9', '#0E87A8', '#B0367A'];

// ---------- dane ----------
function promoOk(x) {
  if (!x || !P.W[x.typ] || !x.q) return null; const q = x.q, n = (a, m) => Math.max(0, Math.min(m, +a || 0)), v = {};
  if (x.typ === 'bnp' && !M.test(q.start) || x.typ === 'ing' && !D.test(q.data) || x.typ === 'wlasna' && !M.test(q.start)) return null;
  for (const k in x.v || {}) { const w = x.v[k]; if (typeof w === 'boolean' || (typeof w === 'number' && isFinite(w))) v[k] = w; else if (w && typeof w === 'object') v[k] = Object.fromEntries(Object.keys(w).filter(m => M.test(m) && w[m]).map(m => [m, true])); }
  const t = a => (Array.isArray(a) ? a : []).slice(0, 20).map(String);
  return { id: String(x.id || nid()), typ: x.typ, bank: String(x.bank || ''), nazwa: String(x.nazwa || ''), kolor: /^#[0-9a-f]{6}$/i.test(x.kolor) ? x.kolor : null, v, link: /^https:\/\//.test(x.link) ? String(x.link) : '',
    q: x.typ === 'bnp' ? { start: q.start } : x.typ === 'ing' ? { data: q.data, plan: q.plan === 'more' ? 'more' : 'go' } : x.typ === 'pekao' ? {} : { start: q.start, ile: Math.round(n(q.ile, 60)), kw: n(q.kw, 1e6), txn: Math.round(n(q.txn, 999)), wplyw: n(q.wplyw, 1e7), login: !!q.login, inne: t(q.inne), jKw: n(q.jKw, 1e6), jWar: t(q.jWar), jDo: D.test(q.jDo) ? q.jDo : null } };
}
function sprawdz(o) {
  let l; if (o && o.app === 'promocje' && Array.isArray(o.promo)) l = o.promo; else if (o && (o.bnp || o.ing || o.months)) l = P.zeStarego(o); else throw new Error('To nie jest kopia aplikacji ani plik postępu z poprzedniego trackera.');
  l = l.map(promoOk).filter(Boolean); if (!l.length) throw new Error('W pliku nie ma żadnej promocji.');
  return { app: 'promocje', v: 1, promo: l, kopia: D.test(o.kopia) ? o.kopia : null, zm: 0, pekao: o.pekao ? 1 : 0, stary: o.app !== 'promocje' };
}
const pustaBaza = () => ({ app: 'promocje', v: 1, promo: [], kopia: null, zm: 0 });
let st, L, popr = null, U = { t: 'start', m: null, p: null, otw: {} };
// jednorazowo dopisuje promocję Pekao do istniejących danych; usunięta ręcznie nie wraca
function dopisz(s) { if (s.promo.length && !s.pekao) { s.pekao = 1; if (!s.promo.some(p => p.typ === 'pekao')) s.promo.push(promoOk({ typ: 'pekao', q: {} })); return true; } }
function wczytaj() { try { const s = localStorage.getItem(KL), o = s && JSON.parse(s); st = o && o.promo && o.promo.length ? { ...sprawdz(o), zm: +o.zm || 0 } : pustaBaza(); } catch (e) { localStorage.setItem(KL + '-uszkodzone', localStorage.getItem(KL) || ''); st = pustaBaza(); } if (dopisz(st)) zapisz(); }
function zapisz() { try { localStorage.setItem(KL, JSON.stringify(st)); return true; } catch (e) { toast('Nie udało się zapisać danych. Zrób kopię zapasową.'); return false; } }
function zmien(f, t) { popr = JSON.stringify(st); f(st); st.zm = (st.zm || 0) + 1; const ok = zapisz(); rys(); if (t && ok) toast(t, true); }
const naz = p => p.bank || P.W[p.typ].bank, tyt = p => p.nazwa || P.W[p.typ].nazwa, kol = p => p.kolor || P.W[p.typ].kolor, pr = id => L.find(c => c.p.id === id);
let tt; function toast(t, cof) { $('#toast').innerHTML = `<span>${esc(t)}</span>${cof ? '<button data-a="cofnij">Cofnij</button>' : ''}`; $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), cof ? 6000 : 4000); }

// ---------- formularze ----------
function pole(f) {
  const a = `name="${f.k}" id="f-${f.k}"`; let i;
  if (f.t === 'sel') i = `<select ${a}>${f.o.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(f.v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else if (f.t === 'num') i = `<input ${a} inputmode="decimal" autocomplete="off" value="${wej(f.v)}">`;
  else i = `<input ${a} type="${f.t || 'text'}" autocomplete="off" value="${esc(f.v)}"${f.req ? ' required' : ''}>`;
  return `<label class="f" data-p="${f.k}"><span>${f.l}</span>${i}${f.h ? `<small>${f.h}</small>` : ''}</label>`;
}
let form = null;
// pola: tablica pól lub par pól; ok(w) zwraca tekst błędu albo nic; pod(w) – podgląd na żywo
function arkusz(o) {
  form = o; const d = $('#arkusz');
  d.innerHTML = `<form novalidate><div class="nag"><b>${esc(o.t)}</b><button type="button" class="zam" data-a="zamknij">Anuluj</button></div>${o.op ? `<p class="s" style="margin-bottom:12px">${o.op}</p>` : ''}
  ${o.pola.map(f => Array.isArray(f) ? `<div class="f2">${f.map(pole).join('')}</div>` : pole(f)).join('')}<div class="pod" id="pod" hidden></div>
  <p class="zle b" id="blad" role="alert"></p><div class="rz"><button class="kn" id="okf">${esc(o.b || 'Zapisz')}</button>${o.us ? '<button type="button" class="kn d x" data-a="usunF">Usuń</button>' : ''}</div></form>`;
  if (!d.open) d.showModal(); d.tabIndex = -1; d.focus({ preventScroll: true }); d.scrollTop = 0; podglad();
}
const wart = () => { const w = {}; form.pola.flat().forEach(f => { const x = $('#f-' + f.k).value; w[f.k] = f.t === 'num' ? licz(x) : x.trim(); }); return w; };
function podglad() { if (!form) return; const w = wart(); if (form.wid) form.pola.flat().forEach(f => { $(`[data-p="${f.k}"]`).hidden = !form.wid(f.k, w); }); const h = form.pod && form.pod(w); $('#pod').hidden = !h; $('#pod').innerHTML = h || ''; $('#blad').textContent = ''; if (form.bt) $('#okf').textContent = form.bt(w); }
$('#arkusz').addEventListener('input', podglad); $('#arkusz').addEventListener('change', podglad);
$('#arkusz').addEventListener('submit', e => { e.preventDefault(); const o = form, bl = o.ok(wart()); if (bl) $('#blad').textContent = bl; else if (form === o) zamknij(); });
$('#arkusz').addEventListener('close', () => { form = null; });
function zamknij() { form = null; $('#arkusz').close(); }
function pytaj(t, op, b) { return new Promise(res => { const d = $('#pytanie'); d.innerHTML = `<form><div class="nag"><b>${esc(t)}</b></div><p>${op}</p><div class="rz"><button type="button" class="kn d" data-r="0">Anuluj</button><button type="button" class="kn" data-r="1">${esc(b)}</button></div></form>`;
  let w = false; d.onclick = e => { const x = e.target.closest('[data-r]'); if (x) { w = x.dataset.r === '1'; d.close(); } }; d.onclose = () => res(w); d.showModal(); d.tabIndex = -1; d.focus(); }); }

function info(t, op, b) { const d = $('#pytanie'); d.onclick = d.onclose = null; d.innerHTML = `<form><div class="nag"><b>${esc(t)}</b></div><p>${esc(op)}</p>${b ? '<div class="rz"><button type="button" class="kn" id="infoOk">OK</button></div>' : ''}</form>`; if (!d.open) d.showModal(); d.tabIndex = -1; d.focus(); if (b) $('#infoOk').onclick = () => d.close(); }
async function udost(nazwa, typ, t) {
  const f = new File([t], nazwa, { type: typ });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nazwa; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); return true;
}

// ---------- ekrany ----------
const nagl = (t, s, x = '') => `<header><div><h1>${t}</h1>${s ? `<p class="s">${s}</p>` : ''}</div>${x}</header>`;
const kropka = p => `<i class="pk" style="background:${kol(p)}"></i>`;
const pasek = c => `<div class="pas" style="background:var(--l)"><i style="width:${c.max ? c.zd / c.max * 100 : 0}%;background:${kol(c.p)}"></i></div>`;
function warunek(c, e, z, skrot) {
  const id = `${esc(c.p.id)}|${e.id}|${z.k}`, op = [z.do && !z.ok ? `<b class="${P.diffD(z.do, dzis()) <= 7 ? 'zle' : ''}">do ${dl(z.do)}</b>` : '', skrot ? '' : z.op || ''].filter(Boolean).join(' · '), t = `<span class="m"><span class="b">${esc(z.l)}${z.x ? ' <span class="s">(opcjonalnie)</span>' : ''}</span>${op ? `<span class="s o">${op}</span>` : ''}`;
  const zn = `<span class="ptk ${z.ok ? 'on' : ''}" style="--k:${kol(c.p)}">${z.ok ? '✓' : ''}</span>`;
  if (z.t === 'ile') return `<div class="wr">${zn}${t}</span><span class="stp"><button data-a="ile" data-v="${id}|-1" aria-label="Odejmij" ${+z.w > 0 ? '' : 'disabled'}>−</button><b>${+z.w || 0}<small>/${z.cel}</small></b><button data-a="ile" data-v="${id}|1" aria-label="Dodaj">+</button></span></div>`;
  if (z.t === 'suma') return `<button class="wr" data-a="suma" data-v="${id}">${zn}${t}</span><span class="b">${nf(+z.w || 0)} / ${zl(z.cel)}</span></button>`;
  if (z.t === 'zbior') return `<div class="wr">${zn}${t}<span class="rz z" style="gap:8px;margin-top:8px">${z.o.map(m => `<button class="ch ${z.w && z.w[m] ? 'on' : ''}" aria-pressed="${!!(z.w && z.w[m])}" data-a="zbior" data-v="${id}|${m}">${P.mies(m)}</button>`).join('')}</span></span></div>`;
  return `<button class="wr" role="checkbox" aria-checked="${z.ok}" data-a="chk" data-v="${id}">${zn}${t}</span></button>`;
}
const war = (c, e, skrot) => e.z.filter(z => !z.b).concat(e.z.filter(z => z.b)).map(z => warunek(c, e, z, skrot)).join('');
function stan(c, e) {
  if (e.paid) return ['Wypłacone', 'ok']; if (e.ok) return [e.kw ? 'Zaliczone' : 'Zrobione', 'ok']; if (e.czeka) return ['Czeka na etap 1', 'zle'];
  return e.st === 'miss' ? ['Niespełnione', 'zle'] : e.st === 'now' ? [`${e.zr} z ${e.ile}`, ''] : ['Przed Tobą', ''];
}
function ePowitanie() {
  const z = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return nagl('Promocje', 'Warunki, terminy i premie w jednym miejscu') + (z ? '' : '<div class="al"><span><b>Najpierw zainstaluj.</b> W Safari: Udostępnij → Do ekranu początkowego. Potem otwórz aplikację z ikony i dopiero tam wczytaj dane.</span></div>') +
    `<section class="hero"><p class="g" style="font-size:24px">Przenieś postęp</p><p class="s">W starym trackerze na komputerze: Dane → Eksportuj postęp. Wybierz tu plik .json. Nie jest nigdzie wysyłany.</p><div class="rz"><button class="kn" data-a="import">Wybierz plik</button></div></section><h2>Albo zacznij od nowa</h2>${dodajL()}<p class="s" style="margin-top:14px">Wersja ${WER}.</p>`;
}
const mn = (a, t, s, v = '') => `<button class="w" data-a="${a}" data-v="${v}"><span class="m"><p class="b">${t}</p><p class="s" style="white-space:normal">${s}</p></span><span class="s">›</span></button>`;
const dodajL = () => '<div class="lista">' + mn('nowa', 'BNP Paribas', 'Podróżnik z Aplikacją · do 1000 zł', 'bnp') + mn('nowa', 'ING', 'Mobilni zyskują · 18–25 lat · do 800 zł z poleceniem', 'ing') + mn('nowa', 'Pekao', 'Polecaj Pekao · 100 zł', 'pekao') + mn('nowa', 'Własna promocja', 'Dowolny bank, kwoty i warunki', 'wlasna') + '</div>';
function eStart() {
  if (!st.promo.length) return ePowitanie();
  const d = dzis(), mt = d.slice(0, 7), m = U.m || mt, zd = L.reduce((a, c) => a + c.zd, 0), mx = L.reduce((a, c) => a + c.max, 0), wy = L.reduce((a, c) => a + c.wyp, 0), str = L.reduce((a, c) => a + c.str, 0);
  let o = nagl('Promocje', dl(d));
  if (!st.kopia || st.zm >= 25 || (st.zm && P.diffD(d, st.kopia) > 30)) o += `<button class="al" data-a="kopia"><span>${st.kopia ? 'Dawno nie było kopii zapasowej' : 'Nie masz jeszcze kopii zapasowej'}</span><b>Zrób teraz</b></button>`;
  o += `<section class="hero"><p class="s">Zdobyte premie</p><p class="g">${zl(zd)}</p><div class="pas" style="background:rgba(255,255,255,.22)"><i style="width:${mx ? zd / mx * 100 : 0}%;background:#fff"></i></div><div class="li"><span class="s">Do zdobycia<b>${zl(mx - zd - str)}</b></span><span class="s">Wypłacone<b>${zl(wy)}</b></span><span class="s">Stracone<b>${zl(str)}</b></span></div></section>`;
  o += `<div class="nag" style="margin:22px 0 8px"><button class="st" data-a="mies" data-v="-1" aria-label="Poprzedni miesiąc">‹</button><button data-a="mies" data-v="0"><b>${P.mies(m)}</b>${m === mt ? '' : '<br><span class="s">wróć do bieżącego</span>'}</button><button class="st" data-a="mies" data-v="1" aria-label="Następny miesiąc">›</button></div>`;
  let jest = 0;
  for (const c of L) {
    const e = c.e.filter(x => x.od && x.od.slice(0, 7) <= m && x.do.slice(0, 7) >= m); if (!e.length) continue; jest++;
    o += `<section class="ka pr"><button class="tyt" data-a="promo" data-v="${esc(c.p.id)}"><span>${kropka(c.p)} <b>${esc(naz(c.p))}</b></span><span class="s">Szczegóły ›</span></button>` + e.map(x => { const [t, k] = stan(c, x), sch = x.war && m === mt && !U.otw[c.p.id + x.id];
      return `<div class="et"><div class="eh"><span><b>${esc(x.id[0] === 'm' ? x.sub : x.n)}</b><br><span class="s">${x.kw ? zl(x.kw) + ' · ' : ''}do ${dl(x.do)}</span></span><span class="r b ${k}">${t}</span></div>${x.czeka ? '<p class="s">Warunki spełnione, ale premia zależy od zaliczenia etapu 1.</p>' : ''}${sch ? `<button class="zam" data-a="otw" data-v="${esc(c.p.id + x.id)}">Pokaż warunki</button>` : war(c, x, true)}</div>`; }).join('') + '</section>';
  }
  if (!jest) o += '<div class="ka pusto">W tym miesiącu nie ma warunków do spełnienia.</div>';
  return o;
}
const wTerm = x => { const n = P.diffD(x.d, dzis()); return `<button class="w" data-a="promo" data-v="${esc(x.p.id)}"><span class="kd"><b>${+x.d.slice(8)}</b><small>${P.MC[+x.d.slice(5, 7) - 1].slice(0, 3).toLowerCase()}</small></span>${kropka(x.p)}<span class="m"><p class="b" style="white-space:normal">${esc(x.t)}</p><p class="s">${esc(naz(x.p))}${x.kw ? ' · ' + zl(x.kw) : ''}</p></span><span class="r s ${n <= 7 && x.r !== 'wyp' ? 'zle b' : ''}">${za(x.d)}</span></button>`; };
function ePromo() {
  if (U.p && pr(U.p)) return eSzcz(pr(U.p));
  return nagl('Banki') + (L.length ? '' : '<div class="ka pusto">Nie masz jeszcze promocji.</div>') + L.map(c => `<button class="ka blok" data-a="promo" data-v="${esc(c.p.id)}"><span class="eh"><span>${kropka(c.p)} <b>${esc(naz(c.p))}</b><br><span class="s">${esc(tyt(c.p))}</span></span><span class="r"><b class="sr">${zl(c.zd)}</b><br><span class="s">z ${zl(c.max)}</span></span></span>${pasek(c)}<span class="s">${c.kon ? 'Zakończona' : `${c.e.filter(e => e.ok).length} z ${c.e.length} etapów`}${c.str ? ` · stracone ${zl(c.str)}` : ''}${c.wyp ? ` · wypłacone ${zl(c.wyp)}` : ''}</span></button>`).join('');
}
function eSzcz(c) {
  const p = c.p, i = P.W[p.typ].info;
  return nagl(esc(naz(p)), esc(tyt(p)), '<button class="zam" data-a="wroc">Wróć</button>') + `<section class="ka"><p class="s">Zdobyte</p><p class="duze">${zl(c.zd)} <span class="s">z ${zl(c.max)}</span></p>${pasek(c)}<p class="s">Wypłacone ${zl(c.wyp)}${c.str ? ` · stracone ${zl(c.str)}` : ''}</p><div class="rz"><button class="kn d" data-a="edytuj" data-v="${esc(p.id)}">Ustawienia</button>${p.link ? `<a class="kn d lk" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Regulamin</a>` : ''}</div></section>${i ? `<p class="s" style="margin:12px 4px 0">${i}</p>` : ''}<h2>Etapy</h2>` +
    c.e.map(e => { const [t, k] = stan(c, e), id = p.id + e.id, ot = U.otw[id]; return `<section class="ka pr et1 ${e.st === 'now' ? 'teraz' : ''}"><button class="eh" data-a="otw" data-v="${esc(id)}" aria-expanded="${!!ot}"><span><b>${esc(e.n)}</b><br><span class="s">${[e.sub, e.kw ? zl(e.kw) : '', e.do && e.id[0] !== 'm' ? 'do ' + dl(e.do) : ''].filter(Boolean).map(esc).join(' · ')}</span></span><span class="r b ${k}">${t}</span></button>${ot ? war(c, e) + (e.wyp ? `<p class="s" style="padding-top:10px">Wypłata: do ${dl(e.wyp)}</p>` : '') + (e.ok && e.kw ? `<div class="rz"><button class="kn ${e.paid ? 'd' : ''}" data-a="wypl" data-v="${esc(p.id)}|${e.id}">${e.paid ? 'Cofnij wypłatę' : 'Premia wpłynęła'}</button></div>` : '') : ''}</section>`; }).join('');
}
function eTerminy() {
  const t = P.terminy(L, dzis()), a = t.filter(x => x.r !== 'wyp'), b = t.filter(x => x.r === 'wyp');
  return nagl('Terminy') + (t.length ? '' : '<div class="ka pusto">Brak terminów.</div>') + (a.length ? '<h2>Do spełnienia</h2><div class="lista">' + a.map(wTerm).join('') + '</div>' : '') + (b.length ? '<h2>Oczekiwane wypłaty</h2><div class="lista">' + b.map(wTerm).join('') + '</div>' : '');
}
const mt = (a, t, k = '', v = '') => `<button class="w mt ${k}" data-a="${a}" data-v="${esc(v)}"><span class="m b">${t}</span><span class="s">›</span></button>`;
const KAT = {
  dane: ['Dane', '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>', () => '<div class="lista">' + mt('kopiaM', 'Kopia zapasowa') + mt('import', 'Importuj plik') + mt('icsM', 'Terminy do kalendarza') + '</div>'],
  app: ['Aplikacja', '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>', () => '<div class="lista">' + mt('oapp', 'O aplikacji') + mt('wyczysc', 'Usuń wszystkie dane', 'x') + '</div>']
};
function eWiecej() {
  const k = KAT[U.pod]; if (k) return nagl(k[0], '', '<button class="zam" data-a="kat" data-v="">Wróć</button>') + k[2]();
  return nagl('Więcej') + '<div class="kaf">' + Object.entries(KAT).map(([v, [t, i]]) => `<button data-a="kat" data-v="${v}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${v === 'app' ? `<small>v${WER}</small>` : ''}<b>${t}</b></button>`).join('') + '</div>';
}

// ---------- formularze promocji ----------
function fPromo(typ, p) {
  const q = p ? p.q : {}, d = dzis(), w = P.W[typ], usun = p && (async () => { if (!await pytaj('Usunąć promocję ' + naz(p) + '?', 'Zniknie razem z postępem.', 'Usuń')) return; U.p = null; zmien(s => { s.promo = s.promo.filter(x => x.id !== p.id); }, 'Usunięto promocję ' + naz(p)); });
  const link = { k: 'link', l: 'Link do regulaminu (opcjonalnie)', t: 'url', v: p ? p.link : '', h: 'Zaczyna się od https://' };
  const zap = (o, w) => { if (w.link && !/^https:\/\//.test(w.link)) return 'Link musi się zaczynać od https://'; const n = promoOk({ id: p && p.id, typ, v: p ? p.v : {}, ...o, link: w.link }); if (!n) return 'Sprawdź daty.'; zmien(s => { s.promo = p ? s.promo.map(x => x.id === p.id ? n : x) : s.promo.concat(n); }, p ? 'Zapisano ustawienia' : 'Dodano promocję ' + naz(n)); if (!p) A.promo(n.id); };
  if (typ === 'bnp') return arkusz({ t: 'BNP Paribas', us: usun, pola: [{ k: 'start', l: 'Miesiąc przystąpienia', t: 'month', v: q.start || d.slice(0, 7), h: 'Pierwszy premiowany jest następny miesiąc.' }, link], ok: w => M.test(w.start) ? zap({ q: { start: w.start } }, w) : 'Podaj miesiąc w formacie RRRR-MM.' });
  if (typ === 'pekao') return arkusz({ t: 'Pekao', us: usun, pola: [link], ok: w => zap({ q: {} }, w) });
  if (typ === 'ing') return arkusz({ t: 'ING', us: usun, pola: [{ k: 'data', l: 'Data złożenia wniosku', t: 'date', v: q.data || d }, { k: 'plan', l: 'Plan konta', t: 'sel', v: q.plan || 'go', o: [['go', 'ING Go – 0 zł/mies., start 100 zł'], ['more', 'More / Extra / Max – płatny, start 200 zł']] }, link],
    pod: w => w.data ? `Etap 1 do ${w.data > '2026-11-25' ? '28 lutego 2027' : '31 grudnia 2026'}, potem 6 miesięcy od ${w.data > '2026-11-25' ? 'marca' : 'stycznia'} 2027.${w.plan === 'more' ? '<br><span class="zle">Plan More kosztuje 25 zł/mies., a premia jest wyższa tylko o 100 zł.</span>' : ''}` : '', ok: w => w.data ? zap({ q: { data: w.data, plan: w.plan } }, w) : 'Podaj datę wniosku.' });
  const lista = s => s.split(/[;\n]/).map(x => x.trim()).filter(Boolean);
  arkusz({ t: p ? 'Ustawienia promocji' : 'Własna promocja', us: usun, op: 'Wypełnij premię miesięczną, jednorazową albo obie.', pola: [{ k: 'bank', l: 'Bank', v: p ? p.bank : '' }, { k: 'nazwa', l: 'Nazwa promocji', v: p ? p.nazwa : '' }, { k: 'start', l: 'Pierwszy premiowany miesiąc', t: 'month', v: q.start || d.slice(0, 7) },
    [{ k: 'kw', l: 'Premia za miesiąc (zł)', t: 'num', v: q.kw || '' }, { k: 'ile', l: 'Ile miesięcy', t: 'num', v: q.ile || '' }], [{ k: 'txn', l: 'Transakcje / mies.', t: 'num', v: q.txn || '' }, { k: 'wplyw', l: 'Wpływ / mies. (zł)', t: 'num', v: q.wplyw || '' }], { k: 'login', l: 'Logowanie do aplikacji co miesiąc', t: 'sel', v: q.login ? '1' : '', o: [['', 'Nie'], ['1', 'Tak']] }, { k: 'inne', l: 'Inne warunki co miesiąc', v: (q.inne || []).join('; '), h: 'Oddziel średnikiem, np. płatność BLIK; saldo 500 zł' },
    [{ k: 'jKw', l: 'Premia jednorazowa (zł)', t: 'num', v: q.jKw || '' }, { k: 'jDo', l: 'Termin', t: 'date', v: q.jDo }], { k: 'jWar', l: 'Warunki premii jednorazowej', v: (q.jWar || []).join('; '), h: 'Oddziel średnikiem' }, link],
    ok: w => { if (!w.bank) return 'Podaj nazwę banku.'; if (!M.test(w.start)) return 'Podaj miesiąc w formacie RRRR-MM.'; if (!(w.kw > 0) && !(w.jKw > 0)) return 'Podaj premię miesięczną albo jednorazową.'; if (w.kw > 0 && !(w.ile >= 1 && w.ile <= 60)) return 'Podaj liczbę miesięcy (1–60).'; if (w.jDo && w.jDo < w.start + '-01') return 'Termin jest przed początkiem promocji.';
      const jw = lista(w.jWar); return zap({ bank: w.bank, nazwa: w.nazwa || 'Promocja', kolor: p ? p.kolor : KOL[st.promo.length % KOL.length], q: { start: w.start, kw: w.kw, ile: w.ile, txn: w.txn, wplyw: w.wplyw, login: !!w.login, inne: lista(w.inne), jKw: w.jKw, jDo: w.jDo, jWar: jw.length ? jw : ['Warunki spełnione'] } }, w); } });
}

// ---------- akcje ----------
const ust = (v, f) => { const [id, e, z, x] = v.split('|'), k = e + '.' + z, przed = pr(id).e.find(y => y.id === e).ok; zmien(s => { const p = s.promo.find(y => y.id === id), n = f(p.v[k], x); if (n === undefined) delete p.v[k]; else p.v[k] = n; }); const c = pr(id), q = c.e.find(y => y.id === e); if (!przed && q.ok) { U.otw[id + e] = 1; rys(); toast(`${naz(c.p)}: ${q.kw ? zl(q.kw) + ' zaliczone' : 'zrobione'}`, true); } };
async function plikWybrany(f) {
  try {
    info('Wczytuję plik…', f.name); await new Promise(r => setTimeout(r, 50)); const t = await f.text(); if (/^\s*</.test(t)) throw new Error('To jest sam tracker, a nie zapisany postęp. Otwórz go na komputerze, wejdź w Dane i kliknij „Eksportuj postęp”.');
    let o; try { o = JSON.parse(t); } catch (e) { throw new Error('Nieobsługiwany plik. Wybierz plik .json.'); }
    const n = sprawdz(o); $('#pytanie').close(); await new Promise(r => setTimeout(r, 30)); const nn = n.promo.map(naz).join(', ');
    if (st.promo.length && !await pytaj('Zastąpić obecne dane?', `W pliku: ${esc(nn)}. ${n.stary ? 'Promocje BNP i ING zostaną zastąpione, własne zostają.' : 'Wszystkie obecne promocje zostaną zastąpione.'}`, 'Zastąp')) return;
    popr = JSON.stringify(st); if (n.stary) n.promo = n.promo.concat(st.promo.filter(p => !n.promo.some(x => x.typ === p.typ))); if (n.stary) n.pekao = st.pekao; delete n.stary; dopisz(n); st = n; if (zapisz()) { U.t = 'start'; U.p = null; rys(1); toast('Zaimportowano: ' + nn, true); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
  } catch (e) { info('Nie udało się wczytać pliku', `${e.message || e} (${f.name}, wersja ${WER})`, 1); }
}
['change', 'input'].forEach(z => $('#plik').addEventListener(z, () => { const i = $('#plik'), f = i.files[0]; if (f && i.ost !== f) { i.ost = f; plikWybrany(f); } }));
const A = {
  tab: v => { $('#toast').classList.remove('on'); U.t = v; U.p = null; U.pod = null; rys(1); }, kat: v => { U.pod = v || null; rys(1); }, zamknij, cofnij: () => { if (popr) { st = JSON.parse(popr); popr = null; zapisz(); rys(); toast('Cofnięto'); } }, usunF: () => { const f = form.us; zamknij(); f(); },
  mies: v => { U.m = +v ? P.addM(U.m || dzis().slice(0, 7), +v) : null; rys(); }, otw: v => { U.otw[v] = !U.otw[v]; rys(); }, wroc: () => { U.p = null; rys(1); },
  promo: v => { U.t = 'promo'; U.p = v; pr(v).e.forEach(e => { if (e.st === 'now' && e.od) U.otw[v + e.id] = 1; }); rys(1); },
  chk: v => { const [id, e, z] = v.split('|'), b = pr(id).e.find(x => x.id === e).z.find(x => x.k === z).b; ust(v, w => b ? (w === false ? undefined : false) : w ? undefined : true); },
  ile: v => ust(v, (w, x) => Math.max(0, Math.min(999, (+w || 0) + +x)) || undefined), zbior: v => ust(v, (w, m) => { w = { ...w }; if (w[m]) delete w[m]; else w[m] = true; return w; }),
  suma: v => { const [id, e, z] = v.split('|'), x = pr(id).e.find(y => y.id === e).z.find(y => y.k === z); arkusz({ t: 'Płatności', op: `Dotychczas ${zl(+x.w || 0)} z ${zl(x.cel)}.`, pola: [{ k: 'd', l: 'Dodaj płatność (zł)', t: 'num' }, { k: 's', l: 'Albo popraw łączną kwotę (zł)', t: 'num', v: x.w || 0 }], pod: w => { const n = Math.max(0, (w.s || 0) + (w.d || 0)); return `Razem: <b>${zl(n)}</b>${n < x.cel ? ` · brakuje ${zl(x.cel - n)}` : ' · warunek spełniony'}`; }, ok: w => { if (w.s == null || w.s < 0) return 'Podaj poprawną kwotę.'; const n = Math.round(Math.max(0, w.s + (w.d || 0)) * 100) / 100; zamknij(); ust(v, () => n || undefined); } }); },
  wypl: v => { const [id, e] = v.split('|'), x = pr(id).e.find(y => y.id === e); zmien(s => { const p = s.promo.find(y => y.id === id); if (x.paid) delete p.v[e + '.paid']; else p.v[e + '.paid'] = true; }, x.paid ? 'Cofnięto wypłatę' : `Wypłacone: ${zl(x.kw)}`); },
  nowa: v => { if (v !== 'wlasna' && st.promo.some(p => p.typ === v)) return toast(`Promocja ${P.W[v].bank} jest już dodana.`); fPromo(v); }, edytuj: v => fPromo(pr(v).p.typ, pr(v).p),
  kopiaM: () => arkusz({ t: 'Kopia zapasowa', b: 'Zapisz kopię', op: `${st.kopia ? 'Ostatnia kopia: ' + dl(st.kopia) + '.' : 'Nie masz jeszcze żadnej kopii.'}<br>Wybierz „Zachowaj w Plikach” → iCloud Drive. Odtworzysz ją przez „Importuj plik”.`, pola: [], ok: () => { zamknij(); A.kopia(); } }),
  icsM: () => { const n = P.terminy(L, dzis()).filter(x => x.d >= dzis()).length; arkusz({ t: 'Terminy do kalendarza', b: 'Eksportuj', op: `${n} ${odm(n, 'termin', 'terminy', 'terminów')} jako całodniowe wydarzenia. O warunkach kalendarz przypomni 3 dni wcześniej.`, pola: [], ok: () => { zamknij(); A.ics(); } }); },
  oapp: () => arkusz({ t: 'O aplikacji', b: 'Zamknij', op: `Wersja ${WER}.<br><br>Dane są tylko na tym urządzeniu. Nie wpisuj tu haseł ani numerów kont.<br><br>Nieoficjalny tracker. Warunki BNP i ING przepisano z regulaminów i serwisów porównawczych. W razie wątpliwości rozstrzyga regulamin banku.`, pola: [], ok: () => {} }),
  import: () => { const i = $('#plik'); i.value = ''; i.click(); },
  kopia: async () => { if (!st.promo.length) return toast('Nie ma jeszcze czego zapisać.'); const k = st.kopia, z = st.zm; st.kopia = dzis(); st.zm = 0; if (await udost(`promocje-kopia-${dzis()}.json`, 'application/json', JSON.stringify(st))) { zapisz(); rys(); toast('Kopia gotowa'); } else { st.kopia = k; st.zm = z; } },
  ics: () => { const t = P.terminy(L, dzis()).filter(x => x.d >= dzis()); t.length ? udost('promocje-terminy.ics', 'text/calendar', P.ics(t, naz, new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z')) : toast('Brak terminów do eksportu.'); },
  wyczysc: async () => { if (await pytaj('Usunąć wszystkie dane?', 'Znikną wszystkie promocje i postęp. Bez kopii zapasowej nie da się ich później odzyskać.', 'Usuń')) { popr = JSON.stringify(st); st = pustaBaza(); zapisz(); U = { t: 'start', m: null, p: null, otw: {} }; rys(1); toast('Usunięto dane', true); } }
};
document.addEventListener('click', e => { const x = e.target.closest('[data-a]'); if (x && A[x.dataset.a]) { e.preventDefault(); A[x.dataset.a](x.dataset.v); } });
// kliknięcie: element ugina się i sprężyście wraca (także ten narysowany na nowo)
document.addEventListener('touchstart', () => {}, { passive: true }); // Safari włącza :active dopiero z tym nasłuchem
document.addEventListener('click', e => {
  let x = e.target.closest('button,a.kn,tr[data-a]'); if (!x || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!x.isConnected && x.dataset.a) x = document.querySelector(`[data-a="${CSS.escape(x.dataset.a)}"][data-v="${CSS.escape(x.dataset.v || '')}"]`);
  if (!x || !x.offsetWidth) return;
  const k = 1 - Math.min(.09, 14 / x.offsetWidth);
  x.animate([{ scale: 1 }, { scale: k, offset: .28 }, { scale: 1 + (1 - k) * .4, offset: .62 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
  if (x.closest('nav')) x.querySelector('svg').animate([{ transform: 'scale(.75)' }, { transform: 'scale(1.22)', offset: .5 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
});
const IK = { start: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', promo: '<path d="M4 10l8-5 8 5H4zM6 10v7M10 10v7M14 10v7M18 10v7M4 19h16"/>', terminy: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>', wiecej: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>' };
function rys(gora) {
  const d = dzis(); L = st.promo.map(p => P.licz(p, d)); $('#ekran').innerHTML = { start: eStart, promo: ePromo, terminy: eTerminy, wiecej: eWiecej }[U.t]();
  const Z = [['start', 'Do zrobienia'], ['promo', 'Banki'], ['terminy', 'Terminy'], ['wiecej', 'Więcej']], n = $('#tab');
  if (!n.children.length) n.innerHTML = '<i class="soczewka" aria-hidden="true"></i>' + Z.map(([k, t]) => `<button data-a="tab" data-v="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg>${t}</button>`).join('');
  n.querySelectorAll('button').forEach(b => { const w = b.dataset.v === U.t; b.classList.toggle('on', w); w ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }); n.style.setProperty('--i', Z.findIndex(z => z[0] === U.t));
  if (gora) { $('#ekran').scrollTop = 0; n.classList.remove('mini'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('#ekran').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
}
// pasek zwija się przy przewijaniu w dół i wraca przy przewijaniu w górę
let py = 0; $('#ekran').addEventListener('scroll', () => { const e = $('#ekran'), y = Math.max(0, e.scrollTop), n = $('#tab'), dol = e.scrollHeight - e.clientHeight - y < 40; if (y < 60 || dol) n.classList.remove('mini'); else if (y > py + 6) n.classList.add('mini'); else if (y < py - 6) n.classList.remove('mini'); py = y; }, { passive: true });
// iOS przesuwa stronę przy klawiaturze i czasem jej nie cofa – sama strona nigdy nie powinna być przewinięta
const wyrownaj = () => setTimeout(() => { if ((scrollX || scrollY) && !/^(INPUT|SELECT)$/.test((document.activeElement || {}).tagName)) scrollTo(0, 0); }, 60);
document.addEventListener('focusout', wyrownaj); $('#arkusz').addEventListener('close', wyrownaj); if (window.visualViewport) visualViewport.addEventListener('resize', wyrownaj);
let ost = dzis(); document.addEventListener('visibilitychange', () => { if (!document.hidden && dzis() !== ost && !form) { ost = dzis(); rys(); } });
wczytaj(); rys();
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!form && !$('#pytanie').open) location.reload(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
