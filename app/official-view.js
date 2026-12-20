import { quotaSample } from './modeldial-data.js?v=11807a1344dd';
import { catalog, verifiedOn } from './catalog.js?v=11807a1344dd';
import { icon, vendorIcon } from './visuals.js?v=11807a1344dd';

export const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export const regions = { US: '美国', CN: '中国内地' };
export const subscriptions = catalog;
export const vendors = [...new Set(catalog.map(p => p.vendor))];
export const outdated = date => Date.now() - Date.parse(date) > 30 * 86400000;

export function catalogSummary() {
  const latest = catalog.map(p => p.priceVerifiedOn ?? p.verifiedOn).sort().at(-1) ?? verifiedOn;
  return `<span>${icon('building', 16)}${vendors.length} 家厂商</span>
    <span>${icon('layers', 16)}${catalog.length} 个套餐</span>
    <span>${icon('calendar', 16)}${outdated(latest) ? '月价待更新' : '最近核价'} ${latest.replaceAll('-', '.')}</span>`;
}

// Give every provider a turn before showing additional tiers. This is not a ranking.
const leads = ['chatgpt-plus', 'claude-pro', 'google-ai-pro', 'copilot-pro', 'kimi-plus',
  'bailian-token-lite', 'tencent-general-lite'];
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s._-]/g, '');
const searchIndex = new Map(catalog.map(p => [p.id, [p.name, p.vendor, ...p.models, ...p.clients].map(normalize)]));

export function filterCatalog({ plans = [], providers = [], region, budget, currency = 'USD',
  model, client, query = '', sort = 'default' } = {}) {
  const needle = normalize(query);
  const visible = catalog.filter(p =>
    (!plans.length || plans.includes(p.id)) && (!providers.length || providers.includes(p.vendor)) &&
    (!region || region === p.region) && (!model || p.models.includes(model)) &&
    (!client || p.clients.includes(client)) &&
    (budget == null || (currency === p.currency && Number.isFinite(p.monthly) && p.monthly <= budget)) &&
    (!needle || searchIndex.get(p.id).some(value => value.includes(needle))));
  if (sort === 'asc' || sort === 'desc') {
    return visible.sort((a, b) => b.currency.localeCompare(a.currency) ||
      (sort === 'asc' ? 1 : -1) * (a.monthly - b.monthly));
  }
  if (sort === 'vendor' || new Set(visible.map(p => p.vendor)).size < 2) return visible;
  const rank = p => leads.includes(p.id) ? leads.indexOf(p.id) : leads.length;
  return visible.sort((a, b) => rank(a) - rank(b));
}

const price = plan => Number.isFinite(plan.monthly)
  ? `<strong>${plan.currency === 'USD' ? '$' : '¥'}${plan.monthly.toLocaleString('zh-CN')}</strong><span>${escape(plan.currency)}<span class="period"> / 月</span></span>`
  : '待核实';
const list = values => escape(values.join('、') || '待核实');
function verifiedDates(plan) {
  const date = value => escape(value) + (outdated(value) ? ' · 待更新' : '');
  const fields = [['月价', plan.priceVerifiedOn], ['年价', plan.annualVerifiedOn], ['额度数值', plan.quotaAmountVerifiedOn]]
    .filter(([, value]) => value && value !== plan.verifiedOn);
  if (!fields.length) return date(plan.verifiedOn);
  return [...fields, ['其余项目', plan.verifiedOn]].map(([label, value]) => label + ' ' + date(value)).join('<br>');
}
const fields = [
  ['月付价格', p => `<div class="price">${price(p)}</div>`],
  ['额度与限制', p => escape(p.quota ?? '未披露')],
  ['第三方额度', p => quotaPlans.has(p.id) ? `<a href="${quotaLink(p.id)}">ModelDial 额度实测 →</a>` : '暂无匹配样本'],
  ['代表模型', p => list(p.models)],
  ['模型权限', p => escape(p.access ?? '待核实')],
  ['客户端', p => list(p.clients) + (p.entry ? `<small>${escape(p.entry)}</small>` : '')],
  ['另行计费', p => escape(p.api ?? '待核实')],
  ['年付与折月', p => escape(p.annual ?? '待核实')],
  ['地区与税费', p => regions[p.region] + ' · ' + escape(p.tax ?? '未知')],
  ['核验日期', verifiedDates],
  ['官方来源', p => p.sources.map(([label, url]) =>
    `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}${icon('external', 13)}</a>`).join(' ')],
];

export function comparePlans(selected) {
  const currencies = new Set(selected.map(plan => plan.currency));
  return `<p class="note">${currencies.size > 1 ? '各套餐按原币计价，未换算汇率。' : ''}订阅额度和 API 费用分列，点数与 Token 不能直接换算。</p>
    <div class="table-scroll catalog" tabindex="0" role="region" aria-label="官方套餐对比">
    <table style="--cols:${selected.length}">
      <thead><tr><th scope="col">项目</th>${selected.map(p => `<th scope="col">${vendorIcon(p.vendor)}${escape(p.name)}</th>`).join('')}</tr></thead>
      <tbody>${fields.map(([label, cell]) => {
        const values = selected.map(cell);
        return `<tr ${new Set(values).size === 1 ? 'data-equal' : ''}><th scope="row">${label}</th>${values.map(value => `<td>${value}</td>`).join('')}</tr>`;
      }).join('')}</tbody>
    </table></div>`;
}

const toggleText = chosen => chosen ? icon('check', 17) + '已选' : icon('plus', 17) + '对比';
export function toggleLabel(plan, chosen) {
  return `${toggleText(chosen)}<span class="sr-only"> ${escape(plan.name)}</span>`;
}

function highlights(plan, { model, query }) {
  const { models } = plan;
  if (!models.length) return '待核实';
  const match = model || (normalize(query) && models.find(value => normalize(value).includes(normalize(query))));
  const sample = match ? [match, ...models.filter(value => value !== match)] : models;
  const remaining = models.length > 1 ? `<span class="more remaining">+${models.length - 1}</span>` : '';
  const more = models.length > 2 ? `<span class="more" title="另有 ${models.length - 2} 个模型">+${models.length - 2}</span>` : '';
  return `<span>${escape(sample[0])}${remaining}</span>${sample.length > 1 ? `<small>${escape(sample[1])}${more}</small>` : ''}`;
}

function planRow(p, selected, filters) {
  const chosen = selected.includes(p);
  const id = escape(p.id);
  return `<article class="subscription">
    <div class="plan-name">${vendorIcon(p.vendor)}
      <div><h3>${escape(p.name)}</h3><small>${escape(p.vendor)} · ${regions[p.region]}${outdated(p.verifiedOn) ? ' · 待更新' : ''}</small></div>
    </div>
    <div class="price">${price(p)}</div>
    <div class="models"><span class="mobile">代表模型</span><div>${highlights(p, filters)}</div></div>
    <div class="limits"><span class="mobile">额度规则</span><div>${escape(p.limits[0])}<small>${escape(p.limits[1])}</small></div></div>
    <div class="row-actions">
      <button class="toggle-plan" data-plan="${id}" aria-pressed="${chosen}" ${!chosen && selected.length >= 4 ? 'disabled' : ''}>${toggleLabel(p, chosen)}</button>
      <button class="expand" aria-expanded="false" aria-controls="info-${id}" title="查看详情"><span>详情</span><span class="sr-only"> · ${escape(p.name)}</span>${icon('down')}</button>
    </div>
    <div hidden id="info-${id}" class="details"></div>
  </article>`;
}

export function planDetails(plan, modelLink) {
  return `<dl>${fields.slice(1).map(([name, cell]) =>
    `<div><dt>${name}</dt><dd>${name === '代表模型' && plan.models.length
      ? plan.models.map(modelLink).join('、') : cell(plan)}</dd></div>`).join('')}</dl>`;
}

export function officialPlans(visible, filters, selected) {
  const notes = [];
  if (filters.model && filters.client) notes.push('模型和客户端分别匹配，请展开详情核对具体组合权限。');
  if (['asc', 'desc'].includes(filters.sort) && new Set(visible.map(p => p.currency)).size > 1) {
    notes.push('美元与人民币分别排序，未换算汇率。');
  }
  if (!visible.length) return `<div class="panel empty">${icon('search', 28)}<h2>没有匹配的套餐</h2>
    <p>试试缩短搜索词、放宽预算或减少筛选条件。</p><button class="button" type="reset" form="filters">重置筛选</button></div>`;
  return `${notes.length ? `<p class="access-note">${icon('info', 17)}${notes.join(' ')}</p>` : ''}
    <div class="listings">
      <div class="column-head" aria-hidden="true"><span>套餐名称</span><span>月付价格</span><span>代表模型</span><span>额度规则</span><span>操作</span></div>
      ${visible.map(p => planRow(p, selected, filters)).join('')}
    </div>
    <p class="note">展开详情可查看客户端、年付价格、额外费用和官方来源。</p>`;
}

const quotaPlans = new Map(quotaSample.rows.map(r=>[r.plan,catalog.find(p=>p.id===r.plan)]));
const quotaModels = [...new Set(quotaSample.rows.map(r=>r.model))];
const quotaSource = 'https://modeldial.com/subscriptions';
const quotaLabels = {fiveHours:'五小时',week:'每周',month:'平均月'};
const quotaFlags = {sharedWeek:'共用周池',sharedMonth:'共用月池',noFiveHour:'无独立限制'};
const quotaDefault = 'chatgpt-pro-200';
const modelChoice = model=>'model-'+model;
const quotaLink = choice=>'#quota?view='+encodeURIComponent(choice);
export function quotaChoice(hash) {
  if(hash==='#quota') return quotaDefault;
  if(!hash.startsWith('#quota?')) return null;
  const params=new URLSearchParams(hash.slice(7));
  const v=params.get('view');
  return params.size===1 && (quotaPlans.has(v)||quotaModels.some(m=>modelChoice(m)===v)) ? v : null;
}

export function quotaSummary() {
  return `<span>${icon('layers',16)}${quotaPlans.size} 个套餐</span><span>${icon('model',16)}${quotaSample.rows.length} 个组合</span>
    <span><a href="${quotaSource}" target="_blank" rel="noopener noreferrer">ModelDial · ${quotaSample.date} ${icon('external',14)}</a></span>`;
}

function quotaCell(period,value,api) {
  if(typeof value==='string')return `<td data-window="${quotaLabels[period]}"><span>${quotaFlags[value]}</span></td>`;
  const num = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  const tokens=value.tokens<1e8 ? num.format(value.tokens/1e4)+' 万' : num.format(value.tokens/1e8)+' 亿';
  const dollars='$'+num.format(value.usd);
  return `<td data-window="${quotaLabels[period]}"><strong>≈${api?dollars:tokens}</strong></td>`;
}

export function quotaPage(choice=quotaDefault,api=false) {
  const selected=quotaPlans.get(choice);
  const rows=quotaSample.rows.filter(r=>selected ? r.plan===choice : modelChoice(r.model)===choice);
  const option=(id,label)=>`<option value="${escape(id)}" ${id===choice?'selected':''}>${escape(label)}</option>`;
  return `<div class="quota-view">
    <section class="panel quota-tools">
      <label>查看范围<select id="quota-view">
        <optgroup label="同一套餐 · 对比模型">${[...quotaPlans].map(([id,p])=>option(id,p.name)).join('')}</optgroup>
        <optgroup label="同一模型 · 对比套餐">${quotaModels.map(m=>option(modelChoice(m),m)).join('')}</optgroup>
      </select></label>
      <div class="segments" role="group" aria-label="额度口径">
        <button data-unit="tokens" aria-pressed="${!api}">Token 用量</button>
        <button data-unit="usd" aria-pressed="${api}">API 等值</button>
      </div>
    </section>
    <section class="panel quota-block">
      <div class="section-head"><h2>${selected?vendorIcon(selected.vendor)+escape(selected.name):escape(choice.slice(6))}</h2>
        <small>${selected?'同套餐对比模型':'同模型对比套餐'} · ${api?'美元':'Token'}</small></div>
      <table aria-label="ModelDial 额度实测">
        <thead><tr><th>${selected?'模型':'套餐'}</th><th>五小时</th><th>每周</th><th>平均月</th><th>来源</th></tr></thead>
        <tbody>${rows.map(r=>{
          const p=quotaPlans.get(r.plan);
          const jump=selected?modelChoice(r.model):r.plan;
          const name=selected?r.model:p.name;
          const origin=quotaSource+'?calc=work&calc_row='+encodeURIComponent(r.key)+'&calc_left=100&calc_demand=1&period=month&view=calculator&currency=USD#quota-calculator';
          return `<tr data-quota-row>
            <th scope="row"><a href="${quotaLink(jump)}">${escape(name)}</a><small>${selected?'对比各套餐':'查看其他模型'} →</small></th>
            ${Object.keys(quotaLabels).map(k=>quotaCell(k,r[k],api)).join('')}
            <td><a href="${escape(origin)}" target="_blank" rel="noopener noreferrer" aria-label="核对 ${escape(p.name+' '+r.model)} 的来源">原表 ${icon('external',14)}</a></td>
          </tr>`;
        }).join('')}</tbody>
      </table>
      <div class="reading-note">${icon('info',17)}<p>按单一模型用满额度估算，同一共享池的各行不能相加。平均月是折算值，实际用量受输入、输出与缓存比例影响。API 等值仅供比较，不代表订阅扣费。</p></div>
    </section>
    <div class="radar-source">
      <strong>数据来源 · <a href="${quotaSource}" target="_blank" rel="noopener noreferrer">ModelDial 额度实测 ${icon('external',14)}</a></strong>
      <span>来源更新 ${quotaSample.date}</span>
      <small>汇总公开样本与推算值，按套餐、模型和窗口整理。未细分推理档，无法据此推算单次任务扣减。官方规则见<a href="#plans">套餐列表</a>。</small>
      ${quotaSample.rows.some(r=>r.key==='openai-pro-100-gpt-6.3-astra-20261218') && rows.some(r=>r.model==='GPT-6.3 Astra')?'<small>Codex 的 GPT-6.3 Astra 在 Pro 100 上由 Pro 200 折算。<a href="https://modeldial.com/subscriptions/codex">查看 Codex 口径</a></small>':''}
      ${rows[0]?.plan.startsWith('google-')?'<small>Google 数据仅对应 Antigravity 入口。</small>':''}
      ${rows.some(r=>r.fiveHours==='noFiveHour')?'<small>五小时栏的「无独立限制」仅适用于已验证账号，仍受周额度约束。</small>':''}
    </div>
  </div>`;
}
