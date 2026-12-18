import { PROJECTS, TOOL_ICONS } from './projects-data.js';

const projectGrid = document.querySelector('#project-grid');
const contactDialog = document.querySelector('#contact-dialog');
const isArchive = Boolean(projectGrid);

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

const svgNamespace = 'http://www.w3.org/2000/svg';
const iconSymbols = new Map();
const svgSprite = document.createElementNS(svgNamespace, 'svg');
svgSprite.classList.add('svg-sprite');
svgSprite.setAttribute('aria-hidden', 'true');
document.body.prepend(svgSprite);

function iconReference(key) {
  const asset = TOOL_ICONS[key];
  const variant = document.documentElement.dataset.theme !== 'light' && asset.length > 1 ? 1 : 0;
  const symbolId = 'tool-logo-' + key + '-' + variant;
  if (iconSymbols.has(symbolId)) return '#' + symbolId;

  const { documentElement: mark } = new DOMParser().parseFromString(asset[variant], 'image/svg+xml');
  const symbol = document.createElementNS(svgNamespace, 'symbol');
  symbol.id = symbolId;
  for (const attribute of ['viewBox', 'preserveAspectRatio', 'fill', 'fill-rule', 'stroke', 'stroke-width']) {
    if (mark.hasAttribute(attribute)) symbol.setAttribute(attribute, mark.getAttribute(attribute));
  }

  // Keep clip paths, masks, and paint references local to each original brand mark.
  const ids = new Map();
  for (const node of mark.querySelectorAll('[id]')) {
    const original = node.id;
    node.id = symbolId + '-' + original;
    ids.set(original, node.id);
  }
  for (const node of mark.querySelectorAll('*')) {
    for (const attribute of node.attributes) {
      attribute.value = attribute.value.replace(/url\(#([^)]+)\)/g, (reference, id) =>
        ids.has(id) ? 'url(#' + ids.get(id) + ')' : reference);
      if (attribute.localName === 'href' && ids.has(attribute.value.slice(1))) {
        attribute.value = '#' + ids.get(attribute.value.slice(1));
      }
    }
  }
  for (const node of mark.children) symbol.append(document.importNode(node, true));
  svgSprite.append(symbol);
  iconSymbols.set(symbolId, symbol);
  return '#' + symbolId;
}

function brandIcon(key) {
  if (!Object.hasOwn(TOOL_ICONS, key)) return null;

  const logo = document.createElementNS(svgNamespace, 'svg');
  logo.classList.add('brand-icon');
  logo.setAttribute('aria-hidden', 'true');
  logo.setAttribute('focusable', 'false');
  logo.dataset.brand = key;
  const artwork = document.createElementNS(svgNamespace, 'use');
  artwork.setAttribute('href', iconReference(key));
  logo.append(artwork);
  return logo;
}

function toolIdentity(tool) {
  const logo = brandIcon(tool.key);
  if (!logo) return document.createTextNode(tool.name);

  const label = element('span', 'brand-label');
  label.append(logo, element('span', '', tool.name));
  return label;
}

const filterBar = document.querySelector('.filters');
const projectFilters = Array.from(document.querySelectorAll('[data-filter]'));

function positionFilterInset(animate = false) {
  const current = filterBar.querySelector('[aria-pressed="true"]');
  // Layout offsets exclude the hover lift, so the inset lands on the resting button.
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = current;
  filterBar.classList.toggle('is-switching', animate);
  filterBar.style.setProperty('--filter-x', offsetLeft + 'px');
  filterBar.style.setProperty('--filter-y', offsetTop + 'px');
  filterBar.style.setProperty('--filter-width', offsetWidth + 'px');
  filterBar.style.setProperty('--filter-height', offsetHeight + 'px');
}

function setProjectFilter(category, animate = false) {
  for (const filter of projectFilters) {
    filter.setAttribute('aria-pressed', String(filter.dataset.filter === category));
  }
  for (const card of projectGrid.children) {
    card.hidden = category !== 'all' && !card.dataset.categories.split(' ').includes(category);
  }
  positionFilterInset(animate);
}

function renderArchive() {
  const fragment = document.createDocumentFragment();
  for (const project of PROJECTS) {
    const card = element('a', 'project-card');
    card.href = 'project.html?project=' + encodeURIComponent(project.slug);
    card.dataset.categories = project.categories.join(' ');

    const title = element('h2', 'project-card-title', project.title);
    title.id = 'project-card-' + project.slug;
    card.setAttribute('aria-labelledby', title.id);

    card.append(
      title,
      element('p', 'project-card-summary', project.shortSummary),
      element('span', 'project-action', 'View case study')
    );
    fragment.append(card);
  }
  projectGrid.append(fragment);
}

const categoryNames = {
  workflow: 'Workflow automation',
  api: 'API integrations',
  'ai-voice': 'AI agents, voice and RAG'
};

function renderProjectCover(reading, project) {
  const tools = new Map(project.tools.map(tool => [tool.key, tool]));
  // Group tools used in parallel instead of drawing a chain between them.
  const stages = project.coverStages ?? project.tools.map(tool => [tool.key]);
  const cover = reading.querySelector('#cover-workflow');
  for (const keys of stages) {
    const stage = element('li', 'cover-step');
    const mark = element('span', 'cover-mark');
    const group = keys.map(key => tools.get(key));
    for (const tool of group) {
      const icon = brandIcon(tool.key);
      if (icon) mark.append(icon);
    }
    if (group.length > 1) stage.classList.add('cover-group');
    if (mark.childElementCount) stage.append(mark);
    stage.append(element('span', 'cover-label', group.map(tool => tool.name).join(', ')));
    cover.append(stage);
  }

  const categories = reading.querySelector('#project-categories');
  for (const category of project.categories) {
    const item = element('li');
    const link = element('a', '', categoryNames[category] ?? category);
    link.href = 'portfolio.html?filter=' + encodeURIComponent(category);
    item.append(link);
    categories.append(item);
  }

  const stack = reading.querySelector('#project-stack');
  for (const tool of tools.values()) {
    const item = element('li');
    const link = element('a');
    link.href = '#project-tool-' + tool.key;
    link.append(toolIdentity(tool));
    item.append(link);
    stack.append(item);
  }
}

// Inline line art for the case study. Integration marks use the shared brand sprite.
const casePaths = {
  alert: 'M10.3 4a2 2 0 0 1 3.4 0l8 14A2 2 0 0 1 20 21H4a2 2 0 0 1-1.7-3zM12 9v4m0 4h.01',
  bolt: 'M14 2 3 14h8l-1 8 11-13h-8z',
  phone: 'M6 3H4a2 2 0 0 0-2 2c1 9 8 16 17 17a2 2 0 0 0 2-2v-3l-5-2-2 2a16 16 0 0 1-7-7l2-2-2-5z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  note: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8h8m-8 4h8m-8 4h4',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7.5 12l3 3 6-6',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 14l3 3 5-5',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  sliders: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  bag: 'M4 7h16l1 14H3zM8 10V6a4 4 0 0 1 8 0v4',
  users: 'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3 3 0 0 1 0 6m2 4q4 1 4 6',
  chart: 'M3 3v18h18M7 16l5-6 3 3 6-8m-5 0h5v5',
  mail: 'M4 4.5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM3 7l9 6 9-6',
  chat: 'M21 11a9 9 0 0 1-13 8l-5 2 1.5-5A9 9 0 1 1 21 11ZM8 11h.1m4 0h.1m4 0h.1',
  spark: 'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM18 2v6m-3-3h6',
  route: 'M3 12h3c6 0 3-7 9-7h6m-3-3 3 3-3 3M6 12c6 0 3 7 9 7h6m-3-3 3 3-3 3',
  database: 'M20 6a8 3.5 0 1 1-16 0 8 3.5 0 1 1 16 0ZM4 6v12a8 3.5 0 0 0 16 0V6M4 12a8 3.5 0 0 0 16 0',
  send: 'M22 2 2 10l9 3 3 9zM11 13 22 2',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  external: 'M5 19 19 5M6 5h13v13',
  next: 'M3 12h18m-7-7 7 7-7 7',
  down: 'M5 9l7 7 7-7'
};

function caseIcon(key) {
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('case-icon');
  const path = document.createElementNS(svgNamespace, 'path');
  path.setAttribute('d', casePaths[key]);
  svg.append(path);
  return svg;
}

function renderCaseStudy(reading, project) {
  const [problem, ...detail] = project.fullBrief.split('\n\n');
  const overview = reading.querySelector('#project-overview-copy');
  for (const [icon, heading, text] of [
    ['alert', 'The Challenge', problem], ['bolt', 'The Solution', project.shortSummary]
  ]) {
    const card = element('div', 'case-panel case-' + icon);
    const mark = element('span', 'case-mark');
    mark.append(caseIcon(icon));
    card.append(mark, element('h3', '', heading), element('p', '', text));
    overview.append(card);
  }
  reading.querySelector('#case-detail').append(...detail.map(text => element('p', '', text)));
  reading.querySelector('.case-notes summary').append(caseIcon('down'));

  for (const tool of project.tools) {
    const card = element('li', 'case-panel project-tool');
    card.id = 'project-tool-' + tool.key;
    card.dataset.platform = tool.key;
    card.append(brandIcon(tool.key), element('span', 'case-role', tool.role),
      element('h3', '', tool.name), element('p', '', tool.roleDescription));
    reading.querySelector('#project-tools').append(card);
  }
  const flow = reading.querySelector('#project-flow');
  if (project.scenario) {
    const { src, width, height, alt } = project.scenario;
    const preview = element('a', 'scenario-preview');
    preview.href = src;
    preview.target = '_blank';
    preview.rel = 'noopener';
    const image = element('img');
    image.width = width;
    image.height = height;
    image.alt = alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.src = src;
    const caption = element('span', '', 'View full size');
    caption.append(caseIcon('external'));
    preview.append(image, caption);
    flow.before(preview);
  }
  project.workflowSteps.forEach((step, index) => {
    const row = element('li', 'case-step');
    const node = element('div', 'case-node');
    node.append(brandIcon(step.toolKey));
    const card = element('div', 'case-panel case-action');
    const meta = element('div', 'case-step-meta');
    meta.append(element('span', '', String(index + 1).padStart(2, '0')), step.toolName);
    card.append(meta, element('h3', '', step.title), element('p', '', step.action));
    if (index < project.workflowSteps.length - 1) {
      const line = element('div', 'case-line');
      line.setAttribute('aria-hidden', 'true');
      row.append(line);
    }
    row.append(node, card);
    flow.append(row);
  });
  for (const benefit of project.benefits) {
    const item = element('li', 'case-panel case-benefit');
    item.append(caseIcon(benefit.icon), element('h3', '', benefit.label));
    reading.querySelector('#case-benefits').append(item);
  }
  reading.querySelector('#project-outcome').textContent = project.outcome;
  reading.querySelectorAll('.case-primary').forEach(button => button.append(caseIcon('external')));
  reading.querySelector('.case-cta a').append(caseIcon('next'));
  const toggle = reading.querySelector('.case-toggle');
  toggle.append(caseIcon('down'));
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
  });
}

// Follow the document's native scroll position, including anchor jumps and reverse scrolling.
function followCaseStudy(reading) {
  const links = [...reading.querySelectorAll('.case-nav a')];
  const headings = links.map(link => reading.querySelector(link.hash));
  const steps = [...reading.querySelectorAll('.case-step')];
  const flow = reading.querySelector('#project-flow');
  const nodes = steps.map(step => step.querySelector('.case-node'));
  const header = document.querySelector('.site-header');
  let lastY = scrollY, direction = 1, nextEntry = 0;
  let queued = false;
  function update() {
    queued = false;
    const marker = innerHeight * .36;
    const active = Math.max(0, headings.filter(h => h.getBoundingClientRect().top <= marker).length - 1);
    // Layout offsets stay fixed while the individual rows slide in and out.
    const origin = flow.getBoundingClientRect().top;
    const upperEdge = header.offsetHeight + Math.min(40, innerHeight * .05);
    const lowerEdge = innerHeight - Math.min(72, innerHeight * .09);
    const boxes = steps.map((step, i) => {
      const start = origin + step.offsetTop;
      const top = start + nodes[i].offsetTop;
      const bottom = top + nodes[i].offsetHeight;
      const end = start + step.querySelector('.case-action').offsetHeight;
      const state = end < upperEdge ? 'above' : start > lowerEdge ? 'below' : 'shown';
      return { top, bottom, state };
    });
    const cursor = innerHeight * .53;
    const current = Math.max(0, boxes.filter(r => (r.top + r.bottom) / 2 <= cursor).length - 1);
    // Stagger newly visible rows even when a wheel flick crosses several at once.
    const now = performance.now();
    const travel = Math.sign(scrollY - lastY) || direction;
    if (direction !== travel) nextEntry = 0;
    direction = travel;
    lastY = scrollY;
    for (let order = 0; order < steps.length; order++) {
      const i = direction > 0 ? order : steps.length - 1 - order;
      const step = steps[i];
      const state = boxes[i].state;
      if (step.dataset.reveal === state) continue;
      let wait = 0;
      if (state === 'shown') {
        wait = Math.max(0, nextEntry - now);
        nextEntry = now + wait + 210;
      }
      step.style.setProperty('--entry-delay', wait + 'ms');
      step.dataset.reveal = state;
    }
    links.forEach((link, i) => {
      if (i === active) {
        if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      } else link.removeAttribute('aria-current');
    });
    steps.forEach((step, i) => {
      const box = boxes[i];
      const visible = box.top < innerHeight && box.bottom > 0;
      step.classList.toggle('is-current', i === current);
      step.classList.toggle('is-lit', i <= current);
      step.classList.toggle('in-frame', visible);
      step.classList.toggle('is-connected', box.state === 'shown' && boxes[i + 1]?.state === 'shown');
      if (boxes[i + 1] && box.top < innerHeight && boxes[i + 1].top > 0) {
        const pos = (cursor - box.bottom) / Math.max(1, boxes[i + 1].top - box.bottom);
        step.style.setProperty('--progress', Math.min(1, Math.max(0, pos)));
      } else if (boxes[i + 1]) step.style.setProperty('--progress', box.top < 0 ? 1 : 0);
    });
  }
  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }
  reading.classList.add('case-ready');
  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(reading);
}

function renderProjectPage() {
  const reading = document.querySelector('#project-reading');
  if (!reading) return;
  const slug = new URLSearchParams(location.search).get('project');
  const project = PROJECTS.find(item => item.slug === slug);
  if (!project) {
    document.querySelector('#project-not-found').hidden = false;
    document.title = 'Project not found - Mubashir Khalil';
    return;
  }

  document.title = project.title + ' - Mubashir Khalil';
  reading.querySelector('#project-title').textContent = project.title;
  renderProjectCover(reading, project);
  renderCaseStudy(reading, project);
  reading.hidden = false;
  followCaseStudy(reading);
}

if (isArchive) {
  renderArchive();

  const filterValues = new Set(projectFilters.map(filter => filter.dataset.filter));
  const params = new URLSearchParams(location.search);
  const requested = params.get('filter') || params.get('category');
  setProjectFilter(filterValues.has(requested) ? requested : 'all');

  const filterResize = new ResizeObserver(() => positionFilterInset());
  filterResize.observe(filterBar);
  for (const filter of projectFilters) {
    filterResize.observe(filter);
    filter.addEventListener('click', () => {
      const category = filter.dataset.filter;
      setProjectFilter(category, true);
      const url = new URL(location.href);
      url.searchParams.delete('category');
      if (category === 'all') url.searchParams.delete('filter');
      else url.searchParams.set('filter', category);
      history.replaceState(null, '', url);
    });
  }
}

renderProjectPage();

document.querySelectorAll('.project-grid').forEach(area => {
  const canReflect = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  let reflectionFrame = 0;
  let pointer;
  area.addEventListener('pointermove', event => {
    if (!canReflect.matches || event.pointerType === 'touch') return;
    pointer = event;
    if (reflectionFrame) return;

    reflectionFrame = requestAnimationFrame(() => {
      reflectionFrame = 0;
      const surface = pointer.target.closest('.project-card');
      if (!surface) return;
      const bounds = surface.getBoundingClientRect();
      surface.style.setProperty('--light-x', (pointer.clientX - bounds.left - bounds.width / 2) + 'px');
      surface.style.setProperty('--light-y', (pointer.clientY - bounds.top - bounds.height / 2) + 'px');
    });
  }, { passive: true });
});

const toolsList = document.querySelector('#hero-tools');
if (toolsList) {
  const stack = toolsList.closest('.stack');
  const tools = Array.from(toolsList.children);
  const allowToolsMotion = matchMedia('(prefers-reduced-motion: no-preference)');
  const speed = 29;

  for (const item of tools) {
    item.replaceChildren(toolIdentity({ key: item.dataset.tool, name: item.textContent.trim() }));
  }

  function sizeToolsLoop() {
    if (!allowToolsMotion.matches) return;

    const distance = toolsList.offsetWidth;
    toolsList.style.setProperty('--tools-duration', distance / speed + 's');
    for (const item of tools) {
      const exit = -(item.offsetLeft + item.offsetWidth);
      const enter = distance + exit;
      // Reposition each original item after it leaves the clip, without duplicating any logo.
      item.style.setProperty('--tools-enter', enter + 'px');
      item.style.setProperty('--tools-exit', exit + 'px');
      item.style.setProperty('--tools-delay', -enter / speed + 's');
    }
  }

  function syncToolsMotion() {
    stack.toggleAttribute('data-sliding', allowToolsMotion.matches);
    sizeToolsLoop();
  }

  allowToolsMotion.addEventListener('change', syncToolsMotion);
  if ('ResizeObserver' in window) new ResizeObserver(sizeToolsLoop).observe(toolsList);
  else addEventListener('resize', sizeToolsLoop);
  document.fonts?.ready.then(sizeToolsLoop);
  syncToolsMotion();
}

document.querySelectorAll('[data-contact]').forEach(button => {
  button.addEventListener('click', () => contactDialog?.showModal());
});

let pressedContactBackdrop = false;
function isContactBackdrop(event) {
  if (event.target !== contactDialog) return false;
  const { left, right, top, bottom } = contactDialog.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}
contactDialog?.addEventListener('pointerdown', event => {
  pressedContactBackdrop = isContactBackdrop(event);
});
contactDialog?.addEventListener('click', event => {
  if (pressedContactBackdrop && isContactBackdrop(event)) contactDialog.close();
  pressedContactBackdrop = false;
});

// Both entry points use the same fields and the original webhook values.
const inquiryPlatforms = [
  { label: 'Make.com' },
  { label: 'n8n' },
  { label: 'Zapier' },
  { label: 'Retell AI and Supabase', value: 'AI Voice Agent (Retell / Supabase)' },
  { label: 'Custom API or OAuth 2.0', value: 'Custom API / OAuth 2.0' }
];

function createInquiryForm(embedded) {
  const form = element('form', embedded ? 'consult-form' : '');
  form.id = embedded ? 'consultation-form' : 'intake-form';
  form.setAttribute('aria-labelledby', embedded ? 'consult-form-title' : 'inquiry-title');
  form.innerHTML = `
    <label>${embedded ? 'Your Name' : 'Your name'}<input type="text" name="name" required autocomplete="name" placeholder="Alex Rivera"></label>
    <label>${embedded ? 'Work Email' : 'Work email'}<input type="email" name="email" required autocomplete="email" placeholder="alex@company.com"></label>
    <fieldset class="${embedded ? 'consult-options' : 'platform-options'}">
      <legend>${embedded ? 'Primary Platform' : 'Primary platform'}</legend>
    </fieldset>
    <label>What would you like to automate?<textarea name="details" rows="3" required placeholder="Tell me about the process, the tools, and what you want to achieve."></textarea></label>
    <p class="form-status" role="status" aria-atomic="true"></p>
    <button type="submit"></button>`;

  if (!embedded) form.elements.namedItem('name').autofocus = true;
  const options = form.querySelector('fieldset');
  const choices = embedded ? element('div', 'consult-choices') : options;
  if (embedded) options.append(choices);
  for (const [index, platform] of inquiryPlatforms.entries()) {
    const label = element('label');
    const radio = element('input');
    radio.type = 'radio';
    radio.name = 'platform';
    radio.value = platform.value ?? platform.label;
    radio.defaultChecked = index === 0;
    label.append(radio);
    if (embedded) {
      label.append(element('span', 'consult-tile', platform.label));
    } else {
      label.append(platform.label);
    }
    choices.append(label);
  }

  const status = form.querySelector('.form-status');
  const submit = form.querySelector('[type="submit"]');
  if (embedded) {
    submit.className = 'consult-submit';
    submit.append(element('span', '', 'Send Project Inquiry'));
  } else {
    status.id = 'form-status';
    submit.className = 'button button-primary';
    submit.textContent = 'Send project inquiry';
  }
  form.addEventListener('submit', sendInquiry);
  return form;
}

async function sendInquiry(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector('.form-status');
  const caption = submit.querySelector('span');
  if (submit.disabled) return;

  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  if (caption) caption.textContent = 'Sending inquiry…';
  status.dataset.state = 'sending';
  status.textContent = 'Sending your inquiry…';
  const payload = Object.fromEntries(new FormData(form));
  payload.source = document.title;
  payload.submitted_at = new Date().toISOString();

  try {
    const response = await fetch(MAKE_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error('Inquiry submission failed');
    form.reset();
    status.dataset.state = 'success';
    status.textContent = 'Your inquiry has been sent.';
  } catch {
    status.dataset.state = 'error';
    status.textContent = caption ? 'Could not send. Please try again.' :
      'Your inquiry could not be sent. Check your connection and try again.';
  } finally {
    submit.disabled = false;
    submit.removeAttribute('aria-busy');
    if (caption) caption.textContent = 'Send Project Inquiry';
  }
}

contactDialog?.append(createInquiryForm(false));

// One footer component for content pages, including service details and articles.
// Special-purpose templates may also opt out with data-no-consultation on <body>.
function mountConsultation() {
  const footer = document.querySelector('footer.footer');
  const excluded = /(?:^|\/)(?:contact|legal|privacy|terms|cookies?|disclaimer|policies|policy|[\w-]+-policy)(?:[./_-]|$)/i;
  if (!footer || excluded.test(location.pathname) ||
      document.querySelector('body[data-no-consultation], #consultation, #project-not-found:not([hidden])')) return;

  const section = element('section', 'consultation');
  section.id = 'consultation';
  section.setAttribute('aria-labelledby', 'contact-title');
  section.innerHTML = `
    <div class="consult-inner">
      <div class="consult-story">
        <p class="consult-eyebrow">LET'S WORK TOGETHER</p>
        <h2 id="contact-title">Let's <span>Automate</span><br>Your Next Workflow.</h2>
        <p class="consult-lead">Transform repetitive tasks into intelligent workflows. Let's build powerful automation solutions that save time, reduce operational costs, and help your business scale.</p>
        <h3>What Happens Next?</h3>
        <ol class="consult-steps" role="list">
          <li>
            <span aria-hidden="true">01</span>
            <div><h4>Share Your Requirements</h4><p>Tell me about your business processes and automation challenges.</p></div>
          </li>
          <li>
            <span aria-hidden="true">02</span>
            <div><h4>Receive a Personalized Strategy</h4><p>I'll analyze your requirements and identify the most effective automation approach.</p></div>
          </li>
          <li>
            <span aria-hidden="true">03</span>
            <div><h4>Build, Test &amp; Deploy</h4><p>Let's transform your idea into a reliable, scalable automation solution.</p></div>
          </li>
        </ol>
      </div>
      <div class="consult-panel"><h3 id="consult-form-title">Tell me about your workflow</h3></div>
    </div>`;
  if (document.body.classList.contains('home')) {
    const story = section.querySelector('.consult-story');
    const heading = story.querySelector('h2');
    heading.textContent = 'Contact';
    story.replaceChildren(heading);
  }
  section.querySelector('.consult-panel').append(createInquiryForm(true));
  footer.before(section);

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      section.classList.add('has-entered');
      visibility.disconnect();
    });
    visibility.observe(section);
  }
}
mountConsultation();

const root = document.documentElement;
const themeToggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
let selectedTheme = root.dataset.theme || 'dark';
let switchingTheme = false;

function applyTheme(theme) {
  root.dataset.theme = theme;
  const label = theme === 'light' ? 'Use dark theme' : 'Use light theme';
  themeToggle.setAttribute('aria-label', label);
  themeToggle.title = label;
  document.querySelectorAll('.brand-icon').forEach(logo => {
    const key = logo.dataset.brand;
    if (TOOL_ICONS[key]?.length > 1) logo.firstElementChild.setAttribute('href', iconReference(key));
  });
  themeColor.content = getComputedStyle(root).getPropertyValue('--page').trim();
}
applyTheme(selectedTheme);

async function revealTheme(theme) {
  if (reducedMotion.matches || !document.startViewTransition || document.hidden) {
    applyTheme(theme);
    return;
  }

  // Use the button center for pointer, touch and keyboard activation alike.
  const { left, top, width, height } = themeToggle.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 1;

  // Some browsers retarget clicks on the captured page to <html> during a reveal.
  // Only handle taps that still land inside the original toggle.
  function handleSnapshotClick(event) {
    if (event.target !== root || event.clientX < left || event.clientX > left + width ||
        event.clientY < top || event.clientY > top + height) return;
    toggleTheme();
  }

  root.addEventListener('click', handleSnapshotClick);
  try {
    const transition = document.startViewTransition(() => {
      root.style.setProperty('--theme-origin', x + 'px ' + y + 'px');
      root.style.setProperty('--theme-radius', radius + 'px');
      root.classList.add('theme-revealing');
      applyTheme(theme);
    });
    // A resize or background tab can cause the browser to skip the capture.
    transition.ready.catch(() => {});
    await transition.finished;
  } catch {
    if (root.dataset.theme !== theme) applyTheme(theme);
  } finally {
    root.removeEventListener('click', handleSnapshotClick);
    root.classList.remove('theme-revealing');
    root.style.removeProperty('--theme-origin');
    root.style.removeProperty('--theme-radius');
  }
}

async function toggleTheme() {
  selectedTheme = selectedTheme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('portfolio-theme', selectedTheme); } catch {}

  // Coalesce rapid taps into the latest choice without overlapping snapshots.
  if (switchingTheme) return;
  switchingTheme = true;
  try {
    while (root.dataset.theme !== selectedTheme) await revealTheme(selectedTheme);
  } finally {
    switchingTheme = false;
  }
}
themeToggle.addEventListener('click', toggleTheme);


const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const resultsBanner = document.querySelector('#client-results');
if (resultsBanner && !reducedMotion.matches && 'IntersectionObserver' in window) {
  const counters = Array.from(resultsBanner.querySelectorAll('[data-count]'), digit => {
    const total = Number(digit.textContent);
    digit.parentElement.setAttribute('aria-label', total + '+');
    digit.textContent = '1';
    return { digit, total };
  });

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.intersectionRatio >= 0.35)) return;
    observer.disconnect();

    // One clock keeps both totals in sync, regardless of frame rate.
    let start;
    function count(now) {
      start ??= now;
      const t = reducedMotion.matches ? 1 : Math.min(1, (now - start) / 900);
      const progress = t * (1.25 - .25 * t);
      for (const { digit, total } of counters) {
        const value = String(1 + Math.floor((total - 1) * progress));
        if (digit.textContent !== value) digit.textContent = value;
      }
      if (t < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  }, { threshold: 0.35 });
  observer.observe(resultsBanner);
}
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px 40px 0px' });
  document.querySelectorAll('.project-card, .service-card').forEach((node, index) => {
    if (node.getBoundingClientRect().top < innerHeight) return;
    node.style.setProperty('--reveal-delay', (index % 3) * 65 + 'ms');
    node.classList.add('motion-armed');
    observer.observe(node);
  });
}

// Motion on the landing page is driven by native scroll. No wheel/touch interception.
// Drag offsets are independent of the scroll-driven split transform.
function enableFacetDrag(piece) {
  let pointer = null, startX, startY;
  let x = 0, y = 0, targetX = 0, targetY = 0, raf = 0, lastTime = 0;

  function scheduleMove() {
    if (!raf) raf = requestAnimationFrame(move);
  }
  function move(now) {
    raf = 0;
    const dt = lastTime ? Math.min(40, now - lastTime) : 16;
    lastTime = now;
    const amount = reducedMotion.matches ? 1 : 1 - Math.exp(-dt / (pointer === null ? 105 : 24));
    x += (targetX - x) * amount;
    y += (targetY - y) * amount;
    if (Math.abs(x - targetX) < .12) x = targetX;
    if (Math.abs(y - targetY) < .12) y = targetY;
    piece.style.translate = x || y ? x + 'px ' + y + 'px' : '';
    if (x !== targetX || y !== targetY) scheduleMove();
    else if (pointer === null) {
      piece.classList.remove('moving');
      lastTime = 0;
    }
  }
  function release(event) {
    if (pointer === null || (event.pointerId != null && event.pointerId !== pointer)) return;
    const id = pointer;
    pointer = null;
    if (piece.hasPointerCapture(id)) piece.releasePointerCapture(id);
    piece.classList.remove('held');
    targetX = targetY = 0;
    scheduleMove();
  }
  piece.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || pointer !== null || event.target.closest('.film-actions > *')) return;
    piece.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    startX = event.clientX - x;
    startY = event.clientY - y;
    targetX = x;
    targetY = y;
    piece.classList.add('moving','held');
  });
  piece.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    targetX = event.clientX - startX;
    targetY = event.clientY - startY;
    scheduleMove();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) piece.addEventListener(type, release);
  window.addEventListener('blur', release);
}

function startReel() {
  const sequence = document.querySelector('.sequence');
  const scene = sequence.querySelector('.scenery');
  const billboard = sequence.querySelector('.billboard');
  const frame = sequence.querySelector('.frame');
  const facets = [...frame.querySelectorAll('.facet')];
  const headline = frame.querySelector('.headline');
  const stacked = matchMedia('(max-width: 799px)');
  const work = document.querySelector('.showreel');
  const stage = work.querySelector('.reel-stage');
  const grid = stage.querySelector('.film-grid');
  const search = stage.querySelector('input');
  const swing = document.querySelector('.swing');
  const matchLayout = matchMedia('(min-width: 800px) and (min-height: 620px)');
  const opening = document.querySelector('.opening');
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => { const t = clamp(x); return t*t*(3 - 2*t); };

  if (root.classList.contains('premiere') && !reducedMotion.matches && !location.hash && scrollY < 2 &&
      performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    const number = opening.querySelector('span');
    const start = performance.now();
    function loadNumber(now) {
      if (!opening.isConnected) return;
      const progress = clamp((now-start)/570);
      number.textContent = Math.round(100*(1-(1-progress)**2));
      if (progress<1) requestAnimationFrame(loadNumber);
    }
    requestAnimationFrame(loadNumber);
    const dismiss = () => {
      if (!opening.isConnected) return;
      opening.remove();
      root.classList.remove('premiere');
    };
    opening.addEventListener('click', dismiss);
    opening.addEventListener('animationend', e => {
      if (e.target === opening) opening.remove();
    });
    addEventListener('keydown', dismiss, {once:true});
    addEventListener('wheel', dismiss, {once:true,passive:true});
    addEventListener('touchstart', dismiss, {once:true,passive:true});
  } else opening.remove();

  // Four pieces share the original vector mask and one decoded photograph.
  for (const facet of facets) {
    const layer = scene.cloneNode(true);
    layer.querySelector('defs').remove();
    facet.append(layer);
    enableFacetDrag(facet);
  }
  // All panels share one layout. Only the main copy contains semantic controls.
  const actions = [...headline.querySelectorAll('.film-actions > *')];
  function makeFragment() {
    const copy = headline.cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    const title = copy.querySelector('h1');
    const label = document.createElement('div');
    label.className = 'facet-title';
    label.append(...title.childNodes);
    title.replaceWith(label);
    // On phones a cut can pass through a button. Forward that edge to the real action.
    copy.querySelectorAll('.film-actions > *').forEach((action, index) => {
      const edge = document.createElement('span');
      edge.className = action.className;
      edge.textContent = action.textContent;
      edge.addEventListener('click', () => actions[index].click());
      action.replaceWith(edge);
    });
    return copy;
  }
  function placeHeadline() {
    const owner = facets[stacked.matches ? 3 : 0];
    if (headline.parentElement === owner) return;
    for (const facet of facets) {
      facet.querySelector('.headline')?.remove();
      facet.append(facet === owner ? headline : makeFragment());
    }
  }
  placeHeadline();
  stacked.addEventListener('change', placeHeadline);
  frame.classList.add('cut');

  const colors = ['255 79 46','74 140 255','30 206 154','23 188 111','233 61 155',
                  '61 156 253','239 152 49','142 106 255','40 124 255'];
  const catalog = PROJECTS.filter(project => project.scenario?.src).map((project,i) => {
    const card = element('a','film');
    card.href = 'project.html?project=' + encodeURIComponent(project.slug);
    card.style.setProperty('--tint',colors[i % colors.length]);
    const cover = element('div','cover-art');
    const chain = element('div','chain');
    chain.setAttribute('aria-hidden','true');
    const tools = project.tools;
    const picks = tools.length > 3 ? [tools[0],tools[1],tools.at(-1)] : tools;
    for (const tool of picks) {
      const mark = brandIcon(tool.key);
      if (!mark) continue;
      const tile = element('span');
      tile.append(mark);
      chain.append(tile);
    }
    cover.append(chain, element('h3','',project.title));
    card.append(cover);

    return {card, terms:[project.title,project.shortSummary,...tools.map(t=>t.name)].join(' ').toLowerCase()};
  });


  const slotCount = Math.min(8, catalog.length);
  if (!slotCount) return;
  const slots = Array.from({length:slotCount}, () => {
    const slot = element('div','reel-slot');
    grid.append(slot);
    return slot;
  });
  const columns = Math.min(4,slotCount);
  const rows = Math.ceil(slotCount / columns);
  const center = (slotCount - 1) / 2;
  grid.style.setProperty('--reel-columns', columns);
  grid.style.setProperty('--reel-rows', rows);

  const next = element('button','reel-next','Next project');
  next.type = 'button';
  grid.after(next);
  let matches = catalog;
  let upcoming = slotCount;
  let nextSlot = 0;
  let timer = 0;
  let ready = false;
  function cancelTimer() {
    clearTimeout(timer);
    timer = 0;
  }
  function advance() {
    if (matches.length <= slotCount || grid.querySelector('.sliding')) return;
    const slot = slots[nextSlot];
    const outgoing = slot.firstElementChild;
    const incoming = matches[upcoming].card;
    slot.replaceChildren(outgoing, incoming);
    outgoing.inert = true;
    incoming.inert = false;
    if (reducedMotion.matches) outgoing.remove();
    else {
      slot.classList.add('sliding');
      const timing = {duration:620, easing:'cubic-bezier(.22,.68,.18,1)'};
      outgoing.animate([{translate:'0'},{translate:'-104% 0'}],timing);
      const slide = incoming.animate([{translate:'104% 0'},{translate:'0'}],timing);
      const finish = () => {
        if (slot.lastElementChild !== incoming || slot.firstElementChild !== outgoing) return;
        outgoing.remove();
        slot.classList.remove('sliding');
      };
      slide.onfinish = slide.oncancel = finish;
    }
    upcoming = (upcoming + 1) % matches.length;
    nextSlot = (nextSlot + 1) % slots.length;
  }
  function syncTimer() {
    const paused = !ready || reducedMotion.matches || document.hidden ||
      search.value.trim() || stage.contains(document.activeElement) ||
      (matchMedia('(hover:hover)').matches && grid.matches(':hover')) || matches.length <= slotCount;
    if (paused) return cancelTimer();
    if (!timer) timer = setTimeout(() => {timer = 0; advance(); syncTimer();}, 2300);
  }
  function filterReel() {
    cancelTimer();
    const query = search.value.trim().toLowerCase();
    matches = catalog.filter(item => item.terms.includes(query));
    slots.forEach(slot => {
      for (const animation of slot.getAnimations({subtree:true})) animation.cancel();
      slot.replaceChildren();
      slot.classList.remove('sliding');
    });
    slots.forEach((slot,i) => {
      slot.hidden = i >= matches.length;
      if (!slot.hidden) {
        matches[i].card.inert = false;
        slot.append(matches[i].card);
      }
    });
    upcoming = slotCount;
    nextSlot = 0;
    next.hidden = matches.length <= slotCount;
    stage.querySelector('.empty').hidden = !!matches.length;
    schedule();
  }
  next.addEventListener('click', () => {cancelTimer(); advance(); syncTimer();});
  grid.addEventListener('pointerenter',syncTimer);
  grid.addEventListener('pointerleave',syncTimer);
  document.addEventListener('visibilitychange',syncTimer);
  search.addEventListener('input',filterReel);
  stage.addEventListener('focusin',schedule);
  stage.addEventListener('focusout',schedule);

  let raf = 0;
  let previousHero = -1;
  let pinned = false;
  let lastFrame = 0;
  let orbitPosition, swingPosition;
  // Smooth the artwork only. Scroll, anchors and keyboard input remain native.
  function follow(value, target, blend) {
    if (value == null || Math.abs(target-value) < .00025) return target;
    return value + (target-value)*blend;
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(update);
  }
  function update(now) {
    raf = 0;
    const dt = now-lastFrame > 80 ? 16 : Math.min(40,Math.max(1,now-lastFrame));
    lastFrame = now;
    const vh = innerHeight;
    const heroBox = sequence.getBoundingClientRect();
    const projectBox = work.getBoundingClientRect();
    const swingBox = swing.parentElement.getBoundingClientRect();
    const still = reducedMotion.matches;
    // Read the same distance that CSS uses for the sticky constraint.
    // At a given scrollbar position the pieces are identical in either direction.
    const travel = heroBox.height - billboard.getBoundingClientRect().height;
    const splitting = !still && travel > 1;
    const progress = splitting ? clamp(-heroBox.top / travel) : 0;
    const direct = still || search.value || stage.contains(document.activeElement);
    const orbitTarget = direct ? 1 : pinned ? clamp(.44 - .94*projectBox.top / Math.max(1,projectBox.height-stage.offsetHeight)) :
      clamp((vh-projectBox.top)/(vh*.73));
    const swingTarget = clamp((vh-swingBox.top)/(vh+swingBox.height));
    // Time-based damping feels the same at 60 Hz and 120 Hz.
    const blend = still ? 1 : 1 - Math.exp(-dt / 125);
    orbitPosition = follow(orbitPosition,orbitTarget,direct ? 1 : 1 - Math.exp(-dt / 85));
    swingPosition = follow(swingPosition,swingTarget,blend);
    const phase = orbitPosition;
    if (phase !== orbitTarget || swingPosition !== swingTarget) schedule();
    if (previousHero !== progress) {
      previousHero = progress;
      // Open the cuts, then continue outward until the last pixel disappears at release.
      const outward = clamp((progress - .46) / .54);
      frame.style.setProperty('--split',ease(progress / .60));
      frame.style.setProperty('--exit',outward * outward * (2 - outward));
      frame.style.setProperty('--vanish',1 - ease((progress - .80) / .20));
      frame.inert = progress > .82;
    }
    if ((projectBox.bottom > -100 && projectBox.top < vh+100) || direct) {
      const entry = ease((vh - projectBox.top) / (vh * .32));
      const arrival = still ? 1 : splitting && progress < 1 ? 0 : entry;
      stage.style.setProperty('--arrival',arrival);
      const wheel = ease(phase/.55);
      const fade = ease((phase-.26)/.58);
      const radius = Math.min(innerWidth*.42, vh*.77);
      const width = slots[0].offsetWidth + 16;
      const height = slots[0].offsetHeight + 16;
      for (const [i,card] of slots.entries()) {
        const settle = direct ? 1 : ease((phase-.45-i*.20/Math.max(1,slotCount-1))/.35);
        const angle = (i-center)*2.68/Math.max(1,center) + (1-wheel)*2.85;
        const col = i%columns - (columns-1)/2;
        const row = Math.floor(i/columns)-(rows-1)/2;
        const loose = 1-settle;
        const x = (Math.sin(angle)*radius - col*width)*loose;
        const y = (-row*height + Math.cos(angle)*20)*loose;
        const z = (radius*(Math.cos(angle)-1) - (1-wheel)*radius*1.45)*loose;
        const tilt = angle*57.296*loose;
        const scale = .08+.92*ease(phase/.43);
        const alpha = ease(phase/.22)*(.55+.45*(Math.cos(angle)+1)/2);
        card.style.transform = settle===1 ? '' : pinned ?
          'translate3d('+x+'px,'+y+'px,'+z+'px) rotateY('+tilt+'deg) scale('+scale+')' :
          'translateY('+((1-fade)*42)+'px) scale('+(.88+.12*fade)+')';
        card.style.opacity = pinned ? alpha + (1-alpha)*settle : .1 + .9*fade;
        card.style.pointerEvents = pinned && settle < .75 ? 'none' : '';
      }
    }
    ready = phase >= .9999 && projectBox.bottom > vh*.28 && projectBox.top < vh*.65;
    syncTimer();
    const swingTravel = swingPosition;
    swing.style.setProperty('--sway',still ? '0deg' :
      (-17*Math.sin(swingTravel*10.5)*Math.exp(-swingTravel*4.4))+'deg');
    document.body.style.setProperty('--rush',pinned && !still ? Math.sin(phase*Math.PI) : 0);
  }
  function layout() {
    pinned = matchLayout.matches && !reducedMotion.matches;
    work.classList.toggle('orbit',pinned);
    if (pinned && stage.scrollHeight > stage.offsetHeight + 4) {
      pinned = false;
      work.classList.remove('orbit');
    }
    previousHero = -1;
    if (reducedMotion.matches) orbitPosition = swingPosition = undefined;
    schedule();
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',layout);
  addEventListener('pageshow',layout);
  reducedMotion.addEventListener('change',layout);
  filterReel();
  document.fonts.ready.then(layout);
  layout();

  const revealItems = document.querySelectorAll('.bio-text, .offers details, .expertise article, .reel-width h2, .stack-bar h2');
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle('arrived',entry.isIntersecting);
    },{rootMargin:'0px 0px -3% 0px'});
    for (const el of revealItems) {
      el.classList.add('in-view');
      io.observe(el);
    }
  }
}
if (document.querySelector('.sequence')) startReel();

// A small cached sprite keeps the glowing embers cheap, even during the orbit.
function startEmbers() {
  const canvas = element('canvas','ember-field');
  canvas.setAttribute('aria-hidden','true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 72;
  const pen = sprite.getContext('2d');
  const glow = pen.createRadialGradient(36,36,0,36,36,36);
  ['#fff6d0','#ff913e','#ff3513d9','#ff081648','#ff000000'].forEach((c,i) =>
    glow.addColorStop([0,.07,.17,.44,1][i],c));
  pen.fillStyle = glow;
  pen.fillRect(0,0,72,72);
  let stars = [], w,h,loop,last=0;
  const mainStage = document.querySelector('.sequence');
  function resize() {
    const sameWidth = innerWidth === w;
    w = canvas.width = innerWidth;
    h = canvas.height = innerHeight;
    if (sameWidth) return; // Keep particle positions as the phone toolbar moves.
    stars = Array.from({length:Math.min(250, Math.max(75,w*h/4800))}, (_,i) => ({
      a:Math.random()*2*Math.PI, depth:Math.random(), speed:.015+Math.random()*.039,
      size:i%28===0 ? 74 : i%7===0 ? 25 : 4+Math.random()*10
    }));
  }
  let posterMix = mainStage ? 1 : 0;
  function draw(now) {
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    const rush = Number(document.body.style.getPropertyValue('--rush')) || 0;
    const targetMix = mainStage ? Math.max(0, Math.min(1, (.7-scrollY/innerHeight)/.48)) : 0;
    posterMix += (targetMix-posterMix)*(1-Math.exp(-dt*10));
    const opening = posterMix > .05;
    if (opening !== canvas.classList.contains('over-poster')) canvas.classList.toggle('over-poster',opening);
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = 'lighter';
    for(const s of stars) {
      s.depth = (s.depth + dt*s.speed*(1+2.6*rush))%1;
      const z = s.depth;
      const d = (.04+z*z)*.87;
      const dx = Math.cos(s.a)*d*w;
      const dy = Math.sin(s.a)*d*h;
      const x = w*(.5 + .19*posterMix) + dx;
      const y = h*.53+dy;
      if (x < -40 || x>w+40 || y< -40 || y>h+40) continue;
      const size = s.size*(.27+z)*(.8+rush*.65);
      ctx.globalAlpha = Math.min(1,Math.sin(z*Math.PI)*(.62+rush*.65))*(1-posterMix*(x<w*.41 ? 1 : .28));
      ctx.drawImage(sprite,x-size/2,y-size/2,size,size);
      if (rush>.06 && size<23) {
        ctx.strokeStyle='#ff724c';
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-dx*.036*rush,y-dy*.036*rush); ctx.stroke();
      }
    }
    loop = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(loop);
    canvas.hidden = reducedMotion.matches;
    if (!document.hidden && !reducedMotion.matches) loop=requestAnimationFrame(draw);
  }
  resize(); sync();
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  reducedMotion.addEventListener('change',sync);
}
startEmbers();
