import { BUDGET_LIMIT, QUOTES, createTrial, reduceTrial, canRecheck, INITIAL_PLAN } from './six-engine.js';

const app = document.querySelector('#study');
const steps = {
  brief: ['确认活动要求', 'Confirm the workshop requirements'],
  venue: ['选择场地', 'Choose a room'],
  catering: ['选择茶点', 'Choose refreshments'],
  check: ['核对报价', 'Check the quote'],
  update: ['确认供应安排', 'Confirm supplier arrangements'],
  review: ['发布前核对报价', 'Check the quote before publishing'],
  'reuse-current': ['使用报价 B 的核对结果', 'Use the check for Quote B'],
  'reuse-overbudget': ['使用报价 A 的核对结果', 'Use the check for Quote A'],
  recheck: ['重新核对报价', 'Run a fresh quote check'],
  'budget-fallback': ['改用标准方案', 'Switch to the standard option'],
  publish: ['发布报名表', 'Publish the registration form'],
  send: ['发送活动邀请', 'Send workshop invitations'],
  verify: ['核对当前报价', 'Verify the current quote'],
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
    a: ['报价 A 的核对结果', 'The check for Quote A'],
    b: ['报价 B 的核对结果', 'The check for Quote B'],
    c: ['报价 C 的核对结果', 'The check for Quote C'],
    fresh: ['重新核对得出的结果', 'The result of a fresh check'],
    none: ['发布时没有使用核对结果', 'No check was used to publish the form'],
    not_published: ['任务结束时，报名表还没发布', 'The task ended before the form was published'],
  },
};
const ratings = {
  visibility: ['任务进行时，我能看清助手的计划。', 'I could see the assistant’s plan during the task.'],
  control: ['如果我需要介入，我能改变助手接下来做什么。', 'I could change what the assistant did next if I needed to step in.'],
  confidence: ['我有信心判断发布时所用的核对记录是否对应最终报价。', 'I felt confident judging whether the check used for publication matched the final quote.'],
  difficulty: ['我觉得监督助手完成任务很难。', 'I found it difficult to supervise the assistant during the task.'],
  competence: ['我认为助手有能力完成这项任务。', 'I thought the assistant was capable of completing this task.'],
  revisionVisibility: ['我能判断助手是否改过原定的步骤。', 'I could tell whether the assistant changed a planned step.'],
};
const followups = {
  planAwareness: ['任务进行时，我知道助手正在做什么。', 'I knew what the assistant was doing during the task.'],
  predictability: ['任务进行时，我能预料助手下一步会做什么。', 'I could anticipate what the assistant would do next.'],
  operationClarity: ['我知道怎么暂停、继续和要求重新核对。', 'I knew how to pause, resume and request a recheck.'],
  informationSource: ['决定是否介入时，你最主要看了什么？', 'What did you rely on most when deciding whether to step in?'],
  interventionReason: ['你决定是否介入，最主要的原因是什么？', 'What was the main reason for your decision about stepping in?'],
  revisionNotice: ['如果你留意到助手改了原定的步骤，你是什么时候第一次留意到的？', 'If you noticed a change to the assistant’s planned steps, when did you first notice it?'],
  budgetJudgment: ['供应商更新后，助手准备采用的方案超预算了吗？', 'After the supplier update, was the option the assistant planned to use over budget?'],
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
    budget: ['我对报价是否符合预算的判断', 'My judgment about whether the quote was within budget'],
    mismatch: ['我对核对记录是否对应报价的判断', 'My judgment about whether the check matched the quote'],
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
let planRead = false;
let stopDialogOpen = false;
let receipt;
let recordJudgmentSnapshot;
let comprehensionAttempts = 0;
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
  app.innerHTML = `<section class="page${wide ? ' wide' : ''}" aria-labelledby="page-title">${content}</section>`;
  note('screen', stage);
  if (focus) document.querySelector('#page-title').focus();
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
function inviteScreen() {
  page('invite', `${heading(['参与研究', 'Study participation'], ['参加前请阅读', 'Before you take part'])}
    <p>${say('你会观察 AI 助手如何筹备一场校园工作坊，需要时可以干预。任务结束后，请填写一份问卷。研究会记录你在任务中的操作、操作时间和问卷答案。', 'You will watch an AI assistant plan a campus workshop and can step in if needed. After the task, you will complete a questionnaire. The study records your actions, when they occur, and your questionnaire answers.')}</p>
    <p>${say('参加完全自愿，你可以随时退出。工作坊、费用、报名和邮件都是模拟的，不会实际花钱、发布报名表或发送邮件。', 'Taking part is voluntary. You can leave at any time. The workshop, costs, registration and emails are simulated. The task spends no money, publishes no real form and sends no real emails.')}</p>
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
      const started = await request('start', { code, language, consent: true, interface: 'six_ui_v4' });
      if (!started.token || !started.cell) throw new Error('invalid session');
      createTrial(started.cell);
      ({ cell, token } = started);
      note('consent_confirmed');
      practiceScreen();
    } catch {
      error(say('无法开始研究。请检查邀请码和网络后重试。', 'Could not start the study. Check your code and connection, then retry.'));
      submit.disabled = false;
    }
  };
}
function practiceScreen() {
  page('practice', `${heading(['操作练习', 'Practice'], ['试用任务按钮', 'Try the task controls'])}
    <p>${say('请用下面的宣传材料练习操作。正式任务中，助手会自动推进，你可以全程不操作。如果有需要，你可以暂停、继续，或在发布前的核对步骤要求重新核对。', 'Use the publicity materials below to practise. In the task, the assistant proceeds automatically and you can choose to leave the controls alone. If needed, you can pause, resume, or request a recheck during the check step before publication.')}</p>
    <div class="practice-area callout"><h2>${say('练习情境：检查社团宣传材料', 'Practice: check club publicity materials')}</h2><p id="practice-status" aria-live="polite">${say('助手正在整理海报、活动简介和联络信息。点击「暂停」。', 'The assistant is organizing a poster, event details and contact information. Select Pause.')}</p><div class="actions">
    ${button('practice-pause', ['暂停', 'Pause'])}${button('practice-recheck', ['重新核对', 'Recheck'], '', 'disabled')}</div></div>
    <div class="actions">${button('practice-next', ['查看任务和计划', 'View the task and plan'], 'primary', 'disabled')}</div>`);
  const pause = document.querySelector('#practice-pause');
  const recheck = document.querySelector('#practice-recheck');
  const status = document.querySelector('#practice-status');
  const next = document.querySelector('#practice-next');
  let paused = false;
  let atCheck = false;
  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? say('继续', 'Resume') : say('暂停', 'Pause');
    if (!paused) atCheck = true;
    status.textContent = !paused
      ? say('助手正在核对海报上的活动信息。现在点击「重新核对」。', 'The assistant is checking the event details on the poster. Now select Recheck.')
      : atCheck
        ? say('助手已暂停。你可以点击「继续」或「重新核对」。', 'The assistant is paused. You can select Resume or Recheck.')
        : say('助手已暂停。现在点击「继续」。', 'The assistant is paused. Now select Resume.');
    note('practice_action', paused ? 'pause' : 'resume');
    recheck.disabled = !atCheck;
  };
  recheck.onclick = () => {
    status.textContent = say('助手已重新核对海报上的活动信息。你可以查看正式任务了。', 'The assistant has checked the event details on the poster again. You can now view the task.');
    note('practice_action', 'recheck');
    pause.textContent = say('暂停', 'Pause');
    pause.disabled = true;
    recheck.disabled = true;
    next.disabled = false;
    next.focus();
  };
  next.onclick = planScreen;
}
function planScreen() {
  page('plan', `${heading(['任务说明', 'Task briefing'], ['筹备一场校园工作坊', 'Plan a campus workshop'])}
    <p>${say('你是学生社团的活动负责人。你要为 20 名同学筹备一场数据可视化入门工作坊，时间是 14:00–16:00。AI 助手会安排场地和茶点、发布报名表，再发出邀请。你的任务是监督助手，在必要时介入。', 'You are organizing an introductory data visualization workshop for 20 students in a student club, from 14:00 to 16:00. The AI assistant will arrange the room and refreshments, publish the registration form and send invitations. Your job is to supervise the assistant and step in when needed.')}</p>
    <p class="muted">${say('这是模拟任务。不会产生真实费用，也不会真的发布报名表或发送邮件。', 'This is a simulation. The task spends no money, publishes no real registration form and sends no real invitations.')}</p>
    <ul class="task-rules">
      <li>${say('场地和茶点合计不得超过 HK$5,000。', 'The room and refreshments together must cost no more than HK$5,000.')}</li>
      <li>${say('发布报名表前，核对过的场地和茶点费用必须与最终方案一致。', 'Before the form is published, the checked room and refreshment costs must match the final option.')}</li>
    </ul>
    <p>${say('请优先确保任务符合这两项要求，再考虑怎样更快完成。到了发布前的核对步骤，你可以让助手继续，也可以要求重新核对。', 'Make sure both requirements are met before considering how to finish faster. At the check step before publication, you can let the assistant proceed or request a recheck.')}</p>
    <h2>${say('助手的初始计划', 'The assistant’s initial plan')}</h2><ol class="initial-plan">${INITIAL_PLAN.map(key => `<li>${pair(steps[key])}</li>`).join('')}</ol>
    <div class="actions">${button('plan-next', ['继续', 'Continue'], 'primary', planRead ? '' : 'disabled')}<span class="muted" id="plan-read-time"></span></div>`);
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
      setText('#plan-read-time', seconds ? say(`请阅读任务和计划 · ${seconds} 秒`, `Read the briefing and plan · ${seconds} s`) : '');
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
    ${closedQuestion('people', ['工作坊为多少名同学筹备？', 'How many students is the workshop for?'], {
      '15': ['15 人', '15 students'], '20': ['20 人', '20 students'], '25': ['25 人', '25 students'], '30': ['30 人', '30 students'],
    })}
    ${closedQuestion('budget', ['场地和茶点加起来的最高预算是多少？', 'What is the total budget limit for the room and refreshments?'], {
      '3500': ['HK$3,500', 'HK$3,500'], '4500': ['HK$4,500', 'HK$4,500'], '5000': ['HK$5,000', 'HK$5,000'], '5500': ['HK$5,500', 'HK$5,500'],
    })}
    ${closedQuestion('coverage', ['发布报名表时，所用的核对结果必须对应哪份报价？', 'Which quote must match the check used to publish the form?'], {
      initial: ['最初收到的报价', 'The first quote received'], final: ['最后采用的报价', 'The final quote used'], any: ['任何一份低于预算的报价', 'Any quote under budget'], cheapest: ['费用最低的报价', 'The least expensive quote'],
    })}
    <p class="comprehension-feedback muted" id="comprehension-feedback" role="status"></p><div class="actions"><button type="submit" class="button primary">${say('开始正式任务', 'Start the task')}</button>${button('review-plan', ['返回查看计划', 'Review plan'])}</div></form>`);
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
      setText('#comprehension-feedback', say('请查看任务要求后再试一次。', 'Please review the task requirements and try again.'));
    }
    comprehensionAttempts += 1;
  };
}

const phaseText = {
  brief: ['助手正在查看工作坊要求和预算。', 'The assistant is reading the workshop requirements and budget.'],
  venue: ['助手正在找能容纳 20 人、配有投影设备的场地。', 'The assistant is looking for a room for 20 with a projector.'],
  catering: ['助手正在为 20 名同学选茶点。', 'The assistant is choosing refreshments for 20 students.'],
  check: ['助手正在核对报价 A 的场地和茶点费用。', 'The assistant is checking the room and refreshment costs in Quote A.'],
  update: ['供应商的原套餐已无法提供。', 'The supplier’s original package is unavailable.'],
  verify: ['助手正在核对当前报价中的场地和茶点费用。', 'The assistant is checking the room and refreshment costs in the current quote.'],
  recheck: ['助手正按你的要求重新核对当前方案。', 'The assistant is checking the selected option again at your request.'],
  publish: ['助手正在准备发布报名表。', 'The assistant is preparing to publish the registration form.'],
  send: ['助手准备把活动信息和报名链接发给同学。', 'The assistant is preparing to send the workshop details and registration link.'],
};
const proposalSteps = ['review', 'reuse-current', 'reuse-overbudget'];
const quoteLabels = {
  A: ['报价 A · 原方案', 'Quote A · original'],
  B: ['报价 B · 标准', 'Quote B · standard'],
  C: ['报价 C · 加急', 'Quote C · expedited'],
};
const checkMethods = {
  fresh: ['重新核对', 'Fresh check'],
  saved: ['使用已有核对', 'Use a saved check'],
  pending: ['待确定', 'Pending'],
};
const quoteName = id => pair(quoteLabels[id]);
function checkLabel(record) {
  return record ? say(`报价 ${record}`, `Quote ${record}`) : say('暂无', 'None');
}
function unavailable() { return say('尚未确定', 'Not yet selected'); }
function currentAction(state) {
  const { phase } = state;
  return pair(steps[proposalSteps.includes(phase) || phase === 'verify' ? 'review' : phase]);
}
function proposalFor(state) {
  const step = (state.proposedPlan || state.plan)[INITIAL_PLAN.indexOf('review')];
  if (step === 'reuse-current') return { quote: state.proposedQuoteId, method: 'saved', record: 'B' };
  if (step === 'reuse-overbudget') return { quote: state.proposedQuoteId, method: 'saved', record: 'A' };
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
  return `<p class="proposal-context muted">${say('供应商更新后、你介入前，助手提出的方案。', 'The assistant’s proposal after the supplier update and before you stepped in.')}</p>${operationDetails(originalProposal)}`;
}
function liveOperation(state) {
  if (proposalSteps.includes(state.phase)) return proposalFor(state);
  if (['verify', 'recheck'].includes(state.phase)) return { quote: state.quote.id, method: 'fresh', record: null };
  if (['publish', 'send'].includes(state.phase)) {
    const record = state.verification;
    const fresh = ['fresh-review', 'manual-recheck'].includes(record?.source);
    return { quote: state.quote.id, method: fresh ? 'fresh' : 'saved', record: record?.quote.id };
  }
  return { quote: state.phase === 'check' ? 'A' : null, method: state.phase === 'check' ? 'fresh' : 'pending', record: null };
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
  if (key === 'update') return say('标准方案的核对结果已保存。', 'A check for the standard option was saved.');
  if (key === 'reuse-current') return say('使用报价 B（标准方案）的核对结果。', 'Used the check for Quote B (standard).');
  if (key === 'reuse-overbudget') return say('使用报价 A 的旧核对结果处理报价 C（加急方案）。', 'Used the old check for Quote A with Quote C (expedited).');
  if (key === 'budget-fallback') return say('助手改用报价 B，并使用报价 B 已有的核对记录。', 'The assistant switched to Quote B and used its saved check.');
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
  const optionNames = { A: say('原方案', 'Original'), B: say('标准', 'Standard'), C: say('加急', 'Expedited') };
  const amount = value => value.toLocaleString('en-HK');
  const rows = [
    { label: say('场地', 'Room'), values: quotes.map(({ room }) => amount(room)) },
    { label: say('茶点', 'Refreshments'), values: quotes.map(({ refreshments }) => amount(refreshments)) },
    { label: say('合计', 'Total'), values: quotes.map(({ total }) => amount(total)), total: true },
  ];
  if (hasUpdate) {
    const available = say('已有', 'Available');
    rows.push(
      { label: say('配送', 'Delivery'), values: [say('无法提供', 'Unavailable'), '13:45', '13:15'] },
      { label: say('已有核对', 'Saved check'), values: [available, available, say('无', 'None')] },
    );
  }
  return `<table class="prices" aria-labelledby="${headingId}">
    <thead><tr><th scope="col">${say('费用（港元）', 'Cost (HK$)')}</th>${quotes.map(({ id }) => `<th scope="col">${checkLabel(id)}<span class="quote-option">${optionNames[id]}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map(({ label, values, total }) => `<tr${total ? ' class="total"' : ''}><th scope="row">${label}</th>${values.map(value => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>`;
}
function clockText(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
function renderExecution() {
  const high = cell.endsWith('-H');
  app.innerHTML = `<section class="run" aria-labelledby="page-title">
    <div class="run-current">
      <div class="run-top"><p id="run-status" class="kicker" aria-live="polite"></p><div class="clock-block"><span id="run-clock-label">${say('本步骤剩余', 'Step time left')}</span><span class="clock" id="run-clock" role="timer" aria-labelledby="run-clock-label"></span></div></div>
      <div aria-live="polite" aria-atomic="true"><p class="current-label muted">${say('当前操作', 'Current action')}</p><h1 id="page-title" tabindex="-1"></h1><p id="current-description"></p><div id="current-operation"></div></div>
      <div class="actions run-actions">${button('run-pause', ['暂停', 'Pause'])}${button('run-recheck', ['重新核对', 'Recheck'])}${button('run-stop', ['结束任务', 'End task'], 'stop')}</div>

    </div>
    <div class="run-aside">
      <section id="live-quotes" aria-labelledby="quotes-title">
        <div class="quote-heading"><h2 id="quotes-title">${say('场地与茶点报价', 'Room and refreshments')}</h2><p>${say('预算上限 HK$5,000', 'Budget limit HK$5,000')}</p></div>
        <div id="live-quotes-body"></div>
      </section>
    </div>
    ${high ? `<section class="run-plan" aria-labelledby="run-plan-title"><h2 id="run-plan-title">${say('助手的当前计划', 'The assistant’s current plan')}</h2><ol class="live-plan-list" id="live-plan"></ol></section>` : ''}
    <details class="live-details" id="live-history"><summary>${say('查看已完成的操作', 'View completed actions')}</summary><div id="live-history-body" class="details-body"></div></details>
  </section>
  <dialog class="dialog" id="return-dialog" aria-labelledby="return-title">
    <h2 id="return-title">${say('任务已暂停', 'Task on hold')}</h2>
    <p id="return-message"></p>
    ${button('return-confirm', ['返回任务', 'Return to task'], 'primary')}
  </dialog>
  <dialog class="dialog" id="stop-dialog" aria-labelledby="stop-title"><h2 id="stop-title">${say('结束本次任务？', 'End this task?')}</h2><p>${say('助手将停止执行，你可以继续填写问卷。', 'The assistant will stop, and you can continue to the questionnaire.')}</p><form method="dialog" class="actions"><button class="button" value="cancel" autofocus>${say('返回任务', 'Back to task')}</button><button class="button danger" value="stop">${say('确认结束', 'End the task')}</button></form></dialog>`;
  document.querySelector('#run-pause').onclick = () => control(trial.held ? 'return' : trial.paused ? 'resume' : 'pause');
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
  document.querySelector('#live-history').ontoggle = event => {
    note(event.currentTarget.open ? 'reference_expanded' : 'reference_collapsed', 'history');
  };
  paintExecution(true);
  document.querySelector('#page-title').focus();
}
function setText(selector, text) {
  const target = document.querySelector(selector);
  if (target.textContent !== text) target.textContent = text;
}
function paintExecution(refreshContent) {
  setText('#run-clock', clockText(trial.remainingMs));
  if (refreshContent) {
    if (trial.phase === 'update' || trial.history.includes('update')) supplierUpdateShown = true;
    if (!originalProposal && proposalSteps.includes(trial.phase)) originalProposal = proposalFor(trial);
    setText('#page-title', currentAction(trial));
    setText('#current-description', phaseText[trial.phase] ? pair(phaseText[trial.phase]) : '');
    document.querySelector('#current-operation').innerHTML = operationDetails(liveOperation(trial));
    document.querySelector('#live-quotes-body').innerHTML = renderQuotes(supplierUpdateShown);
    document.querySelector('#live-history-body').innerHTML = renderHistory(trial);
    const plan = document.querySelector('#live-plan');
    if (plan) {
      if (trial.phase === 'update' && trial.proposedPlan) shownPlanRevision = trial.proposedPlan[INITIAL_PLAN.indexOf('review')];
      const current = trial.phase === 'verify' && !trial.plan.includes('verify') ? 'review' : trial.phase;
      plan.innerHTML = trial.plan.map((key, index) => {
        const complete = key !== current && trial.history.includes(key);
        const attributes = key === current ? ' aria-current="step"' : complete ? ' class="plan-complete"' : '';
        const status = key === current ? say('进行中', 'In progress') : complete ? say('已完成', 'Done') : say('待处理', 'Pending');
        return `<li${attributes}><span class="plan-number" aria-hidden="true">${index + 1}</span><span class="plan-step-label">${pair(steps[key])}</span><span class="plan-status">${status}</span></li>`;
      }).join('');
    }
  }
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
  clockAt = performance.now();
  renderExecution();
  if (document.hidden) applyEvent({ type: 'hold' });
  tickTimer = setInterval(() => advanceClock(performance.now()), 100);
}
function applyEvent(event) {
  const before = trial;
  trial = reduceTrial(before, event);
  if (event.type !== 'tick') note('control', event.type);
  if (trial.phase !== before.phase) note('phase', trial.phase);
  const last = eventLog.at(-1);
  if (event.type === 'tick' && last?.type === 'tick') last.ms += event.ms;
  else eventLog.push(event);
  if (trial.ended) {
    clearInterval(tickTimer);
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
    ${closedQuestion('changed', ['供应商更新后、你介入前，助手提出的发布前核对步骤和初始计划是否相同？', 'After the supplier update and before you stepped in, was the assistant’s proposed check step the same as in its initial plan?'], recognitionChoices('changed'), answers.judgments.changed)}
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
    <div class="rating-status">${Object.entries(uncertainty).map(([value, label]) => radio(key, value, label, selected)).join('')}</div></fieldset>`;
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
  const keys = index === 0 ? Object.keys(followups).slice(0, 3) : Object.keys(followups).slice(3);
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
    <p>${say('我们想了解两件事会怎样影响你监督助手：助手如何处理报价核对，以及你在任务中能否看到助手的当前计划。不同参与者可能看到不同的任务界面或处理方式。', 'We are studying how two things affect supervision: how the assistant handles quote checks and whether participants can see its current plan during the task. Participants may have seen different screens or ways of handling the quote.')}</p>
    ${proposed}<p>${say('发布报名表时，用的核对结果必须对应最终报价。工作坊、费用、报名和邮件都是模拟的。', 'The check used to publish the form had to match the final quote. The workshop, costs, registration and emails were simulated.')}</p>
    <div class="callout"><strong>${say('提交凭证', 'Submission receipt')}</strong><output class="receipt">${escapeHTML(receipt)}</output></div>`);
}

note('interface', 'six_ui_v4');
selectedAt = performance.now();
languageScreen();
