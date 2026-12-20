import { observations as data } from './observations.js?v=28471d298834';
import { cases } from './cases.js?v=28471d298834';
import { escape } from './official-view.js?v=28471d298834';
import { icon } from './visuals.js?v=28471d298834';

const number = n => n.toLocaleString('zh-CN');
const approximate = n => n === 0 ? '不足 1 万' : '约 ' + number(n / 10000) + ' 万';
const duration = seconds => seconds < 10 ? '不足 10 秒' :
  '约 ' + Math.floor(seconds / 60) + ' 分' + (seconds % 60 ? ' ' + seconds % 60 + ' 秒' : '');
const range = data.startDay === data.endDay ? data.endDay : data.startDay + ' 至 ' + data.endDay;
const axes = {
  tokens: { labels:['低于 100 万','100 至 200 万','200 至 300 万','300 万及以上'], bins:data.tokenCounts },
  time: { labels:['短于 5 分钟','5 至 10 分钟','10 至 15 分钟','15 分钟及以上'], bins:data.durationCounts },
};

export function benchmarkSummary() {
  return `<span>${icon('layers',16)}${data.measured} 个任务</span>
    <span>${icon('book',16)}${cases.length} 道题</span>
    <span>${icon('calendar',16)}${data.endDay.replaceAll('-','.')} 快照</span>`;
}

function distribution(key) {
  const { labels, bins } = axes[key];
  return bins.map((n,i) => `<div class="hist-bin">
    <span>${labels[i]}</span><div><i style="width:${100*n/data.measured}%"></i></div>
    <strong>${n} 个</strong><span>${number(Math.round(100*n/data.measured))}%</span></div>`).join('');
}

function observations() {
  const stats = [
    ['纳入统计的任务', data.measured, '共结束 ' + (data.measured + data.unmatched) + ' 个 Worker 任务'],
    ['累计 Token', number(data.totalTokens), '每个独立线程只计一次'],
    ['单任务 Token 中位数', approximate(data.medianTokens), '按万取整'],
    ['任务耗时中位数', duration(data.medianSeconds), '派发至回报，按 10 秒取整'],
  ];
  return `<section class="panel work-stats">
    <div class="work-facts"><h2>Orca 真实任务</h2><span>GPT-6.3 Astra · ${data.efforts.join(' / ')}</span><small>${range}（北京时间）</small></div>
    <div class="work-counts">${stats.map(([label, value, desc]) => `<div><span>${label}</span><strong>${value}</strong><small>${desc}</small></div>`).join('')}</div>
  </section>
  <div class="bench-columns">
    <section class="panel bench-block"><div class="hist-title"><h2>任务分布</h2>
      <div class="bench-choices" role="group" aria-label="分布指标">
        <button data-hist="tokens" aria-pressed="true">Token 用量</button><button data-hist="time" aria-pressed="false">耗时</button>
      </div></div>
      <div class="hist" data-unit="tokens" aria-live="polite">${distribution('tokens')}</div>
      <small>横条表示该区间占全部计量任务的比例。临界值计入较高区间。</small>
    </section>
    <section class="panel bench-block observation-notes"><h2>如何解读</h2>
      <p>这里统计 TokenWise 开发中的独立 Worker 任务。任务难度和目标各异，两个推理档合并展示，无法判断哪档更省。</p>
      <p>这批任务没有统一的验收标准。Orca 的完成状态不能证明交付质量，因此不计算通过率或每成功一次的消耗。</p>
      <a href="#benchmark?tab=cases">查看 ${cases.length} 道公开题 ${icon('book',16)}</a>
    </section>
  </div>
  <details class="panel counting"><summary>数据来源与计量边界${icon('down',17)}</summary>
    <p>本批只选本项目已结束的一级 Worker。按任务与线程一一对应，核对实际模型、推理档和起止时间，排除复用线程、关联不明和计量缺失的记录。本批排除 ${data.unmatched} 条。</p>
    <p>Token 取自 <a href="https://github.com/openai/codex/blob/main/codex-rs/state/src/extract.rs" target="_blank" rel="noopener noreferrer">Codex 线程累计计数</a>。不叠加缓存、推理明细或主会话消耗。包含同一线程的反复调用，可能含任务回报后的短暂收尾。不能换算订阅余额或实际费用。</p>
    <p>耗时包括调度、模型响应和工具等待。只公开按批次复核过的汇总，不含聊天、代码、账户或会话标识。每日官网同步不会读取工作记录。</p>
  </details>`;
}

const groups = { all:'全部', workflow:'项目实务', code:'代码修复', other:'信息提取与操作' };
const groupOf = task => task.version === 'tw-workflows-v1' ? 'workflow' :
  task.category === '单文件代码修复' ? 'code' : 'other';

function library() {
  return `<section class="panel case-list"><div class="case-top">
    <div><h2>TokenWise 原创题库</h2><p>展开查看任务书、输入文件和验收条件。下载包只含作答材料。</p></div>
    <div class="bench-choices" role="group" aria-label="按题型筛选">${Object.entries(groups).map(([key,label]) =>
      `<button data-kind="${key}" aria-pressed="${key==='all'}">${label} ${cases.filter(t => key==='all'||groupOf(t)===key).length}</button>`
    ).join('')}</div></div>
    ${cases.map(task => `<details class="case-row" data-group="${groupOf(task)}">
      <summary><span class="case-type">${escape(task.category)}</span>
        <strong>${escape(task.title)}</strong><small>${task.seconds} 秒 · ${number(task.tokens)} Token</small>${icon('down',17)}</summary>
      <div class="case-open">
        <div class="case-rules"><div><h3>通过条件</h3><p>${escape(task.acceptance)}。</p></div>
        <a class="button" download="${task.id}.zip" href="data:application/zip;base64,${task.zip}">${icon('layers',16)} 下载题包</a></div>
        <p>${escape(task.tools)}。每轮最多 ${task.calls} 次模型调用、${task.toolsLimit} 次工具调用。</p>
        ${task.id === 'queue-recovery' ? '<p>该题需要配套的离线队列模拟器，下载包仅含操作说明。</p>' : ''}
        <p>文件 · ${task.names.map(escape).join('、')}</p>
        <pre tabindex="0">${escape(task.prompt.trim())}</pre>
        <small>${escape(task.version)} / ${task.id} · ZIP SHA-256 <code>${task.zipHash}</code></small>
      </div>
    </details>`).join('')}
    <div class="reading-note">${icon('info',16)}<p>练习材料由项目自建，示例数据不代表真实厂商或模型表现。题目已公开，不能用来证明模型对未见任务的能力。</p></div>
  </section>`;
}

function method() {
  const references = [
    ['SWE-bench Verified','https://openai.com/index/introducing-swe-bench-verified/','由真实问题构造任务，再由多人复核题意与测试。'],
    ['LiveCodeBench','https://livecodebench.github.io/','记录题目发布日期，分时间段检验新题表现。'],
    ['Terminal-Bench 2.0','https://www.tbench.ai/news/announcement-2-0','固定工具环境，检查外部依赖会不会让同一题忽然失效。'],
    ['τ-bench','https://arxiv.org/abs/2406.12045','按最终状态验收，并通过多次独立运行衡量可靠性。'],
    ['GDPval','https://openai.com/index/gdpval/','请行业专家根据真实工作编写任务、审查交付物。'],
    ['BrowseComp','https://openai.com/index/browsecomp/','从可核对的事实倒推题目，尽量让答案明确。'],
    ['AI Agents That Matter','https://arxiv.org/abs/2407.01502','同时观察质量和成本，控制不同方案的比较条件。'],
  ];
  return `<div class="bench-columns methodology">
    <section class="panel bench-block"><h2>怎样比较每次成功交付的消耗</h2>
      <div class="formula">每成功一次的 Token = 全部有效轮次 Token ÷ 通过轮数</div>
      <ol><li><strong>从工作中提炼题目</strong><p>保留任务目标、决策难点与验收条件，重写输入。使用独立的题目版本和判分材料，准备应通过与应失败的对照答案。</p></li>
      <li><strong>固定环境，交错重跑</strong><p>在同一题型、难度和预算下，每个配置至少做 10 道独立题，每题 5 次。每次重置上下文和工作目录，逐轮记录耗时与用量。</p></li>
      <li><strong>先验收，再比消耗</strong><p>通过率达到 90% 或 95% 的配置才进入比较。失败、返工、升级和工具往返产生的模型消耗都计入。只按唯一调用计量，缓存与推理明细不重复加总。</p></li>
      <li><strong>保留失败与缺测</strong><p>设施故障单列，未补足可比样本或用量缺失时不排名。零成功时不计算比值。多个不同目标的实际工作记录不参与同题对照。</p></li></ol>
      <a href="#benchmark?tab=cases">查看题目与验收条件</a>
    </section>
    <section class="panel bench-block sources"><h2>出题方法参考</h2>${references.map(([label,url,description]) =>
      `<div><a href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon('external',14)}</a><p>${description}</p></div>`
    ).join('')}</section></div>`;
}

export function benchmarkPage(hash = location.hash) {
  const choice = hash === '#benchmark?tab=cases' ? 'cases' : hash === '#benchmark?tab=method' ? 'method' : 'work';
  const tabs = [['work','真实任务'],['cases','公开题库'],['method','评测方法']];
  return `<div class="bench"><div class="bench-top">
    <div class="bench-tabs">${tabs.map(([key,label]) => `<a href="#benchmark${key==='work'?'':'?tab='+key}" ${choice===key?'aria-current="page"':''}>${label}</a>`).join('')}</div>
    <span>同题对照尚无审核结果</span></div>
    ${choice==='method' ? method() : choice==='cases' ? library() : observations()}</div>`;
}

export function handleBenchmark(button, content) {
  const { hist, kind } = button.dataset;
  if (!hist && !kind) return;
  for (const control of button.parentElement.querySelectorAll('button')) {
    control.setAttribute('aria-pressed',String(button===control));
  }
  if (hist) {
    const chart = content.querySelector('.hist');
    chart.dataset.unit = hist;
    chart.innerHTML = distribution(hist);
  } else {
    for (const row of content.querySelectorAll('.case-row')) {
      row.hidden = kind !== 'all' && row.dataset.group !== kind;
    }
  }
}
