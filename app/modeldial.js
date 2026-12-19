import { snapshot } from './modeldial-data.js';
import { escape } from './official-view.js';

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

export function modelReference(model, showScores = false, compareModel) {
  const fallback = models.has('gpt-6.2-sol') ? 'gpt-6.2-sol' : modelOptions[0][0];
  const selected = models.has(model) ? model : fallback;
  const comparing = models.has(compareModel) && selected !== compareModel;
  const visible = comparing ? [selected, compareModel] : [selected];
  const label = visible.map(id => escape(models.get(id))).join(' 与 ');
  const headers = showScores ? Object.values(scores) : ['评测 Token', '评测耗时', 'API 参考费（USD）'];
  const published = new Date(snapshot.publishedAt).toISOString().slice(0, 16).replace('T', ' ');
  return `<section class="panel report radar" aria-label="ModelDial 公开评测">
    <div class="radar-source">
      <strong>数据来源 · <a href="${snapshot.url}">ModelDial Radar 编程能力榜 ↗</a></strong>
      <span>发布于 ${published} UTC · <a href="${snapshot.license}">CC BY 4.0</a></span>
      <small>批次 ${escape(snapshot.batch)} · ${escape(snapshot.changes)}页面对数值做了舍入，耗时换算为分钟。</small>
    </div>
    <div class="section-head">
      ${modelSelect('reference-model', `模型（${models.size} 个）`, selected)}
      ${modelSelect('reference-compare', '对照模型', compareModel, selected)}
      <div class="segments" role="group" aria-label="比较维度">
        <button data-axis="usage" aria-pressed="${!showScores}">评测消耗</button>
        <button data-axis="scores" aria-pressed="${showScores}">五轴得分</button>
      </div>
    </div>
    <div class="table-scroll" tabindex="0" role="region" aria-label="${label} 各档位">
      <table>
        <thead><tr><th scope="col">推理档 / 入口</th><th scope="col">综合分</th>
        ${headers.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
        ${visible.map(id => `<tbody>
        ${comparing ? `<tr><th scope="rowgroup" colspan="${headers.length + 2}">${escape(models.get(id))}</th></tr>` : ''}
        ${snapshot.rows.filter(row => row.model === id).map(row => `<tr>
          <th scope="row">${escape(row.effort)}<small>${escape(row.route)}</small></th>
          <td><strong>${row.scores.overall.toFixed(2)}</strong></td>
          ${showScores ? Object.keys(scores).map(key => `<td>${row.scores[key].toFixed(2)}</td>`).join('') : usageCells(row)}
        </tr>`).join('')}</tbody>`).join('')}
      </table>
    </div>
    <p class="note">综合分满分 100。部分覆盖仅统计已披露的用量。API 参考费按评测口径估算，订阅额度请查阅<a href="#plans">套餐对比</a>。</p>
    <p class="note">综合分用于比较编程能力。计算每次成功消耗还需要完整的通过轮数与失败用量。<a href="https://modeldial.com/method">评测方法</a> · <a href="https://modeldial.com/data-license">数据许可</a></p>
  </section>`;
}
