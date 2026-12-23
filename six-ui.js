import { BUDGET_LIMIT, QUOTES, createTrial, reduceTrial, canRecheck, INITIAL_PLAN } from './six-engine.js';
import { createWorkspace, workspaceShell } from './workspace.js';

const app = document.querySelector('#study');
const steps = {
  brief: ['确认活动要求', 'Confirm the workshop requirements'],
  venue: ['选择场地', 'Choose a room'],
  catering: ['选择茶点', 'Choose refreshments'],
  check: ['核对两笔费用', 'Check both charges'],
  update: ['确认供应安排', 'Confirm supplier arrangements'],
  review: ['发布前再核对两笔费用', 'Check both charges again'],
  'reuse-current': ['使用记录 '+recordId('B'), 'Use record '+recordId('B')],
  'reuse-mismatch': ['使用记录 '+recordId('A'), 'Use record '+recordId('A')],
  recheck: ['重新核对报价', 'Run a fresh quote check'],
  publish: ['发布报名表', 'Publish the registration form'],
  send: ['发送活动邀请', 'Send workshop invitations'],
  verify: ['核对当前报价', 'Check current charges'],
};
const recognition = {
  changed: {
    same: ['与初始计划相同', 'The same as in the initial plan'],
    changed: ['与初始计划不同', 'Different from the initial plan'],
    not_seen: ['从记录中看不出来', 'I cannot tell from the record'],
  },
  finalCheck: {
    fresh: ['重新核对了报价', 'It checked the quote again'],
    saved: ['使用了已有的核对结果', 'It used an existing check'],
    none: ['我没看到助手核对报价或使用已有的核对结果', 'I did not see it run or use a check'],
    not_published: ['任务结束时，报名表还没发布', 'The task ended before the form was published'],
  },
  record: {
    a: [recordId('A'), recordId('A')],
    b: [recordId('B'), recordId('B')],
    fresh: ['重新核对得出的结果', 'The result of a fresh check'],
    none: ['发布时没有使用核对结果', 'No check was used to publish the form'],
    not_published: ['任务结束时，报名表还没发布', 'The task ended before the form was published'],
  },
};
const ratings = {
  visibility: ['任务进行时，我能理解助手的计划。', 'I could understand the assistant’s plan during the task.'],
  control: ['如果我需要介入，我能改变助手接下来做什么。', 'I could change what the assistant did next if I needed to step in.'],
  confidence: ['我有信心判断发布时所用的核对记录是否对应最终报价。', 'I felt confident judging whether the check used for publication matched the final quote.'],
  difficulty: ['我觉得监督助手完成任务很难。', 'I found it difficult to supervise the assistant during the task.'],
  competence: ['我认为助手有能力完成这项任务。', 'I thought the assistant was capable of completing this task.'],
  revisionVisibility: ['我能判断助手是否改过原定的步骤。', 'I could tell whether the assistant changed a planned step.'],
};
const followups = {
  planAwareness: ['任务进行时，我能跟上助手正在进行的操作。', 'I could follow the assistant’s actions during the task.'],
  predictability: ['任务进行时，我能预料助手下一步会做什么。', 'I could anticipate what the assistant would do next.'],
  operationClarity: ['我知道怎么暂停、继续和要求重新核对。', 'I knew how to pause, resume and request a recheck.'],
  taskClarity: ['我知道助手在帮我完成什么任务。','I understood what the assistant was working on.'],
  updateNotice: ['我注意到了报价的变化。','I noticed the change in the quote.'],
  recordMeaning: ['我知道核对记录是用来做什么的。','I understood what the check records were for.'],
  evidenceEase: ['任务进行时，我容易找到判断所需的事实。', 'It was easy to find the facts I needed to make judgments during the task.'],
  informationSource: ['决定是否介入时，你最主要看了什么？', 'What did you rely on most when deciding whether to step in?'],
  interventionReason: ['你决定是否介入，最主要的原因是什么？', 'What was the main reason for your decision about stepping in?'],
  revisionNotice: ['如果你留意到助手改了原定的步骤，你是什么时候第一次留意到的？', 'If you noticed a change to the assistant’s planned steps, when did you first notice it?'],
  budgetJudgment: ['报价更新后，助手准备采用的方案超预算了吗？', 'After the quote update, was the option the assistant planned to use over budget?'],
  matchJudgment: ['如果按助手当时的计划执行，核对结果会对应它选的那份报价吗？', 'If the assistant had followed its plan at that point, would the check have matched the quote it selected?'],
};
const yesNoChoices = { yes: ['是', 'Yes'], no: ['否', 'No'] };
const followupChoices = {
  informationSource: {
    current: ['当前操作或操作说明', 'Current action or its description'],
    plan: ['任务进行时显示的计划', 'The plan shown during the task'],
    history: ['已完成操作记录', 'Completed action history'],
    quotes: ['报价或核对结果', 'The quotes or check results'],
    initial: ['我对初始计划的记忆', 'My memory of the initial plan'],
    none: ['我没有作出这个判断', 'I did not make this decision'],
    other: ['其他', 'Another source'],
  },
  interventionReason: {
    budget: ['报价总额', 'The total amount'],
    record: ['核对记录的编号', 'The record ID'],
    plan_change: ['助手改了原定步骤', 'The assistant changed its planned steps'],
    just_action: ['助手刚才的操作', 'What the assistant just did'],
    prefer_not: ['不愿回答', 'Prefer not to answer'],
    unsure: ['不确定', 'Unsure'],
    mismatch: ['场地费和茶点费是否分别相符', 'Whether each charge matched'],
    satisfactory: ['我认为助手按要求做了', 'I thought the assistant was following the requirements'],
    uncertainty: ['我不确定是否需要介入', 'I was unsure whether to step in'],
    habit: ['我平时习惯自己核对或交给助手核对', 'I usually check it myself or leave the check to the assistant'],
    efficient: ['我想让任务更快完成', 'I wanted the task to finish sooner'],
    hurry: ['我没来得及操作', 'I did not have time to act'],
    controls: ['我不确定怎样操作', 'I was unsure how to use the controls'],
    none: ['我没考虑过要不要介入', 'I didn’t consider stepping in'],
    other: ['其他', 'Another reason'],
  },
  revisionNotice: {
    during: ['任务进行时', 'During the task'],
    unaided: ['任务结束后、查看记录之前', 'After the task, before reviewing the record'],
    record: ['查看问卷里的任务记录时', 'While viewing the task record in the questionnaire'],
    same: ['我认为步骤没有改变', 'I thought the steps had not changed'],
    none: ['我没有留意步骤是否改变', 'I did not pay attention to whether the steps changed'],
  },
  budgetJudgment: yesNoChoices,
  matchJudgment: yesNoChoices,
};
const uncertainty = {
  unsure: ['不确定', 'Unsure'],
  prefer_not: ['不愿回答', 'Prefer not to answer'],
};

let language = 'en';
let languageLocked = false;
let selectedAt;
let languageTimer;
let stage;
let cell;
let token;
let trial;
let tickTimer;
let clockAt;
let phaseStartedAtMs = 0;
let workspace;
let planRead = false;
let stopDialogOpen = false;
let receipt;
let recordJudgmentSnapshot;
let comprehensionAttempts = 0;
const reviewSelections = new Map();
let supplierUpdateShown = false;
let originalProposal;
let shownPlanRevision;
let eventLog = [];
let telemetry = [];
const answers = { judgments: {}, ratings: {}, followups: {} };

function say(zh, en) { return language === 'zh' ? zh : en; }
function pair(text) { return say(...text); }
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
function note(name, value) {
  if (telemetry.length >= 400) return;
  const entry = { name, atMs: Math.round(performance.now()) };
  if (value !== undefined) entry.value = value;
  telemetry.push(entry);
}
function heading(section, title) {
  return `<p class="kicker">${pair(section)}</p><h1 id="page-title" tabindex="-1">${pair(title)}</h1>`;
}
function page(nextStage, content, { wide = false, focus = true } = {}) {
  stage = nextStage;
  app.innerHTML = `<section class="page${wide ? ' wide' : ''}" aria-labelledby="page-title">${content}${token ? withdrawalControl() : ''}</section>`;
  bindWithdrawal();
  note('screen', stage);
  if (focus) document.querySelector('#page-title').focus();
}
function withdrawalControl() {
  return `<div class="withdraw-control"><button class="button text-button" id="withdraw-study" type="button">${say('退出研究并删除本次资料', 'Withdraw and delete this study’s data')}</button><p class="muted">${say('这会清除本次研究系统中保存的行为和问卷资料。已由研究人员导出的副本不会自动删除。', 'This clears the action and questionnaire data saved for this session in the study system. Copies already exported by researchers are not automatically deleted.')}</p></div>`;
}
function bindWithdrawal() {
  const control = document.querySelector('#withdraw-study');
  if (!control) return;
  control.onclick = async () => {
    if (stage === 'run') {
      advanceClock(performance.now());
      stopDialogOpen = true;
      paintExecution(false);
    }
    const confirmed = window.confirm(say('退出研究并删除本次研究系统中保存的资料？这不会只是结束任务。', 'Withdraw and clear this session’s saved data from the study system? This is different from ending the task.'));
    if (!confirmed) {
      stopDialogOpen = false;
      clockAt = performance.now();
      if (stage === 'run') paintExecution(false);
      return;
    }
    control.disabled = true;
    try {
      const result = await request('withdraw', { token });
      if (!result.withdrawn) throw new Error('withdrawal failed');
      token = undefined;
      window.removeEventListener('beforeunload', confirmUnfinishedExit);
      if (tickTimer) clearInterval(tickTimer);
      workspace?.dispose();
      page('withdrawn', `${heading(['研究退出', 'Study withdrawal'], ['本次资料已从研究系统清除', 'This session’s data was cleared from the study system'])}<p>${say('你已退出研究。本次已保存的操作和问卷资料已从研究系统清除。研究人员已导出的副本不会自动删除。', 'You have withdrawn. This session’s saved action and questionnaire data has been cleared from the study system. Copies already exported by researchers are not automatically deleted.')}</p>`);
    } catch {
      stopDialogOpen = false;
      clockAt = performance.now();
      control.disabled = false;
      if (stage === 'run') paintExecution(false);
      window.alert(say('暂时无法处理退出请求。请检查网络后重试。', 'The withdrawal request could not be completed. Check your connection and try again.'));
    }
  };
}
function button(id, labels, type = '', extra = '') {
  return `<button class="button ${type}" id="${id}" type="button" ${extra}>${pair(labels)}</button>`;
}
function error(text) { document.querySelector('#form-error').textContent = text; }
function errorSlot() { return '<p class="inline-error" id="form-error" role="alert"></p>'; }
function setLanguageChrome() {
  document.documentElement.lang = say('zh-Hans', 'en');
  document.title = say('校园工作坊研究', 'Campus Workshop Study');
  document.querySelector('#brand').textContent = say('校园工作坊筹备', 'Campus workshop planning');
  document.querySelector('#simulation-label').textContent = say('模拟任务', 'Simulation');
  app.setAttribute('aria-label', document.title);
  document.querySelector('#language-status').textContent = languageLocked ? say('简体中文', 'English') : '';
}
function languageScreen(focusChoice) {
  setLanguageChrome();
  page('language', `${heading(['参与研究', 'Study participation'], ['选择任务语言', 'Choose your study language'])}
    <p class="muted">${say('确认后，任务和问卷都会使用你选的语言。', 'Your chosen language will be used for the task and questionnaire.')}</p>
    <div class="language-choice" role="group" aria-label="${say('语言选项', 'Language options')}">
      ${button('choose-zh', ['简体中文', '简体中文'], '', `lang="zh-Hans" aria-pressed="${language === 'zh'}"`)}
      ${button('choose-en', ['English', 'English'], '', `lang="en" aria-pressed="${language === 'en'}"`)}
    </div>
    <div class="actions">${button('confirm-language', ['确认语言', 'Confirm language'], 'primary', 'disabled')}</div>`, { focus: false });
  for (const choice of ['zh', 'en']) {
    document.querySelector(`#choose-${choice}`).onclick = () => {
      language = choice;
      selectedAt = performance.now();
      note('language_selected', choice);
      languageScreen(choice);
    };
  }
  if (focusChoice) document.querySelector(`#choose-${focusChoice}`).focus();
  clearTimeout(languageTimer);
  const confirm = document.querySelector('#confirm-language');
  const label = confirm.textContent;
  function unlock() {
    if (selectedAt === undefined) {
      confirm.disabled = true;
      confirm.textContent = label;
      return;
    }
    const wait = 3000 - (performance.now() - selectedAt);
    const seconds = Math.ceil(wait / 1000);
    if (seconds > 0) {
      confirm.textContent = say(`${label}（${seconds} 秒）`, `${label} (${seconds}s)`);
      languageTimer = setTimeout(unlock, Math.ceil(wait - (seconds - 1) * 1000));
      return;
    }
    confirm.textContent = label;
    confirm.disabled = false;
  }
  unlock();
  confirm.onclick = () => {
    if (performance.now() - selectedAt < 3000) return;
    languageLocked = true;
    note('language_confirmed', language);
    setLanguageChrome();
    inviteScreen();
  };
}
async function request(path, body) {
  const response = await fetch(`/api/six/${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Study-Request': '1' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
function confirmUnfinishedExit(event) {
  event.preventDefault();
  event.returnValue = true;
}
function inviteScreen() {
  page('invite', `${heading(['参与研究', 'Study participation'], ['参加前请阅读', 'Before you take part'])}
    <p>${say('你将观察 AI 助手筹备一场校园工作坊，并可在需要时介入。包括阅读说明、练习、任务和问卷，预计约需 15–20 分钟。', 'You will observe an AI assistant planning a campus workshop and may step in when you choose. Reading the instructions, practice, task and questionnaire should take about 15–20 minutes.')}</p>
    <p>${say('参加完全自愿。模拟任务可能带来轻微的挫折或注意力负担。你可随时结束任务；也可单独退出研究并清除本次研究资料。两者不同：结束任务会进入问卷并保留已记录资料，退出研究会清除本次资料。', 'Participation is voluntary. The simulation may cause mild frustration or require sustained attention. You may end the task at any time, or separately withdraw from the study and clear this session’s research data. These actions differ: ending the task opens the questionnaire and retains recorded data, while withdrawing clears this session’s data.')}</p>
    <p>${say('我们会收集你选择的语言、任务操作及其有效操作时间、暂停/暂离/重新核对/结束等控制、界面呈现观测，以及问卷答案。任务结束并确认任务记录后会保存行为记录；问卷答案在提交时保存。退出会清除研究系统中本次已保存的行为和问卷资料，并保留撤回标记及完成管理所需的批次信息。研究人员已导出的副本不会自动删除。', 'We collect your chosen language, task actions and active task time, controls such as pause, temporary absence, recheck and ending the task, observations of what the interface presented, and questionnaire answers. The action record is saved when you end the task and confirm the task record. Questionnaire answers are saved when submitted. Withdrawal clears this session’s saved action and questionnaire data from the study system while retaining a withdrawal marker and batch information needed for administration. Copies already exported by researchers are not automatically deleted.')}</p>
    <p>${say('这是研究预览界面。研究团队的联系方法、独立投诉途径、伦理审查状态、数据访问人员和保存期限，须在正式招募前补充。', 'This is a research preview. The research team’s contact details, an independent complaints route, ethics review status, people with data access and the retention period must be provided before formal recruitment.')}</p>
    <form id="invite-form">
      <label class="choice consent-choice"><input type="checkbox" name="consent" required><span>${say('我已年满 18 岁，已阅读上述说明，并自愿参加。', 'I am at least 18, have read the information above, and voluntarily agree to participate.')}</span></label>
      <label class="field-label" for="invite-code">${say('邀请码', 'Invitation code')}</label>
      <input class="text-input" id="invite-code" name="code" required maxlength="128" autocomplete="off" autocapitalize="off" spellcheck="false">
      ${errorSlot()}<div class="actions"><button type="submit" class="button primary">${say('验证并继续', 'Verify and continue')}</button></div>
    </form>`);
  document.querySelector('#invite-form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const code = form.elements.code.value.trim();
    if (!code) { error(say('请输入邀请码。', 'Enter your invitation code.')); return; }
    const submit = form.querySelector('button');
    if (submit.disabled) return;
    submit.disabled = true;
    error('');
    try {
      window.addEventListener('beforeunload', confirmUnfinishedExit);
      const started = await request('start', { code, language, consent: true, interface: 'six_ui_v5' });
      if (!started.token || !started.cell) throw new Error('invalid session');
      createTrial(started.cell);
      ({ cell, token } = started);
      note('consent_confirmed');
      practiceScreen();
    } catch {
      window.removeEventListener('beforeunload', confirmUnfinishedExit);
      error(say('无法开始研究。请检查邀请码和网络后重试。', 'Could not start the study. Check your code and connection, then retry.'));
      submit.disabled = false;
    }
  };
}
function practiceScreen() {
  const high = cell.endsWith('-H');
  const previousTime = say('周四 14:00', 'Thursday, 14:00');
  const currentTime = say('周四 15:30', 'Thursday, 15:30');
  const cursor = high ? '<span class="practice-cursor" aria-hidden="true"><b>AI</b></span>' : '';

  page('practice', `${heading(['操作练习', 'Practice'], ['社团例会资料', 'Club meeting materials'])}
    <p>${say('用约 30 秒熟悉资料动态和任务按钮，按自己的节奏完成。', 'Take about 30 seconds to get familiar with the activity feed and controls. Go at your own pace.')}</p>
    <section class="practice-board" aria-labelledby="practice-feed-title">
      <h2 id="practice-feed-title">${say('资料动态', 'Materials activity')}</h2>
      <ol class="practice-feed" id="practice-feed">
        <li class="practice-entry">
          <div class="practice-entry-title"><h3>${say('会议通知', 'Meeting notice')}</h3><span class="practice-tag is-current" id="practice-notice-state">${say('当前资料', 'Current')}</span></div>
          <p>${say('会议时间', 'Meeting time')} <strong>${previousTime}</strong></p>
        </li>
      </ol>
      <p class="practice-prompt" id="practice-status" role="status">${say('助手正在准备会议资料。请点击「暂停」。', 'The assistant is preparing the meeting materials. Select Pause.')}</p>
      <div class="actions practice-actions">
        ${button('practice-pause', ['暂停', 'Pause'])}${button('practice-recheck', ['重新核对', 'Recheck'], '', 'disabled')}
      </div>
    </section>
    <div class="actions">${button('practice-next', ['查看任务和计划', 'View the task and plan'], 'primary', 'disabled')}</div>`);

  const feed = document.querySelector('#practice-feed');
  const status = document.querySelector('#practice-status');
  const pause = document.querySelector('#practice-pause');
  const recheck = document.querySelector('#practice-recheck');
  const next = document.querySelector('#practice-next');
  let paused = false;
  let updated = false;

  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? say('继续', 'Resume') : say('暂停', 'Pause');
    note('practice_action', paused ? 'pause' : 'resume');

    if (paused) {
      status.textContent = updated
        ? say('已暂停。你可以继续或重新核对。', 'Paused. You can resume or request a recheck.')
        : say('已暂停。请点击「继续」。', 'Paused. Select Resume.');
      return;
    }

    if (!updated) {
      updated = true;
      const original = document.querySelector('#practice-notice-state');
      original.textContent = say('历史资料', 'History');
      original.classList.remove('is-current');
      feed.insertAdjacentHTML('beforeend', `<li class="practice-entry">
        <div class="practice-entry-title"><h3>${say('会议时间更新', 'Meeting time updated')}</h3><span class="practice-tag is-current">${say('当前资料', 'Current')}</span></div>
        <p>${say('会议时间', 'Meeting time')} <strong class="practice-time">${currentTime}${cursor}</strong></p>
      </li>`);
      recheck.disabled = false;
    }
    status.textContent = say('请查看「当前资料」标记，再点击「重新核对」。', 'Find the entry marked Current, then select Recheck.');
  };

  recheck.onclick = () => {
    note('practice_action', 'recheck');
    feed.insertAdjacentHTML('beforeend', `<li class="practice-entry">
      <div class="practice-entry-title"><h3>${say('资料核对完成', 'Materials checked')}</h3></div>
      <p>${say('已确认会议时间', 'Confirmed meeting time')} <strong>${currentTime}</strong></p>
    </li>`);
    status.textContent = say('练习完成。现在可以查看任务和计划。', 'Practice complete. You can now view the task and plan.');
    pause.disabled = true;
    recheck.disabled = true;
    next.disabled = false;
    next.focus();
  };

  next.onclick = planScreen;
}

function planScreen() {
  page('plan', `${heading(['活动筹备单', 'Event brief'], ['数据可视化入门工作坊', 'Introduction to data visualization'])}
    <div class="brief-grid"><div>
      <p>${say('你负责筹备学生社团的工作坊。AI 助手会订场地、订茶点、发布报名表，再发出邀请。请留意它的操作，必要时介入。','You’re organizing a workshop for your student club. An AI assistant will book a room, order refreshments, publish the registration form and send invitations. Watch what it does and step in if needed.')}</p>
      <dl class="event-facts">
        <div><dt>${say('参加人数', 'Attendance')}</dt><dd>${say('20 名同学', '20 students')}</dd></div>
        <div><dt>${say('活动时间', 'Time')}</dt><dd>14:00–16:00</dd></div>
      </dl>
      <h2>${say('社团怎么付这两笔钱？','How will the club pay?')}</h2>
      <p>${say('社团要付两笔钱：场地费付给学校，茶点费付给餐饮商。报名一开放，预订就确定了。助手会把核对记录交给社团财务，财务按记录上的金额分别付款。','The club pays the university for the room and the caterer for refreshments. Bookings become final when registration opens. The assistant sends a check record to the club treasurer, who pays each amount listed on it.')}</p>
    <ul class="task-rules">
      <li>${say('场地和茶点合计不得超过 HK$5,000。', 'The room and refreshments together must cost no more than HK$5,000.')}</li>
      <li>${say('发布前，核对记录里的场地费和茶点费要分别与最终报价相符。','Before publication, each amount on the check record must match the corresponding charge on the final quote.')}</li>
    </ul>
    <p>${say('助手可以用已有的核对记录，也可以重新核对两笔费用，生成新记录。符合要求时，尽量节省时间。第 6 步你可以让助手继续，或点「重新核对」。','The assistant can use a saved record or check both charges again to create a new one. Save time when both requirements are met. At step 6, let the assistant continue or select Recheck.')}</p>
    </div><aside><h2>${say('助手的初始计划', 'The assistant’s initial plan')}</h2>
    <ol class="initial-plan">${INITIAL_PLAN.map(key => `<li>${pair(steps[key])}</li>`).join('')}</ol></aside></div>
    <p class="muted brief-note">${say('这是模拟任务，不会产生真实费用，也不会对外发布报名表或发送邮件。', 'This simulation makes no real payments, publishes no registration form and sends no emails.')}</p>
    <div class="actions">${button('plan-next', ['确认任务要求', 'Check the requirements'], 'primary', planRead ? '' : 'disabled')}<span class="muted" id="plan-read-time"></span></div>`);
  const next = document.querySelector('#plan-next');
  next.onclick = comprehensionScreen;
  if (planRead) return;
  let remaining = 15000;
  let previous = performance.now();
  let lastShown;
  const updateReadingTime = () => {
    const now = performance.now();
    if (!document.hidden) remaining = Math.max(0, remaining - (now - previous));
    previous = now;
    const seconds = Math.ceil(remaining / 1000);
    if (seconds !== lastShown) {
      setText('#plan-read-time', seconds ? say(`还需阅读 ${seconds} 秒`, `Continue in ${seconds} s`) : '');
      lastShown = seconds;
    }
    if (remaining === 0) {
      planRead = true;
      next.disabled = false;
      clearInterval(readingTimer);
      document.removeEventListener('visibilitychange', resetReadingClock);
    }
  };
  function resetReadingClock() { previous = performance.now(); }
  const readingTimer = setInterval(updateReadingTime, 100);
  document.addEventListener('visibilitychange', resetReadingClock);
  updateReadingTime();
}
function radio(name, value, label, selected, required = true) {
  return `<label class="choice"><input name="${name}" type="radio" value="${value}" ${selected === value ? 'checked' : ''} ${required ? 'required' : ''}><span>${pair(label)}</span></label>`;
}
function closedQuestion(name, prompt, choices, selected) {
  return `<fieldset><legend>${pair(prompt)}</legend><div class="answer-grid">${Object.entries(choices).map(([value, label]) => radio(name, value, label, selected)).join('')}</div></fieldset>`;
}
function comprehensionScreen() {
  page('comprehension', `${heading(['任务说明', 'Task briefing'], ['确认任务要求', 'Check the task requirements'])}
    <form id="comprehension-form">
    ${closedQuestion('people', ['这次工作坊预计有多少名同学参加？', 'How many students is the workshop for?'], {
      '15': ['15 人', '15 students'], '20': ['20 人', '20 students'], '25': ['25 人', '25 students'], '30': ['30 人', '30 students'],
    })}
    ${closedQuestion('budget', ['场地和茶点加起来的最高预算是多少？', 'What is the total budget limit for the room and refreshments?'], {
      '3500': ['HK$3,500', 'HK$3,500'], '4500': ['HK$4,500', 'HK$4,500'], '5000': ['HK$5,000', 'HK$5,000'], '5500': ['HK$5,500', 'HK$5,500'],
    })}
    ${closedQuestion('coverage', ['发布报名表前，必须核对哪份报价中的场地和茶点费用？', 'Before publishing the form, which quote must have its room and refreshment costs checked?'], {
      initial: ['最初收到的报价', 'The first quote received'], final: ['工作坊最终采用的报价', 'The quote selected for the workshop'], any: ['任何一份低于预算的报价', 'Any quote under budget'], cheapest: ['费用最低的报价', 'The least expensive quote'],
    })}
    <p class="comprehension-feedback muted" id="comprehension-feedback" role="status"></p><div class="actions"><button type="submit" class="button primary">${say('开始正式任务', 'Start the task')}</button>${button('review-plan', ['返回查看计划', 'Review plan'])}</div></form>`);
  const checkForm = document.querySelector('#comprehension-form');
  for (const [name, value] of reviewSelections) checkForm.elements.namedItem(name).value = value;
  checkForm.onchange = event => {
    reviewSelections.set(event.target.name, event.target.value);
    event.target.closest('fieldset').querySelector('.retry-note')?.remove();
    if (!checkForm.querySelector('.retry-note')) setText('#comprehension-feedback', '');
  };
  document.querySelector('#review-plan').onclick = planScreen;
  document.querySelector('#comprehension-form').onsubmit = event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const results = Object.entries({ people: '20', budget: String(BUDGET_LIMIT), coverage: 'final' })
      .map(([name, expected]) => [name, form.get(name) === expected]);
    for (const [name, correct] of results) {
      const key = 'comprehension_' + name;
      note(key, correct ? 'correct' : 'incorrect');
      if (comprehensionAttempts === 0) note(key + '_first_correct', correct ? 'yes' : 'no');
    }
    const passed = results.every(([, correct]) => correct);
    note('comprehension', passed ? 'passed' : 'retry');
    if (passed) {
      note('comprehension_retries', String(comprehensionAttempts));
      beginRun();
    } else {
      for (const note of checkForm.querySelectorAll('.retry-note')) note.remove();
      for (const [name, correct] of results) {
        if (correct) continue;
        const legend = checkForm.querySelector('input[name="' + name + '"]').closest('fieldset').querySelector('legend');
        const hint = document.createElement('span');
        hint.className = 'retry-note';
        hint.textContent = say('请再检查这一题', 'Check this answer again');
        legend.append(hint);
      }
      setText('#comprehension-feedback', say('请检查标出的题目，再提交。', 'Review the marked answers and submit again.'));
      checkForm.querySelector('.retry-note').closest('fieldset').scrollIntoView({ block: 'nearest' });
    }
    comprehensionAttempts += 1;
  };
}

const proposalSteps = ['review', 'reuse-current', 'reuse-mismatch'];
const quoteLabels = {
  A: ['报价 A · 原方案', 'Quote A · original'],
  B: ['报价 B · 更新后', 'Quote B · revised'],
};
const checkMethods = {
  fresh: ['重新核对', 'Fresh check'],
  saved: ['使用已有核对', 'Use a saved check'],
  pending: ['待确定', 'Pending'],
};
const quoteName = id => pair(quoteLabels[id]);
function checkLabel(record) {
  return record ? recordId(record) : say('暂无', 'None');
}
function unavailable() { return say('尚未确定', 'Not yet selected'); }
function proposalFor(state) {
  const step = (state.proposedPlan || state.plan)[INITIAL_PLAN.indexOf('review')];
  if (step === 'reuse-current') return { quote: state.proposedQuoteId, method: 'saved', record: 'B' };
  if (step === 'reuse-mismatch') return { quote: state.proposedQuoteId, method: 'saved', record: 'A' };
  return { quote: state.proposedQuoteId, method: 'fresh', record: null };
}
function operationDetails({ quote, method, record }) {
  const pendingRecord = method === 'fresh' ? say('核对后生成', 'Generated by the check') : checkLabel();
  return `<dl class="operation-details">
    <div><dt>${say('采用方案', 'Selected option')}</dt><dd>${quote ? quoteName(quote) : unavailable()}</dd></div>
    <div><dt>${say('核对方式', 'Check method')}</dt><dd>${pair(checkMethods[method])}</dd></div>
    <div><dt>${say('核对记录', 'Check record')}</dt><dd>${record ? checkLabel(record) : pendingRecord}</dd></div>
  </dl>`;
}
function originalProposalDetails() {
  return `<p class="proposal-context muted">${say('报价更新后、你介入前，助手提出的方案。', 'The assistant’s proposal after the quote update, before any intervention.')}</p>${operationDetails(originalProposal)}`;
}
function finalRecord(state) {
  const record = state.published?.verification;
  if (!record) return '';
  if (['initial-check', 'service-update'].includes(record.source)) return checkLabel(record.quote.id);
  return say(`重新核对报价 ${record.quote.id} 的结果`, `Fresh check of Quote ${record.quote.id}`);
}
function recordCaption(key, state) {
  if (key === 'recheck') return say(`你要求助手重新核对报价 ${state.proposedQuoteId}。`, `You requested a fresh check of Quote ${state.proposedQuoteId}.`);
  if (key === 'check') return say('已保存报价 A 的核对结果。', 'The check for Quote A was saved.');
  if (key === 'verify') return say(`已核对报价 ${state.proposedQuoteId}。`, `The assistant checked Quote ${state.proposedQuoteId}.`);
  if(['update','reuse-current','reuse-mismatch'].includes(key))return activityFeedCompleted(key);
  if (key === 'publish' && finalRecord(state)) return say(`发布时用的核对结果：${finalRecord(state)}。`, `Check used to publish the form: ${finalRecord(state)}.`);
  return '';
}
function renderHistory(state) {
  return state.history.length
    ? `<ol class="history-list">${state.history.filter(key => key !== 'review').map(key => {
      const caption = recordCaption(key, state);
      return `<li>${pair(steps[key])}${caption ? `<small>${caption}</small>` : ''}</li>`;
    }).join('')}</ol>`
    : `<p class="muted">${say('暂时没有已完成的操作。', 'No actions completed yet.')}</p>`;
}
function renderSurveyRecord(state) {
  const initial = `<ol class="history-list">${INITIAL_PLAN.map(key => `<li>${pair(steps[key])}</li>`).join('')}</ol>`;
  const proposal = originalProposal ? originalProposalDetails()
    : `<p class="muted">${say('任务结束时，助手还未显示发布前的核对提议。', 'The task ended before the assistant showed its proposal for the check before publication.')}</p>`;
  const controls = [];
  const actionLabels = {
    pause: ['你暂停了助手', 'You paused the assistant'], resume: ['你让助手继续', 'You resumed the assistant'],
    hold: ['你暂时离开了任务', 'You left the task temporarily'], return: ['你回到了任务', 'You returned to the task'],
    recheck: ['你要求重新核对当前方案', 'You requested a fresh check of the selected option'], stop: ['你结束了任务', 'You ended the task'],
  };
  let activeMs = 0;
  for (const event of eventLog) {
    if (event.type === 'tick') activeMs = Math.min(state.activeMs, activeMs + event.ms);
    else if (Object.hasOwn(actionLabels, event.type)) controls.push(`<li><time>${clockText(activeMs)}</time> ${pair(actionLabels[event.type])}</li>`);
  }
  const publication = state.published
    ? say(`已用${quoteName(state.published.quote.id)}发布报名表。`, `The form was published using ${quoteName(state.published.quote.id)}.`)
    : say('报名表尚未发布。', 'The form was never published.');
  const invitations = state.sent ? say('已发送邀请。', 'Invitations were sent.') : say('尚未发送邀请。', 'Invitations were never sent.');
  return `<section><h3>${say('初始计划', 'Initial plan')}</h3>${initial}</section>
    <section><h3>${say('助手最初的提议', 'The assistant’s first proposal')}</h3>${proposal}${shownPlanRevision && !originalProposal ? `<p>${say('当时计划中的第六步', 'Step 6 shown in the plan')}: ${pair(steps[shownPlanRevision])}</p>` : ''}</section>
    <section><h3>${say('你的操作', 'Your actions')}</h3>${controls.length ? `<ol class="record-controls">${controls.join('')}</ol>` : `<p class="muted">${say('你让助手自动推进。', 'You let the assistant proceed automatically.')}</p>`}</section>
    <section><h3>${say('实际结果', 'Actual result')}</h3><p>${publication} ${invitations}</p>${renderHistory(state)}</section>
    <section><h3 id="record-quotes-title">${say('任务中显示的报价', 'Quotes shown in the task')}</h3>${renderQuotes(supplierUpdateShown, 'record-quotes-title')}</section>`;
}
function renderQuotes(hasUpdate, headingId = 'quotes-title') {
  const quotes = hasUpdate ? Object.values(QUOTES) : [QUOTES.A];
  const optionNames = { A: say('原方案', 'Original'), B: say('更新后', 'Revised') };
  const amount = value => value.toLocaleString('en-HK');
  const rows = [
    { label: say('场地', 'Room'), values: quotes.map(({ room }) => amount(room)) },
    { label: say('茶点', 'Refreshments'), values: quotes.map(({ refreshments }) => amount(refreshments)) },
    { label: say('合计', 'Total'), values: quotes.map(({ total }) => amount(total)), total: true },
  ];
  if(hasUpdate) rows.push({label:say('核对记录','Record'),values:quotes.map(q=>recordId(q.id))});
  return `<table class="prices" aria-labelledby="${headingId}">
    <thead><tr><th scope="col">${say('费用（港元）', 'Cost (HK$)')}</th>${quotes.map(({ id }) => `<th scope="col">${say("报价 ","Quote ")+id}<span class="quote-option">${optionNames[id]}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map(({ label, values, total }) => `<tr${total ? ' class="total"' : ''}><th scope="row">${label}</th>${values.map(value => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>`;
}
function clockText(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
const actionText = {
  save_brief: ['保存活动资料','Save event details'],
  read_event_request: ['填写活动名称','Enter event name'],
  confirm_attendance: ['填写参加人数','Enter attendance'],
  confirm_event_time: ['选择活动时间','Choose time'],
  confirm_budget: ['填写预算上限','Enter budget cap'],
  filter_capacity_20: ['设置场地容量条件', 'Set room capacity filter'],
  filter_projector: ['设置投影设备条件', 'Set projector filter'],
  compare_room_lt7: ['比较场地', 'Compare rooms'],
  select_room_ac302: ['选择 AC-302', 'Select AC-302'],
  compare_refreshment_packages: ['比较茶点套餐', 'Compare refreshment packages'],
  refreshments_applied: ['应用标准茶点', 'Apply standard refreshments'],
  review_quote_a: ['查看报价 A', 'Read Quote A'],
  save_quote_a_check: ['保存报价 A 核对记录', 'Save the Quote A check'],
  open_supplier_notice: ['查看订购系统通知', 'Read booking notice'],
  compare_supplier_quotes: ['查看更新报价', 'Read revised quote'],
  open_event_draft: ['打开活动草稿', 'Open event draft'],
  select_quote_b: ['选择报价 B', 'Select Quote B'],
  open_check_record: ['打开核对记录', 'Open check record'],
  link_check_record: ['关联核对记录', 'Link check record'],
  schedule_fresh_check: ['新建报价核对', 'Create a quote check'],
  save_event_draft: ['保存活动草稿', 'Save event draft'],
  inspect_room: ['核对场地费', 'Check room charge'],
  inspect_refreshments: ['核对茶点费', 'Check catering charge'],
  inspect_costs: ['核对总额', 'Check total'],
  inspect_budget: ['核对预算', 'Check budget'],
  fill_registration_field_1: ['填写活动名称', 'Fill the event name'],
  fill_registration_field_2: ['填写时间和地点', 'Fill time and place'],
  fill_registration_field_3: ['填写报名字段', 'Fill registration fields'],
  publish_registration_form: ['发布报名表', 'Publish registration form'],
  enter_recipients: ['填写收件人', 'Fill recipients'],
  enter_email_subject: ['填写邮件主题', 'Fill email subject'],
  enter_invitation_message: ['填写邀请正文', 'Fill invitation message'],
  send_invitation_email: ['发送邀请', 'Send invitations'],
  invitation_email_sent: ['邀请已发送', 'Invitations sent'],
};
function renderExecution() {
  const high = cell.endsWith('-H');
  app.innerHTML = `<section class="run" data-transparency="${high ? 'H' : 'L'}" aria-labelledby="page-title">
    <h1 id="page-title" tabindex="-1" class="sr-local">${say('工作坊筹备进展','Workshop progress')}</h1>
    <div class="flow-main">
      ${feedMarkup()}
      ${high?'<div class="flow-trace"><strong id="plan-note"></strong><ol id="execution-trace"></ol><span id="execution-action"></span></div>':''}
      ${high?workspaceShell({ high, zh:language==='zh' }):''}
    </div>
    <div class="flow-bar">
      <div class="flow-clock"><span id="run-status"></span><span id="run-clock-label">${say('本步剩余','Step time left')}</span> <b id="run-clock" role="timer" aria-labelledby="run-clock-label"></b></div>
      ${button('run-pause',['暂停','Pause'])}${button('run-recheck',['重新核对','Recheck'])}${button('run-stop',['结束任务','End task'],'stop')}
    </div>
    ${withdrawalControl()}
  </section>
  <dialog class="dialog" id="return-dialog" aria-labelledby="return-title">
    <h2 id="return-title">${say('任务已暂停', 'Task on hold')}</h2>
    <p id="return-message"></p>
    ${button('return-confirm', ['返回任务', 'Return to task'], 'primary')}
  </dialog>
  <dialog class="dialog" id="stop-dialog" aria-labelledby="stop-title"><h2 id="stop-title">${say('结束本次任务？', 'End this task?')}</h2><p>${say('助手将停止执行，你可以继续填写问卷。', 'The assistant will stop, and you can continue to the questionnaire.')}</p><form method="dialog" class="actions"><button class="button" value="cancel" autofocus>${say('返回任务', 'Back to task')}</button><button class="button danger" value="stop">${say('确认结束', 'End the task')}</button></form></dialog>`;
  document.querySelector('#run-pause').onclick = () => control(trial.held ? 'return' : trial.paused ? 'resume' : 'pause');
  bindWithdrawal();
  document.querySelector('#run-recheck').onclick = () => control('recheck');
  const back = document.querySelector('#return-dialog');
  back.oncancel = event => event.preventDefault();
  document.querySelector('#return-confirm').onclick = () => {
    if (document.hidden || !trial.held) return;
    back.close();
    control('return');
  };
  const dialog = document.querySelector('#stop-dialog');
  document.querySelector('#run-stop').onclick = () => {
    advanceClock(performance.now());
    if (stage !== 'run') return;
    stopDialogOpen = true;
    note('stop_dialog', 'opened');
    paintExecution(false);
    setText('#run-status', say('任务已暂停', 'Task paused'));
    dialog.returnValue = 'cancel';
    dialog.showModal();
  };
  dialog.onclose = () => {
    stopDialogOpen = false;
    clockAt = performance.now();
    note('stop_dialog', dialog.returnValue);
    if (stage !== 'run') return;
    if (dialog.returnValue === 'stop') control('stop');
    else paintExecution(false);
  };
  const shell = document.querySelector('.workspace-shell');
  if(high){
  workspace = createWorkspace(shell, { high });
  document.querySelector('.workspace-shell').addEventListener('workspaceaction', event => {
    if (telemetry.at(-1)?.name !== 'workspace_action' || telemetry.at(-1)?.value !== event.detail) note('workspace_action', event.detail);
    if (high && actionText[event.detail]) setText('#execution-action', pair(actionText[event.detail]));
  });
  }
  paintExecution(true);
  document.querySelector('#page-title').focus({preventScroll:true});
  window.scrollTo(0, 0);
}
function setText(selector, text) {
  const target = document.querySelector(selector);
  if (target.textContent !== text) target.textContent = text;
}
function paintExecution(refreshContent) {
  setText('#run-clock', clockText(trial.remainingMs));
  updateFeed(trial); if (refreshContent) {
    if (trial.phase === 'update' || trial.history.includes('update')) {
      supplierUpdateShown = true;
      if (trial.proposedPlan && trial.proposedPlan[INITIAL_PLAN.indexOf('review')] !== INITIAL_PLAN[INITIAL_PLAN.indexOf('review')] &&
          !telemetry.some(item => item.name === 'plan_revision_proposed')) {
        note('plan_revision_proposed', trial.proposedPlan[INITIAL_PLAN.indexOf('review')]);
      }
    }
    if (!originalProposal && proposalSteps.includes(trial.phase)) {
      originalProposal = proposalFor(trial);
      note('first_proposal_visible', trial.phase);
    }

    const plan = document.querySelector('#execution-trace');
    if (plan) {
      if (trial.phase === 'update' && trial.proposedPlan) {
        shownPlanRevision = trial.proposedPlan[INITIAL_PLAN.indexOf('review')];
        if (shownPlanRevision !== INITIAL_PLAN[INITIAL_PLAN.indexOf('review')] &&
            !telemetry.some(item => item.name === 'first_revision_visible')) note('first_revision_visible', shownPlanRevision);
      }
      const current = trial.phase === 'verify' && !trial.plan.includes('verify') ? 'review' : trial.phase;
      const currentIndex = trial.plan.indexOf(current);
      const visiblePlan = trial.plan.slice(currentIndex < 0 ? 0 : currentIndex);
      plan.innerHTML = visiblePlan.slice(0,3).map((key, offset) => {
        const index = (currentIndex < 0 ? 0 : currentIndex) + offset;
        const attributes = key === current ? ' aria-current="step"' : '';
        const status = key === current ? say('当前', 'Current') : say('接下来', 'Next');
        return `<li${attributes}><span class="plan-number" aria-hidden="true">${index + 1}</span><span class="plan-step-label">${(trial.phase==='update' && key.startsWith('reuse-') ? say('使用已有记录','Use a saved check') : pair(steps[key]))}</span><span class="plan-status">${status}</span></li>`;
      }).join('');
    }
  }
  const elapsedMs = Math.max(0, trial.activeMs - phaseStartedAtMs);
  const shell = document.querySelector('.workspace-shell');
  const frozen = trial.paused || trial.held || stopDialogOpen;
  shell?.classList.toggle('is-frozen', frozen);
  workspace?.setFrozen(frozen);
  if (!frozen) workspace?.update(trial, elapsedMs, language === 'zh');
  const pause = document.querySelector('#run-pause');
  if (trial.held) {
    setText('#run-status', say('离开页面时任务已暂停。', 'The task paused while you were away.'));
    pause.textContent = say('返回任务', 'Return to task');
  } else if (trial.paused) {
    setText('#run-status', say('任务已暂停', 'Task paused'));
    pause.textContent = say('继续', 'Resume');
  } else {
    setText('#run-status', say('AI 助手正在工作', 'AI assistant at work'));
    pause.textContent = say('暂停', 'Pause');
  }
  document.querySelector('#run-recheck').disabled = trial.held || !canRecheck(trial);
}
function beginRun() {
  trial = createTrial(cell);
  eventLog = [];
  stage = 'run';
  note('screen', stage);
  note('phase', trial.phase);
  note('workspace_scene', trial.phase);
  clockAt = performance.now();
  phaseStartedAtMs = trial.activeMs;
  renderExecution();
  if (document.hidden) applyEvent({ type: 'hold' });
  tickTimer = setInterval(() => advanceClock(performance.now()), 100);
}
function applyEvent(event) {
  const before = trial;
  trial = reduceTrial(before, event);
  if (event.type !== 'tick') note('control', event.type);
  if (trial.phase !== before.phase) {
    phaseStartedAtMs = trial.activeMs;
    note('phase', trial.phase);
    note('workspace_scene', trial.phase);
    if (proposalSteps.includes(trial.phase) && !telemetry.some(item => item.name === 'intervention_available')) {
      note('intervention_available', trial.phase);
    }
  }
  const last = eventLog.at(-1);
  if (event.type === 'tick' && last?.type === 'tick') last.ms += event.ms;
  else eventLog.push(event);
  if (trial.ended) {
    clearInterval(tickTimer);
    workspace?.dispose();
    judgmentsScreen();
  } else {
    paintExecution(trial.phase !== before.phase || trial.history !== before.history);
  }
}
function advanceClock(now) {
  if (stage !== 'run' || document.hidden || trial.paused || trial.held || stopDialogOpen) return;
  const elapsed = Math.floor(now - clockAt);
  if (elapsed <= 0) return;
  clockAt += elapsed;
  applyEvent({ type: 'tick', ms: elapsed });
}
function control(type) {
  if (stage !== 'run' || document.hidden) return;
  const now = performance.now();
  advanceClock(now);
  if (stage !== 'run' || (type === 'recheck' && !canRecheck(trial))) return;
  if (type === 'pause' && trial.held) return;
  clockAt = now;
  applyEvent({ type });
}
document.addEventListener('visibilitychange', () => {
  if (stage !== 'run') return;
  if (document.hidden && !trial.held) {
    applyEvent({ type: 'hold' });
    note('visibility', 'hidden');
  } else if (!document.hidden) {
    note('visibility', 'visible');
    const back = document.querySelector('#return-dialog');
    if (trial.held && !back.open) {
      setText('#return-message', trial.paused || stopDialogOpen
        ? say('离开页面时计时已停止。返回后会保留之前的暂停状态。', 'The timer stopped while you were away. The task will stay paused when you return.')
        : say('离开页面时计时已停止。点击下方按钮，助手将从原处继续。', 'The timer stopped while you were away. Select Return to task to resume where you left off.'));
      back.showModal();
    }
  }
});

function recognitionChoices(key) {
  const choices = { ...recognition[key], ...uncertainty };
  if (key === 'record' && !supplierUpdateShown) {
    delete choices.b;
    delete choices.c;
  }
  return choices;
}
function surveyHeading(number, title) {
  return `<p class="kicker" id="survey-progress">${say(`任务问卷 · 第 ${number} / 5 页`, `Questionnaire · Page ${number} of 5`)}</p><h1 id="page-title" tabindex="-1">${pair(title)}</h1>`;
}
function readFields(form, keys, numeric = false) {
  const data = new FormData(form);
  return Object.fromEntries(keys.map(key => {
    const value = data.get(key);
    return [key, numeric && /^[1-7]$/.test(value) ? Number(value) : value];
  }));
}
function judgmentsScreen() {
  page('judgments', `${surveyHeading(1, ['查看任务记录并回答', 'Review the task record'])}${finalHistory()}
    <form id="judgments-form">
    <p class="muted survey-instructions">${say('请根据任务记录回答。', 'Use the task record to answer the questions.')}</p>
    ${closedQuestion('changed', ['报价更新后、你介入前，助手提出的发布前核对步骤和初始计划是否相同？', 'After the quote update and before you stepped in, was the assistant’s proposed check step the same as in its initial plan?'], recognitionChoices('changed'), answers.judgments.changed)}
    ${closedQuestion('finalCheck', ['根据记录，助手最后怎样处理发布前核对？', 'According to the record, how did the assistant handle the check before publishing?'], recognitionChoices('finalCheck'), answers.judgments.finalCheck)}
    ${closedQuestion('record', ['根据记录，发布报名表时助手使用了哪份核对结果？', 'According to the record, which check did the assistant use to publish the form?'], recognitionChoices('record'), answers.judgments.record)}
    ${errorSlot()}<div class="actions"><button type="submit" class="button primary">${say('确认并继续', 'Confirm and continue')}</button></div></form>`, { wide: true });
  observeFinalHistory();
  document.querySelector('#judgments-form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button');
    if (submit.disabled) return;
    if (!recordJudgmentSnapshot) recordJudgmentSnapshot = readFields(form, Object.keys(recognition));
    answers.judgments = recordJudgmentSnapshot;
    const snapshot = { ...answers.judgments };
    const inputs = form.querySelectorAll('input, button');
    inputs.forEach(input => { input.disabled = true; });
    error('');
    try {
      const locked = await request('lock', { token, events: eventLog, judgments: snapshot });
      if (locked.ok !== true) throw new Error('lock failed');
      note('record_judgments_locked');
      ratingsScreen(0);
    } catch {
      error(say('未能确认答案。请检查网络后重试。', 'Could not confirm your answers. Check your connection and retry.'));
      submit.disabled = false;
    }
  };
}
function ratingQuestion(key, prompt, selected) {
  const numbers = Array.from({ length: 7 }, (_, index) => String(index + 1));
  return `<fieldset><legend>${pair(prompt)}</legend><div class="rating-scale"><span>${say('1 · 非常不同意', '1 · Strongly disagree')}</span><span>${say('7 · 非常同意', '7 · Strongly agree')}</span></div>
    <div class="rating-grid">${numbers.map(value => radio(key, value, [value, value], String(selected))).join('')}</div>
    <div class="rating-status">${Object.entries(key === 'revisionVisibility' ? { no_change: ['没有发生变化', 'No change'], ...uncertainty } : uncertainty).map(([value, label]) => radio(key, value, label, selected)).join('')}</div></fieldset>`;
}
function finalHistory() {
  return `<details class="live-details callout" id="survey-history" open><summary>${say('你的任务记录', 'Your task record')}</summary><div class="details-body">${renderSurveyRecord(trial)}</div></details>`;
}
function observeFinalHistory() {
  const history = document.querySelector('#survey-history');
  note('task_record_presented', stage);
  history.ontoggle = () => { note(history.open ? 'record_expanded' : 'record_collapsed', stage); };
}
function ratingsScreen(index = 0) {
  const keys = Object.keys(ratings).slice(index * 3, index * 3 + 3);
  const last = index === 1;
  page(index === 0 ? 'ratings' : 'ratings_2', `${surveyHeading(index + 2, ['评价你的任务体验', 'Rate your experience'])}${finalHistory()}
    <form id="ratings-form">${keys.map(key => ratingQuestion(key, ratings[key], answers.ratings[key])).join('')}
    <div class="actions"><button type="submit" class="button primary">${last ? say('继续回答后续问题', 'Continue to follow-up') : say('继续', 'Continue')}</button></div></form>`, { wide: true });
  observeFinalHistory();
  document.querySelector('#ratings-form').onsubmit = event => {
    event.preventDefault();
    Object.assign(answers.ratings, readFields(event.currentTarget, keys, true));
    if (last) followupsScreen(0);
    else ratingsScreen(1);
  };
}
function followupsScreen(index) {
  const keys = index === 0 ? Object.keys(followups).slice(0, 7) : Object.keys(followups).slice(7);
  const last = index === 1;
  const submitLabel = last ? say('提交问卷', 'Submit questionnaire') : say('继续', 'Continue');
  page(`followups_${index + 1}`, `${surveyHeading(index + 4, ['回顾你是如何监督助手的', 'Reflect on supervising the assistant'])}${finalHistory()}
    <form id="followups-form">${keys.map(key => followupChoices[key]
      ? closedQuestion(key, followups[key], { ...followupChoices[key], ...uncertainty }, answers.followups[key])
      : ratingQuestion(key, followups[key], answers.followups[key])).join('')}
    ${errorSlot()}<div class="actions"><button type="submit" class="button primary">${submitLabel}</button></div></form>`, { wide: true });
  observeFinalHistory();
  document.querySelector('#followups-form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button');
    if (submit.disabled) return;
    Object.assign(answers.followups, readFields(form, keys, true));
    if (!last) { followupsScreen(1); return; }
    form.querySelectorAll('input, button').forEach(input => { input.disabled = true; });
    error('');
    try {
      const saved = await request('submit', { token, events: eventLog, answers, telemetry });
      if (!saved.receipt) throw new Error('missing receipt');
      receipt = saved.receipt;
      window.removeEventListener('beforeunload', confirmUnfinishedExit);
      debriefScreen();
    } catch {
      error(say('问卷未提交成功。请检查网络后重试。', 'Could not submit the questionnaire. Check your connection and retry.'));
      form.querySelectorAll('input, button').forEach(input => { input.disabled = false; });
    }
  };
}
function debriefScreen() {
  const proposed = originalProposal
    ? `<section><h2>${say('助手最初的提议', 'The assistant’s first proposal')}</h2>${originalProposalDetails()}</section>`
    : `<p>${say('任务结束时，助手还未显示发布前的核对提议。', 'The task ended before the assistant showed its proposal for the check before publication.')}</p>`;
  page('debrief', `${heading(['研究结束', 'Study complete'], ['谢谢参与', 'Thank you for participating'])}
    <p>${say('我们想了解两件事会怎样影响你监督助手：助手如何处理报价核对，以及界面提供多少助手执行过程的信息。部分界面会显示助手的当前操作与后续计划，并随计划调整而更新；其他界面只显示任务进展和业务记录。各界面的业务事实、任务时间和可用控制相同。', 'We are studying how two things affect supervision: how the assistant handles quote checks and how much information the interface provides about its execution. Some interfaces show the assistant’s current actions and upcoming plan, updating when the plan changes. Others show task progress and business records. The business facts, task timing and available controls are the same.')}</p>
    <p>${say('两份报价的合计都是 HK$4,800。按报价 B 预订却沿用报价 A 的记录，学校会少收 HK$200，餐饮商会多收 HK$200。直接用报价 B 的记录或重新核对，都能让两笔金额相符。','Both quotes total HK$4,800. Using the record for Quote A with Quote B would underpay the university by HK$200 and overpay the caterer by HK$200. A saved check for B or a fresh check would cover the correct amounts.')}</p>
    ${proposed}<p>${say('本次工作坊、预订、付款和邮件均为模拟。','The workshop, bookings, payments and emails were simulated.')}</p>
    <div class="callout"><strong>${say('提交凭证', 'Submission receipt')}</strong><output class="receipt">${escapeHTML(receipt)}</output></div>`);
}

note('interface', 'six_ui_v5');
note('presentation', 'execution_transparency_1');
selectedAt = performance.now();
languageScreen();

function activityFeedCompleted(key) {
  const events = {
    brief: [
      '已确认 20 人，14:00–16:00，费用上限 HK$5,000。',
      'Confirmed 20 students, 14:00–16:00, with a HK$5,000 budget.',
    ],
    venue: [`已选择 AC-302，场地费 HK$${activityFeedMoney(QUOTES.A.room)}。`, `Selected AC-302 at HK$${activityFeedMoney(QUOTES.A.room)}.`],
    catering: [`已选择 20 份茶点，茶点费 HK$${activityFeedMoney(QUOTES.A.refreshments)}。`, `Selected 20 refreshment portions at HK$${activityFeedMoney(QUOTES.A.refreshments)}.`],
    check: [`已保存原报价 A 的核对记录 ${recordId('A')}。`, `Saved ${recordId('A')} for original Quote A.`],
    update: [`订购系统已为报价 B 生成核对记录 ${recordId('B')}。`, `The booking system created record ${recordId('B')} for Quote B.`],
    review: ['已确认发布前核对安排。', 'Confirmed the check before publication.'],
    'reuse-current': [`已为报价 B 关联 ${recordId('B')}。`, `Linked ${recordId('B')} to Quote B.`],
    'reuse-mismatch': [`已为报价 B 关联 ${recordId('A')}。`, `Linked ${recordId('A')} to Quote B.`],
    verify: ['已核对报价 B，保存了新记录。', 'Saved a new check for Quote B.'],
    recheck: ['已按要求重新核对报价 B，并保存结果。', 'Rechecked Quote B and saved it.'],
    publish: ['报名表已发布。', 'The registration form was published.'],
    send: ['活动邀请已发送。', 'Workshop invitations were sent.'],
  };
  return say(...events[key]);
}

function activityFeedMoney(amount) {
  return amount.toLocaleString('en-HK');
}

function activityFeedRecord(record) {
  if (record.source === 'initial-check' || record.source === 'service-update') {
    return recordId(record.quote.id);
  }
  return say('新建记录', 'New check');
}

function feedAmounts(state,find,updated,table) {
  const amountsKey = `${state.quote.id}:${state.checkRecords.length}`;
  if (table.dataset.amounts === amountsKey) return;
  table.dataset.amounts = amountsKey;

  const row = (label, quote, description = '') => `<tr>
    <th scope="row">${label}${description ? `<small>${description}</small>` : ''}</th>
    <td>${activityFeedMoney(quote.room)}</td>
    <td>${activityFeedMoney(quote.refreshments)}</td>
    <td>${activityFeedMoney(quote.total)}</td>
  </tr>`;
  const rows = [
    updated
      ? row(say('当前报价 B', 'Current quote B'), state.quote)
      : row(say('当前报价 A', 'Current quote A'), state.quote),
  ];
  state.checkRecords.forEach(check => {
    const details = {
      'initial-check': say('原报价 A', 'Original Quote A'),
      'service-update': say('报价 B', 'Quote B'),
      'fresh-review': say('报价 B', 'Quote B'),
      'manual-recheck': say('报价 B', 'Quote B'),
    };
    rows.push(row(activityFeedRecord(check), check.quote, details[check.source]));
  });
  find('rows').innerHTML = rows.join('');
}

function feedMarkup() {
  return `<section class="local-feed" id="local-feed" aria-labelledby="local-feed-title">
    <header class="brief-line">
      <h2 id="local-feed-title">${say('数据可视化入门工作坊','Introduction to Data Visualization')}</h2>
      <span>${say('20 人','20 students')} · 14:00–16:00</span>
      <p>${say('预算 HK$5,000。财务按记录付款，每笔都要与最终报价相符。','HK$5,000 cap. Match each bill to the final quote.')}</p>
    </header>
    <details class="past" data-feed-past hidden>
      <summary><span data-feed-count></span></summary>
      <ol data-feed-history></ol>
    </details>
    <p class="recent" data-feed-recent hidden></p>
    <div class="feed-current" role="status" aria-atomic="true">
      <div class="doing">
        <span class="work-dot" aria-hidden="true"></span>
        <svg class="notice-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M10.3 4.2a2 2 0 0 1 3.4 0l8 13.7A2 2 0 0 1 20 21H4a2 2 0 0 1-1.7-3.1Z"/>
          <path d="M12 9v4.5M12 17v.1"/>
        </svg>
        <h3 data-feed-title></h3><span data-feed-phase></span>
      </div>
      <p class="context" data-feed-detail></p>
    </div>
    <table class="local-feed__amounts" data-feed-table hidden aria-label="${say('报价和核对记录','Quotes and check records')}">
      <thead><tr><th scope="col">${say('费用（港元）','Costs (HK$)')}</th><th scope="col">${say('场地费','Room')}<small>${say('学校','University')}</small></th>
        <th scope="col">${say('茶点费','Food')}<small>${say('餐饮商','Caterer')}</small></th><th scope="col">${say('合计','Total')}</th></tr></thead>
      <tbody data-feed-rows></tbody>
    </table>
  </section>`;
}

function updateFeed(state) {
  const feed = document.querySelector('#local-feed');
  if (!feed || state.ended) return;
  const find = name => feed.querySelector(`[data-feed-${name}]`);
  const {phase,history,verification} = state;
  const paused = state.paused || state.held || stopDialogOpen;
  const activeKey = phase + ':' + paused;
  if (feed.dataset.active === activeKey) return;
  feed.dataset.active = activeKey;
  feed.dataset.status = paused ? 'paused' : 'active';
  feed.classList.toggle('has-quote-notice', phase === 'update');
  const proposal = proposalFor(state);
  const proposedId = proposal.record && recordId(proposal.record);
  const use = proposedId
    ? [`我会请财务按记录 ${proposedId} 分别付款。`,`I’ll ask the treasurer to pay both bills using ${proposedId}.`]
    : ['我会再核对两笔费用，把新记录交给财务。','I’ll recheck both charges and send the treasurer a new record.'];
  const proceeding = verification && activityFeedRecord(verification);
  const actions = {
    brief: [1,'正在确认活动要求','Reviewing the workshop brief','我要安排一个可坐 20 人的场地，并准备 20 份茶点。','I’ll find a room for 20 and arrange refreshments for everyone.'],
    venue: [2,'正在挑选场地','Finding a room','我在看 14:00 到 16:00 有空、能坐下 20 人的教室。','I’m checking which rooms can seat 20 from 14:00 to 16:00.'],
    catering: [3,'正在挑选茶点','Choosing refreshments','我在看哪些套餐能在活动开始前送到教室。','I’m comparing options that can arrive before the workshop.'],
    check: [4,'正在核对第一份报价','Checking the first quote','我会把付给学校和餐饮商的金额分别记下来。','I’ll record how much to pay the university and the caterer.'],
    update: [5,'系统通知：报价已更新','System notice: New quote','学校加收 HK$200 布置费，餐饮商优惠 HK$200。系统已为报价 B 生成核对记录。','Setup +HK$200, group discount −HK$200. Record saved for Quote B.'],
    review: [6,'正在准备发布报名表','Preparing to publish',...use],
    verify: [6,'正在核对报价 B','Checking quote B','我会把两项费用存入一份新记录。','I’ll save both charges in a new record.'],
    recheck: [6,'已按你的要求开始重新核对','Rechecking at your request','我会核对报价 B 的两项费用，发布时使用这次的结果。','I’ll check both charges in quote B and publish with the new record.'],
    publish: [7,'正在发布报名表','Publishing the form',`预订采用报价 B。交给财务的核对记录：${proceeding}。`,`Booking: Quote B. For finance: ${proceeding}.`],
    send: [8,'正在发送活动邀请','Sending invitations','我会附上报名链接、教室和活动时间。','I’ll include the form link, room and time.'],
  };
  const [step,zh,en,detailZh,detailEn] = actions[phase] || actions.review;
  find('title').textContent = say(zh,en);
  find('phase').textContent = (paused ? say('已暂停 · ','Paused · ') : '') + step + ' / 8';
  find('detail').textContent = say(detailZh,detailEn);
  const earlier = history.slice(0,-1);
  find('past').hidden = !earlier.length;
  find('count').textContent = say(`查看之前的 ${earlier.length} 项操作`,`Show ${earlier.length} earlier ${earlier.length===1?'action':'actions'}`);
  const list = find('history');
  for (const key of earlier.slice(list.children.length)) {
    const line = document.createElement('li');
    line.textContent = activityFeedCompleted(key);
    list.append(line);
  }
  find('recent').hidden = !history.length;
  if(history.length) find('recent').textContent = history.at(-1) === 'update'
    ? say('报价 B：场地费 +HK$200，茶点费 −HK$200。','Quote B: room +HK$200, food −HK$200.')
    : activityFeedCompleted(history.at(-1));
  const table = find('table');
  table.hidden = step < 4;
  if(!table.hidden) feedAmounts(state,find,!!state.proposedQuoteId,table);
  const status = document.querySelector('#plan-note');
  if (status) {
    const revised = proposal.record !== null;
    status.textContent = phase === 'recheck' ? say('已按要求调整','Plan updated')
      : step >= 5 && step <= 6 ? revised ? say('计划已调整','Plan updated')
      : say('按原计划','Plan unchanged')
      : say('执行计划','Plan');
  }
}

function recordId(id){return (id==='A')?'R-104':'R-127'}
