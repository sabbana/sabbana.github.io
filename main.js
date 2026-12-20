const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigasi');
const compact = matchMedia('(max-width: 760px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const links = [...navigation.querySelectorAll('a[href^="#"]')];
const sections = links.map(link => document.querySelector(link.hash));
const header = document.querySelector('.header');
const progress = document.querySelector('.progress');

const root = document.documentElement;
const indonesian = root.lang === 'id';
const language = navigation.querySelector('.language-switch');
const themeToggle = navigation.querySelector('.theme-toggle');
const themeLabel = themeToggle.querySelector('.theme-label');
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let selectedTheme;

try {
  const saved = localStorage.getItem('profile-theme');
  if (saved === 'light' || saved === 'dark') selectedTheme = saved;
} catch {}

function applyTheme() {
  const dark = (selectedTheme || (systemTheme.matches ? 'dark' : 'light')) === 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  themeColor.content = dark ? '#15192c' : '#f8f8f5';
  const label = indonesian ? (dark ? 'Terang' : 'Gelap') : (dark ? 'Light' : 'Dark');
  themeLabel.textContent = label;
  themeToggle.setAttribute('aria-label', indonesian ? 'Gunakan tema ' + label.toLowerCase() : 'Switch to ' + label.toLowerCase() + ' theme');
}

themeToggle.hidden = false;
applyTheme();
systemTheme.addEventListener('change', applyTheme);
themeToggle.addEventListener('click', () => {
  selectedTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('profile-theme', selectedTheme); } catch {}
  applyTheme();
});

language.addEventListener('click', () => {
  const current = links.find(link => link.getAttribute('aria-current') === 'location');
  language.hash = location.hash || current?.hash || '';
});

const tagline = document.querySelector('.hero-tagline');
const taglineText = tagline.textContent.trim();
const typed = document.createElement('span');
typed.className = 'tagline-typed';
typed.setAttribute('aria-hidden', 'true');

let typingFrame;
let typingPause;

function typeTagline(delay = 0) {
  typed.textContent = '';
  const start = performance.now() + delay;
  let length = 0;

  function draw(now) {
    const nextLength = Math.min(taglineText.length, Math.max(0, Math.floor((now - start) / 47)));
    if (nextLength !== length) {
      length = nextLength;
      typed.textContent = taglineText.slice(0, length);
    }

    if (length < taglineText.length) typingFrame = requestAnimationFrame(draw);
    else typingPause = setTimeout(typeTagline, 5000);
  }

  typingFrame = requestAnimationFrame(draw);
}

function syncTaglineMotion() {
  cancelAnimationFrame(typingFrame);
  clearTimeout(typingPause);
  if (reducedMotion.matches) {
    typed.remove();
    tagline.classList.remove('is-typing');
    return;
  }

  tagline.append(typed);
  tagline.classList.add('is-typing');
  typeTagline(240);
}

syncTaglineMotion();
reducedMotion.addEventListener('change', syncTaglineMotion);

function setMenu(open) {
  menu.hidden = !compact.matches;
  menu.setAttribute('aria-expanded', String(compact.matches && open));
  navigation.hidden = compact.matches && !open;
}

setMenu(false);
compact.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(navigation.hidden));
navigation.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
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
}

function scheduleScrollUpdate() {
  if (pendingFrame) return;

  pendingFrame = true;
  requestAnimationFrame(updateScroll);
}

updateScroll();
addEventListener('scroll', scheduleScrollUpdate, { passive: true });
addEventListener('resize', scheduleScrollUpdate);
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
const previous = document.querySelector('[data-slide="-1"]');
const next = document.querySelector('[data-slide="1"]');
let visibleProjects = projects;

function currentSlide() {
  if (visibleProjects.length < 2) return 0;

  const distance = visibleProjects[1].offsetLeft - visibleProjects[0].offsetLeft;
  return Math.max(0, Math.min(visibleProjects.length - 1, Math.round(projectList.scrollLeft / distance)));
}

function updateSlideControls() {
  const index = currentSlide();
  const text = indonesian ? `Proyek ${index + 1} dari ${visibleProjects.length}` : `Project ${index + 1} of ${visibleProjects.length}`;
  if (results.textContent !== text) results.textContent = text;
  previous.setAttribute('aria-disabled', String(index === 0));
  next.setAttribute('aria-disabled', String(index === visibleProjects.length - 1));
}

function showSlide(index) {
  const slide = visibleProjects[index];
  if (!slide) return;

  projectList.scrollTo({ left: slide.offsetLeft, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
}

document.querySelector('.portfolio-toolbar').hidden = false;
updateSlideControls();
previous.addEventListener('click', () => showSlide(currentSlide() - 1));
next.addEventListener('click', () => showSlide(currentSlide() + 1));
projectList.addEventListener('scroll', updateSlideControls, { passive: true });
new ResizeObserver(updateSlideControls).observe(projectList);
projectList.addEventListener('keydown', event => {
  if (event.target !== projectList) return;

  const index = currentSlide();
  const destinations = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: visibleProjects.length - 1 };
  if (!Object.hasOwn(destinations, event.key)) return;

  event.preventDefault();
  showSlide(destinations[event.key]);
});

filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;

  const filter = button.dataset.filter;
  filterButtons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));

  visibleProjects = projects.filter(project => {
    project.hidden = filter !== 'all' && !project.dataset.category.split(' ').includes(filter);
    return !project.hidden;
  });
  projectList.scrollTo({ left: 0, behavior: 'auto' });
  updateSlideControls();
  animateEntrance(visibleProjects[0], 340);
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
    const label = indonesian ? 'Lihat proyek' : 'View project';
    button.setAttribute('aria-label', label + ': ' + title.textContent);
    button.innerHTML = label + ' <span aria-hidden="true">↗</span>';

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

const toolHaul = document.querySelector('.tool-haul');
const toolsMotion = document.querySelector('.tools-motion');
const toolsList = toolHaul.querySelector('.tools-list');
const repeatedTools = toolsList.cloneNode(true);
repeatedTools.setAttribute('aria-hidden', 'true');
toolsList.after(repeatedTools);

function syncToolMotion() {
  toolsMotion.hidden = reducedMotion.matches;
  toolHaul.classList.toggle('is-moving', !reducedMotion.matches);
}

toolsMotion.addEventListener('click', () => {
  const paused = toolHaul.classList.toggle('is-paused');
  toolsMotion.textContent = indonesian
    ? (paused ? 'Lanjutkan animasi' : 'Jeda animasi')
    : (paused ? 'Resume motion' : 'Pause motion');
});
reducedMotion.addEventListener('change', syncToolMotion);
syncToolMotion();
