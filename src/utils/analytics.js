const trackerReady = new Promise(resolve => {
  if (!import.meta.env.PROD || location.hostname !== 'trivia-art.threesam.com'
      || new URLSearchParams(location.search).has('test')) {
    resolve(null)
    return
  }

  const script = document.createElement('script')
  script.src = 'https://analytics.sixtom.com/script.js'
  script.dataset.websiteId = 'dc7a3115-e1c8-4b57-a49b-3836b3346223'
  script.dataset.doNotTrack = 'true'
  script.dataset.excludeSearch = 'true'
  script.onload = () => resolve(window.umami)
  script.onerror = () => resolve(null)
  document.head.appendChild(script)
})

export function track(name) {
  trackerReady.then(tracker => tracker?.track(name)).catch(() => {
    // An unavailable tracker must never stop a round.
  })
}
