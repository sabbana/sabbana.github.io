const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigasi');
const compact = matchMedia('(max-width: 760px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const links = [...navigation.querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
const header = document.querySelector('.header');
const progress = document.querySelector('.progress');
const projectImages = [...document.querySelectorAll('[data-parallax]')];

const tagline = document.querySelector('.hero-tagline');

if (!reducedMotion.matches) {
  const text = tagline.textContent.trim();
  const typed = document.createElement('span');
  typed.className = 'tagline-typed';
  typed.setAttribute('aria-hidden', 'true');
  tagline.append(typed);
  tagline.classList.add('is-typing');

  const start = performance.now() + 240;
  let frame;
  let length = 0;

  function typeTagline(now) {
    const nextLength = Math.min(text.length, Math.max(0, Math.floor((now - start) / 47)));
    if (nextLength !== length) {
      length = nextLength;
      typed.textContent = text.slice(0, length);
    }
    if (length < text.length) frame = requestAnimationFrame(typeTagline);
  }

  frame = requestAnimationFrame(typeTagline);
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;

    cancelAnimationFrame(frame);
    typed.remove();
    tagline.classList.remove('is-typing');
  });
}

const architecture = document.querySelector('.architecture');
const replay = architecture.querySelector('.architecture-replay');

function playArchitecture() {
  architecture.classList.remove('is-playing');
  // Flush the class removal so repeated clicks restart the CSS timeline.
  void architecture.offsetWidth;
  architecture.classList.add('is-playing');
}

function syncArchitectureMotion() {
  replay.hidden = reducedMotion.matches;
  if (reducedMotion.matches) architecture.classList.remove('is-playing');
  else playArchitecture();
}

syncArchitectureMotion();
replay.addEventListener('click', playArchitecture);
reducedMotion.addEventListener('change', syncArchitectureMotion);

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
document.addEventListener('click', event => {
  if (compact.matches && !navigation.hidden &&
      !menu.contains(event.target) && !navigation.contains(event.target)) {
    setMenu(false);
  }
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

function animateEntrance(element, duration, delay = 0) {
  if (reducedMotion.matches) return;

  element.getAnimations().find(animation => animation.id === 'entrance')?.cancel();
  element.animate([
    { opacity: .48, transform: 'translateY(12px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ], { id: 'entrance', duration, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.25,1)' });
}

reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;

  for (const animation of document.getAnimations()) {
    if (animation.id === 'entrance') animation.cancel();
  }
});

const reveals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;

    animateEntrance(entry.target, 500);
    reveals.unobserve(entry.target);
  }
}, { threshold: .14 });

document.querySelectorAll('[data-reveal]').forEach(section => reveals.observe(section));

const filters = document.querySelector('.project-filters');
const filterButtons = [...filters.querySelectorAll('button')];
const projectList = document.querySelector('#project-list');
const projects = [...projectList.querySelectorAll('[data-category]')];
const results = document.querySelector('#project-results');

results.textContent = 'Showing ' + projects.length + ' projects.';
document.querySelector('.portfolio-toolbar').hidden = false;
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;

  const filter = button.dataset.filter;
  projectList.dataset.filter = filter;
  filterButtons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));

  const visible = projects.filter(project => {
    project.hidden = filter !== 'all' && !project.dataset.category.split(' ').includes(filter);
    return !project.hidden;
  });
  visible.forEach((project, index) => {
    reveals.unobserve(project);
    animateEntrance(project, 340, Math.min(index, 3) * 35);
  });

  results.textContent = 'Showing ' + visible.length + ' projects.';
  scheduleScrollUpdate();
});

const projectDialog = document.querySelector('#project-dialog');

if (typeof projectDialog.showModal === 'function') {
  const dialogVisual = projectDialog.querySelector('.project-dialog-visual');
  const dialogStatus = projectDialog.querySelector('.project-status');
  const dialogTitle = projectDialog.querySelector('#project-dialog-title');
  const dialogOverview = projectDialog.querySelector('.project-dialog-overview');
  const dialogDetail = projectDialog.querySelector('.project-dialog-detail');
  const dialogTags = projectDialog.querySelector('.project-dialog-tags');
  let opener;

  for (const project of projects) {
    const details = project.querySelector('.project-details');
    const title = project.querySelector('h3');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-open';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', 'project-dialog');
    button.setAttribute('aria-label', 'View project: ' + title.textContent);
    button.innerHTML = 'View project <span aria-hidden="true">↗</span>';

    button.addEventListener('click', () => {
      const visual = project.querySelector('.project-image img').cloneNode();
      const tags = project.querySelector('.tags');
      visual.loading = 'eager';
      dialogVisual.replaceChildren(visual);
      dialogStatus.textContent = project.querySelector('.project-status').textContent;
      dialogTitle.textContent = title.textContent;
      dialogOverview.textContent = project.querySelector('.project-overview').textContent;
      dialogDetail.textContent = details.querySelector('p').textContent;
      dialogTags.replaceChildren(...(tags ? [tags.cloneNode(true)] : []));

      opener = button;
      projectDialog.showModal();
      projectDialog.scrollTop = 0;
    });

    details.hidden = true;
    details.after(button);
  }

  projectDialog.querySelector('.project-dialog-close').addEventListener('click', () => projectDialog.close());
  projectDialog.addEventListener('click', event => {
    if (event.target === projectDialog) projectDialog.close();
  });
  projectDialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
}
