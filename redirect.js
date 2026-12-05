// Linkly short-link resolver for navaratne.uk
// shared by /gh /ig /fb /slack /linkedin /lkd index pages and the 404 handler
// config comes from link.navaratne.uk/api/shorts (5-minute localStorage cache)
// with hardcoded defaults so the links keep working if Linkly is down
;(function () {
  var DEFAULTS = {
    gh: { url: 'https://github.com/JacobNavaratne' },
    ig: { url: 'https://www.instagram.com/' },
    fb: { url: 'https://www.facebook.com/' },
    slack: { url: 'https://hackclub.enterprise.slack.com/team/U0AEYDUCLKF' },
    linkedin: { url: 'https://www.linkedin.com/in/jacob-navaratne-53a076405' },
    lkd: { url: 'https://www.linkedin.com/in/jacob-navaratne-53a076405' }
  }
  var CACHE_KEY = 'linkly-shorts'
  var CACHE_TTL = 5 * 60 * 1000
  var API = 'https://link.navaratne.uk'

  function parts() {
    var seg = location.pathname.replace(/^\/+|\/+$/g, '').split('/')
    return { key: (seg[0] || '').toLowerCase(), rest: seg.slice(1).filter(Boolean).join('/') }
  }

  // null = not a short link (leave the real 404 alone)
  // ''  = a known short that's turned off
  // url = where to go; extra path segments are appended (e.g. /gh/linkly)
  function resolve(cfg, p) {
    var c = cfg[p.key]
    if (!c) return null
    if (!c.url) return ''
    var base = String(c.url).replace(/\/+$/, '')
    return p.rest ? base + '/' + p.rest : base
  }

  function track(ref, dest) {
    try {
      var ms = Math.round(performance.now())
      var img = new Image()
      img.src = API + '/api/track?ref=' + encodeURIComponent(ref) +
        '&dest=' + encodeURIComponent(dest) + '&ms=' + ms
    } catch (e) { /* analytics must never block a redirect */ }
  }

  function go(target, p) {
    var ref = '/' + p.key + (p.rest ? '/' + p.rest : '')
    track(ref, target)
    location.replace(target)
  }

  function withConfig(cb) {
    try {
      var raw = localStorage.getItem(CACHE_KEY)
      if (raw) {
        var parsed = JSON.parse(raw)
        if (Date.now() - parsed.t < CACHE_TTL) return cb(parsed.c, true)
      }
    } catch (e) { /* fall through to network */ }
    if (!window.fetch) return cb(DEFAULTS, false)
    fetch(API + '/api/shorts', { cache: 'no-store' })
      .then(function (r) { return r.json() })
      .then(function (c) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), c: c })) } catch (e) {}
        cb(c, false)
      })
      .catch(function () { cb(DEFAULTS, false) })
  }

  function show(message) {
    var el = document.getElementById('linkly-msg')
    if (el) el.textContent = message
  }

  // reveal the real 404 on the 404 page; on a stub page (no #page element) the
  // path WAS meant to be a short, so say so rather than leaving a dead spinner
  function revealNotFound() {
    var page = document.getElementById('page')
    if (page) {
      page.classList.remove('resolving')
      return
    }
    show('This short link is not available right now.')
  }

  var p = parts()
  if (!p.key) return // the site root is never a short link

  withConfig(function (cfg) {
    var target = resolve(cfg, p)
    if (target === null) return revealNotFound() // not a short — leave the 404 alone
    if (target === '') return show('This short link is turned off right now.')
    go(target, p)
  })
})()
