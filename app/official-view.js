import { catalog, verifiedOn } from './catalog.js';
export const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export const regions = { US: '美国', CN: '中国内地' };
export const subscriptions = catalog.map(plan => ({
  region: 'US', currency: 'USD', verifiedOn, models: [], clients: [], ...plan,
}));

const price = plan => Number.isFinite(plan.monthly)
  ? `<strong>${plan.monthly.toLocaleString('zh-CN')}</strong> ${escape(plan.currency)}`
  : '待核实';
const list = values => escape(values.join('、') || '待核实');
const fields = [
  ['地区', plan => regions[plan.region] ?? escape(plan.region)],
  ['月付', price],
  ['年付 / 折月', plan => escape(plan.annual ?? '待核实')],
  ['税费', plan => escape(plan.tax ?? '未知')],
  ['模型', plan => list(plan.models)],
  ['模型权限', plan => escape(plan.access ?? '具体版本与推理档待核实')],
  ['客户端', plan => list(plan.clients.length ? plan.clients : [plan.entry]) +
    (plan.clients.length && plan.entry && plan.entry !== plan.clients.join('、') ? `<small>${escape(plan.entry)}</small>` : '')],
  ['额度与限制', plan => escape(plan.quota ?? '未披露')],
  ['另行计费', plan => escape(plan.api ?? '待核实')],
  ['核验日期', plan => escape(plan.verifiedOn) +
    (Date.now() - Date.parse(plan.verifiedOn) > 30 * 86400000 ? ' · 待更新' : '')],
  ['官方来源', plan => plan.sources.map(([label, url]) =>
    `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} ↗</a>`).join('　')],
];

export function comparePlans(selected) {
  return `<p class="note">按原币展示常规月费。模型权限因客户端而异，可左右滚动查看各套餐。</p>
    <div class="table-scroll catalog" tabindex="0" role="region" aria-label="官方套餐对比"><table>
      <thead><tr><th scope="col">项目</th>${selected.map(plan => `<th scope="col">${escape(plan.name)}</th>`).join('')}</tr></thead>
      <tbody>${fields.map(([label, cell]) => `<tr><th scope="row">${label}</th>${selected.map(plan => `<td>${cell(plan)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}

// Always show the matched option even when a plan supports many models or clients.
function highlights(values, match, limit) {
  if (values.length <= limit) return list(values);
  const sample = values.slice(0, limit);
  if (match && !sample.includes(match)) sample[limit - 1] = match;
  return `${list(sample)} 等 ${values.length} 个`;
}

function planRow(plan, selected, comparison) {
  const chosen = selected.includes(plan);
  return `<article class="subscription">
    <div class="plan-name">
      <span aria-hidden="true" class="monogram" data-vendor="${escape(plan.vendor)}">${escape(plan.vendor.slice(0, 1))}</span>
      <div><h3>${escape(plan.name)}</h3><small>${escape(plan.vendor)} · ${regions[plan.region] ?? escape(plan.region)}</small></div>
    </div>
    <div class="price">${price(plan)}<span class="mobile"> / 月</span></div>
    <div class="models"><span class="mobile">模型</span>${highlights(plan.models, comparison.model, 4)}</div>
    <div class="clients"><span class="mobile">客户端</span>${highlights(plan.clients.length ? plan.clients : [plan.entry], comparison.client, 4)}</div>
    <button class="toggle-plan" data-plan="${escape(plan.id)}" aria-pressed="${chosen}"
      ${!chosen && selected.length >= 4 ? 'disabled' : ''}>
      <span aria-hidden="true">${chosen ? '✓' : '＋'}</span> 对比<span class="sr-only"> ${escape(plan.name)}</span>
    </button>
    <button class="expand" aria-expanded="false" aria-controls="info-${escape(plan.id)}">详情<span class="sr-only"> · ${escape(plan.name)}</span></button>
    <dl hidden id="info-${escape(plan.id)}">${fields.map(([name, cell]) => `<div><dt>${name}</dt><dd>${cell(plan)}</dd></div>`).join('')}</dl>
  </article>`;
}

export function officialPlans(settings, comparison, selected = []) {
  const { vendor, region, model, client, budget, currency = 'USD' } = comparison;
  const visible = subscriptions.filter(plan =>
    (!settings.plans.length || settings.plans.includes(plan.id)) &&
    (!vendor || vendor === plan.vendor) && (!region || region === plan.region) &&
    (!model || plan.models.includes(model)) && (!client || plan.clients.includes(client)) &&
    (budget == null || (currency === plan.currency && Number.isFinite(plan.monthly) && plan.monthly <= budget)));
  return `<div class="count-line">
      <h2>${visible.length} 个套餐</h2>
      <span>官方公布 · ${budget == null ? '按原币展示月费' : `仅显示月费不超过 ${budget} ${escape(currency)} 的套餐`}</span>
    </div>
    ${model && client ? '<p class="note access-note">模型和客户端分别匹配。请展开详情核对该客户端是否支持所选模型。</p>' : ''}
    ${visible.length ? `<div class="panel listings">
      <div class="column-head" aria-hidden="true"><span>套餐 / 地区</span><span>月付价格</span><span>代表模型</span><span>客户端</span><span>操作</span></div>
      ${visible.map(plan => planRow(plan, selected, comparison)).join('')}
    </div>
    <p class="note">套餐内的模型版本与额度可能随时间调整。展开「详情」查看权限、核验日期和官方来源。</p>` :
    '<div class="panel empty"><h2>没有匹配的套餐</h2><p>试试放宽预算或减少筛选条件。</p><button class="text-button" type="reset" form="filters">重置筛选</button></div>'}`;
}
