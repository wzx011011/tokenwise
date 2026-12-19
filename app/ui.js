import { escape, comparePlans, regions, subscriptions, officialPlans } from './official-view.js';
import { modelReference } from './modeldial.js';

const local = false;
const lab = null;
const byId = id => document.getElementById(id);
const content = byId('content');
const filters = byId('filters');
const dialog = byId('evidence');
let filterMode;
let referenceModel;
let compareModel;
const selected = [];
const owned = { demo: [], official: [] };
let showScores = false;
const isDemo = () => local && location.hash.startsWith('#demo/');
const unique = values => [...new Set(values)];
function options(id, values, all, labels = {}) {
  const select = byId(id);
  if (all) select.add(new Option(all, ''));
  for (const value of unique(values)) select.add(new Option(labels[value] ?? value, value));
}

options('region', subscriptions.map(plan => plan.region), '全部地区', regions);
options('currency', subscriptions.map(plan => plan.currency));
options('vendor', subscriptions.map(plan => plan.vendor), '全部厂商');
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
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === `#${demo ? 'demo/' : ''}${view}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const browsing = !demo && view === 'plans';
  const reference = view === 'modeldial';
  const reviewed = !demo && view === 'recommend';
  const pilot = !demo && view === 'rank';
  const workspace = document.querySelector('.workspace');
  workspace.classList.toggle('reference', reference);
  workspace.classList.toggle('browse', browsing);
  byId('reference-link').hidden = !browsing;
  byId('data-label').hidden = !demo && !pilot;
  byId('data-label').textContent = demo ? '虚构算例 · 非模型实测' : pilot ? '本地预览 · 单题试测' : '';
  byId('footer-source').textContent = demo ? '数据来源 · TokenWise PRD v0.1 第 4 节' :
    reference ? '编程评测数据来自 ModelDial Radar' : reviewed ? '仅限人工审核通过的多题批次' : pilot ? '试测记录仅保存在当前浏览器' : '价格和权限以厂商结账页和官方说明为准';
  [byId('title').textContent, byId('subtitle').textContent] = browsing
    ? ['AI 订阅套餐对比', '按预算和使用场景筛选，选择 2–4 个套餐并排比较。']
    : reference ? ['模型与推理档参考', '选择模型，对照各档位在 ModelDial 编程评测中的得分与消耗。']
    : reviewed ? ['审核结果', '按任务分组查看已审核的配置，比较通过率与每次成功交付的 Token。']
    : pilot ? ['试测批次', '导入脱敏记录，核对各配置的通过次数、用量与逐轮证据。'] : lab.views[view];
  document.title = `${byId('title').textContent} · TokenWise`;
}

function updateSelection() {
  const bar = byId('selection');
  bar.hidden = !selected.length || isDemo() || currentView() !== 'plans';
  bar.innerHTML = `<strong role="status">已选 ${selected.length} / 4</strong>
    <div class="chosen">${selected.map(plan => `<button data-remove="${escape(plan.id)}" aria-label="移除 ${escape(plan.name)}">${escape(plan.name)} ×</button>`).join('')}</div>
    <button class="quiet" id="clear">清空</button>
    <button class="button" id="compare" ${selected.length < 2 ? 'disabled' : ''}>${selected.length < 2 ? '再选一个' : '并排对比'}</button>`;
  for (const button of content.querySelectorAll('[data-plan]')) {
    const chosen = selected.some(plan => plan.id === button.dataset.plan);
    button.setAttribute('aria-pressed', String(chosen));
    button.firstElementChild.textContent = chosen ? '✓' : '＋';
    button.disabled = !chosen && selected.length >= 4;
  }
}

function togglePlan(id) {
  const index = selected.findIndex(plan => plan.id === id);
  if (index >= 0) selected.splice(index, 1);
  else if (selected.length < 4) selected.push(subscriptions.find(plan => plan.id === id));
  updateSelection();
}

byId('selection').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'compare') {
    byId('comparison-content').innerHTML = comparePlans(selected);
    byId('comparison').showModal();
    byId('comparison').scrollTop = 0;
    return;
  }
  if (button.id === 'clear') {
    selected.length = 0;
    updateSelection();
  } else if (button.dataset.remove) togglePlan(button.dataset.remove);
  (byId('selection').hidden ? content.querySelector('[data-plan]') ?? byId('region') : byId('clear')).focus();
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

function render() {
  const view = currentView();
  const demo = isDemo();
  configureFilters(demo, view);
  const settings = readFilters();
  byId('result-status').textContent = '';
  if (view === 'modeldial') {
    content.innerHTML = modelReference(referenceModel, showScores, compareModel);
    referenceModel = byId('reference-model').value;
    return;
  }
  if (!demo && view === 'plans') {
    const budget = byId('budget');
    content.innerHTML = officialPlans(settings, {
      vendor: byId('vendor').value, region: byId('region').value,
      model: byId('model').value, client: byId('client').value,
      currency: byId('currency').value,
      budget: budget.value ? budget.valueAsNumber : null,
    }, selected);
    if (!budget.validity.valid) content.innerHTML = '<p role="alert">请输入不小于 0 的月预算。</p>';
    else byId('result-status').textContent = content.querySelector('h2').textContent;
    return;
  }
  lab.renderLocal(view, demo, settings);
}

function currentView() {
  const key = location.hash.slice(isDemo() ? 6 : 1).split('?')[0];
  if (isDemo()) return ['plans', 'recommend', 'rank'].includes(key) ? key : 'recommend';
  if (key === 'modeldial' || (local && ['rank', 'recommend'].includes(key))) return key;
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
  dialog.close();
  byId('comparison').close();
  if (!local && location.hash && !['#plans', '#modeldial'].includes(location.hash)) {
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
  if (id === 'region' && value) {
    const currency = subscriptions.find(plan => plan.region === value).currency;
    if (byId('currency').value !== currency) byId('budget').value = '';
    byId('currency').value = currency;
  }
  if (id === 'currency' && byId('region').value) {
    byId('region').value = subscriptions.find(plan => plan.currency === value).region;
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
  }
  render();
  if (document.activeElement === document.body && !isDemo() && currentView() === 'plans') byId('region').focus();
});
content.addEventListener('change', async event => {
  const id = event.target.id;
  if (id === 'reference-model' || id === 'reference-compare') {
    if (id === 'reference-model') referenceModel = event.target.value;
    else compareModel = event.target.value;
    if (compareModel === referenceModel) compareModel = undefined;
    render();
    byId(id).focus({ preventScroll: true });
    return;
  }
  if (local) await lab.upload(event, render);
});

content.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.axis) {
    showScores = button.dataset.axis === 'scores';
    render();
    content.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    return;
  }
  if (button.matches('.expand')) {
    const panel = byId(button.getAttribute('aria-controls'));
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
    return;
  }
  if (button.dataset.plan) return togglePlan(button.dataset.plan);
  if (local) await lab.handleLocalClick(button, render, readFilters, currentView);
});
navigate();
