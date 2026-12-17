// What each page does. Runs after data.js, store.js, site.js and guilds.js; every block only acts on its own page.
(function () {
  const { classes, jobs, dungeons, members, week } = CONQUER;
  const byId = Object.fromEntries(classes.map((c) => [c.id, c]));
  const esc = WAR.esc;
  const an = (w) => (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w;
  const params = new URLSearchParams(location.search);

  // how each character sits on its panel: size, then nudges so the face lands in the middle
  const FIG = { knight: [1.02, -8, 4], blade: [1.02, -7, 0], ranger: [0.98, 2, -6], jester: [1, -2, 0], elementor: [1, 3, 0], psykeeper: [1, 0, 0], billposter: [1, -7, 0], ringmaster: [1, -3, 0], templar: [1, 0, 0], slayer: [1, 2, 0], crackshooter: [1, 0, 0], harlequin: [1, 2, 0], arcanist: [1, -9, 0], mentalist: [1, 0, 0], forcemaster: [1, 0, 0], seraph: [1, 5, 0], mercenary: [1, 0, 0], acrobat: [1, -5, 0], assist: [0.665, -12, 0], magician: [1, 9, 0], vagrant: [1, 6, 0] };
  const fig = (id, lazy = true) => { const [s, x, y] = FIG[id]; return `<img class="fig" src="img/c/${id}.webp" alt="" draggable="false"${lazy ? ' loading="lazy"' : ''} style="--fs:${s};--fx:${x}%;--fy:${y}%">`; };
  const icon = (id) => `<img src="img/i/${id}.png" width="64" height="64" alt="">`;
  const swap = (panel, id) => { // the new character cuts in over the old one
    const old = $('.fig', panel); if (old && old.dataset.id === id) return;
    $$('.fig', panel).slice(0, -1).forEach((n) => n.remove());
    panel.className = panel.className.replace(/\b(deep|violet|orchid)\b/g, '').trim() + ' ' + jobs[id].color;
    panel.insertAdjacentHTML('beforeend', fig(id, false)); const now = panel.lastElementChild; now.dataset.id = id;
    const plate = $('.plate', panel); if (plate) panel.append(plate);
    gsap.fromTo(now, { clipPath: 'polygon(0% 0%, 0% 0%, -40% 100%, -40% 100%)', x: -50 }, { clipPath: 'polygon(0% 0%, 140% 0%, 100% 100%, -40% 100%)', x: 0, duration: 0.55, ease: 'expo.out', clearProps: 'clipPath,x' });
    if (old) gsap.to(old, { opacity: 0, x: 60, duration: 0.25, ease: 'power2.in', onComplete: () => old.remove() });
  };

  const page = document.body.dataset.page;

  /* ───────── guild war announcement: front page, pop-up and events page ───────── */
  const { name, warCard, crest } = UI;
  const tag = (w) => (w.example ? '<span class="sampletag">Example, until the first guild joins</span>' : '');
  const link = (w) => `match.html?w=${w.id}`, n = (w, g) => WAR.players(w, g.id).length;
  const VIEW = {
    hero: (w, on) => (w ? `<span>${on ? 'Guild war today' : 'Next guild war in'}</span>${on ? '<b>It has started</b>' : '<b role="timer" data-count="all">00:00:00:00</b>'}<a class="vsl" href="${link(w)}">${esc(w.title)}${w.example ? ' (example)' : ''}</a><span>${WAR.when(w.at)}</span>` : '<span>Guild war</span><b>No date yet</b><span>Is your guild up for it?</span>'),
    front: (w) => (w ? `<div class="vs">${name(w.A.name)}<i class="tall">vs</i>${name(w.B.name)}</div><p class="on">${WAR.date(w.at)}<br>${WAR.clock(w.at)} Philippine time</p>${tag(w)}<a class="whos" href="${link(w)}">${n(w, w.A)} against ${n(w, w.B)} so far. See who plays</a>` : '<p class="on">No guild war on the calendar right now.</p>'),
    also: () => { const l = WAR.others().slice(0, 3); return l.length ? `<p class="alsot">Also coming up</p><ul>${l.map((w) => `<li><a href="${link(w)}"><b>${esc(w.title)}</b>${WAR.date(w.at, { weekday: 'short', month: 'short', day: 'numeric' })}, ${WAR.clock(w.at)}</a></li>`).join('')}</ul>` : ''; },
    pop: (w, on) => (w ? `<img src="img/logo-l.webp" alt="CONQUER" width="625" height="640"><p class="up">${on ? 'Guild war today' : 'Upcoming guild war'}</p>${w.home ? '<i class="tall">vs</i>' : ''}<div class="foe">${name(w.home ? w.B.name : w.title)}</div><p class="on">${WAR.when(w.at)}</p>${tag(w)}` : '<img src="img/logo-l.webp" alt="CONQUER" width="625" height="640"><p class="up">No guild war yet</p><i class="tall">vs</i><div class="foe"><b class="tall" style="--n:10">Your guild</b></div><p class="on">Want to be the next one?</p>'),
    big: (w, on) => (w ? `<div class="units">${['days', 'hours', 'minutes', 'seconds'].map((u, i) => `<div><b data-count="${i}">00</b><span>${u}</span></div>`).join('')}</div><p class="say">${on ? 'The guild war is today:' : 'until the next guild war:'} ${esc(w.title)}${w.example ? ' (example)' : ''}, ${WAR.when(w.at)}.</p>` : '<h2 class="tall">No war yet</h2><p class="say">Is your guild up for it?<br><a class="cta dark" href="war.html">Schedule a guild war</a></p>'),
  };
  const paintWars = () => { const w = WAR.next(), on = w && w.at <= Date.now(); $$('[data-war]').forEach((el) => { el.innerHTML = VIEW[el.dataset.war](w, on); }); if (!on) tick(); };
  paintWars(); document.addEventListener('store', paintWars);

  /* ───────── home ───────── */
  if (page === 'home') {
    const who = $('.spot .who'), picks = $('.picks'), go = $('.spot .cta');
    picks.innerHTML = classes.map((c) => `<button type="button" data-c="${c.id}" aria-label="${c.name}" title="${c.name}">${icon(c.id)}</button>`).join('');
    const choose = (id) => {
      const c = byId[id];
      $$('button', picks).forEach((b) => { b.classList.toggle('on', b.dataset.c === id); b.setAttribute('aria-pressed', b.dataset.c === id); });
      $('.spot h2').textContent = c.name; $('.spot p').textContent = c.line; go.textContent = `Apply as ${an(c.name)}`; go.href = `apply.html?class=${id}`;
      swap(who, id);
    };
    picks.addEventListener('click', (e) => { const b = e.target.closest('button'); b && choose(b.dataset.c); });
    choose('knight');

    const tr = $('.track');
    tr.innerHTML = classes.map((c) => `<a class="item" href="apply.html?class=${c.id}" draggable="false"><div class="panel ${c.color}">${fig(c.id)}<span class="ic">${icon(c.id)}</span><span class="go">Apply as ${an(c.name)}</span></div><h3 class="tall">${c.name}</h3><p>${c.role}. Becomes ${c.nextName} at 165.</p></a>`).join('');
    const bar = $('.bar');
    const progress = () => { const max = tr.scrollWidth - tr.clientWidth, seen = tr.clientWidth / tr.scrollWidth; bar.style.setProperty('--p', max > 0 ? seen + (1 - seen) * (tr.scrollLeft / max) : 1); };
    let down = false, sx = 0, sl = 0, moved = 0, lx = 0, sp = 0, glide;
    tr.addEventListener('scroll', progress, { passive: true }); window.addEventListener('resize', progress); progress();
    tr.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = lx = e.clientX; sl = tr.scrollLeft; sp = 0; glide && glide.kill(); });
    window.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); if (moved > 6) tr.classList.add('dragging'); sp = e.clientX - lx; lx = e.clientX; tr.scrollLeft = sl - dx; });
    window.addEventListener('pointerup', () => { if (!down) return; down = false; if (moved > 6) glide = gsap.to(tr, { scrollLeft: tr.scrollLeft - sp * 14, duration: 0.9, ease: 'power3.out' }); setTimeout(() => tr.classList.remove('dragging'), 0); });
    tr.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
    tr.addEventListener('dragstart', (e) => e.preventDefault());
    gsap.from('.item', { y: 90, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: tr, start: 'top 85%' } });
    $('[data-total]').textContent = members.length;

    // latest news: opens by itself once per visit, after the first sign of life (never on top of a page nobody touched yet)
    const news = $('#news'); let seen = false; try { seen = sessionStorage.getItem('conquer-news'); } catch { /* fine */ }
    const show = () => { popOpen(news); const box = $('.pop', news); box.tabIndex = -1; box.focus({ preventScroll: true }); gsap.from($$('.bout > *, .more > *', news), { y: 36, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.07, delay: 0.15, clearProps: 'transform,opacity' }); };
    $('[data-news]').addEventListener('click', show);
    if (!seen) {
      const born = performance.now(), kinds = ['pointermove', 'wheel', 'touchend', 'keydown', 'scroll']; let due = false;
      const wake = () => {
        if (due) return; due = true; kinds.forEach((k) => window.removeEventListener(k, wake));
        setTimeout(() => { if ($('.veil.on') || $('.sheet.on') || !$('.gate.open')) return; try { sessionStorage.setItem('conquer-news', '1'); } catch { /* fine */ } show(); }, Math.max(500, 2600 - (performance.now() - born)));
      };
      kinds.forEach((k) => window.addEventListener(k, wake, { passive: true }));
    }
  }

  /* ───────── members ───────── */
  if (page === 'members') {
    const line = (j) => (jobs[j].tier === 3 ? jobs[j].from : j); // a Templar counts under Knight
    const set = $('.filter .set'), list = $('.roster'), find = $('.filter input'); let cls = '';
    const jobName = (m) => jobs[m.job].name, TINT = ['deep', 'violet', 'orchid'];
    set.innerHTML = '<button type="button" data-c="" class="on">Everyone</button>' + classes.map((c) => `<button type="button" data-c="${c.id}" title="${c.name} and ${c.nextName}">${icon(c.id)}${c.name}</button>`).join('');
    const draw = () => {
      const q = find.value.trim().toLowerCase();
      const got = members.filter((m) => (!cls || line(m.job) === cls) && (!q || [m.name, jobName(m), m.rank].join(' ').toLowerCase().includes(q)));
      list.innerHTML = got.length ? got.map((m, i) => `<button type="button" class="mate" data-n="${m.name}" data-col="${TINT[i % 3]}"><div class="panel ${TINT[i % 3]}">${fig(m.job)}<span class="rank">${m.rank}</span></div><h2 class="tall">${m.name} <span>${m.level}</span></h2><p>${jobName(m)}</p></button>`).join('') : '<p class="none">No member matches that. Clear the search or pick another class.</p>';
      gsap.fromTo('.mate', { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.035, clearProps: 'transform,opacity' });
      ScrollTrigger.refresh();
    };
    set.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; cls = b.dataset.c; $$('button', set).forEach((x) => x.classList.toggle('on', x === b)); draw(); });
    find.addEventListener('input', draw);
    const pop = $('#mate');
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.mate'); if (!b) return; const m = members.find((x) => x.name === b.dataset.n), c = byId[line(m.job)];
      $('.pop', pop).innerHTML = `<div class="panel ${b.dataset.col}">${fig(m.job, false)}</div><div class="info"><button class="x" type="button" aria-label="Close">&times;</button><h2 class="tall">${m.name}</h2><dl><div><dt>Rank</dt><dd>${m.rank}</dd></div><div><dt>Class</dt><dd>${jobName(m)}</dd></div><div><dt>Level</dt><dd>${m.level}</dd></div><div><dt>Role</dt><dd>${c.role}</dd></div><div><dt>Weapon</dt><dd>${c.weapon}</dd></div></dl><a class="cta" href="apply.html?class=${c.id}">Join as ${an(c.name)}</a></div>`;
      popOpen(pop);
    });
    draw();
  }

  /* ───────── news and events ───────── */
  if (page === 'events') {
    const D = { timeZone: 'Asia/Manila' };
    const rows = () => {
      const wars = WAR.confirmed().map((w) => ({ at: w.at, title: 'Guild war', note: esc(w.title) + (w.example ? ' (example)' : ''), tag: `<a class="textlink" href="${link(w)}">See who plays</a>`, hot: true }));
      $('.rows').innerHTML = [...wars, ...week.map((w) => ({ ...w, at: nextAt(w.day, w.h) }))].sort((a, b) => a.at - b.at).map((w) => {
        const d = new Date(w.at);
        return `<li class="row${w.hot ? ' hot' : ''}"><time datetime="${d.toISOString()}">${d.toLocaleDateString('en-US', { ...D, weekday: 'long' })}, ${WAR.clock(w.at)}<small>${d.toLocaleDateString('en-US', { ...D, month: 'long', day: 'numeric' })}</small></time><h3 class="tall">${w.title}</h3><p>${w.note}</p><span class="tag">${w.tag}</span></li>`;
      }).join('');
    };
    rows(); document.addEventListener('store', rows);
    gsap.from('.row', { x: -70, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.rows', start: 'top 88%' } });
  }

  /* ───────── gallery ───────── */
  if (page === 'gallery') {
    const shots = $$('.wall button'), pop = $('#light'), img = $('img', pop), cap = $('.ctl span', pop); let i = 0;
    const show = (n) => { i = (n + shots.length) % shots.length; const t = $('img', shots[i]); img.src = t.src.replace('-s.webp', '-l.webp'); img.alt = t.alt; cap.textContent = `${t.alt}, ${i + 1} of ${shots.length}`; img.style.animation = 'none'; void img.offsetWidth; img.style.animation = ''; };
    shots.forEach((b, n) => b.addEventListener('click', () => { show(n); popOpen(pop); }));
    $('[data-prev]', pop).addEventListener('click', () => show(i - 1)); $('[data-next]', pop).addEventListener('click', () => show(i + 1));
    window.addEventListener('keydown', (e) => { if (!pop.classList.contains('on')) return; if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    gsap.from(shots, { y: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04, delay: 0.5, clearProps: 'transform,opacity' });
  }

  /* ───────── guides ───────── */
  if (page === 'guide-classes') {
    const m = (label, v, max, txt, col) => `<div><span>${label}</span><i style="--v:${(v / max) * 100};--m:${col}"></i><b>${txt}</b></div>`;
    $('.stats').innerHTML = classes.map((c) => `<article class="stat"><div class="panel ${c.color}">${fig(c.id)}</div><div><h2 class="tall">${c.name}</h2><p class="role">${c.role}. ${c.weapon}.</p><p class="line">${c.line}</p></div><div class="meters">${m('HP per level', c.hp, 40, c.hp, 'var(--violet)')}${m('Attack speed', c.speed, 87, c.speed, 'var(--orchid)')}${m('Critical rate', c.crit, 4, 'x' + c.crit, 'var(--silver)')}${m('Block', c.block, 1.2, 'x' + c.block, 'var(--pale)')}</div></article>`).join('');
    $$('.stat').forEach((s) => gsap.from($$('.meters i', s), { scaleX: 0, transformOrigin: '0 50%', duration: 0.9, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: s, start: 'top 85%' } }));
  }
  if (page === 'guide-jobs') {
    const node = (id, t, small) => `<div class="node t${t}">${icon(id)}<div><b class="tall">${jobs[id].name}</b><small>${small}</small></div></div>`;
    $('.tree').innerHTML = ['mercenary', 'acrobat', 'magician', 'assist'].map((f) => { const two = classes.filter((c) => c.from === f); return `<div class="branch">${node(f, 1, 'Level 15 to 60')}<div class="pair">${two.map((c) => node(c.id, 2, 'Level 60 to 165')).join('')}</div><div class="pair">${two.map((c) => node(c.next, 3, 'Level 165 to 190')).join('')}</div></div>`; }).join('');
    gsap.utils.toArray('.branch').forEach((b) => gsap.from($$('.node', b), { x: -60, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: b, start: 'top 90%' } }));
  }
  if (page === 'guide-dungeons') {
    const r = $('#lvl'), out = $('.lvl output');
    const wait = (h) => (h >= 168 ? 'once a week' : h === 1 ? 'again after 1 hour' : `again after ${h} hours`);
    const who = { partyorsolo: 'Party or solo', party: 'Party', solo: 'Solo', guild: 'Guild only', guildorsolo: 'Guild or solo' };
    const cap = (s) => s[0].toUpperCase() + s.slice(1);
    const card = (d) => `<article class="dcard ${/guild/.test(d.who) ? 'guild' : ''}"><h3 class="tall">${esc(d.name)}</h3><p>${cap(d.diff.join(', '))}. Level ${d.min} to ${d.max}.<br>${who[d.who]}, ${wait(d.wait)}.</p></article>`;
    const draw = () => {
      const l = +r.value; out.textContent = l; r.style.setProperty('--f', ((l - 1) / 189) * 100);
      const can = dungeons.filter((d) => l >= d.min && l <= d.max);
      // "solo" and "party" versions of the same floor read as one line
      const merged = []; can.forEach((d) => { const t = merged.find((x) => x.name === d.name && x.min === d.min && x.max === d.max && /^(solo|party)$/.test(x.who) && /^(solo|party)$/.test(d.who)); if (t) t.who = 'partyorsolo'; else merged.push({ ...d }); });
      const guild = merged.filter((d) => /guild/.test(d.who)), boss = merged.filter((d) => !/guild/.test(d.who) && d.wait === 24), hour = merged.filter((d) => d.wait === 1);
      const next = dungeons.filter((d) => d.min > l && d.diff[0] !== 'story').sort((a, b) => a.min - b.min)[0];
      $('.found').innerHTML = [['Dungeons', hour], ['Daily runs and bosses', boss], ['With the guild', guild]].filter(([, x]) => x.length).map(([t, x]) => `<h2 class="tall gh">${t}</h2><div class="dun">${x.map(card).join('')}</div>`).join('') + (next ? `<p class="note">Next to open: ${esc(next.name)} (${next.diff[0]}) at level ${next.min}.</p>` : '');
    };
    r.addEventListener('input', draw); draw();
  }

  /* ───────── apply ───────── */
  if (page === 'apply') {
    const f = $('form'), range = $('#lv'), num = $('#lvn'), box = $('.jobs'), panel = $('.card .panel'), state = { job: byId[params.get('class')] ? params.get('class') : 'knight', level: 60, play: [], want: [] };
    const tierOf = (l) => (l >= 165 ? 3 : l >= 60 ? 2 : l >= 15 ? 1 : 0);
    const fit = (job, tier) => { // keep the same family when the level moves someone up or down a job
      while (jobs[job].tier > tier) job = jobs[job].from;
      while (jobs[job].tier < tier) job = jobs[job].next || (job === 'vagrant' ? (state.family || 'mercenary') : job);
      return job;
    };
    const show = () => {
      const t = tierOf(state.level), want = fit(state.keep && jobs[state.keep].tier === t ? state.keep : state.job, t); state.job = want;
      const opts = Object.keys(jobs).filter((j) => jobs[j].tier === t);
      if (box.dataset.t !== String(t)) { box.dataset.t = t; box.innerHTML = opts.map((j) => `<button type="button" data-j="${j}">${icon(j)}${jobs[j].name}</button>`).join(''); gsap.from($$('button', box), { y: 18, opacity: 0, duration: 0.4, ease: 'power3.out', stagger: 0.03, clearProps: 'all' }); }
      $$('button', box).forEach((b) => { b.classList.toggle('on', b.dataset.j === state.job); b.setAttribute('aria-pressed', b.dataset.j === state.job); });
      range.value = state.level; range.style.setProperty('--f', ((state.level - 1) / 189) * 100); if (document.activeElement !== num) num.value = state.level;
      $('.plate b').textContent = f.ign.value.trim() || 'Your name'; $('.plate span').textContent = `Level ${state.level} ${jobs[state.job].name}`;
      swap(panel, state.job);
    };
    const pick = (j) => { state.job = j; state.keep = j; let k = j; while (jobs[k].tier > 1) k = jobs[k].from; if (jobs[k].tier === 1) state.family = k; show(); };
    const level = (v) => { state.level = Math.min(190, Math.max(1, Math.round(+v) || 1)); show(); };
    range.addEventListener('input', () => level(range.value));
    num.addEventListener('input', () => num.value && level(num.value)); num.addEventListener('blur', () => { num.value = state.level; });
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); b && pick(b.dataset.j); });
    f.ign.addEventListener('input', () => { if (f.ign.value.trim()) $('#e-ign').textContent = ''; show(); });
    f.dc.addEventListener('input', () => { if (f.dc.value.trim()) $('#e-dc').textContent = ''; });
    $$('.chips').forEach((c) => c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = state[c.dataset.k], i = a.indexOf(b.textContent); i < 0 ? a.push(b.textContent) : a.splice(i, 1); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', i < 0); if (state.play.length) $('#e-play').textContent = ''; }));
    pick(state.job);
    const err = (id, msg) => { $('#e-' + id).textContent = msg; return !msg; };
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = [err('ign', f.ign.value.trim() ? '' : 'Type your in-game name so we know who to invite.'), err('dc', f.dc.value.trim() ? '' : 'Type your Discord name so an officer can reach you.'), err('play', state.play.length ? '' : 'Pick at least one time you usually play.')];
      if (ok.includes(false)) { const first = [f.ign, f.dc, $('[data-k="play"] button')][ok.indexOf(false)]; first.focus({ preventScroll: true }); lenis.scrollTo(first, { offset: -180 }); return; }
      const lines = ['Application to CONQUER', '', `Name: ${f.ign.value.trim()}`, `Level: ${state.level}`, `Class: ${jobs[state.job].name}`, `Discord: ${f.dc.value.trim()}`, `Plays: ${state.play.join(', ')}`];
      if (state.want.length) lines.push(`Wants to: ${state.want.join(', ')}`);
      if (f.msg.value.trim()) lines.push(`Message: ${f.msg.value.trim()}`);
      const text = lines.join('\n');
      $('.done pre').textContent = text; f.hidden = true; $('.done').hidden = false; lenis.resize(); lenis.scrollTo('.apply', { offset: -110 });
      gsap.fromTo('.done', { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
    });
    $('[data-copy]').addEventListener('click', async (e) => { const b = e.currentTarget, t = $('.done pre').textContent; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy my application'; }, 2000); });
    $('[data-edit]').addEventListener('click', () => { $('.done').hidden = true; f.hidden = false; lenis.resize(); lenis.scrollTo('.apply', { offset: -110 }); });
  }

  /* ───────── schedule a guild war ───────── */
  if (page === 'war') {
    const f = $('.war form'), need = $('.war .need'), grid = $('.days'), done = $('.war .done'); let day = '', sent = false;
    const me = () => ME.guild(), foes = () => [...(ME.boss() ? [] : [GUILD.HOME]), ...GUILD.list().filter((g) => !g.example && g.id !== ME.id())];
    const to = () => f.to.value || 'conquer', foe = (w, id) => esc((w.A.id === id ? w.B : w.A).name);
    let want = params.get('vs'); // came from another guild's page
    const role = () => { // who may ask, and whom
      const g = me(), l = foes(), was = want || f.to.value; f.to.innerHTML = l.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('');
      if (l.some((x) => x.id === was)) f.to.value = was; if (g) want = null;
      const free = ME.can() && l.length; f.hidden = sent || !free; need.hidden = sent || !!free; done.hidden = !sent;
      if (free) $('[data-asking]').textContent = g.name;
      else need.innerHTML = !g ? '<h2 class="tall">Add your guild first</h2><p>Only guilds on this site can schedule a war. CONQUER\'s leader checks each one, so both sides know the war is real.</p><a class="cta" href="add-guild.html">Add your guild</a>' : g.home ? '<h2 class="tall">No guild to fight yet</h2><p>Once you approve a guild, you can pick a day with them here.</p><a class="cta" href="leader.html">See who is waiting</a>' : `<h2 class="tall">Almost there</h2><p>CONQUER's leader is checking ${esc(g.name)}. Once your guild is approved, you can pick a day here.</p><a class="cta" href="guild.html?g=${g.id}">See your guild page</a>`;
    };
    const today = WAR.dayOf(Date.now()), first = today.slice(0, 7), LAST = 3; let step = 0; // this month and the next three
    const month = (n) => { const [y, m] = first.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)); };
    const iso = (d) => d.toISOString().slice(0, 10), U = { timeZone: 'UTC' };
    const label = (d, o) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { ...U, ...o });
    const draw = (dir) => {
      const m = month(step), y = m.getUTCFullYear(), mo = m.getUTCMonth(), len = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      const a = ME.id(), b = to(), map = (l) => Object.fromEntries(l.map((w) => [WAR.dayOf(w.at), w]));
      const taken = map(WAR.confirmed().filter((w) => WAR.has(w, a) || WAR.has(w, b))), asked = map([...WAR.sent(a), ...WAR.waiting(a)].filter((w) => WAR.has(w, b)));
      $('.mo h2').textContent = m.toLocaleDateString('en-US', { ...U, month: 'long', year: 'numeric' });
      grid.innerHTML = [...Array(len)].map((_, i) => {
        const d = iso(new Date(Date.UTC(y, mo, i + 1))), w = taken[d], q = asked[d], past = d <= today, full = label(d, { weekday: 'long', month: 'long', day: 'numeric' });
        return `<button type="button" data-d="${d}" style="${i ? '' : `grid-column:${m.getUTCDay() + 1}`}" class="${w ? 'taken' : q ? 'asked' : ''}${d === day ? ' on' : ''}" ${past || w ? 'disabled' : ''} aria-pressed="${d === day}" aria-label="${full}${w ? ', ' + esc(w.title) + ' confirmed' : q ? ', a request is waiting' : ''}"><b>${i + 1}</b>${w ? `<small>${WAR.has(w, b) ? 'vs ' + foe(w, b) : 'You vs ' + foe(w, a)}</small>` : q ? '<small>Waiting</small>' : ''}</button>`;
      }).join('');
      $('[data-step="-1"]').disabled = step === 0; $('[data-step="1"]').disabled = step === LAST;
      if (dir) gsap.from($$('button', grid), { x: 46 * dir, opacity: 0, duration: 0.45, ease: 'expo.out', stagger: 0.008, clearProps: 'transform,opacity' });
    };
    $$('[data-step]').forEach((b) => b.addEventListener('click', () => { const d = +b.dataset.step; step = Math.min(LAST, Math.max(0, step + d)); draw(d); }));
    const say = () => { $('.picked b').textContent = day ? label(day, { weekday: 'short', month: 'short', day: 'numeric' }) : 'Pick one'; $('.picked').classList.toggle('set', !!day); };
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      day = b.dataset.d; $$('button', grid).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('#e-day').textContent = ''; say();
      gsap.fromTo('.picked b', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'expo.out' });
      if (matchMedia('(max-width: 767px)').matches) lenis.scrollTo('.picked', { offset: -90 });
    });
    f.to.addEventListener('change', () => { day = ''; say(); draw(); });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const g = GUILD.get(to()), mine = me(), w = { to: to(), note: f.gm.value.trim(), at: day && WAR.time(day, +f.hr.value) }, bad = day ? WAR.ask(w) : 'Pick a day on the calendar first.';
      $('#e-day').textContent = bad; if (bad) { lenis.scrollTo(day ? '.picked' : '.cal', { offset: -150 }); return; }
      $('pre', done).textContent = ['Guild war request', '', `${mine.name} vs ${g.name}`, WAR.when(w.at), ...(mine.home ? [] : [`Guild leader: ${mine.leader}`, `Discord: ${mine.discord}`]), ...(w.note ? [`Message: ${w.note}`] : [])].join('\n');
      $('[data-them]', done).textContent = g.home ? "CONQUER's leader" : `The leader of ${g.name}`; $('[data-look]', done).href = g.home ? 'leader.html' : `guild.html?g=${g.id}`;
      sent = true; day = ''; say(); role(); draw(); lenis.resize(); lenis.scrollTo('.war', { offset: -100 });
      gsap.fromTo(done, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
    });
    $('[data-again]').addEventListener('click', () => { sent = false; f.gm.value = ''; role(); lenis.resize(); });
    role(); draw(); say(); document.addEventListener('store', () => { role(); draw(); });
    gsap.from($$('button', grid), { y: 40, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.014, delay: 0.5, clearProps: 'transform,opacity' });
  }

  /* ───────── the leader's page ───────── */
  if (page === 'leader') {
    const said = $('.said'), desk = $('.desk'), door = $('.lead .need'), NONE = { guilds: 'No new guilds waiting. To try it, <a class="textlink" href="add-guild.html">add a guild</a> and come back.', waiting: 'No guild war requests waiting.', full: 'Nobody is asking for the full page.', confirmed: 'No guild war is announced right now.', all: 'No other guilds yet.' };
    const btn = (what, id, label, quiet) => `<button class="cta${quiet ? ' quiet' : ''}" type="button" data-do="${what}" data-id="${id}">${label}</button>`;
    const gcard = (g, b) => `<article class="req"><div class="d">${crest(g)}</div><div class="g">${name(g.name)}<p>${g.example ? 'An example, until you approve the first guild.' : `Leader ${esc(g.leader)}, Discord ${esc(g.discord)}`}</p>${g.about && !g.example ? `<p class="nt">${esc(g.about)}</p>` : ''}<a class="textlink" href="guild.html?g=${g.id}">See the page</a></div><div class="b">${b}</div></article>`;
    const LIST = {
      guilds: () => GUILD.waiting().map((g) => gcard(g, btn('approve', g.id, 'Approve') + btn('refuse', g.id, 'Decline', 1))),
      waiting: () => WAR.waiting('conquer').map((w) => warCard(w, btn('confirmed', w.id, 'Confirm') + btn('declined', w.id, 'Decline', 1))),
      full: () => GUILD.asking().map((g) => gcard(g, btn('unlock', g.id, 'Unlock full page') + btn('lock', g.id, 'Not now', 1))),
      confirmed: () => WAR.confirmed().map((w) => warCard(w, `<a class="cta quiet" href="${link(w)}">Player lists</a>${btn('takedown', w.id, 'Take it down', 1)}`)),
      all: () => GUILD.list().map((g) => gcard(g, g.example ? '' : (g.full === 'yes' ? btn('lock', g.id, 'Lock full page', 1) : btn('unlock', g.id, 'Unlock full page', 1)) + btn('remove', g.id, 'Remove', 1))),
    };
    const draw = () => {
      const ok = ME.boss(); desk.hidden = !ok; door.hidden = ok; if (!ok) said.hidden = true;
      $$('[data-list]').forEach((el) => { const l = ok ? LIST[el.dataset.list]() : []; el.innerHTML = l.join('') || `<p class="none">${NONE[el.dataset.list]}</p>`; });
      ScrollTrigger.refresh();
    };
    $('[data-boss]').addEventListener('click', () => ME.set('conquer'));
    $('.lead').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]'); if (!b) return; const k = b.dataset.do, id = b.dataset.id;
      if (k === 'remove' && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Remove for good?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Remove'; } }, 4000); return; }
      const w = [...WAR.waiting('conquer'), ...WAR.confirmed()].find((x) => x.id === id), g = GUILD.get(id), who = esc(w ? w.title : g ? g.name : '');
      const bad = { approve: () => GUILD.answer(id, 'approved'), refuse: () => GUILD.answer(id, 'declined'), remove: () => GUILD.answer(id, 'removed'), unlock: () => GUILD.unlock(id, true), lock: () => GUILD.unlock(id, false), confirmed: () => WAR.answer(id, 'confirmed'), declined: () => WAR.answer(id, 'declined'), takedown: () => WAR.answer(id, 'declined') }[k]();
      const good = { approve: `Approved. ${who} is on the site and can schedule guild wars. <a class="textlink" href="guilds.html">See all guilds</a>`, refuse: `Declined. ${who} was never shown to anyone.`, remove: `Removed. ${who} and its guild wars are off the site.`, unlock: `Unlocked. ${who} has the full page now.`, lock: `${who} has the small page.`, confirmed: `Confirmed. ${who} is on the front page. <a class="textlink" href="index.html">See it</a>`, declined: `Declined. ${who} was never announced.`, takedown: `Taken down. ${who} is off the front page.` }[k];
      said.hidden = false; said.classList.toggle('bad', !!bad); said.innerHTML = bad ? esc(bad) : good;
      gsap.fromTo(said, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }); lenis.scrollTo('.lead', { offset: -110 });
    });
    draw(); document.addEventListener('store', draw);
  }

  begin();
  if (location.hash) setTimeout(() => { const t = document.querySelector(location.hash); t && lenis.scrollTo(t, { offset: -70 }); }, 700);
})();
