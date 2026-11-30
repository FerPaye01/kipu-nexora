// Apply the saved non-personal preference before the app and CSS paint.
(() => {
  let theme = 'light'
  try { if (localStorage.getItem('nexora-theme') === 'dark') theme = 'dark' } catch { /* Storage may be unavailable. */ }
  document.documentElement.dataset.theme = theme
  document.documentElement.classList.add(theme)
})()
