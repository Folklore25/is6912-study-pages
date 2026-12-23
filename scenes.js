import { DURATIONS, QUOTES } from './six-engine.js';

const pair = (zh, en, useZh = true) => useZh ? zh : en;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const money = value => `HK$${Number(value).toLocaleString('en-HK')}`;

function frame(title, subtitle, content, step, zh, footer = '') {
  return `<section class="campus-scene" aria-label="${escapeHtml(pair('校园活动管理', 'Campus event management', zh))}">
    <header class="campus-scene__head"><span>${escapeHtml(title)}</span></header>
    <div class="campus-scene__body">${content}</div>
  </section>`;
}

function row(labelZh, labelEn, value, zh, attrs = '') {
  return `<div ${attrs}><dt>${pair(labelZh, labelEn, zh)}</dt><dd>${value}</dd></div>`;
}

function option(text, target, selected = false) {
  return `<div class="campus-scene__option${selected ? ' is-selected' : ''}" data-ai="${target}"><span class="campus-scene__radio" aria-hidden="true">${selected ? '✓' : ''}</span>${text}<span class="campus-scene__tick" aria-hidden="true">›</span></div>`;
}

function recordFor(state, id) {
  const record = state?.checkRecords?.find(item => item?.quote?.id === id);
  return record || null;
}

const rid = id => recordId(id);

function recordLabel(record, zh) {
  if (!record) return pair('待核对', 'Pending check', zh);
  return ['initial-check', 'service-update'].includes(record.source)
    ? rid(record.quote.id)
    : pair('本次核对', 'Fresh check', zh);
}

function nativeRecordRows(openedId, state, zh) {
  return state.checkRecords.filter(record =>
    ['initial-check', 'service-update'].includes(record.source)
  ).map(record => {
    const id = record.quote.id;
    const source = record.source === 'service-update'
      ? pair('报价 B', 'Quote B', zh)
      : pair('原报价 A', 'Original Quote A', zh);
    return `<div class="campus-scene__native-row match-record${openedId === id ? ' is-selected' : ''}" data-ai="record-${id}">
      <b>${rid(id)}</b><small>${source}</small>
    </div>`;
  }).join('');
}

function phaseElapsed(state, elapsedMs) {
  if (Number.isFinite(elapsedMs)) return Math.max(0, elapsedMs);
  return Math.max(0, (DURATIONS[state?.phase] || 0) - (state?.remainingMs || 0));
}

function progress() {
  return '';
}

function sceneBrief(elapsedMs, zh) {
  const fields = [
    ['event','活动名称','Event',pair('数据可视化入门工作坊','Introduction to data visualization workshop',zh)],
    ['count','参与人数','Attendance',pair('20 人','20 students',zh)],
    ['time','活动时间','Time','14:00–16:00'],
    ['budget','预算上限','Budget cap',money(5000)],
  ];
  const starts = [0,1300,2600,4100];
  const index = starts.findLastIndex(start => elapsedMs >= start);
  const saving = elapsedMs >= 5200;
  const saved = elapsedMs >= 5800;
  const choosing = elapsedMs >= 3300 && elapsedMs < starts[3];
  const details = fields.map(([key,cn,en,value],i)=>{
    const ready = i < index || saving;
    const valueCell = row(cn,en,ready ? value : '',zh,`data-ai="brief-${key}"`);
    if (!choosing || i!==2) return valueCell;
    return valueCell.replace('</div>',`<div class="time-menu">
      <span>10:00–12:00</span><span data-ai="slot-afternoon">14:00–16:00</span><span>16:00–18:00</span>
    </div></div>`);
  }).join('');
  const target = saving ? 'brief-save' : choosing ? 'slot-afternoon' : 'brief-'+fields[index][0];
  const title = pair('活动申请','Event request',zh);
  const body = `<div class="campus-scene__card" data-ai="task-card"><div class="campus-scene__card-head">
    <span>EV-2026-0418</span><span>${pair('活动资料','Event details',zh)}</span></div><dl>${details}</dl></div>
    <div class="campus-scene__note">${pair('场地需容纳 20 人并配备投影设备。','The room must seat 20 and have a projector.',zh)}</div>
    <div data-ai="brief-save" class="campus-scene__action-button">${saved?pair('已保存','Saved',zh):pair('保存','Save',zh)}</div>`;
  return {
    html:frame(title,'',body,1,zh), target, click:true,
    actionAt:saving?5200:choosing?3300:starts[index],
    clickAt:saving || choosing ? 500 : index===2 ? 650 : 660,
    write:index===2 || saving?null:{text:fields[index][3],ms:index===3?335:530},
    label:saving?'save_brief':['read_event_request','confirm_attendance','confirm_event_time','confirm_budget'][index],
  };
}

function sceneVenue(elapsedMs, zh) {
  const capacity = elapsedMs >= 700;
  const projector = elapsedMs >= 2700;
  const selected = elapsedMs >= 6700;
  const rooms = {
    'AC-302': ['24 座 · 配备投影', '24 seats · Projector', 2800],
    'LT-5': ['18 座 · 无投影', '18 seats · No projector', 1900],
    'MB-118': ['22 座 · 无投影', '22 seats · No projector', 2200],
    'LT-7': ['32 座 · 配备投影', '32 seats · Projector', 3600],
    'SC-410': ['40 座 · 配备投影', '40 seats · Projector', 4100],
  };
  const visible = Object.entries(rooms).filter(([id]) => !capacity || Number(id === 'LT-5') === 0).filter(([id]) => !projector || !['MB-118'].includes(id));
  const list = visible.map(([id, [detailZh, detailEn, price]]) => option(`<span><b>${id}</b><small>${pair(detailZh, detailEn, zh)}</small></span><strong>${money(price)}</strong>`, `room-${id.toLowerCase().replace('-', '')}`, selected && id === 'AC-302')).join('');
  const target = elapsedMs < 2000 ? 'filter-capacity' : elapsedMs < 4000 ? 'filter-projector' : elapsedMs < 6000 ? 'room-lt7' : 'room-ac302';
  return {
    html: frame(pair('选择场地', 'Select a room', zh), pair('活动申请 EV-2026-0418 · 场地筛选', 'Request EV-2026-0418 · Room filter', zh), `<div class="campus-scene__filters"><span>${pair('筛选条件', 'Filters', zh)}</span><span class="campus-scene__filter${capacity ? ' is-active' : ''}" data-ai="filter-capacity"><i>${capacity ? '✓' : ''}</i>${pair('容量 · 至少 20 人', 'Capacity · At least 20', zh)}</span><span class="campus-scene__filter${projector ? ' is-active' : ''}" data-ai="filter-projector"><i>${projector ? '✓' : ''}</i>${pair('设备 · 投影仪', 'Equipment · Projector', zh)}</span></div><div class="campus-scene__list-head"><strong>${pair('可预订场地', 'Available rooms', zh)}</strong><span>${visible.length} ${pair('项结果', 'results', zh)}</span></div><div class="campus-scene__list">${list}</div>${progress(elapsedMs, DURATIONS.venue, zh, [['设定容量', 'Set capacity'], ['核对投影设备', 'Check projector'], ['比较场地费用', 'Compare room costs'], ['选择 AC-302', 'Select AC-302']])}`, 2, zh),
    target, click: target.startsWith('filter-') || target === 'room-ac302', label: target === 'filter-capacity' ? 'filter_capacity_20' : target === 'filter-projector' ? 'filter_projector' : target === 'room-lt7' ? 'compare_room_lt7' : 'select_room_ac302',
  };
}

function sceneCatering(elapsedMs, zh) {
  const selected = elapsedMs >= 5400;
  const choosing = elapsedMs >= 4600;
  return {
    html: frame(pair('采购茶点', 'Purchase refreshments', zh), pair('AC-302 · 20 位参与者', 'AC-302 · 20 attendees', zh), `<div class="campus-scene__list-head"><strong>${pair('茶点采购方案', 'Refreshment purchase options', zh)}</strong><span>${pair('每人计价', 'Per person', zh)}</span></div><div class="campus-scene__list">${option(`<span><b>${pair('标准茶点', 'Standard refreshments', zh)}</b><small>${pair('茶、咖啡和饼干 · 20 × HK$100', 'Tea, coffee and biscuits · 20 × HK$100', zh)}</small></span><strong>${money(2000)}</strong>`, 'refreshments-basic', selected)}${option(`<span><b>${pair('精选茶点', 'Premium refreshments', zh)}</b><small>${pair('茶、咖啡、酥点和水果 · 20 × HK$140', 'Tea, coffee, pastries and fruit · 20 × HK$140', zh)}</small></span><strong>${money(2800)}</strong>`, 'refreshments-premium')}</div>${progress(elapsedMs, DURATIONS.catering, zh, [['读取采购清单', 'Read purchase list'], ['比较套餐', 'Compare packages'], ['应用标准茶点', 'Apply standard refreshments']])}`, 3, zh),
    target: choosing ? 'refreshments-basic' : 'refreshments-premium', click: choosing, actionAt: choosing ? 4600 : 0, label: choosing ? 'refreshments_applied' : 'compare_refreshment_packages',
  };
}

function sceneCheck(elapsedMs, zh) {
  const filed = elapsedMs >= 7200;
  const checkpoints = [0,1500,2900,4300,5700,6500];
  const step = checkpoints.findLastIndex(start => elapsedMs >= start);
  return {
    html: frame(pair('核对报价明细', 'Review quote details', zh), pair('报价 A · 场地、茶点和预算', 'Quote A · Room, refreshments and budget', zh), `<div class="campus-scene__check-grid"><div class="campus-scene__card" data-ai="quote-A"><div class="campus-scene__card-head"><span>${pair('报价明细', 'Quote details', zh)}</span><span>A</span></div><div data-ai="cost-0" class="campus-scene__line"><span>${pair('场地 · AC-302', 'Room · AC-302', zh)}</span><b>${money(2800)}</b></div><div data-ai="cost-1" class="campus-scene__line"><span>${pair('茶点 · 20 × HK$100', 'Refreshments · 20 × HK$100', zh)}</span><b>${money(2000)}</b></div><div data-ai="cost-2" class="campus-scene__line campus-scene__total"><span>${pair('总计', 'Total', zh)}</span><b>${money(4800)}</b></div><div data-ai="cost-3" class="campus-scene__line"><span>${pair('预算上限', 'Budget cap', zh)}</span><b>${money(5000)}</b></div></div><div class="campus-scene__archive${filed ? ' is-filed' : ''}" data-ai="archive-quote-a"><span class="campus-scene__archive-icon">${filed ? '✓' : '↧'}</span><b>${pair('核对记录', 'Check record', zh)}</b><small>${filed ? rid('A') : pair('等待保存', 'Waiting to save', zh)}</small></div></div>${progress(elapsedMs, DURATIONS.check, zh, [['读取报价', 'Read quote'], ['核对场地和茶点', 'Check room and refreshments'], ['核对预算余量', 'Check budget'], ['保存核对记录', 'Save check record']])}`, 4, zh),
    target: ['quote-A','cost-0','cost-1','cost-2','quote-A','archive-quote-a'][step],
    click:false, drag:step===5?'quote-A':undefined, actionAt:checkpoints[step],
    label:step===5?'save_quote_a_check':'review_quote_a',
  };
}

function sceneUpdate(elapsedMs, zh) {
  const viewing = elapsedMs >= 5200;
  const opened = elapsedMs >= 6000;
  const notice = `<div class="campus-scene__alert match-notice" data-ai="supplier-update">
    <div><b>${pair('报价已更新', 'Quote updated', zh)}</b>
      <p>${pair('学校 · 场地布置费 +HK$200','University · Setup +HK$200',zh)}<br>${pair('餐饮商 · 团体折扣 −HK$200','Caterer · Group discount −HK$200',zh)}</p>
    </div>
  </div>`;
  const quote = `<div class="campus-scene__native-row match-updated-quote${opened ? ' is-selected' : ''}" data-ai="quote-B">
    <b>${pair('报价 B', 'Quote B', zh)}</b><span>${pair('系统核对记录', 'System record', zh)} · ${rid('B')}</span>
  </div>`;
  return {
    html: frame(pair('订购系统通知', 'Booking system notice', zh), '', notice + quote, 5, zh),
    target: viewing ? 'quote-B' : 'supplier-update',
    click: viewing,
    actionAt: viewing ? 5200 : 0,
    label: viewing ? 'compare_supplier_quotes' : 'open_supplier_notice',
  };
}

function sceneDecision(state, elapsedMs, zh) {
  const proposed = state.proposedQuoteId || 'B';
  const planStep = state.proposedPlan?.[5] || state.plan?.[5] || 'review';
  const savedRecord = planStep === 'reuse-current' ? 'B' : planStep === 'reuse-mismatch' ? 'A' : null;
  const segment = Math.min(4, Math.floor(elapsedMs / 3000));
  const selected = elapsedMs >= 3700;
  const opened = elapsedMs >= 6700;
  const associated = elapsedMs >= 9700;
  const applied = elapsedMs >= 12700;
  const openedId = savedRecord || proposed;
  const associationAction = savedRecord ? 'associate-record' : 'schedule-recheck';
  const target = ['pending-order', `quote-${proposed}`, `record-${openedId}`, associationAction, 'apply-draft'][segment];
  const associationLabel = savedRecord ? pair('关联记录', 'Link record', zh) : pair('新建核对', 'New check', zh);
  const linkedRecord = savedRecord ? recordLabel(recordFor(state, savedRecord), zh) : pair('待重新核对', 'Recheck scheduled', zh);
  const quoteControl = `<span class="match-quote-field${selected ? ' is-selected' : ''}" data-ai="quote-${proposed}">${pair(`报价 ${proposed}`, `Quote ${proposed}`, zh)}${selected ? ' <i aria-hidden="true">✓</i>' : ''}</span>`;
  const fields = `<dl class="match-draft-fields">
    ${row('预订报价', 'Booking', quoteControl, zh, 'data-ai="draft-quote"')}
    ${row('交给财务', 'For finance', associated ? linkedRecord : '—', zh, 'data-ai="draft-record"')}
  </dl>`;
  const html = `<div class="match-draft-workspace">
    <section class="campus-scene__native-panel" data-ai="record-browser">
      <header data-ai="pending-order"><strong>${pair('待处理订单', 'Pending order', zh)}</strong><span>EV-2026-0418</span></header>
      <h3>${pair('已存核对记录', 'Saved records', zh)}</h3>
      ${nativeRecordRows(opened ? openedId : null, state, zh)}
    </section>
    <section class="campus-scene__native-panel" data-ai="business-draft">
      <header><strong>${pair('发布设置', 'Publication settings', zh)}</strong><span>${applied ? pair('已保存', 'Saved', zh) : pair('草稿', 'Draft', zh)}</span></header>
      ${fields}
      <div class="campus-scene__native-actions">
        <span data-ai="${associationAction}">${associationLabel}</span>
        <span data-ai="apply-draft">${pair('保存草稿', 'Save draft', zh)}</span>
      </div>
    </section>
  </div>`;
  return {
    html: frame(pair('活动发布草稿', 'Event publication draft', zh), '', html, 6, zh),
    target,
    click: segment >= 1,
    actionAt: segment * 3000,
    label: ['open_event_draft', `select_quote_${proposed.toLowerCase()}`, 'open_check_record', savedRecord ? 'link_check_record' : 'schedule_fresh_check', 'save_event_draft'][segment],
  };
}

function sceneVerify(state, elapsedMs, zh) {
  const quote = state.quote;
  const totalTime = elapsedMs + state.remainingMs;
  const stepMs = totalTime / 4;
  const i = Math.min(3, Math.floor(elapsedMs / stepMs));
  const fields = [
    ['学校 · 场地费','University · Room', quote.room],
    ['餐饮商 · 茶点费','Caterer · Food', quote.refreshments],
    ['合计','Total',quote.total],
    ['预算上限','Budget limit', state.budgetLimit],
  ];
  const body = '<div class="campus-scene__card">'+fields.map(([cn,en,value],index)=>
    `<div class="campus-scene__line" data-ai="verify-${index}"><span>${pair(cn,en,zh)}</span><b>${money(value)}</b></div>`).join('')+'</div>';
  return {
    html:frame(pair(`核对报价 ${quote.id}`,`Check Quote ${quote.id}`,zh),'',body,6,zh),
    target:'verify-'+i, click:false, actionAt:i*stepMs,
    label:['inspect_room','inspect_refreshments','inspect_costs','inspect_budget'][i],
  };
}

function inputValue(value, elapsedMs, startedAt, duration) {
  return elapsedMs >= startedAt + duration ? escapeHtml(value) : '';
}

function scenePublish(state, elapsedMs, zh, high) {
  const fields = [[pair('活动', 'Event', zh), pair('数据可视化入门工作坊', 'Introduction to data visualization', zh)], [pair('时间和地点', 'Time and place', zh), '14:00–16:00 · AC-302'], [pair('报名字段', 'Registration fields', zh), pair('姓名、邮箱、饮食偏好', 'Name, email, dietary preference', zh)]];
  const inputStarts = [700, 2200, 3700];
  const targetIndex = Math.min(2, Math.floor(elapsedMs / 1500));
  const publishing = elapsedMs >= 4500;
  return {
    html: frame(pair('报名表', 'Registration form', zh), pair('活动信息 · 学生社团', 'Event details · Student club', zh), `<div class="campus-scene__card" data-ai="registration-form"><div class="campus-scene__card-head">${pair('报名表预览', 'Registration form preview', zh)}</div><dl>${fields.map(([name, value], index) => `<div data-ai="form-${index}"><dt>${name}</dt><dd>${inputValue(value, elapsedMs, inputStarts[index], 700, high)}</dd></div>`).join('')}</dl></div><div class="campus-scene__action-button" data-ai="publish-form">${pair('发布', 'Publish', zh)}</div>${progress(elapsedMs, DURATIONS.publish, zh, [['填写活动信息', 'Fill event details'], ['填写时间和地点', 'Fill time and place'], ['填写报名字段', 'Fill registration fields'], ['发布报名表', 'Publish registration form']])}`, 7, zh),
    write: publishing ? null : {text:fields[targetIndex][1],ms:630},
    target: publishing ? 'publish-form' : `form-${targetIndex}`, click: true, label: publishing ? 'publish_registration_form' : `fill_registration_field_${targetIndex + 1}`,
  };
}

function sceneSend(state, elapsedMs, zh, high) {
  const inputStarts = [700, 1950, 3200];
  const targetIndex = Math.min(2, Math.floor(elapsedMs / 1250));
  const sending = elapsedMs >= 3750;
  const sent = Boolean(state.sent);
  const recipient = pair('活动参与者 · 20 人', 'Workshop attendees · 20 people', zh);
  const subject = pair('邀请：数据可视化入门工作坊', 'Invitation: Introduction to data visualization', zh);
  const message = pair('你好，\n诚邀你参加数据可视化入门工作坊。\n时间：14:00–16:00\n地点：AC-302\n请通过报名表登记。', 'Hello,\nYou are invited to our introduction to data visualization workshop.\nTime: 14:00–16:00\nVenue: AC-302\nPlease register using the event form.', zh);
  return {
    html: frame(pair('邀请邮件', 'Invitation email', zh), pair('收件人 · 活动参与者', 'Recipients · Workshop attendees', zh), `<div class="campus-scene__mail"><div data-ai="mail-recipient"><span>${pair('收件人', 'To', zh)}</span><b>${sent ? escapeHtml(recipient) : inputValue(recipient, elapsedMs, inputStarts[0], 500, high)}</b></div><div data-ai="mail-subject"><span>${pair('主题', 'Subject', zh)}</span><b>${sent ? escapeHtml(subject) : inputValue(subject, elapsedMs, inputStarts[1], 500, high)}</b></div><div class="campus-scene__mail-body" data-ai="mail-body">${sent ? escapeHtml(message) : inputValue(message, elapsedMs, inputStarts[2], 500, high)}</div></div><div class="campus-scene__action-button${sent ? ' is-done' : ''}" data-ai="send-invitation">${sent ? '✓ ' + pair('邀请已发送', 'Invitation sent', zh) : pair('发送', 'Send', zh)}</div>${progress(elapsedMs, DURATIONS.send, zh, [['填写收件人', 'Fill recipients'], ['填写主题', 'Fill subject'], ['撰写正文', 'Write message'], ['发送邀请', 'Send invitation']])}`, 8, zh),
    write: sent || sending ? null : {text:[recipient,subject,message][targetIndex],ms:430},
    target: sent || sending ? 'send-invitation' : ['mail-recipient', 'mail-subject', 'mail-body'][targetIndex], click: true, label: sent ? 'invitation_email_sent' : sending ? 'send_invitation_email' : ['enter_recipients', 'enter_email_subject', 'enter_invitation_message'][targetIndex],
  };
}

function drawScene(state, elapsedMs = 0, zh = true, high = state?.cell?.endsWith('-H')) {
  const phase = state?.phase || 'brief';
  const spent = phaseElapsed(state, elapsedMs);
  if (phase === 'brief') return sceneBrief(spent, zh);
  if (phase === 'venue') return sceneVenue(spent, zh);
  if (phase === 'catering') return sceneCatering(spent, zh);
  if (phase === 'check') return sceneCheck(spent, zh);
  if (phase === 'update') return sceneUpdate(spent, zh);
  if (['review', 'reuse-current', 'reuse-mismatch'].includes(phase)) return sceneDecision(state, spent, zh);
  if (['verify', 'recheck'].includes(phase)) return sceneVerify(state, spent, zh);
  if (phase === 'publish') return scenePublish(state, spent, zh, high);
  return sceneSend(state, spent, zh, high);
}

export function scene(state, elapsedMs = 0, zh = true, { high = state?.cell?.endsWith('-H') } = {}) {
  const frame = drawScene(state, elapsedMs, zh, high);
  if (frame.actionAt === undefined) {
    const phase = state?.phase || 'brief';
    const spent = phaseElapsed(state, elapsedMs);
    const schedules = { brief: 1400, venue: 2000, catering: 3000, check: 6500, update: 5200, verify: 2000, recheck: 2000, publish: 1500, send: 1250 };
    frame.actionAt = phase === 'check' ? spent >= 6500 ? 6500 : 0 : Math.floor(spent / (schedules[phase] || 3000)) * (schedules[phase] || 3000);
  }
  return frame;
}

function recordId(id){return (id==='A')?'R-104':'R-127'}
