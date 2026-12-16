/* RabbitMQ presentation: navigation + slide interactions.
   No libraries. Every interactive element on the slides is wired up here.
   The diagrams are teaching illustrations; the real RabbitMQ runs in the separate demo/ folder. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================== deck engine */
  const slides = $$('.slide');
  const stage = $('#stage'), viewport = $('#viewport');
  let cur = 0;

  // Scale the fixed 1280x720 canvas to fit the window (laptop, projector, any size).
  // When the speaker notes are open, the slide shrinks to the space above them.
  function fit() {
    const vr = viewport.getBoundingClientRect(), nb = $('#notesbar');
    const bottom = nb.hidden ? vr.bottom : Math.min(vr.bottom, nb.getBoundingClientRect().top);
    const h = Math.max(120, bottom - vr.top);
    const s = Math.min(vr.width / 1280, h / 720) * 0.97;
    stage.style.top = `${h / 2}px`;
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', fit);

  function buildNav() {
    $('#toc').innerHTML = slides.map((s, i) => `<button data-i="${i}"><i>${String(i + 1).padStart(2, '0')}</i>${esc(s.dataset.title)}</button>`).join('');
    $('#dots').innerHTML = slides.map((s, i) => `<button data-i="${i}" aria-label="Slide ${i + 1}: ${esc(s.dataset.title)}" title="${i + 1}. ${esc(s.dataset.title)}"></button>`).join('');
    [$('#toc'), $('#dots')].forEach(el => el.addEventListener('click', e => {
      const b = e.target.closest('button[data-i]');
      if (b) { go(+b.dataset.i); closeToc(); }
    }));
  }

  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    cur = i;
    slides.forEach((s, k) => { s.classList.toggle('active', k === i); s.classList.toggle('before', k < i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    const s = slides[i];
    $('#counter').textContent = `${i + 1} / ${slides.length}`;
    $('#crumb').textContent = `${i + 1}. ${s.dataset.title}`;
    $('#progress').style.width = `${((i + 1) / slides.length) * 100}%`;
    $$('#dots button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
    $$('#toc button').forEach((b, k) => b.classList.toggle('on', k === i));
    $('#prevBtn').disabled = i === 0;
    $('#nextBtn').disabled = i === slides.length - 1;
    viewport.classList.toggle('alt', s.hasAttribute('data-alt'));
    const n = $('.notes', s);
    $('#notesBody').innerHTML = n ? n.innerHTML : '<p>No notes.</p>';
    if (!$('#notesbar').hidden) requestAnimationFrame(fit);   // notes height can change per slide
    $('#notesHead').textContent = `SPEAKER NOTES · SLIDE ${i + 1}: ${s.dataset.title.toUpperCase()}`;
    if (location.hash !== `#${i + 1}`) history.replaceState(null, '', `#${i + 1}`);
  }

  const openToc = () => { $('#drawer').hidden = false; $('#scrim').hidden = false; $('#toc button.on')?.focus(); };
  const closeToc = () => { $('#drawer').hidden = true; $('#scrim').hidden = true; };
  function toggleNotes(force) {
    const nb = $('#notesbar');
    nb.hidden = force === undefined ? !nb.hidden : !force;
    $('#notesBtn').setAttribute('aria-pressed', nb.hidden ? 'false' : 'true');
    fit();
  }
  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    } catch (e) { /* fullscreen not available here */ }
  }

  $('#prevBtn').onclick = () => go(cur - 1);
  $('#nextBtn').onclick = () => go(cur + 1);
  $('#tocBtn').onclick = openToc; $('#tocClose').onclick = closeToc; $('#scrim').onclick = closeToc;
  $('#notesBtn').onclick = () => toggleNotes(); $('#notesClose').onclick = () => toggleNotes(false);
  $('#fsBtn').onclick = toggleFullscreen;
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); go(cur + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 't' || k === 'T') { $('#drawer').hidden ? openToc() : closeToc(); }
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'f' || k === 'F') toggleFullscreen();
    else if (k === 'Escape') closeToc();
  });
  window.addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n && n - 1 !== cur) go(n - 1); });

  // "Quick check" reveal buttons
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-reveal]'); if (!b) return;
    const box = document.getElementById(b.dataset.reveal);
    box.classList.toggle('open');
    b.textContent = box.classList.contains('open') ? 'Hide' : 'Reveal';
  });

  // one shared clock for the small simulations (only runs the active slide's tick)
  const ticks = new Map();
  let last = performance.now();
  setInterval(() => {
    const t = performance.now(), dt = Math.min(200, t - last); last = t;
    ticks.forEach((fn, slide) => { if (slide.classList.contains('active')) fn(dt); });
  }, 50);

  /* =========================================================== slide 2: direct communication problems */
  {
    const svg = $('#directSvg'), down = $('#pDown'), rush = $('#pRush');
    const set = () => { down.setAttribute('aria-pressed', svg.classList.contains('down')); rush.setAttribute('aria-pressed', svg.classList.contains('rush')); };
    down.onclick = () => { svg.classList.toggle('down'); set(); };
    rush.onclick = () => { svg.classList.toggle('rush'); set(); };
    $('#pReset').onclick = () => { svg.classList.remove('down', 'rush'); set(); };
  }

  /* =========================================================== slide 3: direct vs broker */
  {
    const svg = $('#cmpSvg'), text = $('#cmpText');
    const TXT = {
      direct: 'Registration connects to <b>every</b> service itself, and must wait for each one.',
      broker: 'Registration sends <b>one</b> message to RabbitMQ. RabbitMQ delivers it to every service that needs it.'
    };
    const show = v => { svg.classList.toggle('broker', v === 'broker'); text.innerHTML = TXT[v]; $$('#cmpSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
    $('#cmpSeg').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) show(b.dataset.v); });
    show('direct');
  }

  /* =========================================================== slide 4: architecture highlight */
  {
    const select = c => {
      $$('#parts .part').forEach(p => p.classList.toggle('on', p.dataset.c === c));
      $$('#archSvg [data-c]').forEach(g => g.classList.toggle('on', g.dataset.c === c));
    };
    $('#parts').addEventListener('click', e => { const p = e.target.closest('.part'); if (p) select(p.dataset.c); });
    $('#archSvg').addEventListener('click', e => { const g = e.target.closest('[data-c]'); if (g) select(g.dataset.c); });
  }

  /* =========================================================== slide 5: follow the message */
  {
    const svg = $('#flowSvg'), token = $('#token'), msg = $('#fMsg');
    const STEPS = [
      { x: 60, st: 0, t: 'A student registers for a course', d: 'Heba clicks “Register” for Distributed Systems on the university website.' },
      { x: 275, st: 1, t: 'The Registration Service creates a message', d: 'It saves the registration and packs the details into a message (shown on the right).' },
      { x: 510, st: 2, t: 'The producer publishes it to an exchange', d: 'The Registration Service is the producer. It publishes the message to an exchange with the routing key “registration”, not directly to a queue.' },
      { x: 650, st: 3, t: 'The exchange checks its bindings', d: 'A binding says: messages with key “registration” go to the notifications queue. The key matches.', cls: 'show-bind' },
      { x: 810, st: 4, t: 'The message is routed to the queue', d: 'The message waits safely in the notifications queue until a consumer is ready.', cls: 'queued' },
      { x: 1060, st: 5, t: 'The consumer receives and processes it', d: 'The Notification Service takes the message, sends Heba a confirmation email, and acknowledges it.', cls: 'done' },
    ];
    let i = 0, timer = null;
    $('#fDots').innerHTML = STEPS.map(() => '<i></i>').join('');
    function render() {
      const s = STEPS[i];
      token.style.transform = `translate(${s.x}px, 58px)`;
      $$('#flowSvg .st').forEach(g => { const n = +g.dataset.st; g.classList.toggle('on', n === s.st); g.classList.toggle('past', n < s.st); });
      svg.classList.toggle('show-bind', i >= 3);
      svg.classList.toggle('queued', i === 4);
      svg.classList.toggle('done', i >= 5);
      msg.classList.toggle('ghost', i < 1);
      $('#fNo').textContent = `STEP ${i + 1} OF ${STEPS.length}`;
      $('#fTitle').textContent = s.t; $('#fText').textContent = s.d;
      $$('#fDots i').forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('done', k < i); });
      $('#fPrev').disabled = i === 0; $('#fNext').disabled = i === STEPS.length - 1;
    }
    const stop = () => { clearInterval(timer); timer = null; $('#fPlay').textContent = '▶ Play'; };
    $('#fNext').onclick = () => { stop(); if (i < STEPS.length - 1) { i++; render(); } };
    $('#fPrev').onclick = () => { stop(); if (i > 0) { i--; render(); } };
    $('#fReset').onclick = () => { stop(); i = 0; render(); };
    $('#fPlay').onclick = () => {
      if (timer) { stop(); return; }
      if (i === STEPS.length - 1) { i = 0; render(); }
      $('#fPlay').textContent = '❚❚ Pause';
      timer = setInterval(() => { if (i < STEPS.length - 1) { i++; render(); } if (i === STEPS.length - 1) stop(); }, 1900);
    };
    render();
  }

  /* =========================================================== slide 6: exchange types */
  {
    // RabbitMQ's topic rule: words separated by dots; "*" = exactly one word, "#" = zero or more words.
    function topicMatch(pattern, key) {
      const p = pattern.split('.'), k = key.split('.');
      const m = (i, j) => {
        if (i === p.length) return j === k.length;
        if (p[i] === '#') return m(i + 1, j) || (j < k.length && m(i, j + 1));
        if (j === k.length) return false;
        return (p[i] === '*' || p[i] === k[j]) && m(i + 1, j + 1);
      };
      return m(0, 0);
    }
    const headersMatch = (want, have, mode) => {
      const keys = Object.keys(want), ok = keys.filter(k => have[k] === want[k]);
      return mode === 'all' ? ok.length === keys.length : ok.length > 0;
    };
    const X = {
      direct: {
        title: 'Direct exchange', big: 'Exact match',
        text: 'The message goes to the queue whose <b>binding key is exactly the same</b> as the message’s routing key.',
        ex: '<b>University example:</b> registration notifications should reach only the Notification Queue, so the producer uses the routing key <code>notification</code>.',
        msgs: [{ label: 'notification', key: 'notification' }, { label: 'logging', key: 'logging' }, { label: 'analytics', key: 'analytics' }],
        queues: [{ name: 'Notification Queue', bind: 'binding key: notification', test: m => m.key === 'notification' },
                 { name: 'Logging Queue', bind: 'binding key: logging', test: m => m.key === 'logging' },
                 { name: 'Analytics Queue', bind: 'binding key: analytics', test: m => m.key === 'analytics' }],
        why: (q, ok, m) => ok ? `key “${m.key}” equals its binding key` : `its binding key is different`,
      },
      fanout: {
        title: 'Fanout exchange', big: 'Everyone receives a copy',
        text: 'The exchange sends a <b>copy to every queue bound to it</b>. The routing key is ignored.',
        ex: '<b>University example:</b> when a student registers, Notification, Logging and Analytics all need to know, so each gets its own copy.',
        msgs: [{ label: 'student registered', key: 'anything' }],
        queues: [{ name: 'Notification Queue', bind: 'bound', test: () => true }, { name: 'Logging Queue', bind: 'bound', test: () => true }, { name: 'Analytics Queue', bind: 'bound', test: () => true }],
        why: () => 'fanout copies to every bound queue',
      },
      topic: {
        title: 'Topic exchange', big: 'Pattern matching',
        text: 'Routing keys are words separated by dots. A binding can use a pattern: <code>*</code> matches <b>exactly one word</b>, <code>#</code> matches <b>zero or more words</b>.',
        ex: '<b>University example:</b> the Student Events queue uses the pattern <code>student.*</code>, so it gets every student event but no teacher events. <code>student.course.registration</code> does <b>not</b> match: it has two words after “student”, and <code>*</code> matches only one.',
        msgs: [{ label: 'student.registration', key: 'student.registration' }, { label: 'student.graduation', key: 'student.graduation' }, { label: 'teacher.registration', key: 'teacher.registration' }, { label: 'student.course.registration', key: 'student.course.registration' }],
        queues: [{ name: 'Student Events Queue', bind: 'pattern: student.*', test: m => topicMatch('student.*', m.key) },
                 { name: 'All Registrations Queue', bind: 'pattern: #.registration', test: m => topicMatch('#.registration', m.key) }],
        why: (q, ok, m) => {
          const p = q.bind.replace('pattern: ', '');
          if (ok) return `“${m.key}” fits ${p}`;
          if (p === 'student.*' && m.key.startsWith('student.')) return `“${m.key}” has more than one word after “student”, and * matches exactly one word`;
          return `“${m.key}” does not fit ${p}`;
        },
      },
      headers: {
        title: 'Headers exchange', big: 'Routing based on message headers',
        text: 'The exchange ignores the routing key and looks at <b>headers</b> (labels) on the message. <b>ALL</b>: every header must match. <b>ANY</b>: one matching header is enough.',
        ex: '<b>University example:</b> the Urgent Registrations queue wants messages with <code>department = registration</code> and <code>priority = high</code>.',
        msgs: [{ label: 'registration + high', h: { department: 'registration', priority: 'high' } },
               { label: 'registration + low', h: { department: 'registration', priority: 'low' } },
               { label: 'exams + high', h: { department: 'exams', priority: 'high' } }],
        queues: [{ name: 'Urgent Registrations Queue', bind: 'department = registration\npriority = high', want: { department: 'registration', priority: 'high' } }],
        why: (q, ok) => ok ? (mode === 'all' ? 'both headers match (ALL)' : 'at least one header matches (ANY)') : (mode === 'all' ? 'not every header matches (ALL)' : 'no header matches (ANY)'),
      },
    };
    let type = 'direct', msgIdx = 0, mode = 'all';

    function diagram(t, m, results) {
      const n = results.length, ys = n === 1 ? [125] : n === 2 ? [70, 180] : [40, 125, 210];
      const label = t === 'headers' ? `${m.h.department} · ${m.h.priority}` : (t === 'fanout' ? 'registration event' : m.key);
      // layout (viewBox 600 x 250): message chip 4–196 · exchange centred at 252 · queues 380–592
      const wire = y => `M295 125 C340 125 340 ${y} 380 ${y}`;
      let s = `<svg viewBox="0 0 600 250" role="img" aria-label="${esc(X[t].title)} routing: ${results.filter(r => r.ok).map(r => r.q.name).join(', ') || 'no queue'} receives the message">`;
      s += `<rect x="4" y="105" width="192" height="40" rx="12" fill="#F9E7C8" stroke="#CC8000"/><text x="100" y="129" text-anchor="middle" class="t-mono" style="fill:#8A5600;font-weight:700;font-size:11px">${esc(label)}</text>`;
      s += `<path class="d-line hot" d="M196 125 H209"/>`;
      results.forEach((r, k) => { s += `<path class="d-line ${r.ok ? 'hot' : 'dim'}" d="${wire(ys[k])}"/>`; });
      if (!reduced) results.forEach((r, k) => { if (r.ok) s += `<circle r="7" class="d-dot"><animateMotion dur="1.4s" repeatCount="indefinite" path="${wire(ys[k])}"/></circle>`; });
      s += `<circle cx="252" cy="125" r="43" class="d-sage" style="stroke:#34751E;stroke-width:2"/><text x="252" y="122" text-anchor="middle" class="t-title" style="font-size:14px">Exchange</text><text x="252" y="140" text-anchor="middle" class="t-small">${t}</text>`;
      results.forEach((r, k) => {
        const y = ys[k], lines = r.q.bind.split('\n'), h = 44 + lines.length * 16;
        s += `<rect x="380" y="${y - h / 2}" width="212" height="${h}" rx="14" fill="${r.ok ? '#EAF4E2' : '#FFFBF7'}" stroke="${r.ok ? '#34751E' : '#D8B4C8'}" stroke-width="${r.ok ? 2.5 : 1.5}"/>`;
        s += `<text x="486" y="${y - h / 2 + 26}" text-anchor="middle" class="t-title" style="font-size:13.5px">${esc(r.q.name)}</text>`;
        lines.forEach((ln, j) => { s += `<text x="486" y="${y - h / 2 + 46 + j * 16}" text-anchor="middle" class="t-mono" style="font-size:11px">${esc(ln)}</text>`; });
      });
      return s + '</svg>';
    }
    function render() {
      const T = X[type], m = T.msgs[Math.min(msgIdx, T.msgs.length - 1)];
      $('#xInfo').innerHTML = `<h3>${T.title}</h3><p class="big">${T.big}</p><p>${T.text}</p><div class="ex">${T.ex}</div>`;
      $('#xMsgs').innerHTML = T.msgs.map((mm, k) => `<button data-m="${k}" aria-pressed="${mm === m}">${esc(type === 'headers' ? mm.label : (type === 'fanout' ? 'Publish: ' + mm.label : 'key: ' + mm.label))}</button>`).join('');
      $('#xMatch').hidden = type !== 'headers';
      const results = T.queues.map(q => ({ q, ok: type === 'headers' ? headersMatch(q.want, m.h, mode) : q.test(m) }));
      $('#xSvg').innerHTML = diagram(type, m, results);
      const got = results.filter(r => r.ok).map(r => `<b>${esc(r.q.name)}</b>`);
      $('#xResult').innerHTML = (got.length ? `Delivered to ${got.join(' and ')}. ` : '<b>No queue matches</b>, so no queue receives it. ')
        + results.map(r => `${r.ok ? '✓' : '✗'} ${esc(r.q.name)}: ${esc(T.why(r.q, r.ok, m))}`).join(' · ');
    }
    $('#xsel').addEventListener('click', e => {
      const b = e.target.closest('button[data-x]'); if (!b) return;
      type = b.dataset.x; msgIdx = 0;
      $$('#xsel button').forEach(x => x.setAttribute('aria-pressed', x === b));
      render();
    });
    $('#xMsgs').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) { msgIdx = +b.dataset.m; render(); } });
    $('#xMatch').addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      mode = b.dataset.v; $$('#xMatch button').forEach(x => x.setAttribute('aria-pressed', x === b)); render();
    });
    render();
  }

  /* =========================================================== slide 7: synchronous vs asynchronous */
  {
    // The student registers two courses on each laptop. All times are exact (no browser jitter):
    //   per course, synchronous  = 0.4 save seat + EMAIL wait + 0.2 answer + 0.1 load page   (3.2 s when EMAIL = 2.5 s)
    //   per course, asynchronous = 0.4 save seat + 0.1 publish to RabbitMQ + 0.1 load page  (0.6 s, whatever EMAIL is)
    //   between the two courses the student moves the mouse (0.4 s) and clicks (0.3 s).
    // In the asynchronous version each email still takes EMAIL, in the background, after the message is published.
    let EMAIL = 2500;
    const MOVE = 400, CLICK = 300;
    const COURSES = ['CS340 Distributed Systems', 'CS330 Operating Systems'];
    const waitFor = mode => (mode === 'sync' ? 400 + EMAIL + 200 + 100 : 600);
    const infoFor = (mode, ms) => mode === 'sync'
      ? (ms < 400 ? 'Saving your seat…' : ms < 400 + EMAIL ? 'Waiting for the Notification Service to send the email…' : ms < 600 + EMAIL ? 'Notification Service answered' : 'Loading the confirmation page…')
      : (ms < 400 ? 'Saving your seat…' : ms < 500 ? 'Publishing a message to RabbitMQ…' : 'Loading the confirmation page…');
    // what the impatient student says, by total time spent waiting (synchronous only)
    const MOOD = [[0, 'Registering… ok.'], [1200, 'Hmm… still loading.'], [2600, 'Is it stuck?!'], [5000, 'Come on…'], [8000, 'Should I refresh the page?'], [12000, 'I could have registered ten courses by now…']];
    const fmt = ms => `${(ms / 1000).toFixed(1)} s`;

    const LAPS = { sync: { screen: $('#lapSync'), out: $('#syncWait'), say: $('#syncSay') }, async: { screen: $('#lapAsync'), out: $('#asyncWait'), say: $('#asyncSay') } };
    Object.entries(LAPS).forEach(([mode, L]) => Object.assign(L, {
      mode, run: 0, clock: $('.clock', L.screen), infoEl: $('.info', L.screen), noteEl: $('.bg-note', L.screen),
      cursor: $('.cursor', L.screen), regs: $$('.reg', L.screen), banner: $('.banner', L.screen), count: $('.count', L.screen),
      toastTitle: $('.toast b', L.screen), toastText: $('.toast small', L.screen),
    }));

    function aim(L, i, animate) {           // put the mouse pointer on the Register button of course i
      const r = L.regs[i];
      L.cursor.style.transition = animate ? `left ${MOVE}ms ease, top ${MOVE}ms ease` : 'none';
      L.cursor.style.left = `${r.offsetLeft + r.offsetWidth * 0.55}px`;
      L.cursor.style.top = `${r.offsetTop + r.offsetHeight * 0.4}px`;
    }
    function compare() {
      const s = LAPS.sync.total, a = LAPS.async.total;
      $('#lapCompare').innerHTML = LAPS.sync.finished && LAPS.async.finished ? `Both courses done: async in <b>${fmt(a)}</b>, sync in <b>${fmt(s)}</b>, so <b>${(s / a).toFixed(1)}× faster</b>` : '';
    }
    function reset(mode) {
      const L = LAPS[mode];
      L.run++; L.waited = 0; L.total = 0; L.done = 0; L.emails = 0; L.finished = false;
      L.screen.className = 'screen';
      L.regs.forEach(r => { r.textContent = 'Register'; r.className = 'reg'; });
      L.banner.textContent = ''; L.count.textContent = 'Registered: 0 / 2';
      L.clock.textContent = '0.0 s'; L.infoEl.textContent = ''; L.noteEl.textContent = '';
      L.out.textContent = '0.0 s'; L.out.className = 'num';
      L.say.textContent = '“Let me register my two courses.”';
      aim(L, 0, false); compare();
    }
    function email(L, i, token) {
      if (token !== L.run) return;
      L.emails++;
      L.toastTitle.textContent = L.emails === 1 ? 'New email' : `${L.emails} new emails`;
      L.toastText.textContent = L.emails === 1 ? `Registration confirmed: ${COURSES[i]}` : 'Registrations confirmed: CS340 and CS330';
      L.screen.classList.add('email');
      if (L.mode === 'async' && L.emails === 2) { L.screen.classList.remove('sending'); L.say.textContent = '“And both confirmation emails arrived.”'; }
    }
    async function play(mode) {
      reset(mode);
      const L = LAPS[mode], token = L.run, alive = () => token === L.run;
      for (let i = 0; i < COURSES.length; i++) {
        if (i > 0) { aim(L, i, true); await sleep(MOVE); if (!alive()) return; L.total += MOVE; }
        L.regs[i].classList.add('pressed');                       // the student clicks "Register"
        await sleep(CLICK); if (!alive()) return; L.total += CLICK;
        L.regs[i].classList.remove('pressed'); L.regs[i].textContent = '…';
        const w = waitFor(mode), t0 = performance.now();
        L.screen.classList.add('waiting');
        const iv = setInterval(() => {
          if (!alive()) return clearInterval(iv);
          const ms = Math.min(performance.now() - t0, w);
          L.clock.textContent = fmt(ms); L.infoEl.textContent = infoFor(mode, ms);
          L.out.textContent = fmt(L.waited + ms);
          if (mode === 'sync') {
            L.say.textContent = `“${MOOD.filter(([at]) => at <= L.waited + ms).pop()[1]}”`;
            L.screen.classList.toggle('impatient', L.waited + ms > 1200);   // keeps clicking: nothing happens
          } else L.say.textContent = '“Registering…”';
        }, 50);
        await sleep(w); clearInterval(iv); if (!alive()) return;
        L.total += w; L.waited += w; L.done++;
        L.clock.textContent = fmt(w); L.out.textContent = fmt(L.waited);
        L.screen.classList.remove('waiting', 'impatient'); L.screen.classList.add('done');
        L.regs[i].textContent = '✓ Registered'; L.regs[i].classList.add('ok');
        L.count.textContent = `Registered: ${L.done} / 2`;
        L.banner.textContent = L.done === 1 ? `✓ Registered for ${COURSES[0]}` : '✓ Registered for both courses';
        if (mode === 'sync') {
          email(L, i, token);                                        // the email was sent while the page waited
          L.say.textContent = i === 0 ? '“Finally… now the second one.”' : '“Finally done!”';
        } else {
          setTimeout(() => email(L, i, token), EMAIL - 100);         // published 0.1 s before the page loaded
          L.noteEl.textContent = 'Behind the scenes: the Notification Service is sending the email…';
          L.screen.classList.add('sending');
          L.say.textContent = i === 0 ? '“Nice! Next one…”' : '“Done already!”';
        }
      }
      L.out.className = `num ${mode === 'sync' ? 'slow' : 'fast'}`;
      L.finished = true;
      compare();
    }
    function playBoth() { play('sync'); play('async'); }
    $('#bothPlay').onclick = playBoth;
    $('#bothReset').onclick = () => { reset('sync'); reset('async'); };
    $('#syncPlay').onclick = () => play('sync');
    $('#asyncPlay').onclick = () => play('async');
    $('#emailSpeed').addEventListener('click', e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      EMAIL = +b.dataset.v;
      $$('#emailSpeed button').forEach(x => x.setAttribute('aria-pressed', x === b));
      reset('sync'); reset('async');
    });
    reset('sync'); reset('async');
    // re-aim the pointers once fonts have loaded and the layout is final
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => Object.values(LAPS).forEach(L => { if (!L.done) aim(L, 0, false); }));
  }

  /* =========================================================== slide 8: loose coupling */
  {
    const box = $('#couple'), text = $('#cText');
    $('#cAdd').onclick = () => {
      box.classList.add('added');
      text.innerHTML = '<b>Direct:</b> the Registration code must change to call Statistics, then be redeployed. <b>Through RabbitMQ:</b> Statistics just connects its own queue; Registration doesn’t change and doesn’t even know it exists.';
    };
    $('#cReset').onclick = () => { box.classList.remove('added'); text.textContent = 'Press “Add a Statistics Service” and compare what has to change.'; };
  }

  /* =========================================================== slide 9: buffering + competing consumers */
  {
    const slide = $('#bufSend').closest('.slide');
    // --- buffering
    const B = { q: [], online: true, cur: null, t: 0, done: 0, seq: 0, WORK: 900 };
    const chip = (id, re) => `<span class="chip${re ? ' re' : ''}">#${id}</span>`;
    // only touch the DOM when the queue changes, so each chip's pop-in animation plays once
    const setChips = (el, ids) => { const h = ids.map(id => chip(id)).join(''); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } };
    function drawB() {
      setChips($('#bufQ'), B.q);
      $('#bufN').textContent = B.q.length; $('#bufDone').textContent = B.done;
      $('#bufCons').classList.toggle('off', !B.online);
      $('#bufState').textContent = !B.online ? 'offline' : B.cur ? `processing #${B.cur}` : 'online, waiting';
      $('#bufBar').style.width = B.cur ? `${Math.min(100, (B.t / B.WORK) * 100)}%` : '0%';
      $('#bufToggle').textContent = B.online ? 'Turn consumer off' : 'Turn consumer on';
    }
    $('#bufSend').onclick = () => { for (let k = 0; k < 5; k++) B.q.push(++B.seq); drawB(); };
    $('#bufToggle').onclick = () => { B.online = !B.online; drawB(); };
    $('#bufReset').onclick = () => { Object.assign(B, { q: [], online: true, cur: null, t: 0, done: 0, seq: 0 }); drawB(); };
    // --- competing consumers
    const S = { q: [], cons: [], seq: 0, rr: 0, WORK: 1500 };
    const newCons = k => ({ name: `Consumer ${String.fromCharCode(65 + k)}`, cur: null, t: 0, done: 0 });
    function drawS() {
      setChips($('#scQ'), S.q); $('#scN').textContent = S.q.length;
      $('#scCons').innerHTML = S.cons.map(c => `<div class="cons"><b>${c.name}</b><span class="cnt">${c.done}</span><div class="mbar"><i style="width:${c.cur ? Math.min(100, (c.t / S.WORK) * 100) : 0}%"></i></div></div>`).join('');
      $('#scAdd').disabled = S.cons.length >= 3; $('#scRemove').disabled = S.cons.length <= 1;
    }
    $('#scSend').onclick = () => { for (let k = 0; k < 9; k++) S.q.push(++S.seq); drawS(); };
    $('#scAdd').onclick = () => { if (S.cons.length < 3) S.cons.push(newCons(S.cons.length)); drawS(); };
    $('#scRemove').onclick = () => { if (S.cons.length > 1) { const c = S.cons.pop(); if (c.cur) S.q.unshift(c.cur); } drawS(); };
    $('#scReset').onclick = () => { Object.assign(S, { q: [], cons: [newCons(0)], seq: 0, rr: 0 }); drawS(); };

    ticks.set(slide, dt => {
      if (B.online && !B.cur && B.q.length) { B.cur = B.q.shift(); B.t = 0; }
      if (B.cur) { B.t += dt; if (B.t >= B.WORK) { B.cur = null; B.done++; } }
      drawB();
      // round-robin to idle consumers (each holds one message at a time, like prefetch = 1)
      for (let a = 0; a < S.cons.length && S.q.length; a++) {
        const idx = (S.rr + a) % S.cons.length, c = S.cons[idx];
        if (!c.cur) { c.cur = S.q.shift(); c.t = 0; S.rr = idx + 1; }
      }
      S.cons.forEach(c => { if (c.cur) { c.t += dt; if (c.t >= S.WORK) { c.cur = null; c.done++; } } });
      drawS();
    });
    $('#scReset').click(); drawB();
  }

  /* =========================================================== slide 10: acknowledgments */
  {
    let run = 0;
    const A = { box: $('#kA'), st: $('#kAs'), bar: $('#kAb') }, Bc = { box: $('#kB'), st: $('#kBs'), bar: $('#kBb') };
    const log = html => { $('#kLog').innerHTML = html; };
    const pill = (c, text, cls = '') => { c.st.textContent = text; c.st.className = `pill ${cls}`; };
    const bar = (c, pct, ms) => { c.bar.style.transition = ms ? `width ${ms}ms linear` : 'none'; c.bar.style.width = `${pct}%`; };
    function reset() {
      run++;
      $('#kQ').innerHTML = '';
      [A, Bc].forEach(c => { c.box.classList.remove('crash'); pill(c, 'idle'); bar(c, 0); });
      log('Choose a scenario.');
    }
    async function process(c, token, toPct, ms) {
      pill(c, 'working · no ACK yet', 'amber');
      requestAnimationFrame(() => bar(c, toPct, ms));
      await sleep(ms); return token === run;
    }
    async function scenario(crash) {
      reset(); const tk = run;
      $('#kQ').innerHTML = '<span class="chip">#1</span>';
      log('Message <b>#1</b> (Heba’s registration) is waiting in the queue.');
      await sleep(900); if (tk !== run) return;
      $('#kQ').innerHTML = '';
      log('RabbitMQ delivers #1 to <b>Consumer A</b>. It stays “unacknowledged” until A confirms.');
      if (!crash) {
        if (!await process(A, tk, 100, 1600)) return;
        pill(A, 'ACK sent ✓'); log('Consumer A finished and sent an <b>ACK</b>. RabbitMQ removes message #1. Done.');
        return;
      }
      if (!await process(A, tk, 55, 1000)) return;
      A.box.classList.add('crash'); pill(A, 'crashed ✗', 'bad'); bar(A, 0);
      log('Consumer A <b>crashed before sending an ACK</b>. RabbitMQ never got the confirmation…');
      await sleep(1100); if (tk !== run) return;
      $('#kQ').innerHTML = '<span class="chip re">#1 R</span>';
      log('…so message #1 goes <b>back to the queue</b>, marked as redelivered (R). Nothing is lost.');
      await sleep(1100); if (tk !== run) return;
      $('#kQ').innerHTML = '';
      if (!await process(Bc, tk, 100, 1600)) return;
      pill(Bc, 'ACK sent ✓');
      log('<b>Consumer B</b> processed #1 and sent an ACK. Note: part of the work may have happened twice, so applications should handle <b>duplicates</b>.');
    }
    $('#k1').onclick = () => scenario(false);
    $('#k2').onclick = () => scenario(true);
    $('#kReset').onclick = reset;
    reset();
  }

  /* =========================================================== start */
  if (reduced) $$('svg').forEach(s => { try { s.pauseAnimations(); } catch (e) { /* not an SVG root */ } });
  buildNav();
  const start = parseInt(location.hash.slice(1), 10);
  go(start ? start - 1 : 0);
  fit();
})();
