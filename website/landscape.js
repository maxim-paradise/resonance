const $ = (selector) => document.querySelector(selector)
const clamp = (n, low, high) => Math.min(high, Math.max(low, n))

// Continuous rendering runs only in the particle scenes. Scroll positions the sun and moon.
export function initLandscape(reduced) {
  const hero = $('.hero')
  const night = $('#download')
  const sky = $('.sky-wrap')
  const win = $('#win')
  const sunset = $('.sunset')
  const mountains = $('.end .bg')
  const moon = $('.moon')
  let sunsetVisible = false
  const pointer = { x: -2000, y: -2000 }
  const bubbles = createBubbles(hero, reduced)
  let dayField, nightField
  const stars = $('#stars')
  const interactive = document.querySelectorAll('[data-tilt], .mag, .shot')
  function revealStars() {
    if (!stars.querySelector('.star')) scatterStars(stars)
  }
  const enabled = new Set()
  let frame,
    last = 0,
    time = 0,
    scrollFrame
  let mx = 0,
    my = 0,
    tilt = 0,
    stretch = 1

  const revealed = new WeakSet()
  const reveals = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        target.classList.remove('pre', 'pre-open')
        revealed.add(target)
        reveals.unobserve(target)
      }
    },
    { rootMargin: '0px 0px -5%' },
  )
  function prepareReveals() {
    if (reduced.matches) return
    // Let the observer find the fold without a synchronous layout after translation.
    for (const el of document.querySelectorAll('.rv, .lap')) {
      if (revealed.has(el)) continue
      el.classList.add(el.classList.contains('lap') ? 'pre-open' : 'pre')
      reveals.observe(el)
    }
  }
  prepareReveals()
  reduced.addEventListener('change', prepareReveals)
  document.addEventListener('focusin', (e) => {
    e.target.closest('.pre')?.classList.remove('pre')
    e.target.closest('.pre-open')?.classList.remove('pre-open')
  })

  function scroll() {
    scrollFrame = null
    if (reduced.matches) return
    if (enabled.has(hero)) {
      const progress = clamp(scrollY / (innerHeight * 0.65), 0, 1)
      sky.style.setProperty('--py', Math.min(scrollY * 0.11, 100) + 'px')
      sky.style.setProperty('--warmth', progress)
      tilt = (1 - progress) * 7
      stretch = 0.967 + progress * 0.033
    }
    if (sunsetVisible) {
      const y = sunset.getBoundingClientRect()
      const progress = clamp((innerHeight - y.top - y.height * 0.6) / innerHeight, 0, 1)
      sunset.style.setProperty('--sink', -90 + progress * 150 + '%')
      sunset.style.setProperty('--afterglow', 1 - 0.58 * progress ** 3)
    }
    if (enabled.has(night)) {
      const p = clamp(night.getBoundingClientRect().top / innerHeight, 0, 1)
      mountains.style.setProperty('--ez', 1 + 0.08 * p)
      moon.style.setProperty('--rise', p * 25 + '%')
    }
  }
  function queueScroll() {
    if (!scrollFrame && (enabled.size || sunsetVisible)) scrollFrame = requestAnimationFrame(scroll)
  }
  addEventListener('scroll', queueScroll, { passive: true })
  addEventListener('resize', queueScroll)
  function animate(now) {
    frame = null
    if (!enabled.size || reduced.matches || document.hidden) return
    const elapsed = now - last
    if (elapsed >= (innerWidth <= 760 ? 32 : 20)) {
      const dt = Math.min(elapsed, 60) * 0.001
      time += dt
      last = now
      if (enabled.has(hero)) {
        const px = pointer.x < 0 ? 0 : pointer.x / innerWidth - 0.5
        const py = pointer.y < 0 ? 0 : pointer.y / innerHeight - 0.5
        const k = 1 - Math.exp(-dt * 5)
        mx += (px - mx) * k
        my += (py - my) * k
        dayField(time, dt, pointer)
        win.style.setProperty('--ry', (mx * 4).toFixed(2) + 'deg')
        win.style.setProperty('--tilt', (tilt - my * 3).toFixed(2) + 'deg')
        win.style.setProperty('--sc', stretch.toFixed(3))
        bubbles(time, mx, my)
      }
      if (enabled.has(night)) nightField(time, dt, pointer)
    }
    frame = requestAnimationFrame(animate)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    if (reduced.matches) {
      revealStars()
      win.removeAttribute('style')
      sky.removeAttribute('style')
      sunset.removeAttribute('style')
      moon.removeAttribute('style')
      mountains.removeAttribute('style')
      bubbles(0, 0, 0)
      for (const el of document.querySelectorAll('.pre,.pre-open')) el.classList.remove('pre', 'pre-open')
      for (const el of interactive) el.removeAttribute('style')
    }
    scroll()
    last = 0
    frame = requestAnimationFrame(animate)
  }
  const visibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        if (target === hero) dayField ??= makeField($('#pollen'), false)
        if (target === night) {
          revealStars()
          nightField ??= makeField($('#flies'), true)
        }
        enabled.add(target)
      } else enabled.delete(target)
      target.classList.toggle('away', !isIntersecting)
    }
    refresh()
  })
  new IntersectionObserver(([entry]) => {
    sunsetVisible = entry.isIntersecting
    if (sunsetVisible) queueScroll()
  }).observe(sunset)
  visibility.observe(hero)
  visibility.observe(night)
  document.addEventListener('visibilitychange', refresh)
  reduced.addEventListener('change', refresh)

  document.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
    },
    { passive: true },
  )
  document.documentElement.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = -2000
  })
  for (const node of interactive) {
    node.addEventListener('pointermove', (e) => {
      if (reduced.matches || e.pointerType !== 'mouse') return
      const box = node.getBoundingClientRect()
      const x = (e.clientX - box.left) / box.width - 0.5
      const y = (e.clientY - box.top) / box.height - 0.5
      if (node.classList.contains('mag')) node.style.translate = x * 12 + 'px ' + y * 9 + 'px'
      else if (node.classList.contains('shot')) node.style.setProperty('--shine', x * 80 + '%')
      else {
        node.style.setProperty('--ry', x * 7 + 'deg')
        node.style.setProperty('--rx', -y * 6 + 'deg')
      }
    })
    node.addEventListener('pointerleave', () => node.removeAttribute('style'))
  }
}

// Sample both coordinates independently and leave a little space around each star.
function scatterStars(sky) {
  const count = clamp(Math.round(innerWidth / 10), 55, 215)
  const points = []
  const colors = ['#d3e2ff', '#ffedd3', '#e5eeff', '#c6d6ff']
  for (let i = 0; i < count * 3 && points.length < count; i++) {
    const x = Math.random() * 100
    const y = Math.random() * 100
    if (points.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < 2)) continue
    points.push({ x, y })
    const star = document.createElement('i')
    star.className = 'star'
    star.style.left = x + '%'
    star.style.top = y + '%'
    star.style.color = colors[Math.floor(Math.random() * colors.length)]
    star.style.setProperty('--diameter', 0.7 + Math.random() ** 3 * 1.95 + 'px')
    star.style.setProperty('--light', 0.38 + Math.random() * 0.62)
    star.style.setProperty('--t', 2.4 + Math.random() * 5.6 + 's')
    star.style.setProperty('--dl', -Math.random() * 8 + 's')
    sky.append(star)
  }
}

// All six bubbles use the same projected environment map rendered by tools/reflection.html.
function createBubbles(hero, reduced) {
  const air = hero.querySelector('.air')
  const spheres = []
  for (let i = 0; i < 6; i++) {
    const el = document.createElement('span')
    const sphere = document.createElement('i')
    el.append(sphere)
    air.append(el)
    spheres.push(el)
    el.addEventListener('pointerdown', () => {
      if (reduced.matches) return
      sphere.animate(
        [
          { transform: 'scale(1)', opacity: 1 },
          { transform: 'scale(1.23)', opacity: 0, offset: 0.12 },
          { transform: 'scale(.16) translateY(60%)', opacity: 0, offset: 0.48 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        { duration: 1400, easing: 'ease-out' },
      )
    })
  }
  return (time, mx, my) => {
    const motionScale = innerWidth <= 760 ? 0.39 : 1
    for (const [i, el] of spheres.entries()) {
      const t = time * (0.48 + i * 0.035) + i * 2.34
      const depth = 1 + (i % 3) * 0.52
      const x = (Math.sin(t * 0.73) * 8 + mx * 24) * motionScale
      const y = (Math.cos(t) * 11 + my * 18) * motionScale
      const size = 1 + Math.sin(t * 0.7) * 0.014
      const ripple = Math.sin(t * 1.35) * 0.015
      el.style.transform =
        'translate3d(' +
        x * depth +
        'px,' +
        y * depth +
        'px,' +
        (depth - 1) * 65 +
        'px) scale(' +
        (size - ripple) +
        ',' +
        (size + ripple) +
        ')'
    }
  }
}

// Draw the halo once and reuse it for every firefly at different scales.
function fireflySprite() {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 48
  const ctx = sprite.getContext('2d')
  const glow = ctx.createRadialGradient(24, 24, 0, 24, 24, 24)
  glow.addColorStop(0, '#fffddd')
  glow.addColorStop(0.125, '#ffefab')
  glow.addColorStop(0.19, '#ffdf779c')
  glow.addColorStop(0.38, '#ffc35d4d')
  glow.addColorStop(1, '#ffb43800')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 48, 48)
  return sprite
}

// Pollen drifts away from the pointer. Fireflies gather near it at dusk.
function makeField(canvas, night) {
  const ctx = canvas.getContext('2d')
  const glow = night ? fireflySprite() : null
  const count = innerWidth <= 760 ? 28 : night ? 41 : 82
  const points = Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: 0,
    vy: 0,
    r: 0.45 + 1.55 * Math.random(),
    phase: Math.random() * 6.28,
  }))
  let w, h
  new ResizeObserver(() => {
    w = canvas.clientWidth
    h = canvas.clientHeight
    const ratio = Math.min(1.35, devicePixelRatio)
    canvas.width = w * ratio
    canvas.height = h * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.fillStyle = '#fffbe8'
  }).observe(canvas)
  return (time, dt, pointer) => {
    if (!w || !h) return
    const rect = canvas.getBoundingClientRect()
    ctx.clearRect(0, 0, w, h)
    for (const p of points) {
      let x = p.x * w,
        y = p.y * h
      const dx = x + rect.left - pointer.x,
        dy = y + rect.top - pointer.y
      const r = Math.hypot(dx, dy)
      const phase = p.phase + time
      const force = (Math.max(0, 1 - r / (night ? 210 : 145)) * (night ? -35 : 115)) / (r + 1)
      const speed = 1 - Math.exp(-dt * 5)
      p.vx += (Math.sin(phase) * 6 + (night ? 0 : 10) + dx * force - p.vx) * speed
      p.vy += (Math.cos(phase) * 6 + (night ? 0 : -6) + dy * force - p.vy) * speed
      x += p.vx * dt
      y += p.vy * dt
      p.x = ((x + w) % w) / w
      p.y = ((y + h) % h) / h
      ctx.globalAlpha = (0.46 + 0.41 * Math.sin(phase * 1.6)) * (night ? 1 : 0.8)
      if (glow) {
        const radius = p.r * 6
        ctx.drawImage(glow, x - radius, y - radius, radius * 2, radius * 2)
      } else {
        ctx.beginPath()
        ctx.arc(x, y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
}
