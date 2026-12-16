const $ = selector => document.querySelector(selector)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const nav = $('#nav')
if (nav) {
  $('#yr').textContent = new Date().getFullYear()
  const sections = [...document.querySelectorAll('[data-nav]')]
  const links = document.querySelectorAll('.nav-main a')
  const menu = $('#menu')
  const toggle = $('#menuBtn')
  function update() {
    const current = sections.filter(s => s.getBoundingClientRect().top <= 86).pop() || sections[0]
    nav.dataset.tone = menu.classList.contains('open') ? 'dark' : current.dataset.nav
    nav.classList.toggle('at-top', scrollY < 40)
    for (const link of links) {
      const active = current.dataset.spy === link.dataset.s
      link.classList.toggle('on',active)
      if (active) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
  }
  function setMenu(open) {
    menu.classList.toggle('open',open)
    toggle.setAttribute('aria-expanded',String(open))
    toggle.textContent = open ? 'Close' : 'Menu'
    document.body.classList.toggle('locked',open)
    for (const el of document.querySelectorAll('main,footer,.sr-only,.nav .mark')) el.inert = open
    if (open) menu.querySelector('a').focus()
    else toggle.focus({preventScroll:true})
    update()
  }
  toggle.onclick = () => setMenu(!menu.classList.contains('open'))
  menu.onclick = e => { if (e.target.closest('a')) setMenu(false) }
  document.addEventListener('keydown',e => {
    if (!menu.classList.contains('open')) return
    if (e.key === 'Escape') setMenu(false)
    if (e.key !== 'Tab') return
    const last = menu.querySelector('.menu-soc a:last-child')
    if (e.shiftKey && document.activeElement === toggle) { e.preventDefault(); last.focus() }
    if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); toggle.focus() }
  })
  addEventListener('resize',() => {
    if (innerWidth > 960 && menu.classList.contains('open')) setMenu(false)
    update()
  })
  addEventListener('scroll',update,{passive:true})
  update()

  if ('IntersectionObserver' in window && !motion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('in')
        observer.unobserve(entry.target)
      }
    })
    document.querySelectorAll('.rv').forEach(el=>observer.observe(el))
  }
  const poster = $('#poster')
  poster.onpointermove = e => {
    if (motion.matches || e.pointerType !== 'mouse') return
    const rect = poster.getBoundingClientRect()
    poster.style.rotate = (-5 + 4*(e.clientX-rect.left)/rect.width)+'deg'
  }
  poster.onpointerleave = () => poster.style.rotate = ''
  const player = $('.player')
  const film = player.querySelector('video')
  const close = player.querySelector('button')
  let opener
  function zoom(reverse) {
    if (motion.matches || !player.animate) return
    const from = opener.getBoundingClientRect()
    const to = player.getBoundingClientRect()
    const x = from.left + from.width / 2 - to.left - to.width / 2
    const y = from.top + from.height / 2 - to.top - to.height / 2
    return player.animate([
      { transform:'translate('+x+'px,'+y+'px) scale('+from.width/to.width+')', opacity:0.35 },
      { transform:'none', opacity:1 }
    ], { duration:reverse ? 190 : 340, direction:reverse ? 'reverse' : 'normal',
         easing:reverse ? 'ease-in' : 'cubic-bezier(.2,.8,.2,1)' })
  }
  function dismiss() {
    if (!player.open || player.classList.contains('closing')) return
    player.classList.add('closing')
    film.pause()
    const animation = zoom(true)
    if (animation) animation.onfinish = () => player.close()
    else player.close()
  }
  close.onclick = dismiss
  player.oncancel = e => { e.preventDefault(); dismiss() }
  player.onclick = e => { if (e.target === player) dismiss() }
  player.onclose = () => {
    player.classList.remove('closing')
    film.removeAttribute('src')
    film.load()
  }
  for (const box of document.querySelectorAll('.media')) {
    const video = box.querySelector('video')
    const article = box.closest('article')
    const clip = box.dataset.clip
    const title = article.querySelector('h3').textContent + (clip ? ' / ' + clip : '')
    if (player.showModal) {
      box.querySelector('.media-tag').textContent = '▶ Watch ' + (clip || 'gameplay')
      box.setAttribute('aria-label','Watch '+title+' gameplay')
      box.setAttribute('aria-haspopup','dialog')
      box.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        opener = box
        stop()
        $('#playerTitle').textContent = title
        player.querySelector('a').href = box.href
        film.setAttribute('aria-label',title+' gameplay')
        film.poster = box.querySelector('img').src
        film.src = box.dataset.film || 'videos/'+article.id+'.mp4'
        player.style.setProperty('--ratio',box.dataset.ratio || 16/9)
        player.showModal()
        zoom(false)
        film.play().catch(() => {}) // Native controls remain available if autoplay is blocked.
      }
    }
    function stop() {
      video.pause()
      box.classList.remove('playing')
    }
    function preview() {
      if (player.open || motion.matches || navigator.connection?.saveData) return
      video.currentTime = 0
      video.play().catch(stop)
    }
    video.onplaying = () => box.classList.add('playing')
    video.onended = stop
    box.onpointerenter = e => { if (e.pointerType === 'mouse') preview() }
    box.onpointerleave = box.onblur = stop
    box.onfocus = () => { if (box.matches(':focus-visible')) preview() }
    motion.addEventListener('change',stop)
  }
  const copy = $('[data-copy]')
  copy.hidden = !navigator.clipboard
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText($('.mail > a').textContent)
      copy.textContent = 'Copied ✓'
    } catch { copy.textContent = 'Select email above' }
    setTimeout(()=>copy.textContent = 'Copy email',2500)
  }
  const form = $('.form')
  form.onsubmit = async e => {
    e.preventDefault()
    const button = form.querySelector('button')
    const status = form.querySelector('[role=status]')
    if (button.disabled) return
    button.disabled = true
    status.textContent = 'Sending…'
    try {
      const response = await fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'},signal:AbortSignal.timeout(20000)})
      if (!response.ok) throw Error()
      status.textContent = 'Thanks, your message was sent.'
      form.reset()
    } catch {
      status.textContent = 'I couldn’t confirm delivery. Please try again or use the email link.'
    } finally { button.disabled = false }
  }
}

const gallery = $('dialog.lightbox')
if (gallery && gallery.showModal) {
  for (const link of document.querySelectorAll('.d-shot')) {
    link.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      const image = gallery.querySelector('img')
      image.src = link.href
      image.alt = link.querySelector('img').alt
      gallery.querySelector('p').textContent = link.textContent.trim()
      gallery.showModal()
    }
  }
  gallery.onclick = e => { if (e.target === gallery || e.target.closest('button')) gallery.close() }
}
