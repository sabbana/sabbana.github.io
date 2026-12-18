const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigasi');
const compact = matchMedia('(max-width: 760px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const links = [...navigation.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
const header = document.querySelector('.header');
const progress = document.querySelector('.progress');
const projectImages = [...document.querySelectorAll('[data-parallax]')];

function setMenu(open) {
  menu.hidden = !compact.matches;
  menu.setAttribute('aria-expanded', String(compact.matches && open));
  navigation.hidden = compact.matches && !open;
}

setMenu(false);
compact.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(navigation.hidden));
navigation.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !compact.matches) return;

  setMenu(false);
  const destination = document.querySelector(link.hash);
  destination.tabIndex = -1;
  destination.focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && !navigation.hidden) {
    setMenu(false);
    menu.focus();
  }
});

let pendingFrame = false;

function updateScroll() {
  pendingFrame = false;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = 'scaleX(' + (maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0) + ')';

  const readingLine = header.offsetHeight + Math.min(innerHeight * .29, 220);
  let active = sections.findLastIndex(section => section.getBoundingClientRect().top <= readingLine);
  if (maxScroll > 0 && scrollY > 0 && scrollY >= maxScroll - 2) active = sections.length - 1;
  links.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  updateParallax();
}

function updateParallax() {
  if (reducedMotion.matches) return;

  const viewport = innerHeight;
  const visibleImages = projectImages
    .map(frame => ({ frame, bounds: frame.getBoundingClientRect() }))
    .filter(({ bounds }) => bounds.bottom > 0 && bounds.top < viewport);

  for (const { frame, bounds } of visibleImages) {
    const progress = (viewport - bounds.top) / (viewport + bounds.height);
    frame.style.setProperty('--parallax', ((progress - .5) * 12).toFixed(2) + '%');
  }
}

function scheduleScrollUpdate() {
  if (pendingFrame) return;

  pendingFrame = true;
  requestAnimationFrame(updateScroll);
}

updateScroll();
addEventListener('scroll', scheduleScrollUpdate, { passive: true });
addEventListener('resize', scheduleScrollUpdate);
reducedMotion.addEventListener('change', scheduleScrollUpdate);
new ResizeObserver(scheduleScrollUpdate).observe(document.body);

const reveals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;

    if (!reducedMotion.matches) {
      entry.target.animate([
        { opacity: .45, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 540, easing: 'cubic-bezier(.2,.7,.25,1)' });
    }
    reveals.unobserve(entry.target);
  }
}, { threshold: .14 });

document.querySelectorAll('[data-reveal]').forEach(section => reveals.observe(section));
