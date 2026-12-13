/* MFL Helper chat. This small loader adds the "Help Center" link to the footer and downloads the answers (chat-data.js, about 120 KB) only when the chat is opened. */
(function () {
  var LABEL = ['Help Center', 'সহায়তা কেন্দ্র'], built = false, link = null;
  function isBn() { return document.documentElement.getAttribute('lang') === 'bn'; }
  function loadData(cb) {
    if (window.MFL_CHAT) { cb(); return; }
    var sc = document.createElement('script'); sc.src = 'chat-data.js?v=37'; sc.onload = cb; document.head.appendChild(sc);
  }
  function openChat() { loadData(function () { MAIN(); if (window.MFL_CHAT_OPEN) window.MFL_CHAT_OPEN(); }); }
  function boot() {
    var fl = document.querySelector('footer .flinks');
    if (fl) {
      link = document.createElement('a'); link.href = '#help'; link.setAttribute('data-js', '1'); link.setAttribute('data-mfl-chat', '1'); link.textContent = LABEL[isBn() ? 1 : 0];
      var faq = fl.querySelector('a[href="faq.html"]'); if (faq && faq.nextSibling) fl.insertBefore(link, faq.nextSibling); else fl.appendChild(link);
      link.addEventListener('click', function (e) { e.preventDefault(); openChat(); });
      new MutationObserver(function () { if (!built) link.textContent = LABEL[isBn() ? 1 : 0]; }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      if (location.hash === '#help') openChat();
    } else loadData(MAIN);               // a few pages have no link row in the footer: they get the round chat button straight away
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  function MAIN() {
    if (built) return; var D = window.MFL_CHAT; if (!D) return; built = true;

  var BN = /[\u0980-\u09ff]/;

  /* ================================================================ keyword matching */
  function norm(s) {
    return ' ' + String(s || '').toLowerCase().replace(/[\u200c\u200d]/g, '').replace(/[^a-z0-9\u0980-\u09ff\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }
  var prepared = D.items.map(function (it) {
    return { it: it, keys: it.k.map(function (p) { var n = norm(p); return { n: n, bn: BN.test(p), w: n.trim().split(' ').length }; }).filter(function (x) { return x.n.trim(); }) };
  });
  function scoreOf(qn, p) {
    var s = 0;
    p.keys.forEach(function (k) {
      var hit;
      if (k.bn || (k.w === 1 && k.n.trim().length >= 4)) hit = qn.indexOf(' ' + k.n.trim()) >= 0;   /* words may carry endings (refund / refundable, ফি / ফিতে): only the left edge must match */
      else hit = qn.indexOf(k.n) >= 0;
      if (hit) s += k.w === 1 ? 2 : k.w * 2;
    });
    return s;
  }
  function find(q) {
    var qn = norm(q), list = [];
    prepared.forEach(function (p) { var s = scoreOf(qn, p); if (s > 0) list.push({ it: p.it, s: s }); });
    list.sort(function (a, b) { return b.s - a.s; });
    if (!list.length || list[0].s < 2) return { best: null, related: list.slice(0, 3).map(function (x) { return x.it; }) };
    var ties = list.filter(function (x) { return x.s === list[0].s; }).length;
    if (list[0].s === 2 && ties >= 3) return { best: null, related: list.slice(0, 3).map(function (x) { return x.it; }) };   /* only vague one-word hits, so ask instead of guessing */
    return { best: list[0].it, score: list[0].s, related: list.slice(1, 3).filter(function (x) { return x.s >= 2 && x.s >= list[0].s - 2; }).map(function (x) { return x.it; }) };
  }

  /* ================================================================ helpers */
  function isBn() { return document.documentElement.getAttribute('lang') === 'bn'; }
  function latinDigits(s) { return String(s).replace(/[\u09e6-\u09ef]/g, function (d) { return String(d.charCodeAt(0) - 0x09e6); }); }
  function bnDigits(s) { return String(s).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); }
  function isNum(v) { return /^\d+$/.test(String(v == null ? '' : v)); }
  function fmtDateTime(iso, bn) {
    try {
      var d = new Date(iso); if (isNaN(d)) return '';
      var s = d.toLocaleString(bn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka' });
      return bn ? s : s.replace(' at ', ', ') + ' (Bangladesh time)';
    } catch (e) { return ''; }
  }
  function fill(t, bn) {
    var C = typeof CONFIG !== 'undefined' ? CONFIG : {}, df = D.defaults || {};
    var f = C.fees || {}, cap = C.capacity || {}, dfee = df.fees || {};
    function money(n) { n = n || 0; return n ? '\u09f3' + (bn ? bnDigits(n) : n) : (bn ? 'ঘোষণা হবে' : 'to be announced'); }
    var map = {
      FEE_P: money(f.Player || dfee.Player), FEE_G: money(f.Goalkeeper || dfee.Goalkeeper), FEE_C: money(f.Captain || dfee.Captain),
      OPEN: fmtDateTime(C.opensAt || df.opensAt, bn) || (bn ? 'ঘোষিত তারিখ' : 'the announced date'),
      CLOSE: fmtDateTime(C.closesAt || df.closesAt, bn) || (bn ? 'ঘোষিত তারিখ' : 'the announced date'),
      SLOTS: (function () { var n = cap.Total || df.slots || 64; return bn ? bnDigits(n) : n; })(),
      CONTACT: C.contactName || (bn ? 'আয়োজক' : 'the organiser'),
      EMAIL: C.contactEmail || 'mfl.official2021@gmail.com'
    };
    return t.replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  }
  function t2(pair) { return isBn() ? pair[1] : pair[0]; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function linkify(parent, text) {
    String(text).split(/(https?:\/\/[^\s]+)/).forEach(function (part) {
      if (/^https?:\/\//.test(part)) { var a = el('a', '', part); a.href = part; a.target = '_blank'; a.rel = 'noopener'; parent.appendChild(a); }
      else if (part) parent.appendChild(document.createTextNode(part));
    });
  }

  /* ================================================================ match lookup */
  var MONTHS = { jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
    'জানুয়ারি': 0, 'জানুয়ারী': 0, 'ফেব্রুয়ারি': 1, 'ফেব্রুয়ারী': 1, 'মার্চ': 2, 'এপ্রিল': 3, 'মে': 4, 'জুন': 5, 'জুলাই': 6, 'আগস্ট': 7, 'আগষ্ট': 7, 'সেপ্টেম্বর': 8, 'অক্টোবর': 9, 'নভেম্বর': 10, 'ডিসেম্বর': 11 };
  function monthOf(w) {
    if (MONTHS[w] !== undefined) return MONTHS[w];
    if (BN.test(w)) for (var k in MONTHS) if (BN.test(k) && k.length >= 3 && w.indexOf(k) === 0) return MONTHS[k];   /* অক্টোবরে, মের ... */
    return undefined;
  }
  function dhakaToday() { var d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Dhaka' })); return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() }; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function parseDate(q) {
    q = latinDigits(String(q).toLowerCase());
    var m, re, t = dhakaToday();
    if (/\b(today|aj|ajke)\b|আজ/.test(q)) return t;
    if (/\b(tomorrow|agamikal|agami kal)\b|আগামীকাল|আগামী কাল/.test(q)) { var x = new Date(t.y, t.m, t.d + 1); return { y: x.getFullYear(), m: x.getMonth(), d: x.getDate() }; }
    if (/\b(yesterday|gotokal)\b|গতকাল/.test(q)) { var z = new Date(t.y, t.m, t.d - 1); return { y: z.getFullYear(), m: z.getMonth(), d: z.getDate() }; }
    if ((m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(q))) return { y: +m[1], m: +m[2] - 1, d: +m[3] };
    if ((m = /\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?\b/.exec(q))) return { d: +m[1], m: +m[2] - 1, y: m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : null };
    re = /(\d{1,2})\s*(?:st|nd|rd|th)?\s*(?:of\s+)?([a-z\u0980-\u09ff]{2,12})(?:\s*,?\s*(\d{4}))?/g;
    while ((m = re.exec(q))) { var mo = monthOf(m[2]); if (mo !== undefined) return { d: +m[1], m: mo, y: m[3] ? +m[3] : null }; }
    re = /([a-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?/g;
    while ((m = re.exec(q))) { var mo2 = monthOf(m[1]); if (mo2 !== undefined) return { d: +m[2], m: mo2, y: m[3] ? +m[3] : null }; }
    return null;
  }
  function scorers(t) {
    return String(t || '').split(/\n+/).map(function (l) {
      l = l.trim(); if (!l) return '';
      var x = /^(.*?)[\s\-\u2013:x\u00d7]*\(?(\d{1,2})\)?$/.exec(l);
      return (x && x[1].trim()) ? x[1].trim() + ' ' + pad2(+x[2]) : l;
    }).filter(Boolean).join(', ');
  }
  function allMatches() {
    var out = [];
    try {
      if (window.MFL_items) (window.MFL_items('s7schedule') || []).forEach(function (m) {
        out.push({ season: 7, no: m.no, stage: m.stage || '', home: m.home, away: m.away, hs: m.hs, as: m['as'], hp: m.hp, ap: m.ap, sh: m.sh, sa: m.sa, motm: m.motm, date: m.date, time: m.time, venue: m.venue, referee: m.referee, note: '' });
      });
    } catch (e) {}
    (D.s6 || []).forEach(function (m) { out.push({ season: 6, no: m.no, stage: m.stage, home: m.home, away: m.away, hs: m.hs, as: m['as'], hp: m.hp, ap: m.ap, sh: m.sh, sa: m.sa, motm: '', date: m.date, time: m.time, venue: '', referee: '', note: m.note }); });
    return out;
  }
  function tkey(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function teamsIn(q, U) {
    var qt = norm(q).trim().split(' '), seen = {}, names = [], tokenCount = {};
    U.forEach(function (m) { [m.home, m.away].forEach(function (n) { if (n && !seen[tkey(n)]) { seen[tkey(n)] = 1; names.push(n); } }); });
    names.forEach(function (n) { norm(n).trim().split(' ').forEach(function (w) { tokenCount[w] = (tokenCount[w] || 0) + 1; }); });
    var hit = [];
    names.forEach(function (n) {
      var toks = norm(n).trim().split(' '), all = toks.every(function (w) { return qt.indexOf(w) >= 0; });
      var uniq = toks.some(function (w) { return w.length >= 4 && tokenCount[w] === 1 && qt.indexOf(w) >= 0; });
      if (all || uniq) hit.push(tkey(n));
    });
    return hit;
  }
  function parseMatchQuery(q, force) {
    var ql = latinDigits(String(q).toLowerCase()), U = allMatches();
    var words = /\b(match|matches|game|fixture|fixtures|result|score|goal|goals|scorer|scorers|referee|vs|versus|played|khela|khelar|kheli)\b|ম্যাচ|খেলা|খেলার|ফলাফল|স্কোর|গোল|রেফারি|বনাম/.test(ql);
    var date = parseDate(q), teams = teamsIn(q, U), tokens = norm(q).trim().split(' ').length, m;
    var num = (m = /(?:match|ম্যাচ|\bm|game)\s*(?:no\.?|number|#|নং|নম্বর)?\s*(\d{1,2})\b/.exec(ql)) ? +m[1] : null;
    var season = /season\s*6|\bs6\b|সিজন\s*6/.test(ql) ? 6 : (/season\s*7|\bs7\b|সিজন\s*7/.test(ql) ? 7 : null);
    var stage = /semi|সেমি/.test(ql) ? 'semi' : (/\bfinal\b|ফাইনাল/.test(ql) ? 'final' : (/\bgroup\b|গ্রুপ/.test(ql) ? 'group' : null));
    var rel = /\b(next|upcoming|porer)\b.*(match|game|khela)|পরের\s*ম্যাচ|আগামী\s*ম্যাচ/.test(ql) ? 'next' : (/\b(last|latest|recent|previous)\b.*(match|game|result)|শেষ\s*ম্যাচ|সর্বশেষ/.test(ql) ? 'last' : null);
    var filters = !!(date || num !== null || teams.length || stage || rel);
    if (!filters) return null;
    var triggered = force ? true : ((words || teams.length || (stage && tokens <= 3)) && (stage ? (words || teams.length || tokens <= 3) : true));
    if (!triggered) return null;
    var list = U.slice();
    if (season) list = list.filter(function (x) { return x.season === season; });
    if (date) list = list.filter(function (x) { var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x.date || ''); return p && +p[3] === date.d && +p[2] - 1 === date.m && (!date.y || +p[1] === date.y); });
    if (teams.length >= 2) list = list.filter(function (x) { return teams.indexOf(tkey(x.home)) >= 0 && teams.indexOf(tkey(x.away)) >= 0; });
    else if (teams.length === 1) list = list.filter(function (x) { return tkey(x.home) === teams[0] || tkey(x.away) === teams[0]; });
    if (stage) list = list.filter(function (x) { var s = String(x.stage).toLowerCase(); return stage === 'final' ? s === 'final' : s.indexOf(stage) >= 0; });
    if (num !== null && !date) list = list.filter(function (x) { return +x.no === num; });
    var t = dhakaToday(), today = t.y + '-' + pad2(t.m + 1) + '-' + pad2(t.d);
    if (rel === 'next') list = U.filter(function (x) { return x.season === 7 && x.date >= today && !(isNum(x.hs) && isNum(x['as'])); });
    if (rel === 'last') { list = U.filter(function (x) { return isNum(x.hs) && isNum(x['as']); }); list.sort(function (a, b) { return (a.date + a.season).localeCompare(b.date + b.season); }); list = list.slice(-1); }
    list.sort(function (a, b) { return String(a.date || '9').localeCompare(String(b.date || '9')) || timeKey(a.time) - timeKey(b.time) || (+a.no || 0) - (+b.no || 0); });
    if (rel === 'next') list = list.slice(0, 1);
    var names = []; U.forEach(function (x) { [x.home, x.away].forEach(function (n) { if (n && teams.indexOf(tkey(n)) >= 0 && names.indexOf(n) < 0) names.push(n); }); });
    return { list: list, anySeven: U.some(function (x) { return x.season === 7; }), teamOnly: !!teams.length && !words && !date && num === null && !stage && !rel, teamNames: names };
  }
  function timeKey(t) {
    var m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i.exec(t || ''); if (!m) return 9999;
    var h = +m[1], mi = +(m[2] || 0), ap = (m[3] || '').toLowerCase(); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; return h * 60 + mi;
  }
  var LBL = {
    match: ['Match', 'ম্যাচ'], s6: ['Season 6', 'সিজন ৬'], s7: ['Season 7', 'সিজন ৭'], goals: ['Goals', 'গোল'], pens: ['Penalties', 'পেনাল্টি'], motm: ['Man of the Match', 'ম্যাচ সেরা'],
    ref: ['Referee', 'রেফারি'], when: ['Date and time', 'তারিখ ও সময়'], where: ['Venue', 'মাঠ'], np: ['Not published', 'প্রকাশ করা হয়নি'], vs: ['vs', 'বনাম'],
    notyet: ['Result not published yet.', 'ফলাফল এখনো প্রকাশ করা হয়নি।'], upcoming: ['This match has not been played yet.', 'এই ম্যাচ এখনো খেলা হয়নি।'], tba: ['To be announced', 'ঘোষণা করা হবে']
  };
  function dayText(iso, bn) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!p) return bn ? 'ঘোষণা করা হবে' : 'To be announced';
    try { return new Date(+p[1], +p[2] - 1, +p[3]).toLocaleDateString(bn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return iso; }
  }
  function matchCard(m, bn) {
    var L = function (k) { return LBL[k][bn ? 1 : 0]; }, c = el('div', 'mc-card'), t = dhakaToday(), today = t.y + '-' + pad2(t.m + 1) + '-' + pad2(t.d);
    var played = isNum(m.hs) && isNum(m['as']);
    c.appendChild(el('div', 'mc-card-h', L(m.season === 6 ? 's6' : 's7') + ' \u00b7 ' + L('match') + (m.no ? ' ' + m.no : '') + (m.stage ? ' \u00b7 ' + m.stage : '')));
    c.appendChild(el('div', 'mc-card-s', (m.home || 'TBA') + (played ? '  ' + m.hs + ' \u2013 ' + m['as'] + '  ' : '  ' + L('vs') + '  ') + (m.away || 'TBA')));
    function line(label, text) { var p = el('p'); p.appendChild(el('b', '', label + ': ')); p.appendChild(document.createTextNode(text)); c.appendChild(p); }
    line(L('when'), dayText(m.date, bn) + (m.time ? ', ' + m.time : ''));
    if (m.season === 7 || m.venue) line(L('where'), m.venue || L('tba'));
    if (played) {
      var hg = scorers(m.sh), ag = scorers(m.sa), g = [];
      if (hg) g.push(m.home + ' \u2014 ' + hg); if (ag) g.push(m.away + ' \u2014 ' + ag);
      line(L('goals'), g.length ? g.join(' \u00b7 ') : (m.note ? m.note : '0'));
      if (isNum(m.hp) && isNum(m.ap)) line(L('pens'), m.home + ' ' + m.hp + ' \u2013 ' + m.ap + ' ' + m.away);
      if (m.note && g.length) line(bn ? 'নোট' : 'Note', m.note);
    } else c.appendChild(el('p', '', (m.date && m.date < today) ? L('notyet') : L('upcoming')));
    line(L('motm'), m.motm ? m.motm : L('np'));
    line(L('ref'), m.referee ? m.referee : L('np'));
    return c;
  }


  /* ================================================================ short keyword questions, live content and people */
  var FILL = norm(' what whats is are the a an of about tell me show see open go to please pls page tab site section link info information details detail who which where can i you give my ki kothay dekhao dekhabe dekhan koro kor ta ti er amake amar sompokke somporke bolo bolun কী কি কে কোথায় দেখাও দেখান দেখাবে আমাকে এর টা টি পেজ ট্যাব সাইট সম্পর্কে বলো বলুন ').trim().split(' ');
  function coreOf(q) { return norm(q).trim().split(' ').filter(function (t) { return t && FILL.indexOf(t) < 0; }).join(' '); }
  var aliasList = [];
  (D.aliases || []).forEach(function (e) { e.a.forEach(function (a) { var k = norm(a).trim(), c = coreOf(a); aliasList.push({ keys: c && c !== k ? [k, c] : [k], e: e, len: k.length }); }); });
  function aliasFind(q) {
    var raw = norm(q).trim(), core = coreOf(q), toks = raw.split(' ').length, best = null, bw = 0;
    aliasList.forEach(function (x) {
      x.keys.forEach(function (k) {
        var w = 0;
        if (k === core || k === raw) w = 100 + x.len;
        else if (toks <= 4 && (k.split(' ').length >= 2 || k.length >= 6) && (' ' + raw + ' ').indexOf(' ' + k + ' ') >= 0) w = 50 + x.len;
        if (w > bw) { bw = w; best = x.e; }
      });
    });
    return best ? { e: best, w: bw } : null;
  }
  function itemById(id) { return D.items.filter(function (x) { return x.id === id; })[0]; }
  function live(key) { try { return (window.MFL_items && window.MFL_items(key)) || []; } catch (e) { return []; } }
  function allNews() {
    var out = (D.news || []).map(function (n) { return { date: n.date, title: n.title, body: n.body || [] }; });
    live('news').forEach(function (n) { out.push({ date: n.date || '', title: n.title || '', body: String(n.summary || '').split(/\n+/).filter(Boolean), link: n.link }); });
    out.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    return out;
  }

  /* people: committee members + Season 6 players. Same name for several people -> the visitor chooses. */
  function candidates(q) {
    var core = coreOf(q).split(' ').filter(function (t) { return t && ['player', 'card', 'id', 'digital', 'profile', 'hub', 'stats', 'goals', 'goal', 'player\u0987'].indexOf(t) < 0; });
    if (!core.length || core.length > 3 || core.join('').length < 3) return [];
    function hit(text) { var toks = norm(text).trim().split(' '); return core.every(function (t) { return toks.some(function (w) { return w === t || (t.length >= 3 && w.indexOf(t) === 0); }); }); }
    var players = D.players || [], out = [], usedPlayer = {};
    (D.people || []).forEach(function (pe) {
      if (!hit(pe.names.join(' ') + ' ' + pe.full)) return;
      var pl = players.filter(function (p) { return tkey(p.fullName) === tkey(pe.full); })[0];
      if (pl) usedPlayer[pl.playerId] = 1;
      out.push({ person: pe, player: pl || null });
    });
    players.forEach(function (p) { if (!usedPlayer[p.playerId] && hit((p.name || '') + ' ' + (p.fullName || ''))) out.push({ person: null, player: p }); });
    return out;
  }
  function candLabel(c, bn) {
    if (c.team) return c.team + ' \u2014 ' + (bn ? 'টিম (ম্যাচ দেখুন)' : 'team (see its matches)');
    var p = c.player, name = c.person ? c.person.full : (p.fullName || p.name);
    var extra = c.person ? (bn ? c.person.role[1] : c.person.role[0]) : (p.teamName + ' (' + (bn ? 'সিজন ৬' : 'Season 6') + ')');
    return name + ' \u2014 ' + extra;
  }
  function roleText(p, bn) { var r = (p.roles && p.roles.length) ? p.roles.join(', ') : (bn ? 'খেলোয়াড়' : 'Player'); return r; }

  /* ================================================================ styles */
  var accent = '#d8ad4b';
  try { var v = getComputedStyle(document.documentElement).getPropertyValue('--gold2').trim() || getComputedStyle(document.documentElement).getPropertyValue('--gold').trim(); if (v) accent = v; } catch (e) {}
  var css = '.mc-fab{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);z-index:9990;width:58px;height:58px;border-radius:50%;border:2px solid ' + accent + ';background:#1a0f0f;color:' + accent + ';font-size:26px;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.5);display:grid;place-items:center}' +
    '.mc-fab:hover{filter:brightness(1.15)}.mc-fab:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '.mc-panel{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);z-index:9991;width:390px;max-width:calc(100vw - 24px);height:min(620px,calc(100vh - 32px));background:#140c0c;color:#f4ece4;border:1px solid #4a3418;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.65);display:none;flex-direction:column;overflow:hidden;font:15px/1.55 "Hind Siliguri",Inter,Arial,sans-serif}' +
    '.mc-panel.open{display:flex}' +
    '.mc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;background:linear-gradient(135deg,#3a0c10,#1a0f0f);border-bottom:1px solid #4a3418}' +
    '.mc-head b{font-size:16px;color:' + accent + '}.mc-x{background:none;border:0;color:#f4ece4;font-size:24px;line-height:1;cursor:pointer;min-width:40px;min-height:40px}' +
    '.mc-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}' +
    '.mc-m{max-width:92%;padding:9px 12px;border-radius:14px;word-wrap:break-word;overflow-wrap:anywhere}' +
    '.mc-m p{margin:0 0 6px}.mc-m p:last-child{margin:0}' +
    '.mc-u{align-self:flex-end;background:' + accent + ';color:#1a0f0f;border-bottom-right-radius:4px;font-weight:600}' +
    '.mc-b{align-self:flex-start;background:#251818;border:1px solid #3a2a2a;border-bottom-left-radius:4px}' +
    '.mc-b a{color:' + accent + ';text-decoration:underline}.mc-b a.mc-go{color:#1a0f0f;text-decoration:none;display:inline-flex;align-items:center}' +
    '.mc-card{margin:8px 0 0;padding:10px 12px;border:1px solid #4a3418;border-radius:12px;background:#1b1111}' +
    '.mc-card-h{font-size:11.5px;letter-spacing:.8px;text-transform:uppercase;color:' + accent + ';font-weight:700}' +
    '.mc-card-s{font:700 18px/1.3 Oswald,"Hind Siliguri",Arial,sans-serif;margin:4px 0 8px;color:#fff}' +
    '.mc-card p{font-size:14px;margin:0 0 4px}.mc-card b{color:#e9dccd}' +
    '.mc-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}' +
    '.mc-chip,.mc-lang,.mc-go{font:inherit;font-size:13px;background:transparent;color:' + accent + ';border:1px solid #6d5425;border-radius:999px;padding:6px 12px;cursor:pointer;min-height:34px}' +
    '.mc-chip:hover,.mc-lang:hover,.mc-go:hover{background:rgba(216,173,75,.15)}' +
    '.mc-go{background:' + accent + ';color:#1a0f0f;font-weight:700;border-color:' + accent + '}' +
    '.mc-foot{border-top:1px solid #3a2a2a;padding:8px 10px 10px;background:#120a0a}' +
    '.mc-form{display:flex;gap:8px}.mc-in{flex:1;min-width:0;font:inherit;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid #4a3418;background:#1d1212;color:#f4ece4}' +
    '.mc-in:focus{outline:2px solid ' + accent + '}.mc-send{font:inherit;font-weight:700;border:0;border-radius:12px;background:' + accent + ';color:#1a0f0f;padding:0 16px;min-height:44px;cursor:pointer}' +
    '.mc-note{margin:6px 2px 0;font-size:11.5px;color:#a89a8e}' +
    '@media(max-width:900px){.mc-fab{bottom:calc(env(safe-area-inset-bottom,0px) + 88px);right:12px}.mc-panel{left:8px;right:8px;width:auto;max-width:none;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);height:min(84vh,680px)}}' +
    '@media(prefers-reduced-motion:no-preference){.mc-panel.open{animation:mcin .15s ease-out}@keyframes mcin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}}';

  /* ================================================================ widget */
  function build() {
    var st = el('style'); st.textContent = css; document.head.appendChild(st);
    var fab = el('button', 'mc-fab', '\uD83D\uDCAC'); fab.type = 'button';
    var panel = el('div', 'mc-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'false');
    var head = el('div', 'mc-head'), title = el('b'), close = el('button', 'mc-x', '\u00d7'); close.type = 'button';
    head.appendChild(title); head.appendChild(close);
    var msgs = el('div', 'mc-msgs'); msgs.setAttribute('aria-live', 'polite');
    var foot = el('div', 'mc-foot'), form = el('form', 'mc-form'), inp = el('input', 'mc-in'), send = el('button', 'mc-send'), note = el('div', 'mc-note');
    inp.type = 'text'; inp.autocomplete = 'off'; inp.maxLength = 200; send.type = 'submit';
    form.appendChild(inp); form.appendChild(send); foot.appendChild(form); foot.appendChild(note);
    panel.appendChild(head); panel.appendChild(msgs); panel.appendChild(foot);
    document.body.appendChild(panel);

    /* the "Help Center" link in the footer was added by the loader above */
    var footLink = document.querySelector('a[data-mfl-chat]');
    if (D.floating || !footLink) document.body.appendChild(fab);

    var started = false;
    function ui() {
      title.textContent = t2(D.title); inp.placeholder = isBn() ? 'আপনার প্রশ্ন লিখুন…' : 'Type your question…';
      send.textContent = isBn() ? 'পাঠান' : 'Send'; note.textContent = t2(D.note);
      fab.setAttribute('aria-label', isBn() ? 'চ্যাট খুলুন' : 'Open chat'); close.setAttribute('aria-label', isBn() ? 'বন্ধ করুন' : 'Close chat');
      panel.setAttribute('aria-label', t2(D.title)); if (footLink) footLink.textContent = t2(D.footerLabel);
    }
    function scroll() { msgs.scrollTop = msgs.scrollHeight; }
    function user(text) { msgs.appendChild(el('div', 'mc-m mc-u', text)); scroll(); }
    function chipsRow(list) {
      var row = el('div', 'mc-row');
      list.forEach(function (c) {
        var label = t2(c), b = el('button', 'mc-chip', label); b.type = 'button';
        b.addEventListener('click', function () { var it = D.items.filter(function (x) { return x.id === c[2]; })[0]; user(label); if (it) reply(it, []); });
        row.appendChild(b);
      });
      return row;
    }
    function chipLabel(it) {
      var hit = D.chips.filter(function (c) { return c[2] === it.id; })[0];
      if (hit) return t2(hit);
      return (isBn() ? it.bn : it.en).replace(/\{\w+\}/g, '').split(/[.\n:]/)[0].slice(0, 46);
    }
    function linkBtn(href, label) { var a = el('a', 'mc-go', label); a.href = href; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; }
    function reply(it, related, qBn) {
      var m = el('div', 'mc-m mc-b'), body = el('div'), row = el('div', 'mc-row'), bn = qBn === undefined ? isBn() : qBn;
      m.appendChild(body); m.appendChild(row);
      function paint() {
        body.textContent = '';
        fill(bn ? it.bn : it.en, bn).split('\n').forEach(function (line) { var p = el('p'); linkify(p, line); body.appendChild(p); });
        row.textContent = '';
        if (it.link) row.appendChild(linkBtn(it.link[0], bn ? it.link[2] : it.link[1]));
        var lg = el('button', 'mc-lang', bn ? 'English' : 'বাংলায় দেখুন'); lg.type = 'button'; lg.addEventListener('click', function () { bn = !bn; paint(); scroll(); }); row.appendChild(lg);
      }
      paint();
      if (related && related.length) {
        var rel = el('div', 'mc-row');
        related.forEach(function (r) { var lab = chipLabel(r), b = el('button', 'mc-chip', lab); b.type = 'button'; b.addEventListener('click', function () { user(lab); reply(r, []); }); rel.appendChild(b); });
        m.appendChild(rel);
      }
      msgs.appendChild(m); scroll();
    }
    function replyMatches(res, qBn) {
      var m = el('div', 'mc-m mc-b'), body = el('div'), row = el('div', 'mc-row'), bn = qBn === undefined ? isBn() : qBn, list = res.list;
      m.appendChild(body); m.appendChild(row);
      function paint() {
        body.textContent = ''; row.textContent = '';
        if (!list.length) {
          body.appendChild(el('p', '', bn ? 'এই তথ্যের কোনো ম্যাচ খুঁজে পেলাম না।' + (res.anySeven ? '' : ' সিজন ৭-এর সময়সূচি হয়তো এখনো প্রকাশ হয়নি।') + ' তারিখ (যেমন "29 May"), দুই টিমের নাম বা "match 4" লিখে দেখুন।' : 'I could not find a match for that.' + (res.anySeven ? '' : ' The Season 7 schedule may not be published yet.') + ' Try a date like "29 May", two team names, or "match 4".'));
          row.appendChild(linkBtn('schedule.html', bn ? 'Schedule পেজ' : 'Schedule page')); row.appendChild(linkBtn('results.html', bn ? 'Results পেজ' : 'Results page'));
        } else if (list.length > 4) {
          body.appendChild(el('p', '', bn ? list.length + 'টি ম্যাচ পাওয়া গেছে। একটার বিস্তারিত দেখতে তারিখ বা ম্যাচ নম্বর লিখুন, যেমন "29 May" বা "match 4":' : list.length + ' matches found. For the full details of one, add a date or a match number, for example "29 May" or "match 4":'));
          list.forEach(function (x) {
            var p = el('p', '', (x.season === 6 ? 'S6' : 'S7') + ' \u00b7 ' + dayText(x.date, bn) + ' \u00b7 ' + x.home + (isNum(x.hs) ? ' ' + x.hs + '\u2013' + x['as'] + ' ' : ' ' + (bn ? 'বনাম' : 'vs') + ' ') + x.away); body.appendChild(p);
          });
          row.appendChild(linkBtn('results.html', bn ? 'Results পেজ' : 'Results page'));
        } else {
          list.forEach(function (x) { body.appendChild(matchCard(x, bn)); });
          row.appendChild(linkBtn(list.every(function (x) { return x.season === 6; }) ? 'results.html' : 'schedule.html', bn ? 'সব ম্যাচ দেখুন' : 'See all matches'));
        }
        var lg = el('button', 'mc-lang', bn ? 'English' : 'বাংলায় দেখুন'); lg.type = 'button'; lg.addEventListener('click', function () { bn = !bn; paint(); scroll(); }); row.appendChild(lg);
      }
      paint(); msgs.appendChild(m); scroll();
    }
    /* ---- replies built from live content ---- */
    function replyDyn(paint, qBn) {
      var m = el('div', 'mc-m mc-b'), body = el('div'), row = el('div', 'mc-row'), bn = qBn === undefined ? isBn() : qBn;
      m.appendChild(body); m.appendChild(row);
      function draw() {
        body.textContent = ''; row.textContent = ''; paint(bn, body, row);
        var lg = el('button', 'mc-lang', bn ? 'English' : 'বাংলায় দেখুন'); lg.type = 'button'; lg.addEventListener('click', function () { bn = !bn; draw(); scroll(); }); row.appendChild(lg);
      }
      draw(); msgs.appendChild(m); scroll();
    }
    function para(body, text, bold) { var p = el('p'); if (bold) p.appendChild(el('b', '', text)); else linkify(p, text); body.appendChild(p); }
    function list(body, lines) { lines.forEach(function (l) { para(body, l); }); }
    function dRow(m, bn) { return (m.season === 6 ? 'S6' : 'S7') + ' \u00b7 ' + dayText(m.date, bn) + (m.time ? ' ' + m.time : '') + ' \u00b7 ' + m.home + (isNum(m.hs) ? ' ' + m.hs + '\u2013' + m['as'] + ' ' : ' ' + (bn ? 'বনাম' : 'vs') + ' ') + m.away; }
    function showUpdates(q, qBn) {
      var latest = /latest|recent|\bnew\b|\blast\b|নতুন|সর্বশেষ|শেষ/.test(String(q).toLowerCase());
      replyDyn(function (bn, body, row) {
        var news = allNews();
        if (!news.length) { para(body, bn ? 'এখনো কোনো আপডেট নেই।' : 'There are no updates yet.'); }
        else if (latest) {
          var n = news[0]; para(body, n.title, true); para(body, dayText(n.date, bn)); n.body.forEach(function (t) { para(body, t); });
          if (n.link && /^https?:/.test(n.link)) row.appendChild(linkBtn(n.link, bn ? 'আরও পড়ুন' : 'Read more'));
          if (news.length > 1) { para(body, bn ? 'আগের আপডেট:' : 'Earlier updates:', true); list(body, news.slice(1, 4).map(function (x) { return dayText(x.date, bn) + ' \u00b7 ' + x.title; })); }
        } else {
          para(body, bn ? 'সর্বশেষ আপডেটগুলো:' : 'Latest updates:', true);
          list(body, news.slice(0, 6).map(function (x) { return dayText(x.date, bn) + ' \u00b7 ' + x.title; }));
          para(body, bn ? 'সবচেয়ে নতুনটা পুরো পড়তে "latest update" লিখুন।' : 'Type "latest update" to read the newest one in full.');
        }
        row.insertBefore(linkBtn('updates.html', bn ? 'Updates পেজ খুলুন' : 'Open the Updates page'), row.firstChild);
      }, qBn);
    }
    function showTeams(q, qBn) {
      var ql = latinDigits(String(q).toLowerCase()), only6 = /season\s*6|\bs6\b|সিজন\s*6/.test(ql), only7 = /season\s*7|\bs7\b|সিজন\s*7/.test(ql);
      replyDyn(function (bn, body, row) {
        if (!only6) {
          var t7 = live('s7teams');
          para(body, bn ? 'সিজন ৭-এর টিম:' : 'Season 7 teams:', true);
          para(body, t7.length ? t7.map(function (t) { return t.name + (t.group ? ' (' + (bn ? 'গ্রুপ ' : 'Group ') + t.group + ')' : ''); }).join(', ') : (bn ? 'ঘোষণা করা হবে (লটারির পর)।' : 'To be announced (after the lottery).'));
        }
        if (!only7) {
          var t6 = D.teams6 || [], groups = {};
          t6.forEach(function (t) { (groups[t.group] = groups[t.group] || []).push(t.name); });
          para(body, bn ? 'সিজন ৬-এর টিম (৮টি):' : 'Season 6 teams (8):', true);
          Object.keys(groups).sort().forEach(function (g) { para(body, (bn ? 'গ্রুপ ' : 'Group ') + g + ': ' + groups[g].join(', ')); });
        }
        row.insertBefore(linkBtn('teams.html', bn ? 'Teams পেজ খুলুন' : 'Open the Teams page'), row.firstChild);
      }, qBn);
    }
    function showSchedule(q, qBn) {
      replyDyn(function (bn, body, row) {
        var up = allMatches().filter(function (x) { return x.season === 7 && !(isNum(x.hs) && isNum(x['as'])); });
        up.sort(function (a, b) { return String(a.date || '9').localeCompare(String(b.date || '9')) || timeKey(a.time) - timeKey(b.time); });
        if (up.length) { para(body, bn ? 'সিজন ৭-এর আসন্ন ম্যাচ:' : 'Upcoming Season 7 matches:', true); list(body, up.slice(0, 6).map(function (x) { return dRow(x, bn); })); para(body, bn ? 'একটা ম্যাচের পুরো তথ্য জানতে তারিখ বা দুই টিমের নাম লিখুন।' : 'For the full details of one match, type its date or the two team names.'); }
        else para(body, bn ? 'সিজন ৭-এর সময়সূচি এখনো প্রকাশ হয়নি, ঘোষণা করা হবে। সিজন ৬-এর সময়সূচি Schedule পেজে আর্কাইভে আছে।' : 'The Season 7 schedule is not published yet and will be announced. The Season 6 schedule is in the archive on the Schedule page.');
        row.insertBefore(linkBtn('schedule.html', bn ? 'Schedule পেজ খুলুন' : 'Open the Schedule page'), row.firstChild);
      }, qBn);
    }
    function showResults(q, qBn) {
      replyDyn(function (bn, body, row) {
        var done = allMatches().filter(function (x) { return x.season === 7 && isNum(x.hs) && isNum(x['as']); });
        done.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        if (done.length) { para(body, bn ? 'সিজন ৭-এর সর্বশেষ ফলাফল:' : 'Latest Season 7 results:', true); list(body, done.slice(0, 6).map(function (x) { return dRow(x, bn); })); para(body, bn ? 'একটা ম্যাচের পুরো তথ্য জানতে তারিখ বা দুই টিমের নাম লিখুন।' : 'For the full details of one match, type its date or the two team names.'); }
        else para(body, bn ? 'সিজন ৭ এখনো শুরু হয়নি, তাই কোনো ফলাফল নেই। সিজন ৬-এর (সর্বশেষ সমাপ্ত সিজন) সব ফলাফল Results পেজে আছে। চ্যাম্পিয়ন: Iron Titans।' : 'Season 7 has not started, so there are no results yet. All Season 6 results (the latest completed season) are on the Results page. Champion: Iron Titans.');
        row.insertBefore(linkBtn('results.html', bn ? 'Results পেজ খুলুন' : 'Open the Results page'), row.firstChild);
      }, qBn);
    }
    function showAwards(q, qBn) {
      var aw = live('s7awards');
      if (!aw.length) { reply(itemById('awards'), [], qBn); return; }
      replyDyn(function (bn, body, row) {
        para(body, bn ? 'সিজন ৭-এর পুরস্কার:' : 'Season 7 awards:', true);
        list(body, aw.map(function (a) { return a.title + ' \u2014 ' + (a.winner || 'TBA') + (a.note ? ' (' + a.note + ')' : ''); }));
        row.insertBefore(linkBtn('awards.html', bn ? 'Awards পেজ খুলুন' : 'Open the Awards page'), row.firstChild);
      }, qBn);
    }
    function showPage(pg, qBn) {
      replyDyn(function (bn, body, row) {
        para(body, bn ? 'এই যে ' + pg[2] + ' পেজ।' : 'Here is the ' + pg[1] + ' page.');
        row.appendChild(linkBtn(pg[0], bn ? pg[2] + ' খুলুন' : 'Open ' + pg[1]));
      }, qBn);
    }
    function showCandidate(c, qBn) {
      replyDyn(function (bn, body, row) {
        var p = c.player, pe = c.person;
        para(body, pe ? pe.full : (p.fullName || p.name), true);
        if (pe) { para(body, bn ? pe.role[1] : pe.role[0]); if (bn ? pe.bn : pe.en) para(body, bn ? pe.bn : pe.en); }
        if (p) {
          para(body, (bn ? 'সিজন ৬ খেলোয়াড়: ' : 'Season 6 player: ') + p.teamName + (p.group ? ' (' + (bn ? 'গ্রুপ ' : 'Group ') + p.group + ')' : '') + ' \u00b7 ' + roleText(p, bn));
          para(body, (bn ? 'গোল (সিজন ৬): ' : 'Goals (Season 6): ') + (p.goals || 0) + ' \u00b7 ' + (bn ? 'প্লেয়ার আইডি: ' : 'Player ID: ') + p.playerId);
          row.appendChild(linkBtn('id.html?pid=' + encodeURIComponent(p.playerId) + '&from=hub', bn ? 'ডিজিটাল প্লেয়ার কার্ড' : 'Digital Player Card'));
          row.appendChild(linkBtn('players.html', bn ? 'Player Hub' : 'Open Player Hub'));
        } else row.appendChild(linkBtn('about.html', bn ? 'About পেজ' : 'About page'));
      }, qBn);
    }
    function askWhich(cands, q, qBn) {
      replyDyn(function (bn, body, row) {
        para(body, bn ? '"' + q.trim() + '" নামে ' + cands.length + ' জনকে পেয়েছি। কাকে দেখতে চান?' : 'I found ' + cands.length + ' people matching "' + q.trim() + '". Which one do you want to see?');
        cands.slice(0, 8).forEach(function (c) {
          var lab = candLabel(c, bn), b = el('button', 'mc-chip', lab); b.type = 'button';
          b.addEventListener('click', function () { user(lab); if (c.team) replyMatches(teamMatches(c.team), bn); else showCandidate(c, bn); });
          row.appendChild(b);
        });
      }, qBn);
    }
    function handleAlias(e, q, qBn) {
      if (e.intent) { reply(itemById(e.intent), [], qBn); return; }
      if (e.page) { showPage(e.page, qBn); return; }
      ({ updates: showUpdates, teams: showTeams, schedule: showSchedule, results: showResults, awards: showAwards }[e.fn])(q, qBn);
    }
    function teamMatches(name) {
      var U = allMatches(), k = tkey(name), list = U.filter(function (x) { return tkey(x.home) === k || tkey(x.away) === k; });
      list.sort(function (a, b) { return String(a.date || '9').localeCompare(String(b.date || '9')) || timeKey(a.time) - timeKey(b.time); });
      return { list: list, anySeven: U.some(function (x) { return x.season === 7; }) };
    }
    function ask(q) {
      q = q.trim(); if (!q) return; user(q);
      var qBn = BN.test(q) ? true : undefined, mr = null, al = null;
      try { al = aliasFind(q); } catch (e) {}
      if (al && al.w >= 100) { handleAlias(al.e, q, qBn); return; }
      try { mr = parseMatchQuery(q, false); } catch (e) {}
      if (mr && mr.teamOnly) {                      /* the typed word is also a person's name: ask which one */
        var cs = []; try { cs = candidates(q); } catch (e) {}
        if (cs.length) { askWhich(cs.concat(mr.teamNames.map(function (n) { return { team: n }; })), q, qBn); return; }
      }
      if (mr) { replyMatches(mr, qBn); return; }
      if (al) { handleAlias(al.e, q, qBn); return; }
      var res = find(q);
      if (res.best && res.score >= 4) { reply(res.best, res.related, qBn); return; }
      var cands = []; try { cands = candidates(q); } catch (e) {}
      if (cands.length === 1) { showCandidate(cands[0], qBn); return; }
      if (cands.length > 1) { askWhich(cands, q, qBn); return; }
      if (res.best) { reply(res.best, res.related, qBn); return; }
      try { mr = parseMatchQuery(q, true); } catch (e) {}
      if (mr && mr.list.length) { replyMatches(mr, qBn); return; }
      var bnNow = qBn === true || (qBn === undefined && isBn());
      var m = el('div', 'mc-m mc-b'); m.appendChild(el('p', '', bnNow ? D.sorry[1] : D.sorry[0]));
      var row = el('div', 'mc-row'); row.appendChild(linkBtn(D.contact[1], bnNow ? D.contact[3] : D.contact[2])); m.appendChild(row);
      if (res.related.length) { var hint = el('div', 'mc-row'); res.related.forEach(function (r) { var b = el('button', 'mc-chip', (isBn() ? 'এটা কি? ' : 'Did you mean: ') + chipLabel(r)); b.type = 'button'; b.addEventListener('click', function () { user(chipLabel(r)); reply(r, []); }); hint.appendChild(b); }); m.appendChild(hint); }
      m.appendChild(chipsRow(D.chips)); msgs.appendChild(m); scroll();
    }
    function start() {
      if (started) return; started = true;
      var m = el('div', 'mc-m mc-b'); m.appendChild(el('p', '', t2(D.hello))); m.appendChild(chipsRow(D.chips)); msgs.appendChild(m);
    }
    function open() { panel.classList.add('open'); fab.style.display = 'none'; start(); setTimeout(function () { inp.focus(); }, 30); }
    function shut() { panel.classList.remove('open'); fab.style.display = ''; (footLink && !D.floating ? footLink : fab).focus(); }
    fab.addEventListener('click', open); close.addEventListener('click', shut);
    form.addEventListener('submit', function (e) { e.preventDefault(); var q = inp.value; inp.value = ''; ask(q); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) shut(); });
    ui(); new MutationObserver(ui).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.MFL_CHAT_OPEN = open;
  }
  window.MFL_CHAT_ENGINE = { find: find, parseMatchQuery: parseMatchQuery };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  }
})();
