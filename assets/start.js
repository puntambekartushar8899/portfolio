// Runs before the page is drawn: keeps the first screen dark until the intro film is ready, so the finished page never flashes first.
// It gives up after 5 seconds, and does nothing for links to a slide, the editor's preview or people who ask for less motion.
if (!location.hash && window === window.parent && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  document.documentElement.classList.add('opening');
  setTimeout(() => document.documentElement.classList.remove('opening'), 5000);
}
