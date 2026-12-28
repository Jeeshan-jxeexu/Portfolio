function arcade(d) {
  d.innerHTML = ['Snake', 'Mines', 'Pong', 'Typing', '2048', 'Sketch']
    .map(action)
    .join('')
}
const rand = (n) => Math.floor(Math.random() * n)
function score(a, n, v) {
  const key = 'best' + n,
    best = Math.max(v, Number(read(key)) || 0)
  if (v === best) save(key, best)
  a.querySelector('output').textContent = 'Score ' + v + ' · Best ' + best
}
function controls(a, keys, press) {
  const bar = document.createElement('div')
  a.append(bar)
  keys.forEach((k) => {
    const b = document.createElement('button')
    b.className = 'action'
    b.textContent = k
    b.onclick = () => press(k)
    bar.append(b)
  })
  a.tabIndex = 0
  a.parentNode.addEventListener('keydown', (e) => {
    const key = {
      ArrowUp: '↑',
      ArrowDown: '↓',
      ArrowLeft: '←',
      ArrowRight: '→',
    }[e.key]
    if (keys.includes(key)) {
      e.preventDefault()
      press(key)
    }
  })
}
function active(a) {
  return (
    !main.inert &&
    !document.hidden &&
    sleep.hidden &&
    topWindow() === a.parentNode
  )
}
for (const name of ['Snake', 'Pong'])
  apps[name] = (a) => {
    const snake = name === 'Snake'
    a.innerHTML =
      '<output></output><canvas width="300" height="180"></canvas><button class="action">Start</button>'
    const c = a.querySelector('canvas'),
      g = c.getContext('2d'),
      btn = a.querySelector('button')
    let pts = 0,
      running = false,
      body,
      dir,
      next,
      food,
      x,
      y,
      vx,
      vy,
      pad,
      enemy,
      timer
    function reset() {
      pts = 0
      body = [139, 138, 137]
      dir = next = 1
      food = 144
      x = 150
      y = 90
      vx = 3
      vy = 2
      pad = enemy = 70
      score(a, name, pts)
      draw()
    }
    function rect(x, y, w, h) {
      g.fillRect(x, y, w, h)
    }
    function draw() {
      g.fillStyle = '#161622'
      rect(0, 0, 300, 180)
      g.fillStyle = '#eeeeff'
      if (snake) {
        body.forEach((k) => rect((k % 30) * 10, Math.floor(k / 30) * 10, 9, 9))
        g.fillStyle = '#a5a5ff'
        rect((food % 30) * 10, Math.floor(food / 30) * 10, 9, 9)
      } else {
        rect(4, pad, 5, 40)
        rect(291, enemy, 5, 40)
        rect(x, y, 6, 6)
      }
    }
    function stop(label) {
      running = false
      clearInterval(timer)
      btn.textContent = label
    }
    function tick() {
      if (!active(a)) return stop('Resume')
      if (snake) {
        dir = next
        const h = body[0] + dir
        if (
          h < 0 ||
          h >= 540 ||
          Math.abs((h % 30) - (body[0] % 30)) > 1 ||
          body.slice(0, -1).includes(h)
        )
          return stop('Game over · Retry')
        body.unshift(h)
        if (h === food) {
          score(a, name, ++pts)
          if (body.length === 540) return stop('Won · Retry')
          do food = rand(540)
          while (body.includes(food))
        } else body.pop()
      } else {
        x += vx
        y += vy
        if (y < 0 || y > 174) vy = -vy
        enemy = Math.min(
          140,
          Math.max(0, enemy + Math.sign(y - enemy - 17) * 1.9),
        )
        if (x <= 9 && vx < 0) {
          if (y + 6 < pad || y > pad + 40) return stop('Game over · Retry')
          vx = 3
          score(a, name, ++pts)
        }
        if (x >= 285 && vx > 0) {
          if (y + 6 < enemy || y > enemy + 40) {
            score(a, name, (pts += 3))
            x = 150
            y = 90
          }
          vx = -3
        }
      }
      draw()
    }
    btn.onclick = () => {
      if (running) return stop('Resume')
      if (btn.textContent !== 'Resume') reset()
      running = true
      timer = setInterval(tick, snake ? 155 : 19)
      btn.textContent = 'Pause'
      a.focus()
    }
    controls(a, snake ? ['←', '↑', '↓', '→'] : ['↑', '↓'], (k) => {
      const d = { '←': -1, '→': 1, '↑': -30, '↓': 30 }[k]
      if (snake) {
        if (d !== -dir) next = d
      } else pad = Math.min(140, Math.max(0, pad + d * 0.65))
      draw()
    })
    if (!snake)
      c.onpointermove = (e) => {
        pad = Math.min(
          140,
          Math.max(0, (e.offsetY / c.clientHeight) * 180 - 20),
        )
        draw()
      }
    reset()
  }
apps.Mines = (a) => {
  a.innerHTML =
    '<button class="action">New field</button><output></output><div class="game"></div>'
  const d = a.querySelector('.game'),
    o = a.querySelector('output')
  d.style.gridTemplateColumns = 'repeat(7,1fr)'
  function start() {
    o.textContent = ' Avoid 7 mines. Right-click to flag.'
    d.replaceChildren()
    const bombs = new Set(),
      flags = new Set()
    let over = false,
      left = 42
    function reveal(i) {
      const b = d.children[i]
      if (over || b.disabled || flags.has(i)) return
      while (bombs.size < 7) {
        const x = rand(49)
        if (x !== i) bombs.add(x)
      }
      if (bombs.has(i)) {
        over = true
        o.textContent = ' Mine hit'
        bombs.forEach((x) => (d.children[x].textContent = '✹'))
        return
      }
      b.disabled = true
      const near = Array.from({ length: 49 }, (_, j) => j).filter(
        (j) =>
          Math.abs((i % 7) - (j % 7)) < 2 &&
          Math.abs(Math.floor(i / 7) - Math.floor(j / 7)) < 2,
      )
      const count = near.filter((j) => bombs.has(j)).length
      b.textContent = count || '·'
      if (!--left) {
        over = true
        o.textContent = ' Cleared!'
      }
      if (!count) near.forEach(reveal)
    }
    for (let i = 0; i < 49; i++) {
      const b = document.createElement('button')
      b.style.height = '30px'
      b.setAttribute('aria-label', 'Tile ' + (i + 1))
      b.textContent = '?'
      b.onclick = () => reveal(i)
      b.oncontextmenu = (e) => {
        e.preventDefault()
        if (over || b.disabled) return
        if (flags.has(i)) {
          flags.delete(i)
          b.textContent = '?'
        } else {
          flags.add(i)
          b.textContent = '⚑'
        }
        o.textContent = ' Flags: ' + flags.size + '/7'
      }
      d.append(b)
    }
  }
  a.querySelector('button').onclick = start
  start()
}
apps['2048'] = (a) => {
  a.innerHTML =
    '<output></output><div class="game"></div><button class="action">New game</button>'
  let board, total
  const d = a.querySelector('.game')
  function spawn() {
    const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0)
    if (empty.length)
      board[empty[rand(empty.length)]] = Math.random() < 0.9 ? 2 : 4
  }
  function draw() {
    score(a, '2048', total)
    d.innerHTML = board
      .map(
        (v) =>
          '<b style="background:rgba(132,132,235,' +
          (v ? 0.15 + Math.log2(v) * 0.07 : 0) +
          ')">' +
          (v || '') +
          '</b>',
      )
      .join('')
    if (
      !board.some(
        (v, i) =>
          !v || v === board[i + 4] || (i % 4 !== 3 && v === board[i + 1]),
      )
    )
      a.querySelector('output').textContent += ' · Game over'
    else if (board.includes(2048))
      a.querySelector('output').textContent += ' · 2048!'
  }
  function reset() {
    board = Array(16).fill(0)
    total = 0
    spawn()
    spawn()
    draw()
  }
  a.querySelector('button').onclick = reset
  controls(a, ['←', '↑', '↓', '→'], (k) => {
    const old = board.join()
    for (let r = 0; r < 4; r++) {
      const ids = [0, 1, 2, 3].map((j) =>
        '↑↓'.includes(k) ? j * 4 + r : r * 4 + j,
      )
      if ('↓→'.includes(k)) ids.reverse()
      const line = ids.map((i) => board[i]).filter(Boolean)
      for (let j = 0; j < line.length - 1; j++)
        if (line[j] === line[j + 1]) {
          line[j] *= 2
          total += line[j]
          line.splice(j + 1, 1)
        }
      ids.forEach((i, j) => (board[i] = line[j] || 0))
    }
    if (old !== board.join()) spawn()
    draw()
  })
  reset()
  a.focus()
}
apps.Typing = (a) => {
  const phrases = [
    'Small steps turn a blank screen into a working project.',
    'Local AI tools keep your documents private and fast.',
    'Clean code is easier to read, test, and improve later.',
    'Every great interface starts with a thoughtful sketch.',
  ]
  let idx = 0
  a.innerHTML =
    '<p></p><input autocomplete="off" placeholder="Type the sentence"><output></output>'
  const p = a.querySelector('p'),
    i = a.querySelector('input'),
    out = a.querySelector('output')
  let start
  p.textContent = phrases[idx]
  i.onpaste = (e) => e.preventDefault()
  i.oninput = () => {
    const phrase = phrases[idx]
    if (!start) start = Date.now()
    if (i.value === phrase) {
      score(
        a,
        'Typing',
        Math.round((phrase.length * 12000) / Math.max(1, Date.now() - start)),
      )
      out.textContent += ' WPM · Next phrase ready!'
      start = null
      i.value = ''
      idx = (idx + 1) % phrases.length
      p.textContent = phrases[idx]
    } else
      out.textContent = phrase.startsWith(i.value)
        ? 'Keep going'
        : 'Check the spelling'
  }
}
apps.Sketch = (a) => {
  a.innerHTML =
    '<canvas width="48" height="32"></canvas><input type="color" aria-label="Ink"><button class="action">Clear</button><a class="action" download="pixels.png">Save PNG</a>'
  const c = a.querySelector('canvas'),
    g = c.getContext('2d')
  function clear() {
    g.fillStyle = 'white'
    g.fillRect(0, 0, 48, 32)
  }
  clear()
  a.querySelector('button').onclick = clear
  c.onpointerdown = c.onpointermove = (e) => {
    if (e.buttons) {
      g.fillStyle = a.querySelector('input').value
      g.fillRect(
        Math.floor((e.offsetX / c.clientWidth) * 48),
        Math.floor((e.offsetY / c.clientHeight) * 32),
        1,
        1,
      )
    }
  }
  a.querySelector('a').href = c.toDataURL()
  a.querySelector('a').onclick = (e) => (e.target.href = c.toDataURL())
}
show('Portfolio')
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) boot()
