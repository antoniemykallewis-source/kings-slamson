(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const pages = [...document.querySelectorAll('main section')]
  const nav = [...document.querySelectorAll('nav a')]
  const box = $('lightbox')
  const media = $('content')
  const sound = new Audio()
  let active = null, page = 0
  const syncWidth = () => document.documentElement.style.setProperty('--size', document.documentElement.clientWidth / 1600)
  syncWidth()
  addEventListener('resize', syncWidth)
  const where = () => {
    const threshold = innerHeight * .44
    let top = pages.filter(el => el.getBoundingClientRect().top <= threshold).length - 1
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 6) top = pages.length-1
    page = Math.max(0,top)
    nav.forEach((el,i) => el.setAttribute('aria-current',String(i===page)))
  }
  addEventListener('scroll', where, {passive:true})
  addEventListener('load', where)
  where()
  const listen = document.querySelector('.listen-btn')
  const syncLabel = () => {
    listen.querySelector('span').textContent = (active===listen && !sound.paused) ? 'Pause Kenny Caraway' : 'Play Kenny Caraway'
  }
  sound.onpause = sound.onplaying = syncLabel
  function stop() {
    sound.pause()
    if (active) {
      active.classList.remove('playing')
      active.setAttribute('aria-pressed','false')
      active.style.removeProperty('--progress')
      active = null
    }
  }
  document.addEventListener('reference-open',stop)
  function modal(title,src,link,label) {
    stop()
    $('name').textContent=title
    $('full').hidden=!link
    $('full').href=link || '#'
    $('full').textContent=label || 'Open original'
    media.replaceChildren(src)
    if (!box.open) box.showModal()
    syncWidth()
  }
  function close() {
    box.querySelector('video')?.pause()
    media.replaceChildren()
    if (box.open) box.close()
    syncWidth()
  }
  $('dismiss').onclick=close
  box.oncancel=()=>{media.replaceChildren()}
  box.onclose=()=>{
    media.replaceChildren()
    syncWidth()
  }
  box.onclick=e=>{if(e.target===box)close()}
  document.querySelectorAll('img.zoom').forEach(pic => {
    pic.tabIndex=0
    pic.setAttribute('role','button')
    pic.setAttribute('aria-haspopup','dialog')
    pic.setAttribute('aria-label','Enlarge. '+pic.alt)
    pic.onclick=()=>{
      const full=new Image()
      full.src=pic.src
      full.alt=pic.alt
      full.onclick=close
      modal(pic.alt,full)
    }
    pic.onkeydown=e=>{if (e.key==='Enter'||e.key===' ') {e.preventDefault();pic.click()}}
  })
  const videos={
    patrick:['patrick','Dan Patrick • NBC Sports','patrick']
  }
  document.querySelectorAll('[data-video]').forEach(b=>{
    b.setAttribute('aria-haspopup','dialog')
    b.onclick=()=>{
      const [id,title,poster]=videos[b.dataset.video]
      const vid=document.createElement('video')
      vid.controls=true
      vid.playsInline=true
      vid.preload='metadata'
      vid.poster='assets/'+poster+'.jpg'
      vid.src='media/'+id+'.mp4'
      const cc=document.createElement('track')
      cc.src='media/'+id+'.vtt'
      cc.kind='captions'
      cc.label='English'
      cc.srclang='en'
      vid.appendChild(cc)
      modal(title,vid,vid.src,'Open video')
      vid.play().catch(()=>{})
    }
  })
  document.querySelectorAll('[data-audio]').forEach(b=>{
    b.setAttribute('aria-pressed','false')
    b.onclick=async()=>{
      if (active===b && !sound.paused) {sound.pause();b.classList.remove('playing');b.setAttribute('aria-pressed','false');return}
      if (active!==b) {
        stop()
        sound.src='media/'+b.dataset.audio+'.mp3'
        active=b
      }
      b.classList.add('playing')
      b.setAttribute('aria-pressed','true')
      try {await sound.play()} catch(e) {
        if (active===b && e.name!=='AbortError') {
          const a=document.createElement('audio')
          a.controls=true;a.src=sound.src
          modal(b.querySelector('span').firstChild.nodeValue,a,a.src,'Open audio')
        }
      }
    }
  })
  sound.onended=stop
  sound.ontimeupdate=()=>{
    if (!active || !Number.isFinite(sound.duration)) return
    active.style.setProperty('--progress',100*sound.currentTime/sound.duration+'%')
  }
  document.querySelectorAll('[data-yt]').forEach(b=>{
    b.setAttribute('aria-haspopup','dialog')
    b.onclick=()=>{
      const id=b.dataset.yt, start=b.dataset.start, end=b.dataset.end
      const iframe=document.createElement('iframe')
      iframe.title=b.dataset.title
      iframe.allow='autoplay; encrypted-media; fullscreen; picture-in-picture'
      iframe.allowFullscreen=true
      iframe.referrerPolicy='strict-origin-when-cross-origin'
      const yt='https://www.youtube.com/watch?v='+id+(start?'&t='+start+'s':'')
      const args=new URLSearchParams({autoplay:1,playsinline:1,rel:0})
      if (start) {args.set('start',start);args.set('end',end)}
      iframe.src='https://www.youtube.com/embed/'+id+'?'+args
      modal(b.dataset.title,iframe,yt,'Watch on YouTube')
    }
  })
  addEventListener('keydown',e=>{
    if (box.open || $('reference').open || e.target.matches('input') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key==='Escape') stop()
    if (!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault()
    const n=Math.max(0,Math.min(page+(e.key==='ArrowRight'?1:-1),pages.length-1))
    pages[n].scrollIntoView()
  })
  const fallbacks = {tailor:'colors',sitting:'colors',guards:'archive',case:'archive','two-copies':'print','game-night':'poster',release:'print'}
  function jump() {
    const wanted=location.hash.slice(1)
    if (Object.hasOwn(fallbacks,wanted))$(fallbacks[wanted]).scrollIntoView()
  }
  addEventListener('hashchange',jump)
  if(location.hash)jump()
})()
