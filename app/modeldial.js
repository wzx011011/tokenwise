import { icon } from './visuals.js?v=e22aad21b929';
import { snapshot } from './modeldial-data.js?v=e22aad21b929';
import { escape } from './official-view.js?v=e22aad21b929';

function makeBoard(data, title, preferred, scores) {
  const models = new Map(data.rows.map(row => [row.model, row.name]));
  const options = [...models].sort((a,b) => a[1].localeCompare(b[1], 'zh-CN'));
  const fallback = models.has(preferred) ? preferred : options[0][0];
  return { data, title, models, options, fallback, scores };
}

const boards = new Map([['coding', makeBoard(snapshot, '编程能力榜', 'gpt-6.2-sol', {
  backend: '后端工程', frontend: '前端工程', delivery: '自主交付', aesthetics: '视觉审美', maintainability: '可维护性',
})]]);
if (snapshot.execution) boards.set('execution', makeBoard(snapshot.execution, '自主执行榜', 'gpt-6.3-astra', {
  delivery: '目标达成', resilience: '变化应对', verification: '验证把关', risk_handling: '主动排险', execution_economy: '步数控制',
}));

const coverage = { complete: '完整覆盖', partial: '部分覆盖', estimated: '估算', unknown: '覆盖未知' };
const axisNames = { backend:'后端', frontend:'前端', mainline_closure:'自主交付' };
const flagNotes = new Map([
  ['c3_unfinalized', 'C3 未完成最终提交'],
  ['effort_wire_collapsed', '部分推理档在实际请求中合并'],
  ['kimi_effort_wire_collapsed', 'Kimi 部分推理档在实际请求中合并'],
  ['baseline_replay_verified', '已复核基线回放'],
  ['legacy_closed_book_flag_false', '旧版闭卷标记为否'],
  ['alias_glm_x_preview', '使用 GLM-X Preview 别名'],
  ['opencode_native_thinking_default', 'OpenCode 使用默认思考设置'],
  ['antigravity_persistent_thread', 'Antigravity 沿用同一会话'],
]);
const amount = n => n == null ? '未知' : n.toLocaleString('zh-CN');
const dollars = n => n == null ? '未知' : '$' + n.toFixed(3);
const metric = (value, label) => `<td>${value}<small>${label}</small></td>`;
const effortOrder = ['low', 'medium', 'high', 'xhigh', 'max', 'default', 'unknown'];
const effort = row => row.effort === 'default' ? '默认' : row.effort === 'unknown' ? '未披露' : escape(row.effort);
const route = row => row.route === 'unknown' ? '入口未知' : escape(row.route);
const rowsFor = (data,id) => data.rows.filter(row => row.model === id)
  .sort((a,b) => effortOrder.indexOf(a.effort) - effortOrder.indexOf(b.effort));

function usageCells(row, execution) {
  const tokenNotes = [];
  if (execution) {
    tokenNotes.push(row.turns == null ? '轮数未知' : row.turns + ' 轮交互');
  } else {
    tokenNotes.push(coverage[row.tokenCoverage]);
    if (row.tokenAxes) tokenNotes.push((row.tokenAxes.length === 1 ? '仅' : '') + row.tokenAxes.map(k => axisNames[k]).join('＋'));
    if (row.tokenEstimated) tokenNotes.push('估算');
    if (row.tokenBasis !== 'reported_input_output') tokenNotes.push('计数口径待核');
  }
  const time = row.elapsedMs == null ? '未知' : `${(row.elapsedMs / 60000).toFixed(1)} 分钟`;
  const timeNote = execution ? '三场合计' : row.timeEstimated == null ? '口径未知' : row.timeEstimated ? '估算' : '记录值';
  return metric(amount(row.tokens), tokenNotes.join(' · ')) + metric(time, timeNote) +
    metric(dollars(row.costUsd), coverage[row.costCoverage]);
}

function modelSelect(board, id, label, value, omitModel) {
  const options = board.options.filter(([model]) => model !== omitModel);
  return `<label>${label}
    <select id="${id}">
      ${omitModel ? '<option value="">单模型查看</option>' : ''}
      ${options.map(([model, name]) =>
        `<option value="${escape(model)}" ${model === value ? 'selected' : ''}>${escape(name)}</option>`).join('')}
    </select>
  </label>`;
}

export function modelSummary(key = 'coding') {
  const {models, data} = boards.get(key);
  return `<span>${icon('layers',16)}${models.size} 个模型</span>
    <span>${icon('model',16)}${data.rows.length} 个配置</span>
    <span><a href="${data.url}" target="_blank" rel="noopener noreferrer">ModelDial Radar ${icon('external',14)}</a></span>`;
}

export function modelLink(name) {
  // Match only explicit versions, never infer that a similar name grants access.
  const item = boards.get('coding').options.find(([, label]) => label.toLowerCase() === name.toLowerCase());
  return item ? `<a href="#modeldial?model=${encodeURIComponent(item[0])}" title="查看评测参考">${escape(name)}${icon('chart', 15)}</a>` : escape(name);
}

export function referenceFromHash(hash) {
  if (!hash.startsWith('#modeldial?')) return null;
  const params = new URLSearchParams(hash.slice(hash.indexOf('?') + 1));
  const keys = [...params.keys()];
  if (new Set(keys).size !== keys.length || keys.some(k => !['board','model','compare'].includes(k))) return null;
  const board = params.get('board') ?? 'coding';
  const entry = boards.get(board);
  if (!entry || !params.has('model') && !params.has('board')) return null;
  const model = params.get('model') ?? entry.fallback;
  const compare = params.get('compare');
  if (!entry.models.has(model) || (compare !== null && (!entry.models.has(compare) || compare === model))) return null;
  return {board, model, compare};
}

export function modelFromHash(hash) {
  return referenceFromHash(hash)?.model ?? null;
}

export function referenceHash(key, model, compare) {
  const params = new URLSearchParams();
  if (key !== 'coding') params.set('board', key);
  const {models} = boards.get(key);
  if (models.has(model)) {
    params.set('model', model);
    if (models.has(compare) && model !== compare) params.set('compare', compare);
  }
  return params.size ? '#modeldial?' + params : '#modeldial';
}

function point(index, radius) {
  const angle = index * Math.PI * 2 / 5;
  return [173 + Math.sin(angle) * radius, 143 - Math.cos(angle) * radius].map(x => +x.toFixed(2));
}

function profileChart(rows, scores) {
  const dimensions = Object.keys(scores);
  const vertices = radius => dimensions.map((key,i) => point(i, radius(key)).join(',')).join(' ');
  const description = rows.map(row => `${row.name} ${effort(row)} ${dimensions.map(key => scores[key] + row.scores[key].toFixed(2)).join('，')}`).join('。');
  return `<svg viewBox="0 0 346 272" role="img" aria-label="${escape(description)}">
    ${[100,80,60,40,20].map((level,i) => `<polygon points="${vertices(()=>level)}" class="ring r${i}"/>`).join('')}
    ${dimensions.map((key,i) => {
      const [x,y] = point(i,100);
      const [tx,ty] = point(i,i === 1 || i === 4 ? 137 : 128);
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


const usageKeys = {input:'输入', output:'输出', cacheRead:'缓存读取', cacheWrite:'缓存写入', reasoning:'推理'};
const scenarios = ['MeshRollout','LeaseGrid','PackShift'];

function sceneScores(row) {
  return `<div class="scene-scores">
    <h3>各场景分项评分 <small>满分 100</small></h3>
    <table aria-label="${escape(row.name)} ${effort(row)} 各场景分项评分">
      <thead><tr><th scope="col">能力</th>${scenarios.map((name,i)=>`<th scope="col">C${i+1}<small>${name}</small></th>`).join('')}</tr></thead>
      <tbody>${Object.entries(boards.get('execution').scores).map(([key,label])=>`<tr>
        <th scope="row">${label}</th>${row.cases.map(c=>`<td data-subscore="${key}">${c.axes[key].toFixed(2)}<i aria-hidden="true" style="--score:${c.axes[key]}%"></i></td>`).join('')}
      </tr>`).join('')}</tbody>
    </table>
    <p>目标达成衡量核心需求完成程度。各项均为评分，不能换算成通过率。</p>
  </div>`;
}

function scopedRow(row,index) {
  if (index<0) return row;
  const scene=row.cases[index];
  return {...row,scores:{overall:scene.score,...scene.axes}};
}

function executionDetails(rows) {
  return rows.map((row,i) => `<article class="panel scene s${i}" tabindex="-1">
    <div class="section-head"><h2>${escape(row.name)} · ${effort(row)}</h2><span>${route(row)}</span></div>
    <div class="scene-body">
      ${sceneScores(row)}
      <div>
        <h3>三场景得分与消耗</h3>
        <table aria-label="${escape(row.name)} ${effort(row)} 三场景明细">
          <thead><tr><th>场景</th><th>得分</th><th>轮数</th><th>耗时 (秒)</th><th>API 参考费</th></tr></thead>
          <tbody>${row.cases.map((c,j) => `<tr>
            <th>C${j+1}<span> · ${scenarios[j]}</span><small>${j===0 ? 30 : 35}% 权重</small></th>
            <td>${c.score.toFixed(2)}</td><td>${amount(c.turns)}</td>
            <td>${c.elapsedMs == null ? '未知' : (c.elapsedMs/1000).toFixed(1)}</td>
            <td>${dollars(c.costUsd)}${c.costCoverage === 'complete' ? '' : `<small>${coverage[c.costCoverage]}</small>`}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>
      <div class="token-breakdown">
        <h3>三场合计 Token <strong>${amount(row.tokens)}</strong></h3>
        <dl>${Object.entries(usageKeys).map(([k,label]) => `<div><dt>${label}</dt><dd>${amount(row.usage[k])}</dd></div>`).join('')}</dl>
        <p>缓存和推理是明细，合计时不再相加。原榜未提供分场 Token。</p>
      </div>
    </div>
    ${row.flags.length ? `<p class="source-flags">${icon('info',16)}<span>原榜标注 · ${row.flags.map(k => escape(flagNotes.get(k) ?? k)).join('，')}</span></p>` : ''}
  </article>`).join('');
}

export function setProfile(container) {
  const key = container.querySelector('.radar').dataset.board;
  const {data,scores} = boards.get(key);
  const controls = [...container.querySelectorAll('[data-profile]')];
  const index=Number(container.querySelector('.radar').dataset.scene);
  const rows = controls.map(select => scopedRow(data.rows.find(row => row.id === select.value),index));
  container.querySelector('.plot').innerHTML = profileChart(rows,scores);
  for (const [i, control] of controls.entries()) {
    control.closest('label').querySelector('strong').textContent = rows[i].scores.overall.toFixed(2);
  }
  if (key === 'execution') {
    container.querySelector('.execution-detail').innerHTML = executionDetails(rows);
    for (const button of container.querySelectorAll('[data-config]')) {
      button.setAttribute('aria-pressed', String(rows.some(row => row.id === button.dataset.config)));
    }
  }
}

function profilePanel(groups, rows, scores, index) {
  return `<section class="panel profile" tabindex="-1" aria-label="五轴能力图">
    <div class="section-head"><h2>${index<0?"":"C"+(index+1)+" · "}五轴能力图</h2><span>满分 100</span></div>
    <div class="plot">${profileChart(rows, scores)}</div>
    ${groups.map((group, i) => `<label class="profile-choice s${i}">
      <span>${escape(group[0].name)}</span>
      <strong aria-label="${index<0?'综合分':'场景分'}">${rows[i].scores.overall.toFixed(2)}</strong>
      <select data-profile="${escape(group[0].model)}" aria-label="${escape(group[0].name)} 的图表推理档">
        ${group.map(row => `<option value="${escape(row.id)}" ${row === rows[i] ? 'selected' : ''}>${effort(row)} · ${route(row)}</option>`).join('')}
      </select></label>`).join('')}
  </section>`;
}


function boardLinks(key, selected, compareModel, date) {
  return `<div class="bench-top board-links">
    <div class="bench-tabs" role="group" aria-label="评测榜单">
      ${[...boards].map(([id,b]) => `<a href="${escape(referenceHash(id, selected, compareModel))}" ${id===key ? 'aria-current="page"' : ''}>${b.title}</a>`).join('')}
    </div>
    <small>${date.slice(0,10)} 发布 · UTC</small>
  </div>`;
}

function effortCell(row, active, execution) {
  if (!execution) return `${effort(row)}<small>${route(row)}</small>`;
  const flagged = row.flags.some(k => k.includes('collapsed') || k === 'c3_unfinalized');
  return `<button data-config="${escape(row.id)}" aria-pressed="${active}" aria-controls="execution-detail"
    aria-label="查看 ${escape(row.name)} ${effort(row)} ${route(row)} 场景明细">${effort(row)}</button>
    <small>${route(row)}${flagged ? '<em>有备注</em>' : ''}</small>`;
}

export function modelReference(model, showScores = false, compareModel, profiles = new Map(), key = 'coding', scene = -1) {
  const board = boards.get(key);
  const {data, models, fallback, scores} = board;
  const dimensions = Object.keys(scores);
  const execution = key === 'execution';
  const selected = models.has(model) ? model : fallback;
  const comparing = models.has(compareModel) && selected !== compareModel;
  const visible = comparing ? [selected, compareModel] : [selected];
  const index=execution && showScores && Number.isInteger(scene) && scenarios[scene] ? scene : -1;
  const groups = visible.map(id => rowsFor(data,id).map(row=>scopedRow(row,index)));
  const active = groups.map(group => group.find(row => row.id === profiles.get(row.model)) ??
    group.find(row => row.effort === (execution ? 'medium' : 'high')) ?? group[0]);
  const label = visible.map(id => escape(models.get(id))).join(' 与 ');
  const date = new Date(data.publishedAt).toISOString().slice(0,16).replace('T',' ');
  return `<div class="radar" data-scene="${index}" data-board="${key}" data-mode="${showScores ? 'scores' : 'usage'}">
    ${boardLinks(key, selected, comparing ? compareModel : null, date)}
    <section class="panel model-pickers" aria-label="选择模型">
      ${modelSelect(board, 'reference-model', '查看模型', selected)}
      <span aria-hidden="true">VS</span>
      ${modelSelect(board, 'reference-compare', '对照模型', comparing ? compareModel : '', selected)}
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
      ${execution && showScores ? `<label class="scene-filter">评分范围
        <select id="score-scene">
          <option value="-1">三场综合</option>
          ${scenarios.map((name,i)=>`<option value="${i}" ${index===i?'selected':''}>C${i+1} · ${name}</option>`).join('')}
        </select>
      </label>` : ''}
      <div class="table-scroll" tabindex="0" role="region" aria-label="${label} 各档位">
        <table>
          <thead><tr><th scope="col">推理档 / 入口</th><th scope="col">${index<0?'综合分':'场景分'}</th>
            ${[execution ? '三场 Token' : '评测 Token', '耗时', 'API 参考费', ...Object.values(scores)].map(label => `<th scope="col">${label}</th>`).join('')}
          </tr></thead>
          ${groups.map((rows, i) => `<tbody class="s${i}">
          ${comparing ? `<tr><th scope="rowgroup" colspan="10">${escape(rows[0].name)}</th></tr>` : ''}
            ${rows.map(row => `<tr>
              <th scope="row">${effortCell(row, active[i] === row, execution)}</th>
              <td><strong>${row.scores.overall.toFixed(2)}</strong><div class="bar"><i style="width:${row.scores.overall}%"></i></div></td>
              ${usageCells(row, execution)}
              ${dimensions.map(key => `<td>${row.scores[key].toFixed(2)}</td>`).join('')}
            </tr>`).join('')}</tbody>`).join('')}
        </table>
      </div>

      <div class="reading-note">${icon('info',17)}<p>${execution
        ? '在「五轴得分」中切换场景，点击推理档查看全部分项。综合分不代表通过率。API 参考费不代表订阅扣费。'
        : '综合分衡量编程表现，不能换算成任务通过率。部分覆盖只统计已披露用量。API 参考费以美元估算，订阅额度见<a href="#plans">套餐对比</a>。'}</p></div>
    </section>
    ${profilePanel(groups, active, scores, index)}
    ${execution ? `<section class="execution-detail" id="execution-detail" aria-label="场景明细" aria-live="polite">${executionDetails(active)}</section>` : ''}
    <div class="radar-source">
      <strong>数据来源 · <a href="${data.url}" target="_blank" rel="noopener noreferrer">ModelDial Radar ${board.title} ${icon('external',14)}</a></strong>
      <span>${date} UTC 发布 · <a href="${snapshot.license}">CC BY 4.0</a></span>
      <small>批次 ${escape(data.batch)} · ${escape(data.changes)}${execution
        ? '沿用 V1 基线，部分可选检查的边界有歧义。编程榜「自主交付」的评测范围更窄，两项得分请分开看。'
        : '页面对数值做了舍入，耗时换算为分钟。'}<a href="https://modeldial.com/method${execution ? '#intelligence-method' : ''}">评测方法</a> · <a href="https://modeldial.com/data-license">数据许可</a></small>
    </div>
  </div>`;
}
