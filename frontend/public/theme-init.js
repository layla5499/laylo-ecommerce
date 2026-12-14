// Apply the saved theme before first paint to avoid a flash (external file so the CSP can forbid inline scripts)
try {
  var t = JSON.parse(localStorage.getItem('layla-theme') || '{}').state;
  t = t && t.theme;
  if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark');
} catch (e) {}
