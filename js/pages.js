// What each page does. Runs after data.js and site.js; every block only acts on its own page.
(function () {
  const { classes, jobs, dungeons, members, week } = CONQUER;
  const byId = Object.fromEntries(classes.map((c) => [c.id, c]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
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
    $('.rows').innerHTML = week.map((w) => ({ ...w, at: nextAt(w.day, w.h) })).sort((a, b) => a.at - b.at).map((w) => {
      const d = new Date(w.at);
      return `<li class="row${w.hot ? ' hot' : ''}"><time datetime="${d.toISOString()}">${d.toLocaleDateString('en-US', { ...D, weekday: 'long' })}, ${w.h - 12} PM<small>${d.toLocaleDateString('en-US', { ...D, month: 'long', day: 'numeric' })}</small></time><h3 class="tall">${w.title}</h3><p>${w.note}</p><span class="tag">${w.tag}</span></li>`;
    }).join('');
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

  begin();
  if (location.hash) setTimeout(() => { const t = document.querySelector(location.hash); t && lenis.scrollTo(t, { offset: -70 }); }, 700);
})();
