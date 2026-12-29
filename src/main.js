import { mount } from 'svelte'
import App from './App.svelte'

mount(App, { target: document.body })

if (import.meta.env.PROD && location.hostname === 'trivia-art.threesam.com'
    && !new URLSearchParams(location.search).has('test')) {
  const tracker = document.createElement('script')
  tracker.src = 'https://analytics.sixtom.com/script.js'
  tracker.dataset.websiteId = 'dc7a3115-e1c8-4b57-a49b-3836b3346223'
  tracker.dataset.doNotTrack = 'true'
  tracker.dataset.excludeSearch = 'true'
  document.head.appendChild(tracker)
}
