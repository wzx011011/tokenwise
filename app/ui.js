import { escape, regions, comparePlans, subscriptions, officialPlans, catalogSummary, filterCatalog,
  quotaPage, quotaChoice, quotaSummary, planDetails, toggleLabel, vendors } from './official-view.js?v=e22aad21b929';
import { modelReference, modelLink, modelSummary, referenceFromHash, referenceHash, setProfile } from './modeldial.js?v=e22aad21b929';
import { icon, illustration, vendorIcon, initTheme } from './visuals.js?v=e22aad21b929';
import { benchmarkPage, benchmarkSummary, handleBenchmark } from './benchmark.js?v=e22aad21b929';

const local = false;
const lab = null;
const byId = id => document.getElementById(id);
const content = byId('content');
const filters = byId('filters');
const profiles = new Map();
let filterMode;
let quotaApi = false;
let referenceModel;
let referenceBoard = 'coding';
let compareModel;
const selected = [];
const owned = { demo: [], official: [] };
let showScores = false;
let sceneIndex = -1;
const isDemo = () => local && location.hash.startsWith('#demo/');
const unique = values => [...new Set(values)];
function options(id, values, all, labels = {}) {
  const select = byId(id);
  if (all) select.add(new Option(all, ''));
  for (const value of unique(values)) select.add(new Option(labels[value] ?? value, value));
}

for (const el of document.querySelectorAll('[data-icon]')) el.outerHTML = icon(el.dataset.icon);
initTheme(byId('theme'));
byId('art').innerHTML = illustration();
byId('about').addEventListener('click', () => byId('method').showModal());

options('currency', subscriptions.map(plan => plan.currency));
for (const vendor of vendors) {
  const count = subscriptions.filter(p => p.vendor === vendor).length;
  byId('vendor').insertAdjacentHTML('beforeend', `<label class="check">
    <input type="checkbox" name="vendors" value="${escape(vendor)}">
    ${vendorIcon(vendor)}${escape(vendor)}<small>${count}</small></label>`);
}
options('model', subscriptions.flatMap(plan => plan.models), '全部模型');
options('client', subscriptions.flatMap(plan => plan.clients), '全部客户端');

function configureFilters(demo, view) {
  const browsing = !demo && view === 'plans';
  const mode = demo ? 'demo' : 'official';
  if (filterMode !== mode) {
    filterMode = mode;
    const field = byId('plan-options');
    field.querySelectorAll('label').forEach(label => label.remove());
    field.insertAdjacentHTML('beforeend', (demo ? lab.plans : subscriptions).map(plan => `
      <label class="check"><input type="checkbox" name="plans" value="${escape(plan.id)}"
        ${owned[mode].includes(plan.id) ? 'checked' : ''}> ${escape(plan.name)}</label>`).join(''));
    byId('ownership').open = !browsing;
  }
  byId('catalog-filters').hidden = !browsing;
  byId('task-label').hidden = !demo && view !== 'rank' && view !== 'recommend';
  if (local) byId('task').options[0].textContent = demo ? lab.task.name : view === 'recommend' ? '全部已审核分组' : lab.pilotTask.name;
  document.querySelector('.threshold').hidden = !(demo ? view !== 'plans' : view === 'recommend');
  byId('owned-count').textContent = owned[mode].length ? ` · 已选 ${owned[mode].length}` : '';
}

function navigation(view, demo) {
  const localNav = byId('local-nav');
  if (local) {
    localNav.hidden = false;
    localNav.innerHTML = demo
      ? '<a href="#demo/recommend">算例选模</a><a href="#demo/rank">算例效率榜</a><a href="#demo/plans">算例套餐</a><a href="#rank">试测批次</a><a href="#recommend">审核结果</a>'
      : '<a href="#rank">试测批次</a><a href="#recommend">审核结果</a><a href="#demo/recommend">虚构算例</a>';
  }
  const quota = view==='quota';
  byId('plan-tabs').hidden=demo || !(quota || view==='plans');
  for (const tab of byId('plan-tabs').querySelectorAll('a')) {
    if(tab.hash==='#'+view) tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  }
  document.querySelectorAll('nav a').forEach(link => {
    if (quota && link.hash==="#plans" || link.hash === `#${demo ? 'demo/' : ''}${view}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const browsing = !demo && view === 'plans';
  const reference = view === 'modeldial';
  const benchmark = view === 'benchmark';
  const reviewed = !demo && view === 'recommend';
  const pilot = !demo && view === 'rank';
  const workspace = document.querySelector('.workspace');
  workspace.classList.toggle('reference', reference || quota || benchmark);
  workspace.classList.toggle('browse', browsing);
  byId('toolbar').hidden = !browsing;
  byId('summary').innerHTML = quota ? quotaSummary() : browsing ? catalogSummary() : reference ? modelSummary(referenceBoard) : benchmark ? benchmarkSummary() : '';
  byId('art').hidden = !(reference || browsing || quota || benchmark);
  byId('data-label').hidden = !demo && !pilot;
  byId('data-label').textContent = demo ? '虚构算例 · 非模型实测' : pilot ? '本地预览 · 单题试测' : '';
  byId('footer-source').textContent = demo ? '数据来源 · TokenWise PRD v0.1 第 4 节' :
    quota ? '来源 · ModelDial 额度实测与公开样本' : benchmark ? '来源 · 本项目 Orca 匿名汇总与 TokenWise 原创题库' :
    reference ? '评测数据来自 ModelDial Radar' : reviewed ? '仅限人工审核通过的多题批次' : pilot ? '试测记录仅保存在当前浏览器' : '价格和权限以厂商结账页和官方说明为准';
  [byId('title').textContent, byId('subtitle').textContent] = browsing
    ? ['AI 订阅套餐对比', '选择 2–4 个套餐，比较月费、模型权限与额度限制。']
    : quota ? ['订阅额度实测','比较不同模型在同一套餐内的用量，查看五小时、每周与平均月额度。']
    : reference ? ['模型与推理档参考', referenceBoard === 'execution'
      ? '对比三个多轮工程场景中的得分、交互轮数、Token 和耗时。'
      : '对照不同推理档的编程表现、Token 消耗和耗时。']
    : benchmark ? ['基准评测', '查看真实任务用量，下载同题对照的评测材料。']
    : reviewed ? ['审核结果', '按任务分组查看已审核的配置，比较通过率与每次成功交付的 Token。']
    : pilot ? ['试测批次', '导入脱敏记录，核对各配置的通过次数、用量与逐轮证据。'] : lab.views[view];
  document.title = `${byId('title').textContent} · TokenWise`;
}

function updateSelection() {
  const bar = byId('selection');
  bar.hidden = !selected.length || isDemo() || currentView() !== 'plans';
  document.body.classList.toggle('selecting', !bar.hidden);
  bar.innerHTML = `<strong role="status">${icon('compare', 20)} 已选 ${selected.length} / 4</strong>
    <div class="chosen">${selected.map(plan => `<button data-remove="${escape(plan.id)}" aria-label="移除 ${escape(plan.name)}">${vendorIcon(plan.vendor)}<span>${escape(plan.name)}</span>${icon('close', 15)}</button>`).join('')}</div>
    <button id="clear">清空</button>
    <button class="button" id="compare" ${selected.length < 2 ? 'disabled' : ''}>${selected.length < 2 ? '再选一个' : '并排对比'}</button>`;
  for (const button of content.querySelectorAll('[data-plan]')) {
    const chosen = selected.some(plan => plan.id === button.dataset.plan);
    button.setAttribute('aria-pressed', String(chosen));
    button.innerHTML = toggleLabel(subscriptions.find(p => p.id === button.dataset.plan), chosen);
    button.disabled = !chosen && selected.length >= 4;
  }
}

function togglePlan(id) {
  const first = !selected.length;
  const index = selected.findIndex(plan => plan.id === id);
  if (index >= 0) selected.splice(index, 1);
  else if (selected.length < 4) selected.push(subscriptions.find(plan => plan.id === id));
  updateSelection();
  if (first && narrow.matches) {
    // Keep the next visible action above the comparison tray when it first opens.
    const row = content.querySelector('[data-plan="' + id + '"]').closest('.subscription');
    const next = row.nextElementSibling?.querySelector('[data-plan]');
    const button = next && next.getBoundingClientRect().bottom <= innerHeight
      ? next : row.querySelector('[data-plan]');
    const overlap = button.getBoundingClientRect().bottom + 14 - byId('selection').getBoundingClientRect().top;
    if (overlap > 0) window.scrollBy(0, overlap);
  }
}

byId('selection').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'compare') {
    byId('differences').checked = false;
    byId('comparison-content').innerHTML = comparePlans(selected);
    byId('comparison').showModal();
    byId('comparison').scrollTop = 0;
    return;
  }
  if (button.id === 'clear') {
    selected.length = 0;
    updateSelection();
  } else if (button.dataset.remove) togglePlan(button.dataset.remove);
  (byId('selection').hidden ? content.querySelector('[data-plan]') ?? byId('query') : byId('clear')).focus();
});

function readFilters() {
  const values = new FormData(filters);
  const p90 = byId('p90');
  return {
    plans: values.getAll('plans'),
    minimum: Number(values.get('minimum')),
    maxP90: p90.validity.valid && p90.value ? p90.valueAsNumber : null,
  };
}

function filterChips(filter) {
  const chips = [];
  const add = (key, label) => chips.push(`<button data-unset="${escape(key)}" aria-label="取消筛选 ${escape(label)}">${escape(label)}${icon('close', 14)}</button>`);
  if (filter.region) add('region', regions[filter.region]);
  if (filter.budget != null) add('budget', `≤ ${filter.budget} ${filter.currency}`);
  for (const name of filter.providers) add('vendor:' + name, name);
  if (filter.model) add('model', filter.model);
  if (filter.client) add('client', filter.client);
  if (filter.plans.length) add('owned', `已持有 ${filter.plans.length} 个`);
  byId('filter-count').textContent = chips.length || '';
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function removeFilter(key) {
  if (key === 'region') filters.querySelector('[name="region"][value=""]').checked = true;
  else if (key === 'owned') {
    for (const input of filters.querySelectorAll('[name="plans"]')) input.checked = false;
    owned.official = [];
  } else if (key.startsWith('vendor:')) {
    for (const input of filters.querySelectorAll('[name="vendors"]')) {
      if (input.value === key.slice(7)) input.checked = false;
    }
  } else byId(key).value = '';
  render();
  (content.querySelector('[data-unset]') ?? byId('query')).focus({ preventScroll: true });
}

function render() {
  const view = currentView();
  const demo = isDemo();
  configureFilters(demo, view);
  const settings = readFilters();
  byId('result-status').textContent = '';
  if (view === 'quota') {
    content.innerHTML=quotaPage(quotaChoice(location.hash),quotaApi);
    return;
  }
  if (view === 'benchmark') {
    content.innerHTML = benchmarkPage();
    return;
  }
  if (view === 'modeldial') {
    content.innerHTML = modelReference(referenceModel, showScores, compareModel, profiles, referenceBoard, sceneIndex);
    referenceModel = byId('reference-model').value;
    compareModel = byId('reference-compare').value || undefined;
    return;
  }
  if (!demo && view === 'plans') {
    const budget = byId('budget');
    const values = new FormData(filters);
    const filter = {
      plans: settings.plans, providers: values.getAll('vendors'), region: values.get('region'),
      model: byId('model').value, client: byId('client').value,
      query: byId('query').value.trim(), sort: byId('sort').value, currency: byId('currency').value,
      budget: budget.value ? budget.valueAsNumber : null,
    };
    const visible = budget.validity.valid ? filterCatalog(filter) : [];
    const count = visible.length;
    byId('count').textContent = count;
    byId('see-results').textContent = `查看 ${count} 个套餐`;
    byId('see-results').disabled = !budget.validity.valid;
    budget.setAttribute('aria-invalid', String(!budget.validity.valid));
    content.innerHTML = filterChips(filter) + (budget.validity.valid ? officialPlans(visible, filter, selected)
      : '<p class="panel empty" role="alert">请输入不小于 0 的月预算。</p>');
    byId('result-status').textContent = `找到 ${count} 个套餐`;
    return;
  }
  lab.renderLocal(view, demo, settings);
}

function currentView() {
  const key = location.hash.slice(isDemo() ? 6 : 1).split('?')[0];
  if (isDemo()) return ['plans', 'recommend', 'rank'].includes(key) ? key : 'recommend';
  if (quotaChoice(location.hash)) return 'quota';
  if (key === 'modeldial' || key === 'benchmark' || (local && ['rank', 'recommend'].includes(key))) return key;
  return 'plans';
}

function applySharedFilters() {
  if (!isDemo()) return;
  const query = location.hash.split('?')[1];
  if (!query) return;
  owned.demo = [];
  if (filterMode === 'demo') {
    for (const check of filters.querySelectorAll('[name="plans"]')) check.checked = false;
  }
  const shared = new URLSearchParams(query);
  const minimum = shared.get('minimum') === '95' ? '95' : '90';
  filters.querySelector(`[name="minimum"][value="${minimum}"]`).checked = true;
  const p90 = shared.get('p90') ?? '';
  byId('p90').value = /^[1-9]\d*$/.test(p90) ? p90 : '';
}

function navigate() {
  for (const modal of document.querySelectorAll('dialog[open]')) modal.close();
  const linked = referenceFromHash(location.hash);
  if (linked || location.hash === '#modeldial') {
    referenceBoard = linked?.board ?? 'coding';
    referenceModel = linked?.model;
    compareModel = linked?.compare;
    showScores = false;
    sceneIndex = -1;
  }
  if (!local && !linked && !quotaChoice(location.hash) && location.hash && !['#plans', '#modeldial', '#benchmark', '#benchmark?tab=cases', '#benchmark?tab=method'].includes(location.hash)) {
    window.history.replaceState(null, '', '#plans');
  }
  applySharedFilters();
  navigation(currentView(), isDemo());
  render();
  updateSelection();
}

window.addEventListener('hashchange', () => {
  navigate();
  byId('title').focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('input', event => {
  const { id, value } = event.target;
  if (event.target.name === 'region' && value) {
    const currency = subscriptions.find(plan => plan.region === value).currency;
    if (byId('currency').value !== currency) byId('budget').value = '';
    byId('currency').value = currency;
  }
  if (id === 'currency' && filters.querySelector('[name="region"]:checked').value) {
    const region = subscriptions.find(plan => plan.currency === value).region;
    filters.querySelector(`[name="region"][value="${region}"]`).checked = true;
  }
  owned[filterMode] = readFilters().plans;
  render();
});
filters.addEventListener('reset', event => {
  event.preventDefault();
  owned[filterMode] = [];
  for (const check of filters.querySelectorAll('[name="plans"]')) check.checked = false;
  if (isDemo() || currentView() === 'recommend') {
    filters.querySelector('[value="90"]').checked = true;
    byId('p90').value = '';
  } else if (currentView() === 'plans') {
    for (const select of byId('catalog-filters').querySelectorAll('select')) select.selectedIndex = 0;
    byId('budget').value = '';
    byId('query').value = '';
    byId('sort').selectedIndex = 0;
    filters.querySelector('[name="region"][value=""]').checked = true;
    for (const node of filters.querySelectorAll('[name="vendors"]')) node.checked = false;
  }
  render();
  if (document.activeElement === document.body && !isDemo() && currentView() === 'plans') byId('query').focus();
});
content.addEventListener('change', async event => {
  const id = event.target.id;
  if (id==='score-scene') {
    sceneIndex=Number(event.target.value);
    render();
    byId(id).focus({preventScroll:true});
    return;
  }
  if(id==='quota-view'){
    location.hash='#quota?view='+encodeURIComponent(event.target.value);
    return;
  }
  if (id === 'reference-model' || id === 'reference-compare') {
    if (id === 'reference-model') referenceModel = event.target.value;
    else compareModel = event.target.value;
    if (compareModel === referenceModel) compareModel = undefined;
    history.replaceState(null, '', referenceHash(referenceBoard, referenceModel, compareModel));
    render();
    byId(id).focus({ preventScroll: true });
    return;
  }
  if (event.target.matches('[data-profile]')) {
    profiles.set(event.target.dataset.profile, event.target.value);
    return setProfile(content);
  }
  if (local) await lab.upload(event, render);
});

content.addEventListener('click', async event => {
  let button = event.target.closest('button');
  if (!button && !event.target.closest('.details') && !window.getSelection()?.toString()) {
    button = event.target.closest('.subscription')?.querySelector('.expand');
  }
  if (!button) return;
  if(button.dataset.unit){
    quotaApi=button.dataset.unit==='usd';
    render();
    content.querySelector('[data-unit][aria-pressed=true]').focus({preventScroll:true});
    return;
  }
  if (button.dataset.config) {
    const controls = [...content.querySelectorAll('[data-profile]')];
    const select = controls.find(node =>
      [...node.options].some(o => o.value === button.dataset.config));
    if (!select) return;
    select.value = button.dataset.config;
    select.dispatchEvent(new Event('change', {bubbles:true}));
    const detail = byId('execution-detail').children[controls.indexOf(select)];
    detail.focus({preventScroll:true});
    detail.scrollIntoView({block:'nearest'});
    return;
  }
  if (currentView() === 'benchmark') return handleBenchmark(button, content);
  if (button.dataset.unset) return removeFilter(button.dataset.unset);
  if (button.id === 'show-profile') {
    const profile = content.querySelector('.profile');
    profile.scrollIntoView({ block: 'center' });
    profile.focus({ preventScroll: true });
    return;
  }
  if (button.dataset.axis) {
    showScores = button.dataset.axis === 'scores';
    render();
    content.querySelector('[data-axis][aria-pressed=true]').focus({preventScroll:true});
    return;
  }
  if (button.matches('.expand')) {
    const panel = byId(button.getAttribute('aria-controls'));
    if (!panel.hasChildNodes()) {
      const plan = subscriptions.find(p => panel.id === 'info-' + p.id);
      panel.innerHTML = planDetails(plan, modelLink);
    }
    panel.hidden = !panel.hidden;
    button.title = panel.hidden ? '查看详情' : '收起详情';
    button.setAttribute('aria-expanded', String(!panel.hidden));
    return;
  }
  if (button.dataset.plan) return togglePlan(button.dataset.plan);
  if (local) await lab.handleLocalClick(button, render, readFilters, currentView);
});

const mobileFilters = byId('filter-dialog');
const narrow = matchMedia('(max-width: 56rem)');
byId('filter-trigger').addEventListener('click', () => {
  mobileFilters.append(filters);
  mobileFilters.showModal();
  mobileFilters.scrollTop = 0;
});
mobileFilters.addEventListener('close', () => {
  document.querySelector('aside.filters').append(filters);
});
narrow.addEventListener('change', () => mobileFilters.close());
byId('dismiss-filters').addEventListener('click', () => mobileFilters.close());
byId('see-results').addEventListener('click', () => mobileFilters.close());
byId('query').addEventListener('input', render);
byId('sort').addEventListener('change', render);

// Only offer a list when there is enough room for all five columns.
const results = document.querySelector('.results');
new ResizeObserver(([entry]) => {
  const em = parseFloat(getComputedStyle(entry.target).fontSize);
  byId('query').placeholder = entry.contentRect.width / em < 7.5 ? '搜索' :
    entry.contentRect.width / em < 9.5 ? '搜索套餐或模型' : '搜索套餐、厂商或模型';
}).observe(byId('query'));
new ResizeObserver(([entry]) => {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  results.classList.toggle('compact', entry.contentRect.width < 43 * rem);
}).observe(results);
for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    for (const choice of document.querySelectorAll('[data-mode]')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    content.classList.toggle('cards', button.dataset.mode === 'cards');
  });
}
const topButton = byId('to-top');
new IntersectionObserver(([entry]) => {
  topButton.hidden = entry.isIntersecting;
}, { rootMargin: '320px 0px 0px' }).observe(byId('title'));
topButton.addEventListener('click', () => {
  window.scrollTo(0, 0);
  byId('title').focus({ preventScroll: true });
});

document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey &&
    !byId('toolbar').hidden && !document.querySelector('dialog[open]') &&
    !event.target.matches('input, select, textarea')) {
    event.preventDefault();
    byId('query').focus();
  }
});
navigate();
