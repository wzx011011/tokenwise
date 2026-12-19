import { icon } from './visuals.js?v=cd84c08f7c40';
import { snapshot } from './modeldial-data.js?v=cd84c08f7c40';
import { escape } from './official-view.js?v=cd84c08f7c40';

const models = new Map(snapshot.rows.map(row => [row.model, row.name]));
const modelOptions = [...models].sort((a, b) => a[1].localeCompare(b[1], 'zh-CN'));
const coverage = { complete: '完整覆盖', partial: '部分覆盖', estimated: '估算', unknown: '覆盖未知' };
const scores = {
  backend: '后端工程',
  frontend: '前端工程',
  delivery: '自主交付',
  aesthetics: '视觉审美',
  maintainability: '可维护性',
};

function metric(value, label) {
  return `<td>${value}<small>${label}</small></td>`;
}

function usageCells(row) {
  const tokens = row.tokens == null ? '未知' : row.tokens.toLocaleString('zh-CN');
  const tokenNotes = [coverage[row.tokenCoverage] ?? '覆盖未知'];
  if (row.tokenEstimated) tokenNotes.push('估算');
  if (row.tokenBasis !== 'reported_input_output') tokenNotes.push('计数口径待核');
  const time = row.elapsedMs == null ? '未知' : `${(row.elapsedMs / 60000).toFixed(1)} 分钟`;
  const timeNote = row.timeEstimated == null ? '口径未知' : row.timeEstimated ? '估算' : '记录值';
  const cost = row.costUsd == null ? '未知' : `$${row.costUsd.toFixed(3)}`;
  return metric(tokens, tokenNotes.join(' · ')) + metric(time, timeNote) +
    metric(cost, coverage[row.costCoverage] ?? '覆盖未知');
}

function modelSelect(id, label, value, omitModel) {
  const options = modelOptions.filter(([model]) => model !== omitModel);
  return `<label>${label}
    <select id="${id}">
      ${omitModel ? '<option value="">单模型查看</option>' : ''}
      ${options.map(([model, name]) =>
        `<option value="${escape(model)}" ${model === value ? 'selected' : ''}>${escape(name)}</option>`).join('')}
    </select>
  </label>`;
}

const date = new Date(snapshot.publishedAt).toISOString().slice(0, 16).replace('T', ' ');
const dimensions = Object.keys(scores);
const effortOrder = ['low', 'medium', 'high', 'xhigh', 'max', 'default', 'unknown'];
const rowsFor = id => snapshot.rows.filter(row => row.model === id)
  .sort((a,b) => effortOrder.indexOf(a.effort) - effortOrder.indexOf(b.effort));
const effort = row => row.effort === 'default' ? '默认' : row.effort === 'unknown' ? '未披露' : escape(row.effort);

export function modelSummary() {
  return `<span>${icon('layers',16)}${models.size} 个模型</span>
    <span>${icon('model',16)}${snapshot.rows.length} 个配置</span>
    <span><a href="${snapshot.url}" target="_blank" rel="noopener noreferrer">ModelDial Radar ${icon('external',14)}</a></span>`;
}

export function modelLink(name) {
  // Match only explicit versions, never infer that a similar name grants access.
  const item = modelOptions.find(([, label]) => label.toLowerCase() === name.toLowerCase());
  return item ? `<a href="#modeldial?model=${encodeURIComponent(item[0])}" title="查看评测参考">${escape(name)}${icon('chart', 15)}</a>` : escape(name);
}

export function modelFromHash(hash) {
  if (!hash.startsWith('#modeldial?')) return null;
  const params = new URLSearchParams(hash.slice(hash.indexOf('?') + 1));
  const id = params.get('model');
  return params.size === 1 && models.has(id) ? id : null;
}

function point(index, radius) {
  const angle = index * Math.PI * 2 / dimensions.length;
  return [173 + Math.sin(angle) * radius, 143 - Math.cos(angle) * radius].map(x => +x.toFixed(2));
}

function profileChart(rows) {
  const vertices = radius => dimensions.map((key,i) => point(i, radius(key)).join(',')).join(' ');
  const description = rows.map(row => `${row.name} ${effort(row)} ${dimensions.map(key => scores[key] + row.scores[key].toFixed(2)).join('，')}`).join('。');
  return `<svg viewBox="0 0 346 272" role="img" aria-label="${escape(description)}">
    ${[100,80,60,40,20].map((level,i) => `<polygon points="${vertices(()=>level)}" class="ring r${i}"/>`).join('')}
    ${dimensions.map((key,i) => {
      const [x,y] = point(i,100);
      const [tx,ty] = point(i,128);
      return `<path d="M173 143 L${x} ${y}" class="ray"/><text x="${tx}" y="${ty+5}" text-anchor="middle">${scores[key]}</text>`;
    }).join('')}
    ${rows.map((row,i) => `<g class="series s${i}">
      <polygon points="${vertices(key=>row.scores[key])}"/>
      ${dimensions.map((key,j) => {
        const [x,y] = point(j,row.scores[key]);
        return `<circle cx="${x}" cy="${y}" r="3.8"><title>${scores[key]} ${row.scores[key].toFixed(2)}</title></circle>`;
      }).join('')}</g>`).join('')}
  </svg>`;
}

export function setProfile(container) {
  const controls = [...container.querySelectorAll('[data-profile]')];
  const rows = controls.map(select => snapshot.rows.find(row => row.id === select.value));
  container.querySelector('.plot').innerHTML = profileChart(rows);
  for (const [i, control] of controls.entries()) {
    control.closest('label').querySelector('strong').textContent = rows[i].scores.overall.toFixed(2);
  }
}

function profilePanel(groups, profiles) {
  const rows = groups.map(group => group.find(row => row.id === profiles.get(row.model)) ??
    group.find(row => row.effort === 'high') ?? group[0]);
  return `<section class="panel profile" tabindex="-1" aria-label="五轴能力图">
    <div class="section-head"><h2>五轴能力图</h2><span>满分 100</span></div>
    <div class="plot">${profileChart(rows)}</div>
    ${groups.map((group, i) => `<label class="profile-choice s${i}">
      <span>${escape(group[0].name)}</span>
      <strong aria-label="综合分">${rows[i].scores.overall.toFixed(2)}</strong>
      <select data-profile="${escape(group[0].model)}" aria-label="${escape(group[0].name)} 的图表推理档">
        ${group.map(row => `<option value="${escape(row.id)}" ${row === rows[i] ? 'selected' : ''}>${effort(row)} · ${escape(row.route)}</option>`).join('')}
      </select></label>`).join('')}
  </section>`;
}

export function modelReference(model, showScores = false, compareModel, profiles = new Map()) {
  const fallback = models.has('gpt-6.2-sol') ? 'gpt-6.2-sol' : modelOptions[0][0];
  const selected = models.has(model) ? model : fallback;
  const comparing = models.has(compareModel) && selected !== compareModel;
  const visible = comparing ? [selected, compareModel] : [selected];
  const groups = visible.map(rowsFor);
  const label = visible.map(id => escape(models.get(id))).join(' 与 ');
  return `<div class="radar" data-mode="${showScores ? 'scores' : 'usage'}">
    <section class="panel model-pickers" aria-label="选择模型">
      ${modelSelect('reference-model', '查看模型', selected)}
      <span aria-hidden="true">VS</span>
      ${modelSelect('reference-compare', '对照模型', comparing ? compareModel : '', selected)}
    </section>
    <section class="panel metrics">
      <div class="section-head">
        <h2>各档位表现</h2>
        <button id="show-profile">${icon('chart',16)}能力图</button>
        <div class="segments" role="group" aria-label="比较维度">
          <button data-axis="usage" aria-pressed="${!showScores}">评测消耗</button>
          <button data-axis="scores" aria-pressed="${showScores}">五轴得分</button>
        </div>
      </div>
      <div class="table-scroll" tabindex="0" role="region" aria-label="${label} 各档位">
        <table>
          <thead><tr><th scope="col">推理档 / 入口</th><th scope="col">综合分</th>
            ${['评测 Token', '耗时', 'API 参考费', ...Object.values(scores)].map(label => `<th scope="col">${label}</th>`).join('')}
          </tr></thead>
          ${groups.map((rows, i) => `<tbody class="s${i}">
          ${comparing ? `<tr><th scope="rowgroup" colspan="10">${escape(rows[0].name)}</th></tr>` : ''}
            ${rows.map(row => `<tr>
              <th scope="row">${effort(row)}<small>${escape(row.route)}</small></th>
              <td><strong>${row.scores.overall.toFixed(2)}</strong><div class="bar"><i style="width:${row.scores.overall}%"></i></div></td>
              ${usageCells(row)}
              ${dimensions.map(key => `<td>${row.scores[key].toFixed(2)}</td>`).join('')}
            </tr>`).join('')}</tbody>`).join('')}
        </table>
      </div>
      <div class="reading-note">${icon('info',17)}<p>综合分衡量编程表现，不能换算成任务通过率。部分覆盖只统计已披露用量。API 参考费以美元估算，订阅额度见<a href="#plans">套餐对比</a>。</p></div>
    </section>
    ${profilePanel(groups, profiles)}
    <div class="radar-source">
      <strong>数据来源 · <a href="${snapshot.url}" target="_blank" rel="noopener noreferrer">ModelDial Radar 编程能力榜 ${icon('external',14)}</a></strong>
      <span>${date} UTC 发布 · <a href="${snapshot.license}">CC BY 4.0</a></span>
      <small>批次 ${escape(snapshot.batch)} · ${escape(snapshot.changes)}页面对数值做了舍入，耗时换算为分钟。<a href="https://modeldial.com/method">评测方法</a> · <a href="https://modeldial.com/data-license">数据许可</a></small>
    </div>
  </div>`;
}
