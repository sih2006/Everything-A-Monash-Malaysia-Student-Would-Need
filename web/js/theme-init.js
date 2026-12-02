// Runs before anything is drawn. It reads the saved look and dark-mode choice
// and puts them on the page, so the first paint already has the right colours.
// It is a plain script (not a module) so the browser runs it straight away.
(function () {
  var theme = null, look = null, side = null, width = null;
  try {
    theme = localStorage.getItem('theme');
    look = localStorage.getItem('look');
    side = localStorage.getItem('sideOpen');
    width = Number(localStorage.getItem('sideWidth'));
  } catch (e) { /* storage is blocked: use the defaults */ }
  if (!theme) theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  if (['tropical', 'sticker', 'market', 'classic'].indexOf(look) < 0) look = 'tropical';
  if (look === 'market') theme = 'dark';      // the night market look is always dark
  document.documentElement.dataset.look = look;
  document.documentElement.dataset.theme = theme;
  // The side menu hides by default and comes out when you point at the left edge.
  document.documentElement.dataset.side = side === 'yes' ? 'open' : 'auto';
  if (width >= 200 && width <= 420) document.documentElement.style.setProperty('--side-w', width + 'px');
})();
