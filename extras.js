// Desktop preferences and shortcuts
const main = $('main'),
  pet = $('#cat'),
  tip = $('#tip'),
  sleep = $('#sleep')
function clock() {
  const now = new Date()
  $('time').textContent = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  $('time').title = now.toDateString()
}
clock()
setInterval(clock, 10000)
function prefs() {
  desk.dataset.wall = read('wall') || 'teal'
  main.classList.toggle('signal', read('glitch') !== 'off')
  main.classList.toggle('scan', read('crt') !== 'off')
  main.style.setProperty('--brightness', (read('light') || 100) + '%')
  pet.hidden = read('pet') === 'off'
  if (pet.hidden) tip.hidden = true
}
prefs()
function system(n) {
  if (n === 'Fullscreen') {
    if (document.fullscreenElement)
      document
        .exitFullscreen()
        .catch(() => hint('Use Escape to exit fullscreen.'))
    else if (document.documentElement.requestFullscreen)
      document.documentElement
        .requestFullscreen()
        .catch(() => hint('Try F11 for fullscreen.'))
    else hint('Use your browser’s fullscreen option.')
  } else if (n === 'Power') {
    $('audio')?.pause()
    window.studioAudio?.pause()
    sleep.textContent = 'Power on'
    sleep.hidden = false
    sleep.className = 'off'
    sleep.focus()
  } else if (n === 'Reset layout') {
    for (const k of [
      ...folders,
      ...Object.keys(apps),
      ...Object.keys(pages),
      'Portfolio',
    ])
      save('pos' + k, '')
    save('icons', '')
    location.reload()
  } else return false
  return true
}
apps.Preferences = (a) => {
  a.innerHTML =
    '<label>Wallpaper <select><option value="teal">Sea glass</option><option value="classic">Classic</option><option value="night">Star field</option><option value="grid">Draft paper</option><option value="flat">Solid gray</option></select></label><p>Brightness<input type="range" min="45" max="110" value="' +
    (read('light') || 100) +
    '"></p>'
  a.querySelector('select').value = read('wall') || 'teal'
  a.querySelector('select').onchange = (e) => {
    save('wall', e.target.value)
    prefs()
  }
  a.querySelector('input').oninput = (e) => {
    save('light', e.target.value)
    prefs()
  }
  for (const [key, title, enabled] of [
    ['pet', 'Pixel the cat', !pet.hidden],
    ['glitch', 'CRT glitch and grain', read('glitch') !== 'off'],
    ['crt', 'CRT scanlines', read('crt') !== 'off'],
    ['idle', 'Screensaver', read('idle') !== 'off'],
    ['double', 'Double-click desktop icons', read('double') === 'on'],
    ['sound', 'Click sounds', read('sound') === 'on'],
  ]) {
    const l = document.createElement('label')
    l.innerHTML = '<input type="checkbox"> ' + title
    l.style.display = 'block'
    a.append(l)
    l.firstChild.checked = enabled
    l.firstChild.onchange = (e) => {
      save(key, e.target.checked ? 'on' : 'off')
      prefs()
    }
  }
  a.insertAdjacentHTML(
    'beforeend',
    '<hr>' + ['Theme', 'Fullscreen', 'Reset layout'].map(action).join(''),
  )
}
let sound
document.addEventListener(
  'click',
  (e) => {
    if (
      read('sound') === 'on' &&
      e.target.closest('button') &&
      window.AudioContext
    ) {
      sound ??= new AudioContext()
      const o = sound.createOscillator(),
        g = sound.createGain()
      o.type = 'square'
      o.frequency.value = 650
      g.gain.value = 0.025
      o.connect(g).connect(sound.destination)
      o.start()
      o.stop(sound.currentTime + 0.025)
    }
  },
  true,
)
let last = Date.now(),
  hintTimeout,
  hints = 0
function hint(msg) {
  tip.textContent = msg
  tip.hidden = false
  clearTimeout(hintTimeout)
  hintTimeout = setTimeout(() => (tip.hidden = true), 4300)
}
pet.innerHTML =
  '<svg viewBox="0 0 30 22"><path fill="#171622" d="M1 8h3v5h3V8h7V1h2v2h2v2h6V3h2V1h2v15h-2v5h-4v-3H12v3H8v-5H3v-2H1Z"/><path fill="#ededff" d="M17 8h2v3h-2zm7 0h2v3h-2z"/><path fill="#c3c3ff" d="M20 12h3v2h-3Z"/></svg>'
pet.onclick = () =>
  hint(
    [
      'Open File > Recruiter for a quick overview.',
      'Try “meow” in Terminal.',
      'Special > Games has a pixel sketchpad.',
      'Right-click empty desktop space for shortcuts.',
      'Open Projects to try binary search.',
    ][hints++ % 5],
  )
for (const event of ['pointermove', 'keydown', 'pointerdown'])
  document.addEventListener(event, (e) => {
    last = Date.now()
    if (event === 'pointermove')
      pet.style.setProperty(
        '--face',
        e.clientX < pet.getBoundingClientRect().x ? '-1' : '1',
      )
    if (!sleep.hidden && sleep.className === 'idle' && event === 'keydown')
      sleep.click()
  })
function boot() {
  sleep.hidden = false
  sleep.className = 'boot'
  sleep.textContent = 'JD · Starting…'
  setTimeout(() => {
    if (sleep.className === 'boot') sleep.hidden = true
  }, 750)
}
sleep.onclick = () => {
  last = Date.now()
  if (sleep.className === 'off') {
    window.studioAudio?.resume()
    show('Home')
    boot()
  } else sleep.hidden = true
}
setInterval(() => {
  if (main.inert) return
  const idle = Date.now() - last
  if (!pet.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const w = topWindow()
    pet.classList.toggle('nap', idle > 11000)
    if (idle > 11000 && w && w.offsetTop > 36) {
      pet.style.bottom = desk.clientHeight - w.offsetTop - 3 + 'px'
      pet.style.left = w.offsetLeft + w.offsetWidth - 60 + 'px'
    } else if (idle <= 11000) {
      pet.style.bottom = innerWidth < 650 ? '148px' : '12px'
      if (!pet.matches(':hover'))
        pet.style.left =
          10 + Math.random() * Math.max(1, desk.clientWidth - 165) + 'px'
    }
  }
  if (
    idle > 90000 &&
    read('idle') !== 'off' &&
    sleep.hidden &&
    !document.hidden &&
    (!$('audio') || $('audio').paused)
  ) {
    sleep.className = 'idle'
    sleep.innerHTML = '<span>JD</span>'
    sleep.hidden = false
  }
}, 4000)
desk.oncontextmenu = (e) => {
  if (e.target !== desk) return
  e.preventDefault()
  menu.innerHTML = ['Portfolio', 'Terminal', 'Preferences', 'Home']
    .map(action)
    .join('')
  menu.hidden = false
  const r = main.getBoundingClientRect()
  menu.style.left =
    Math.min(e.clientX - r.x, main.clientWidth - menu.offsetWidth) + 'px'
  menu.style.top =
    Math.max(
      0,
      Math.min(e.clientY - r.y, main.clientHeight - menu.offsetHeight),
    ) + 'px'
}
document.addEventListener('keydown', (e) => {
  if (main.inert || e.target.matches('input,textarea,select') || !sleep.hidden)
    return
  if (e.key === '/' || e.key === '~') {
    e.preventDefault()
    show(e.key === '/' ? 'Search' : 'Terminal')
    topWindow().querySelector('input').focus()
  }
})
// Rearrange shortcuts by dragging or touch.
const shortcuts = $('aside'),
  positions = saved('icons', {})
for (const b of shortcuts.children) {
  const id = b.dataset.go
  function place(x, y) {
    Object.assign(b.style, {
      position: 'absolute',
      left: Math.min(desk.clientWidth - 76, Math.max(0, x)) + 'px',
      top: Math.min(desk.clientHeight - 55, Math.max(0, y)) + 'px',
      width: '76px',
    })
  }
  function layout() {
    if (innerWidth <= 650) {
      b.removeAttribute('style')
      return
    }
    if (point(positions[id])) place(...positions[id])
  }
  layout()
  window.addEventListener('resize', layout)
  let moved = false
  b.onpointerdown = (e) => {
    moved = false
    if (innerWidth <= 650 || e.button !== 0) return
    const r = desk.getBoundingClientRect()
    b.setPointerCapture(e.pointerId)
    b.onpointermove = (p) => {
      if (Math.hypot(p.clientX - e.clientX, p.clientY - e.clientY) > 6)
        moved = true
      if (moved) place(p.clientX - r.x - 38, p.clientY - r.y - 26)
    }
    b.onlostpointercapture = () => {
      b.onpointermove = null
      if (moved) {
        positions[id] = [b.offsetLeft, b.offsetTop]
        save('icons', JSON.stringify(positions))
      }
    }
  }
  b.onclick = (e) => {
    clearSelection()
    if (
      (moved && e.detail > 0) ||
      (read('double') === 'on' && e.detail === 1 && e.pointerType !== 'touch')
    )
      e.stopPropagation()
  }
}
pages.Help +=
  ' Use / for search, ~ for Terminal. Drag shortcuts on desktop, or right-click the background. View > Preferences resets the layout.'
pages.Recruiter =
  pages.Welcome.replace('Explore my projects or get in touch.', '') +
  '<hr>' +
  ['Education', 'Experience', 'Skills', 'Projects', 'Certificates', 'Contact']
    .map((n) => '<h2>' + n + '</h2>' + pages[n] + '<hr>')
    .join('')
pages.Projects += ['Architecture', 'Binary search', 'GitHub']
  .map(action)
  .join('')
pages.Architecture =
  '<h2>Inside JeeRAG</h2>' +
  [
    'PDF → extracted text',
    'Text → overlapping chunks',
    'Sentence Transformers → embeddings',
    'ChromaDB → relevant passages',
    'Ollama → Llama 3.2 answer with page references',
  ]
    .map((s, i) => '<p class="step">' + (i + 1) + '. ' + s + '</p>')
    .join('')
apps['Binary search'] = (a) => {
  a.innerHTML =
    '<h2>Binary search</h2><label>Pick a target from 1 to 31<input required type="number" min="1" max="31" value="23"></label><div></div><p></p><button class="action">Next step</button>'
  const input = a.querySelector('input'),
    btn = a.querySelector('button')
  let lo, hi, done
  function draw(mid) {
    a.querySelector('div').innerHTML = Array.from(
      { length: 31 },
      (_, i) =>
        '<span class="cell" style="opacity:' +
        (i + 1 < lo || i + 1 > hi ? 0.28 : 1) +
        ';background:' +
        (mid === i + 1 ? '#9999ee' : 'transparent') +
        '">' +
        (i + 1) +
        '</span>',
    ).join('')
  }
  function reset() {
    lo = 1
    hi = 31
    done = false
    draw()
    btn.textContent = 'Next step'
    a.querySelector('p').textContent = 'Start with the whole sorted array.'
  }
  input.oninput = reset
  reset()
  btn.onclick = () => {
    if (done) return reset()
    const t = +input.value,
      m = Math.floor((lo + hi) / 2)
    if (!input.reportValidity() || !t) return
    if (m === t) {
      done = true
      btn.textContent = 'Reset'
    } else if (m < t) lo = m + 1
    else hi = m - 1
    draw(m)
    a.querySelector('p').textContent = done
      ? 'Found ' + t + ' at index ' + (t - 1)
      : 'Midpoint ' +
        m +
        ' is too ' +
        (m < t ? 'low' : 'high') +
        '. Search ' +
        lo +
        ' to ' +
        hi +
        '.'
  }
}
apps.GitHub = (a) => {
  a.innerHTML =
    '<a target="_blank" rel="noopener noreferrer" href="https://github.com/Jeeshan-jxeexu">Jeeshan on GitHub</a><p>Fetching public repositories…</p><details><summary>Recent public activity</summary><div>Loading…</div></details>'
  const activity = a.querySelector('details div')
  fetch('https://api.github.com/users/Jeeshan-jxeexu/events/public?per_page=10')
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((rows) => {
      activity.innerText =
        rows
          .map(
            (row) =>
              row.created_at.slice(0, 10) +
              ' · ' +
              row.type.replace('Event', '') +
              ' · ' +
              row.repo.name,
          )
          .join('\n') || 'No recent public events.'
    })
    .catch(() => (activity.textContent = 'Public activity unavailable.'))
  fetch(
    'https://api.github.com/users/Jeeshan-jxeexu/repos?sort=pushed&per_page=8',
  )
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((rows) => {
      a.querySelector('p').textContent = 'Recently updated repositories'
      for (const row of rows) {
        const link = document.createElement('a')
        link.textContent = row.name + ' · ' + row.pushed_at.slice(0, 10)
        link.href = row.html_url
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        a.append(link, document.createElement('hr'))
      }
    })
    .catch(
      () =>
        (a.querySelector('p').textContent =
          'Live list unavailable. Use the profile link above.'),
    )
}
apps.Search = (a) => {
  a.innerHTML =
    '<label>Search my portfolio<input type="search" placeholder="Try Java or education"></label><div></div>'
  const i = a.querySelector('input'),
    out = a.querySelector('div')
  i.oninput = () => {
    const words = i.value.toLowerCase().match(/[a-z0-9]+/g) || []
    const names = [
      'Welcome',
      'Projects',
      'Skills',
      'Education',
      'Experience',
      'Contact',
      'Certificates',
      'Events',
      'Architecture',
    ]
    out.innerHTML =
      names
        .filter((n) =>
          words.every((w) =>
            (n + ' ' + pages[n].replace(/<[^>]*>/g, ''))
              .toLowerCase()
              .includes(w),
          ),
        )
        .map(action)
        .join('') || 'No matches. Try one keyword.'
  }
  i.oninput()
}
apps.Terminal = (a) => {
  a.className = 'term'
  a.innerHTML =
    '<pre>JDS terminal · type help</pre><form>&gt; <input autocomplete="off" aria-label="Command"></form>'
  const i = a.querySelector('input'),
    log = a.querySelector('pre')
  const names = [
    'Welcome',
    ...folders,
    'Resume',
    'Contact',
    'Search',
    'GitHub',
    'Help',
    'Preferences',
    'Recruiter',
    'Trash',
  ]
  a.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    let cmd = i.value.trim().toLowerCase()
    i.value = ''
    if (cmd === 'clear') {
      log.textContent = ''
      return
    }
    let msg = ''
    const name = names.find(
      (n) =>
        n.toLowerCase() ===
        cmd.replace(/^open /, '').replace(/^about$/, 'welcome'),
    )
    if (cmd === 'help' || cmd === 'ls')
      msg = names.join(' · ') + '\nwhoami, theme dark/light, play snake, clear'
    else if (cmd === 'whoami') msg = 'Jeeshan D Silva · CSE at MITE'
    else if (cmd === 'meow') msg = ' /\\_/\\\n( o.o )  Pixel says hello!'
    else if (/^theme (dark|light)$/.test(cmd)) {
      if (document.body.classList.contains('dark') !== cmd.endsWith('dark'))
        show('Theme')
    } else if (cmd === 'play snake') show('Snake')
    else if (name) show(name)
    else msg = 'Unknown command. Type help.'
    log.textContent += '\n> ' + cmd + '\n' + msg
    a.scrollTop = a.scrollHeight
  }
}
apps.Gallery = (a) => {
  a.innerHTML =
    '<label>Preview your photos or certificate images locally<input type="file" accept="image/*" multiple></label><div></div>'
  a.querySelector('input').onchange = (e) => {
    const d = a.querySelector('div')
    d.replaceChildren()
    for (const f of e.target.files) {
      const im = new Image()
      im.src = URL.createObjectURL(f)
      im.alt = f.name
      im.style.width = '100%'
      im.onload = () => URL.revokeObjectURL(im.src)
      d.append(im)
    }
  }
}
pages.Certificates += '<p>' + action('Gallery') + '</p>'
apps.Guestbook = (a) => {
  a.innerHTML =
    '<h2>Local guestbook</h2>Only visible in this browser.<form><input required maxlength="180" aria-label="Message"><button class="action">Sign</button></form><div></div>'
  const entries = saved('book', []).filter((v) => typeof v === 'string')
  function render() {
    a.querySelector('div').innerText = entries.join('\n')
  }
  a.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    const i = a.querySelector('input')
    entries.unshift(i.value)
    save('book', JSON.stringify(entries))
    i.value = ''
    render()
  }
  render()
}
pages.Contact += '<p>' + action('Mail') + '</p>'
apps.Contact = (a) => {
  a.className = 'contact-view'
  a.innerHTML =
    '<div class="contact-head">' +
    '<h2>Contact</h2>' +
    '<div class="contact-socials">' +
    '<a target="_blank" rel="noopener noreferrer" href="https://github.com/Jeeshan-jxeexu" aria-label="GitHub" title="GitHub">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.02c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.84 1.18 3.1 0 4.41-2.69 5.39-5.25 5.67.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>' +
    '</a>' +
    '<a target="_blank" rel="noopener noreferrer" href="https://www.linkedin.com/in/jeeshan-d-silva-46b47a381" aria-label="LinkedIn" title="LinkedIn">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#2d76b0" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.72V1.72C24 .77 23.21 0 22.23 0Z"/></svg>' +
    '</a>' +
    '</div>' +
    '</div>' +
    '<p class="contact-intro">I am currently studying computer science at MITE, Mangaluru and always open to internships, collaborations, and interesting projects — I would love to chat! You can reach me via my personal email, or fill out the form below!</p>' +
    '<p class="contact-email"><strong>Email:</strong> <a href="mailto:dsjeeshan@gmail.com">dsjeeshan@gmail.com</a></p>' +
    '<form class="contact-form" novalidate>' +
    '<label><span><em class="req">*</em> Your name:</span><input name="name" required maxlength="100" placeholder="Name"></label>' +
    '<label><span><em class="req">*</em> Email:</span><input name="email" type="email" required maxlength="120" placeholder="Email"></label>' +
    '<label><span>Company (optional):</span><input name="company" maxlength="120" placeholder="Company"></label>' +
    '<label><span><em class="req">*</em> Message:</span><textarea name="message" required maxlength="2000" placeholder="Message"></textarea></label>' +
    '<div class="contact-actions">' +
    '<button type="submit" class="contact-send" disabled>Send Message</button>' +
    '<div class="contact-meta"><strong>Messages open in your email app for personal delivery</strong><br><em class="req">*</em> = required</div>' +
    '</div>' +
    '<output class="contact-status" aria-live="polite"></output>' +
    '</form>'

  const form = a.querySelector('form')
  const sendBtn = form.querySelector('.contact-send')
  const status = form.querySelector('.contact-status')

  function updateState() {
    sendBtn.disabled = !form.checkValidity()
  }
  form.oninput = updateState
  updateState()

  form.onsubmit = (e) => {
    e.preventDefault()
    if (!form.reportValidity()) return
    const name = form.name.value.trim()
    const email = form.email.value.trim()
    const company = form.company.value.trim()
    const message = form.message.value.trim()
    const subject =
      'Portfolio message from ' + name + (company ? ' (' + company + ')' : '')
    const body =
      'Name: ' +
      name +
      '\nEmail: ' +
      email +
      (company ? '\nCompany: ' + company : '') +
      '\n\n' +
      message
    location.href =
      'mailto:dsjeeshan@gmail.com?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(body)
    status.textContent = 'Opening email draft…'
  }
}
apps.Mail = (a) => {
  a.innerHTML =
    '<form><label>Subject<input required maxlength="100"></label><label>Message<textarea required></textarea></label><button class="action">Open email draft</button></form>'
  a.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    location.href =
      'mailto:dsjeeshan@gmail.com?subject=' +
      encodeURIComponent(a.querySelector('input').value) +
      '&body=' +
      encodeURIComponent(a.querySelector('textarea').value)
  }
}
apps.Ask = (a) => {
  a.innerHTML =
    '<h2>Ask about Jeeshan</h2><form><input required maxlength="360" placeholder="What is JeeRAG?" aria-label="Question"><button class="action">Ask</button></form><p></p><div></div>'
  const output = a.querySelector('p'),
    sources = a.querySelector('div')
  output.textContent =
    location.port !== '8787'
      ? 'Search the portfolio or choose a suggested question.'
      : 'Local AI with keyword fallback.'
  a.querySelector('form').onsubmit = async (e) => {
    e.preventDefault()
    const question = a.querySelector('input').value
    const words =
      question
        .toLowerCase()
        .match(/[a-z0-9]+/g)
        ?.filter(
          (w) =>
            w.length > 2 &&
            ![
              'who',
              'what',
              'the',
              'how',
              'and',
              'does',
              'about',
              'are',
              'his',
              'jeeshan',
            ].includes(w),
        ) || []
    const docs = [
      'Welcome',
      'Education',
      'Experience',
      'Skills',
      'Projects',
      'Events',
      'Certificates',
      'Architecture',
    ]
      .map((n) => {
        const div = document.createElement('div')
        div.innerHTML = pages[n]
        div.querySelectorAll('button').forEach((b) => b.remove())
        div.querySelectorAll('h2,hr,br,p,a').forEach((el) => el.after(' '))
        const text = n + ' — ' + div.textContent.trim()
        return {
          n,
          text,
          score: words.filter((w) => text.toLowerCase().includes(w)).length,
        }
      })
      .sort((x, y) => y.score - x.score)
    const intent = [
      [/rag|pdf|project|build|built|work sample/i, 'Projects'],
      [/python|language|skill|stack|tools/i, 'Skills'],
      [/study|college|school|degree|cgpa|graduate|education/i, 'Education'],
      [/email|reach|contact|hire|linkedin/i, 'Contact'],
      [/experience|ambassador/i, 'Experience'],
      [/who is|introduce/i, 'Welcome'],
    ].find(([pattern]) => pattern.test(question))
    if (intent) docs.find((d) => d.n === intent[1]).score += 4
    docs.sort((a, b) => b.score - a.score)
    const found = docs.filter((d) => d.score).slice(0, 3)
    if (!words.length && !found.length)
      found.push(docs.find((d) => d.n === 'Welcome'))
    sources.innerHTML = found.map((d) => action(d.n)).join('')
    if (!found.length) {
      output.textContent =
        'No matching section. Try projects, education or Python.'
      return
    }
    const fallback = found[0].text
    if (
      !['127.0.0.1', 'localhost'].includes(location.hostname) ||
      location.port !== '8787'
    ) {
      output.textContent = fallback
      return
    }
    output.textContent = 'Checking local model…'
    const btn = a.querySelector('button')
    btn.disabled = true
    try {
      const res = await fetch('/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          context: found.map((d) => d.text).join('\n'),
        }),
        signal: AbortSignal.timeout(45000),
      })
      if (!res.ok) throw Error()
      output.textContent = 'Local AI · ' + (await res.json()).answer
    } catch {
      output.textContent = fallback
    } finally {
      btn.disabled = false
    }
  }
}
// A selection rectangle only affects shortcuts inside the simulated desktop.
const selected = new Set()
function clearSelection() {
  selected.forEach((b) => b.classList.remove('selected'))
  selected.clear()
}
desk.addEventListener('pointerdown', (e) => {
  if (e.target !== desk || e.button !== 0 || innerWidth <= 650) return
  clearSelection()
  const box = document.createElement('div')
  box.id = 'selector'
  desk.append(box)
  const r = desk.getBoundingClientRect()
  desk.setPointerCapture(e.pointerId)
  desk.onpointermove = (p) => {
    const x = Math.min(e.clientX, p.clientX),
      y = Math.min(e.clientY, p.clientY)
    const w = Math.abs(e.clientX - p.clientX),
      h = Math.abs(e.clientY - p.clientY)
    Object.assign(box.style, {
      left: x - r.left + 'px',
      top: y - r.top + 'px',
      width: w + 'px',
      height: h + 'px',
    })
    clearSelection()
    for (const b of shortcuts.children) {
      const t = b.getBoundingClientRect()
      if (t.right > x && t.left < x + w && t.top < y + h && t.bottom > y) {
        selected.add(b)
        b.classList.add('selected')
      }
    }
  }
  desk.onlostpointercapture = () => {
    box.remove()
    desk.onpointermove = null
  }
})
document.addEventListener('keydown', (e) => {
  if (
    !main.inert &&
    e.key === 'Enter' &&
    selected.size &&
    !e.target.matches('input,textarea,button,select')
  ) {
    selected.forEach((b) => show(b.dataset.go))
    clearSelection()
  }
  if (e.key === 'Escape') clearSelection()
})
const bin = $('aside [data-go=Trash]')
bin.ondragover = (e) => {
  if (e.dataTransfer.types.includes('application/x-jd-note')) e.preventDefault()
}
bin.ondrop = (e) => {
  e.preventDefault()
  if (e.dataTransfer.getData('application/x-jd-note') === 'scratchpad')
    windows.get('Notes')?.querySelector('button.action').click()
}
const makeNotes = apps.Notes
apps.Notes = (a) => {
  makeNotes(a)
  const handle = document.createElement('div')
  handle.textContent = '▤ Drag note to Trash'
  handle.className = 'drag-note'
  handle.draggable = true
  handle.ondragstart = (e) =>
    e.dataTransfer.setData('application/x-jd-note', 'scratchpad')
  a.prepend(handle)
}
pages.Help +=
  ' Drag a rectangle across desktop shortcuts and press Enter to open your selection. Drag the note handle to Trash to discard a note. Your actual files are never changed.'
