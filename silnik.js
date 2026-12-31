/* Reguły promocji: z parametrów buduje etapy z warunkami, liczy postęp, kwoty i terminy. Bez dostępu do ekranu. */
(function (g) {
'use strict';
const p2 = n => String(n).padStart(2, '0');
const T = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)), iso = t => new Date(t).toISOString().slice(0, 10);
const addD = (d, n) => iso(T(d) + n * 864e5), diffD = (a, b) => Math.round((T(a) - T(b)) / 864e5);
const addM = (m, n) => { const x = +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1 + n; return Math.floor(x / 12) + '-' + p2(x % 12 + 1); };
const eom = m => m + '-' + p2(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate());
const MC = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];
const mies = m => MC[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
const zakres = (a, b) => { const o = []; for (let m = a; m <= b && o.length < 60; m = addM(m, 1)) o.push(m); return o; };

const W = { // szablony: domyślne parametry i etapy
  bnp: { bank: 'BNP Paribas', nazwa: 'Podróżnik z Aplikacją', kolor: '#0F8A63', info: 'Miesiąc przystąpienia nie jest premiowany. Za każdy z 12 kolejnych miesięcy jest 75 zł, a na koniec 100 zł premii dodatkowej.',
    etapy: q => { const o = []; for (let i = 1; i <= 12; i++) { const m = addM(q.start, i);
      o.push({ id: 'm' + i, n: mies(m), sub: `Nagroda ${i} z 12`, od: m + '-01', do: eom(m), kw: 75, wyp: addM(m, 1) + '-15', z: [
        { k: 'txn', t: 'ile', cel: 7, l: 'Transakcje kartą (bez BLIK-a)', op: 'Kartą, telefonem, zegarkiem lub online. BLIK się nie liczy.' },
        { k: 'inflow', l: 'Wpływy na konto ≥ 1000 zł', op: 'Z innego banku. Przelew z innego konta w BNP się nie liczy.' },
        { k: 'login', l: 'Logowanie do GOmobile', op: 'Wystarczy jedno w miesiącu.' },
        { k: 'zgody', b: 1, l: 'Zgody i konto bez zmian', op: 'Zgoda na e-mail, SMS i PUSH, zgoda na kontakt telefoniczny, brak sprzeciwu (art. 21 RODO), nadal posiadasz Konto Osobiste.' }] }); }
      const m = addM(q.start, 12); o.push({ id: 'bonus', n: 'Premia dodatkowa', sub: 'Na koniec 12. miesiąca', od: m + '-01', do: eom(m), kw: 100, wyp: null, z: [{ k: 'saldo', l: 'Konto Lokacyjne lub „Konto Pełne Marzeń” z saldem ≥ 100 zł', op: 'Saldo na koniec 12. miesiąca.' }] });
      return o; } },
  ing: { bank: 'ING', nazwa: 'Mobilni zyskują', kolor: '#D9641E', info: 'Premie z etapu 2 są wypłacane dopiero po premii startowej, więc najpierw zalicz etap 1. Nie rezygnuj z konta ani z OKO przed ostatnią premią.',
    etapy: q => { const poz = q.data > '2026-11-25', kon = poz ? '2027-02-28' : '2026-12-31', e2 = poz ? '2027-03' : '2027-01', wyp2 = poz ? '2027-09-30' : '2027-07-31', a = q.data.slice(0, 7);
      const o = [{ id: 'e1', n: 'Start i etap 1', sub: 'Premia startowa', od: q.data, do: kon < q.data ? q.data : kon, kw: q.plan === 'more' ? 200 : 100, wyp: poz ? '2027-03-31' : '2027-01-31', z: [
        { k: 'applied', l: 'Wniosek złożony w aplikacji Moje ING', op: 'Konto otwarte w placówce nie bierze udziału w promocji.', do: '2027-01-21' },
        { k: 'card', l: 'Zamówiona karta debetowa', op: 'Można ją domówić po otwarciu konta.' }, { k: 'oko', l: 'Otwarte Konto Oszczędnościowe (OKO)' },
        { k: 'consent', l: 'Zgoda marketingowa wyrażona', op: 'W ciągu 14 dni od wniosku.', do: addD(q.data, 14) },
        { k: 'inflows', t: 'zbior', cel: 2, l: 'Wpływ ≥ 1000 zł w 2 różnych miesiącach', op: 'Jeden przelew albo suma kilku z innych banków. Przelewy z Twoich kont w ING i wpłatomat się nie liczą.', o: zakres(a, kon.slice(0, 7)) },
        { k: 'suma', t: 'suma', cel: 200, l: 'Płatności kartą lub BLIK-iem, łącznie', op: 'Tylko transakcje rozliczone, stacjonarnie i online.' },
        { k: 'oko600', l: 'Saldo na OKO ≥ 600 zł przez min. 1 dzień' },
        { k: 'refcode', x: 1, l: 'Wpisany kod polecający', op: 'Opcjonalnie. Potrzebny do +100 zł z „Poleć ING”.' }] }];
      for (let i = 1; i <= 6; i++) { const m = addM(e2, i - 1); o.push({ id: 'm' + i, n: mies(m), sub: `Etap 2, miesiąc ${i} z 6`, od: m + '-01', do: eom(m), kw: 100, wyp: wyp2, po: 'e1', z: [
        { k: 'inflow', l: 'Wpływ ≥ 1000 zł', op: 'Z innego banku. Przelew z konta w ING i wpłatomat się nie liczą.' }, { k: 'txn', t: 'ile', cel: 5, l: 'Transakcje bezgotówkowe', op: 'Kartą, telefonem lub BLIK-iem. Muszą być rozliczone.' },
        { k: 'blik', l: 'Przelew BLIK na telefon', op: 'Min. 5 zł.' }, { k: 'oko600', l: 'Saldo na OKO ≥ 600 zł przez min. 1 dzień' }, { k: 'login', l: 'Logowanie do Moje ING' }] }); }
      o.push({ id: 'ref', n: 'Poleć ING', sub: 'Dodatek', od: null, do: null, kw: 100, wyp: null, z: [{ k: 'ok', l: 'Warunki polecenia spełnione', op: 'Osobny regulamin programu poleceń.' }] });
      o.push({ id: 'onet', n: 'Onet Premium na 12 miesięcy', sub: 'Dodatek', od: null, do: '2027-06-30', kw: 0, wyp: null, z: [{ k: 'ok', l: 'Kod aktywowany', op: 'Na premium.onet.pl/ing.' }] });
      return o; } },
  pekao: { bank: 'Pekao', nazwa: 'Polecaj Pekao', kolor: '#D0202E', info: 'Nagroda należy się dopiero, gdy osoba polecona też spełni swoje warunki.',
    etapy: () => [{ id: 'e1', n: 'Program poleceń', sub: 'Nagroda', od: '2026-10-05', do: '2027-01-31', kw: 100, wyp: null, z: [
      { k: 'txn', t: 'ile', cel: 10, l: 'Transakcje kartą debetową', op: 'Bezgotówkowe, kartą do Twojego konta.' },
      { k: 'login', l: 'Logowanie do PeoPay', op: 'Wystarczy jedno.' },
      { k: 'polec', l: 'Osoba polecona spełniła warunki', op: 'Konto z Twoim kodem, 10 płatności kartą i logowanie do PeoPay.' },
      { k: 'zgody', b: 1, l: 'Zgoda marketingowa utrzymana', op: 'Na informacje handlowe drogą elektroniczną.' }] }] },
  wlasna: { bank: '', nazwa: '', kolor: '#4F6BD8', info: '',
    etapy: q => { const o = [];
      if (q.jKw > 0) o.push({ id: 'start', n: 'Premia jednorazowa', sub: '', od: q.start + '-01', do: q.jDo || eom(q.start), kw: q.jKw, wyp: null, z: (q.jWar || ['Warunki spełnione']).map((l, i) => ({ k: 'w' + i, l })) });
      for (let i = 1; i <= (q.kw > 0 ? q.ile : 0); i++) { const m = addM(q.start, i - 1), z = [];
        if (q.txn > 0) z.push({ k: 'txn', t: 'ile', cel: q.txn, l: 'Transakcje bezgotówkowe' }); if (q.wplyw > 0) z.push({ k: 'inflow', l: `Wpływ ≥ ${q.wplyw} zł` }); if (q.login) z.push({ k: 'login', l: 'Logowanie do aplikacji' });
        (q.inne || []).forEach((l, j) => z.push({ k: 'i' + j, l })); if (!z.length) z.push({ k: 'ok', l: 'Warunki spełnione' });
        o.push({ id: 'm' + i, n: mies(m), sub: `Miesiąc ${i} z ${q.ile}`, od: m + '-01', do: eom(m), kw: q.kw, wyp: null, z }); }
      return o; } }
};
function spelniony(z, w) { return z.b ? w !== false : z.t === 'ile' || z.t === 'suma' ? (+w || 0) >= z.cel : z.t === 'zbior' ? z.o.filter(m => w && w[m]).length >= z.cel : !!w; }
function licz(p, dzis) {
  const e = W[p.typ].etapy(p.q), by = {};
  for (const x of e) { by[x.id] = x; x.z.forEach(z => { z.w = p.v[x.id + '.' + z.k]; z.ok = spelniony(z, z.w); }); const ob = x.z.filter(z => !z.x); x.zr = ob.filter(z => z.ok).length; x.ile = ob.length; x.war = x.zr === x.ile; x.paid = !!p.v[x.id + '.paid']; }
  for (const x of e) { x.czeka = x.war && x.po && !by[x.po].war; x.ok = x.war && !x.czeka;
    x.st = x.war ? 'ok' : x.do && x.do < dzis ? 'miss' : !x.od || x.od <= dzis ? 'now' : 'next'; }
  const s = f => e.filter(f).reduce((a, x) => a + x.kw, 0);
  return { p, e, max: s(() => 1), zd: s(x => x.ok), wyp: s(x => x.paid), str: s(x => x.st === 'miss'), kon: e.every(x => x.st === 'ok' || x.st === 'miss') };
}
function terminy(L, dzis) {
  const o = [];
  for (const c of L) for (const x of c.e) {
    if (x.st !== 'ok' && x.st !== 'miss') { x.z.forEach(z => { if (z.do && !z.ok && z.do >= dzis) o.push({ d: z.do, t: z.l, p: c.p, e: x.id, r: 'war' }); }); if (x.do) o.push({ d: x.do, t: x.id[0] === 'm' ? `Koniec miesiąca: ${x.n.toLowerCase()}` : x.n + ' – koniec', kw: x.kw, p: c.p, e: x.id, r: 'kon' }); }
    if (x.ok && x.wyp && !x.paid) o.push({ d: x.wyp, t: `Wypłata: ${x.n.toLowerCase()}`, kw: x.kw, p: c.p, e: x.id, r: 'wyp' });
  }
  return o.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
function ics(t, nazwa, teraz) {
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\r?\n/g, '\\n'), k = d => d.replace(/-/g, ''), l = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Promocje//PL','CALSCALE:GREGORIAN'];
  t.forEach(x => l.push('BEGIN:VEVENT', `UID:${x.p.id}-${x.e}-${x.r}-${k(x.d)}@promocje`, 'DTSTAMP:' + teraz, 'DTSTART;VALUE=DATE:' + k(x.d), 'DTEND;VALUE=DATE:' + k(addD(x.d, 1)), 'SUMMARY:' + e(nazwa(x.p) + ': ' + x.t), 'TRANSP:TRANSPARENT', ...(x.r === 'wyp' ? [] : ['BEGIN:VALARM','TRIGGER:-PT63H','ACTION:DISPLAY','DESCRIPTION:' + e(nazwa(x.p) + ': ' + x.t),'END:VALARM']), 'END:VEVENT'));
  l.push('END:VCALENDAR'); return l.join('\r\n') + '\r\n';
}
// plik .json z poprzedniego trackera (także starszy, z samym BNP)
function zeStarego(o) {
  const r = [], M = /^\d{4}-\d\d$/, D = /^\d{4}-\d\d-\d\d$/, b = o.bnp || (o.months ? o : null), n = x => Math.max(0, Math.min(1e6, +x || 0));
  if (b && M.test(b.startMonth) && b.months) { const v = {}; for (let i = 1; i <= 12; i++) { const m = b.months[i] || {}; if (n(m.txnCount)) v[`m${i}.txn`] = n(m.txnCount); if (m.inflow) v[`m${i}.inflow`] = true; if (m.login) v[`m${i}.login`] = true;
      const zg = ['consentEmail', 'consentPhone', 'noObjection', 'accountHolder'].map(k => !!m[k]); if (zg.some(Boolean) && !zg.every(Boolean)) v[`m${i}.zgody`] = false; } if ((b.months[12] || {}).bonus) v['bonus.saldo'] = true; r.push({ typ: 'bnp', q: { start: b.startMonth }, v }); }
  const g1 = o.ing; if (g1 && D.test(g1.appDate)) { const v = {}, s = g1.setup || {}, e = g1.e1 || {}; ['applied', 'card', 'oko', 'consent', 'refcode'].forEach(k => { if (s[k]) v['e1.' + k] = true; });
    const f = {}; Object.keys(e.inflows || {}).forEach(k => { if (M.test(k) && e.inflows[k]) f[k] = true; }); if (Object.keys(f).length) v['e1.inflows'] = f; if (n(e.txnSum)) v['e1.suma'] = n(e.txnSum); if (e.oko600) v['e1.oko600'] = true;
    for (let i = 1; i <= 6; i++) { const m = (g1.e2 || {})[i] || {}; if (n(m.txn)) v[`m${i}.txn`] = n(m.txn); ['inflow', 'blik', 'oko600', 'login'].forEach(k => { if (m[k]) v[`m${i}.${k}`] = true; }); }
    if (g1.referralDone) v['ref.ok'] = true; if (g1.onetDone) v['onet.ok'] = true; r.push({ typ: 'ing', q: { data: g1.appDate, plan: g1.plan === 'more' ? 'more' : 'go' }, v }); }
  return r;
}
g.Promo = { W, MC, mies, addD, addM, diffD, eom, licz, terminy, ics, zeStarego };
})(typeof window === 'undefined' ? globalThis : window);
