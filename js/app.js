(function () {
  'use strict';
  var WORDS = window.WORDS, LOCAL = window.LOCAL_IMAGES || {};
  var CATS = {
    fruit:  { bn: 'ফল', en: 'Fruits' },
    tree:   { bn: 'গাছপালা', en: 'Trees and plants' },
    flower: { bn: 'ফুল', en: 'Flowers' },
    veg:    { bn: 'শাকসবজি ও মসলা', en: 'Vegetables and spices' },
    main:   { bn: 'ভাত ও তরকারি', en: 'Rice and main dishes' },
    snack:  { bn: 'নাস্তা', en: 'Snacks and street food' },
    sweet:  { bn: 'পিঠা ও মিষ্টি', en: 'Pitha and sweets' },
    drink:  { bn: 'পানীয়', en: 'Drinks' }
  };
  var byId = {}; WORDS.forEach(function (w) { byId[w.id] = w; });
  var $ = function (id) { return document.getElementById(id); };
  var state = { cat: 'all', q: '' }, shown = WORDS;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  // Information may mix scripts; mark the Bangla parts so they are read and shaped correctly.
  function mixed(s) { return esc(s).replace(/[\u0980-\u09FF][\u0980-\u09FF\u200c\u200d ]*[\u0980-\u09FF]/g, '<span lang="bn">$&</span>'); }

  /* ---------- photos ---------- */
  var COMMONS = 'https://commons.wikimedia.org/wiki/';
  function sources(w, big) {
    var f = encodeURIComponent(w.photo), base = 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + w.dir + '/' + f + '/';
    var list = [];
    if (LOCAL[w.id]) list.push(LOCAL[w.id]);
    if (!w.photo) return list;
    if (big && !LOCAL[w.id]) list.push(base + '960px-' + f);
    list.push(base + '500px-' + f, COMMONS + 'Special:FilePath/' + f + '?width=500');
    return list;
  }
  function photo(w, big, eager, alt) {
    return '<span class="letter" lang="bn" aria-hidden="true">' + esc(w.bn.match(/^.[\u09be-\u09cc\u0981]*/)[0]) + '</span>' + (!sources(w, big).length ? '' :
      '<img data-id="' + w.id + '"' + (big ? ' data-big="1"' : '') + ' data-step="0"' + (eager ? '' : ' loading="lazy"') +
      ' alt="' + esc(alt === undefined ? w.en : alt) + '" src="' + esc(sources(w, big)[0]) + '">');
  }
  // Try the next address when a photo fails; when none are left, show the letter behind it.
  document.addEventListener('error', function (e) {
    var i = e.target;
    if (i.tagName !== 'IMG' || !i.dataset.id) return;
    var list = sources(byId[i.dataset.id], i.dataset.big), n = +i.dataset.step + 1;
    if (n < list.length) { i.dataset.step = n; i.src = list[n]; } else i.remove();
  }, true);
  document.addEventListener('load', function (e) {
    var i = e.target, l = i.previousElementSibling;
    if (i.tagName === 'IMG' && l && l.className === 'letter') l.hidden = true;
  }, true);

  /* ---------- sound ---------- */
  var synth = window.speechSynthesis, voices = [];
  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  loadVoices();
  if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices);
  function voiceFor(list) {
    for (var i = 0; i < list.length; i++)
      for (var j = 0; j < voices.length; j++)
        if (voices[j].lang.replace('_', '-').toLowerCase().indexOf(list[i]) === 0) return voices[j];
    return null;
  }
  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    // As a popover the message can sit above an open card.
    if (t.showPopover) { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); if (t.hidePopover) t.hidePopover(); }, 9000);
  }
  function speak(text, lang, btn) {
    if (!synth) return toast('This browser cannot read words aloud. Open the page in Microsoft Edge or Chrome.');
    loadVoices();
    var bangla = lang === 'bn', v = voiceFor(bangla ? ['bn-bd', 'bn'] : ['en-gb', 'en-us', 'en']);
    if (bangla && !v) return toast('This browser has no Bangla voice. Open the page in Microsoft Edge, or add a Bangla voice in your device’s text-to-speech settings.');
    synth.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = v ? v.lang : 'en-GB'; if (v) u.voice = v; u.rate = 0.85;
    document.querySelectorAll('.spk.on').forEach(function (b) { b.classList.remove('on'); });
    var off = function () { btn.classList.remove('on'); };
    btn.classList.add('on'); u.onend = off;
    u.onerror = function (e) { off(); if (e.error !== 'canceled' && e.error !== 'interrupted') toast('The word could not be played. Check your sound and internet connection, then press the speaker again.'); };
    synth.speak(u);
  }
  function speaker(w, lang, k) {
    var also = k === undefined ? null : (lang === 'bn' ? w.alsoBn : w.alsoEn)[k];
    var name = lang === 'bn' ? (also ? also[1] : w.say) + ' in Bangla' : (also ? also[0] : w.en) + ' in English';
    return '<button type="button" class="spk" data-say="' + lang + '" data-id="' + w.id + '"' + (also ? ' data-k="' + k + '"' : '') + ' aria-label="Hear ' + esc(name) +
      '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="w w1" d="M16 9.5a4 4 0 0 1 0 5"/><path class="w" d="M18.5 7a8 8 0 0 1 0 10"/></svg></button>';
  }
  // On the chart, other names follow the main one: "বা কুল" / "or Litchi".
  function orLine(list, bangla) {
    return list.length ? '<span class="or"' + (bangla ? ' lang="bn"' : '') + '>' + (bangla ? 'বা ' : 'or ') +
      list.map(function (a) { return '<b>' + esc(a[0]) + '</b>'; }).join(', ') + '</span>' : '';
  }
  // On the large card, every other name has its own sound and speaker.
  function alsoList(w, lang) {
    var bn = lang === 'bn', list = bn ? w.alsoBn : w.alsoEn;
    if (!list.length) return '';
    return '<ul class="also" aria-label="Other ' + (bn ? 'Bangla' : 'English') + ' names">' + list.map(function (a, k) {
      return '<li><span><b' + (bn ? ' lang="bn"' : '') + '>' + esc(a[0]) + '</b> <span class="say"' + (bn ? '' : ' lang="bn"') + '>' + esc(a[1]) + '</span></span>' + speaker(w, lang, k) + '</li>';
    }).join('') + '</ul>';
  }
  function names(w, big) {
    var t = big ? 'h2' : 'span';
    return '<div class="row"><div><' + t + ' class="bn"' + (big ? ' id="cardTitle" style="margin:0"' : '') + ' lang="bn">' + esc(w.bn) + '</' + t + '><span class="say">' + esc(w.say) + '</span>' + (big ? '' : orLine(w.alsoBn, true)) + '</div>' + speaker(w, 'bn') + (big ? alsoList(w, 'bn') : '') + '</div>' +
      '<div class="row"><div><span class="en">' + esc(w.en) + '</span><span class="say" lang="bn">' + esc(w.enSay) + '</span>' + (big ? '' : orLine(w.alsoEn, false)) + '</div>' + speaker(w, 'en') + (big ? alsoList(w, 'en') : '') + '</div>';
  }

  /* ---------- chart ---------- */
  function plain(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  WORDS.forEach(function (w) { w.key = plain([w.bn, w.say, w.say.replace(/-/g, ''), w.en, w.enSay, w.sci, w.find, w.info].concat(w.alsoBn.concat(w.alsoEn).map(function (a) { return a[0] + ' | ' + a[1] + ' | ' + a[1].replace(/-/g, ''); })).join(' | ')); w.tight = squash(w.key); });
  // Ignore spaces and hyphens too, so কচুশাক and কচু শাক find the same word.
  function squash(s) { return s.replace(/[\s\-'’]/g, ''); }
  function filtered() {
    var q = plain(state.q.trim()), t = squash(q);
    return WORDS.filter(function (w) { return (state.cat === 'all' || w.cat === state.cat) && (!q || w.key.indexOf(q) > -1 || (t && w.tight.indexOf(t) > -1)); });
  }
  function draw() {
    shown = filtered();
    $('chart').innerHTML = Object.keys(CATS).map(function (c) {
      var list = shown.filter(function (w) { return w.cat === c; });
      if (!list.length) return '';
      return '<section class="sheet" data-cat="' + c + '"><h2><b lang="bn">' + CATS[c].bn + '</b><span>' + CATS[c].en + '</span><span class="n">' + list.length + (list.length === 1 ? ' word' : ' words') + '</span></h2><ul class="grid">' +
        list.map(function (w) {
          return '<li class="cell"><button type="button" class="pic" data-open="' + w.id + '" aria-label="Open ' + esc(w.en) + '">' + photo(w, false, false, '') + '</button>' + names(w) + '</li>';
        }).join('') + '</ul></section>';
    }).join('') || '<p class="none">No word matches “' + esc(state.q) + '”. Try another Bangla or English name, or the sound, such as “am”.</p>';
    $('tabs').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tab === state.cat); });
  }
  $('tabs').innerHTML = '<button type="button" data-tab="all"><span lang="bn">সব</span><small>All</small></button>' + Object.keys(CATS).map(function (c) {
    return '<button type="button" data-tab="' + c + '" data-cat="' + c + '"><span lang="bn">' + CATS[c].bn + '</span><small>' + CATS[c].en + '</small></button>';
  }).join('');

  function setCat(c) { state.cat = c; closeQuiz(); draw(); try { history.replaceState(null, '', c === 'all' ? '#' : '#' + c); } catch (e) {} }

  /* ---------- featured word ---------- */
  var FEATURED = WORDS.filter(function (w) { return sources(w).length; });
  var feat = Math.floor(Date.now() / 864e5) * 37 % FEATURED.length;
  function drawFeature() {
    var w = FEATURED[feat], f = $('feature');
    f.dataset.cat = w.cat;
    f.innerHTML = '<button type="button" class="pic" data-open="' + w.id + '" data-all="1" aria-label="Open ' + esc(w.en) + '">' + photo(w, true, true, '') + '</button><div class="names"><div>' + names(w) + '</div><button type="button" class="btn" id="another">Show another word</button></div>';
  }

  /* ---------- large card ---------- */
  var card = $('card'), cardList = [], cardAt = 0, opener = null;
  function openCard(id, all) {
    cardList = all || !shown.some(function (w) { return w.id === id; }) ? WORDS : shown;
    cardAt = cardList.findIndex(function (w) { return w.id === id; });
    opener = document.activeElement; drawCard();
    if (!card.open) card.showModal();
    card.querySelector('[data-step-to="1"]').focus();
  }
  function drawCard() {
    var w = cardList[cardAt];
    card.dataset.cat = w.cat;
    card.innerHTML = '<div class="big"><div class="pic">' + photo(w, true, true) + '</div><div class="info">' + names(w, true) +
      (w.info ? '<p>' + mixed(w.info) + '</p>' : '') + (w.sci ? '<p>Scientific name: <i>' + esc(w.sci) + '</i></p>' : '') +
      (!w.photo ? '<p class="credit">' + (LOCAL[w.id] ? 'Your own photo.' : 'No photo yet. The README file explains how to add one.') + '</p>' : '<p class="credit">Photo: <a target="_blank" rel="noopener" href="' + COMMONS + 'File:' + encodeURIComponent(w.photo) + '">Wikimedia Commons</a><span id="who"></span></p>') +
      '<div class="steps"><button type="button" class="btn plain" data-step-to="-1">Previous</button><button type="button" class="btn plain" data-step-to="1">Next</button><button type="button" class="btn" data-close>Close</button></div></div></div>';
    credit(w);
  }
  // Look up the photographer and licence for the open photo.
  function credit(w) {
    if (!w.photo || !window.fetch || !navigator.onLine) return;
    fetch('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&titles=File:' + encodeURIComponent(w.photo))
      .then(function (r) { return r.json(); }).then(function (d) {
        var m = d.query.pages[0].imageinfo[0].extmetadata;
        var a = new DOMParser().parseFromString((m.Artist || {}).value || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
        var l = (m.LicenseShortName || {}).value || '';
        if (cardList[cardAt] === w && $('who')) $('who').textContent = (a ? ', by ' + a : '') + (l ? ' (' + l + ')' : '');
      }).catch(function () {});
  }
  function step(n) { cardAt = (cardAt + n + cardList.length) % cardList.length; drawCard(); card.querySelector('[data-step-to="' + n + '"]').focus(); }
  card.addEventListener('close', function () { if (synth) synth.cancel(); if (opener && opener.isConnected) opener.focus(); });
  card.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
  card.addEventListener('click', function (e) { if (e.target === card) card.close(); });

  /* ---------- quiz ---------- */
  var quiz = null, ROUND = 10;
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function startQuiz(lang) {
    var pool = WORDS.filter(function (w) { return sources(w).length && (state.cat === 'all' || w.cat === state.cat); });
    quiz = { lang: lang, list: mix(pool).slice(0, ROUND), at: 0, score: 0, missed: [] };
    $('chart').hidden = true; $('quiz').hidden = false; $('quizBtn').textContent = 'Back to chart';
    drawQuiz(); $('quiz').scrollIntoView({ block: 'nearest' });
  }
  function closeQuiz() { quiz = null; $('quiz').hidden = true; $('chart').hidden = false; $('quizBtn').textContent = 'Start quiz'; }
  function label(w) { return quiz.lang === 'bn' ? w.bn : w.en; }
  function drawQuiz() {
    var L = quiz.lang === 'bn' ? ' lang="bn"' : '', other = quiz.lang === 'bn' ? 'en' : 'bn';
    var swap = '<button type="button" class="btn plain" data-lang="' + other + '">Answer in ' + (other === 'bn' ? 'Bangla' : 'English') + '</button>';
    if (quiz.at === quiz.list.length) {
      $('quiz').innerHTML = '<div class="q"><header><h2>Quiz finished</h2>' + swap + '</header><div class="end"><p class="score">' + quiz.score + ' of ' + quiz.list.length + ' correct</p>' +
        (quiz.missed.length ? '<p>Words to practise:</p><ul>' + quiz.missed.map(function (w) { return '<li><b lang="bn">' + esc(w.bn) + '</b> (' + esc(w.say) + '): ' + esc(w.en) + '</li>'; }).join('') + '</ul>' : '<p>You knew every word.</p>') +
        '<button type="button" class="btn" data-lang="' + quiz.lang + '">New quiz</button></div></div>';
      return;
    }
    var w = quiz.list[quiz.at], used = {};
    var all = function (o) { return [o.bn, o.en].concat(o.alsoBn.concat(o.alsoEn).map(function (a) { return a[0]; })); };
    all(w).forEach(function (n) { used[n] = 1; });
    var wrong = mix(WORDS.filter(function (o) { return o.cat === w.cat; })).filter(function (o) { if (all(o).some(function (n) { return used[n]; })) return false; all(o).forEach(function (n) { used[n] = 1; }); return true; }).slice(0, 3);
    $('quiz').innerHTML = '<div class="q" data-cat="' + w.cat + '"><header><h2>What is this? Question ' + (quiz.at + 1) + ' of ' + quiz.list.length + '</h2>' + swap + '</header><div class="pic">' +
      photo(w, true, true, 'Photo of the word to name').replace(/<span class="letter".*?<\/span>/, '<span class="letter" aria-hidden="true">?</span>') + '</div><div class="ans">' +
      mix(wrong.concat(w)).map(function (o) { return '<button type="button" class="opt" data-opt="' + o.id + '"' + L + '>' + esc(label(o)) + '</button>'; }).join('') +
      '<p class="verdict" id="verdict" aria-live="polite"></p></div></div>';
  }
  function answer(id) {
    var w = quiz.list[quiz.at], ok = id === w.id;
    if (ok) quiz.score++; else quiz.missed.push(w);
    $('quiz').querySelectorAll('.opt').forEach(function (b) { b.disabled = true; if (b.dataset.opt === w.id) b.classList.add('right'); else if (b.dataset.opt === id) b.classList.add('wrong'); });
    $('verdict').innerHTML = (ok ? 'Correct. ' : 'Not this time. ') + '<b lang="bn">' + esc(w.bn) + '</b> (' + esc(w.say) + ') is ' + esc(w.en) + '.';
    $('verdict').insertAdjacentHTML('afterend', '<button type="button" class="btn" id="nextQ">' + (quiz.at + 1 === quiz.list.length ? 'See your score' : 'Next question') + '</button>');
    $('nextQ').focus();
  }

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var d = b.dataset;
    if (d.say) { var w = byId[d.id]; var other = d.k === undefined ? null : (d.say === 'bn' ? w.alsoBn : w.alsoEn)[+d.k][0]; speak(other || (d.say === 'bn' ? w.bn : w.en).replace(/\s*\(.*\)/, ''), d.say, b); }
    else if (d.open) openCard(d.open, d.all);
    else if (d.tab) setCat(d.tab);
    else if (d.stepTo) step(+d.stepTo);
    else if ('close' in d) card.close();
    else if (d.opt) answer(d.opt);
    else if (d.lang) startQuiz(d.lang);
    else if (b.id === 'nextQ') { quiz.at++; drawQuiz(); }
    else if (b.id === 'quizBtn') { if (quiz) closeQuiz(); else startQuiz('bn'); }
    else if (b.id === 'another') { var n; do { n = Math.floor(Math.random() * FEATURED.length); } while (n === feat); feat = n; drawFeature(); $('another').focus(); }
    else if (b.id === 'printBtn') { document.querySelectorAll('main img').forEach(function (i) { i.loading = 'eager'; }); setTimeout(function () { window.print(); }, 1500); }
  });
  $('q').addEventListener('input', function () { state.q = this.value; if (quiz) closeQuiz(); draw(); });

  var h = location.hash.slice(1); if (CATS[h]) state.cat = h;
  drawFeature(); draw();
})();
