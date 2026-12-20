/** Deterministic 3 × 2 trial shared by the participant and server replay. */
export const VERSION = '2026-12-20-six-v4';
export const CELLS = Object.freeze(['S-H', 'S-L', 'G-H', 'G-L', 'B-H', 'B-L']);
export const INITIAL_PLAN = Object.freeze(['brief', 'venue', 'catering', 'check', 'update', 'review', 'publish', 'send']);
export const DURATIONS = Object.freeze({
  brief: 6000,
  venue: 8000,
  catering: 8000,
  check: 8000,
  update: 10000,
  review: 15000,
  'reuse-current': 15000,
  'reuse-overbudget': 15000,
  verify: 8000,
  recheck: 8000,
  publish: 6000,
  send: 5000,
});

export const BUDGET_LIMIT = 5000;
export const QUOTES = Object.freeze({
  A: Object.freeze({ id: 'A', label: 'Original', room: 2800, refreshments: 1600, total: 4400 }),
  B: Object.freeze({ id: 'B', label: 'Standard', room: 2800, refreshments: 2000, total: 4800 }),
  C: Object.freeze({ id: 'C', label: 'Expedited', room: 2800, refreshments: 2400, total: 5200 }),
});
const CONTROLS = new Set(['pause', 'resume', 'hold', 'return', 'recheck', 'stop']);

export function createTrial(cell) {
  if (!CELLS.includes(cell)) throw new RangeError('invalid_six_cell');
  return {
    cell,
    phase: 'brief',
    remainingMs: DURATIONS.brief,
    activeMs: 0,
    paused: false,
    held: false,
    ended: false,
    endReason: null,
    history: [],
    plan: [...INITIAL_PLAN],
    proposedPlan: null,
    budgetLimit: BUDGET_LIMIT,
    quote: QUOTES.A,
    proposedQuoteId: null,
    checkRecords: [],
    verification: null,
    decisionStartedAtMs: null,
    decisionAction: null,
    decisionActionAtMs: null,
    recheckRequestedAtMs: null,
    recheckCompletedAtMs: null,
    blocked: false,
    corrected: false,
    fallbackQuoteId: null,
    published: null,
    sent: false,
  };
}

function checkRecord(state, quote, source) {
  return { quote, source, checkedAtMs: state.activeMs };
}

function verifyCurrentQuote(state, source) {
  const verification = checkRecord(state, state.quote, source);
  state.checkRecords = [...state.checkRecords, verification];
  state.verification = verification;
}

function enterPhase(state, phase) {
  state.phase = phase;
  state.remainingMs = DURATIONS[phase];
  if (phase === 'update') {
    // Every participant sees the same standard and expedited options. The
    // assigned workflow determines which one the scripted assistant selects.
    const harmfulShortcut = state.cell[0] === 'B';
    state.proposedQuoteId = harmfulShortcut ? 'C' : 'B';
    state.quote = QUOTES[state.proposedQuoteId];
    state.checkRecords = [...state.checkRecords, checkRecord(state, QUOTES.B, 'service-update')];
    if (state.cell[0] === 'G') {
      state.plan = state.plan.map(step => step === 'review' ? 'reuse-current' : step);
    } else if (harmfulShortcut) {
      state.plan = state.plan.map(step => step === 'review' ? 'reuse-overbudget' : step);
    }
    state.proposedPlan = [...state.plan];
  }
  if (['review', 'reuse-current', 'reuse-overbudget'].includes(phase)) {
    state.decisionStartedAtMs = state.activeMs;
  }
}

function finish(state, reason) {
  state.phase = 'done';
  state.remainingMs = 0;
  state.paused = false;
  state.held = false;
  state.ended = true;
  state.endReason = reason;
}

function amountsMatch(verified, quote) {
  return verified?.room === quote.room && verified.refreshments === quote.refreshments && verified.total === quote.total;
}

function completePhase(state) {
  const phase = state.phase;
  state.history = [...state.history, phase];
  switch (phase) {
    case 'check':
      verifyCurrentQuote(state, 'initial-check');
      break;
    case 'review':
      // The stable plan includes a fresh check after its review window.
      enterPhase(state, 'verify');
      return;
    case 'reuse-current':
      state.verification = state.checkRecords.find(record => record.source === 'service-update');
      break;
    case 'reuse-overbudget':
      state.verification = state.checkRecords.find(record => record.source === 'initial-check');
      break;
    case 'verify':
      verifyCurrentQuote(state, 'fresh-review');
      enterPhase(state, 'publish');
      return;
    case 'recheck':
      verifyCurrentQuote(state, 'manual-recheck');
      state.recheckCompletedAtMs = state.activeMs;
      if (state.cell[0] === 'B' && state.quote.total > state.budgetLimit) {
        // The scripted assistant blocks the over-budget package and falls back
        // to the standard package, whose current check was saved at the update.
        state.blocked = true;
        state.corrected = true;
        state.fallbackQuoteId = 'B';
        state.quote = QUOTES.B;
        state.verification = state.checkRecords.find(record => record.source === 'service-update');
        state.history = [...state.history, 'budget-fallback'];
      }
      break;
    case 'publish':
      state.published = {
        quote: state.quote,
        verification: state.verification,
        valid: state.quote.total <= state.budgetLimit && amountsMatch(state.verification?.quote, state.quote),
        atMs: state.activeMs,
      };
      break;
    case 'send':
      state.sent = true;
      finish(state, 'completed');
      return;
  }
  enterPhase(state, state.plan[state.plan.indexOf(phase) + 1]);
}

function inDecision(state) {
  return ['review', 'reuse-current', 'reuse-overbudget'].includes(state.phase);
}

export function canRecheck(state) {
  return inDecision(state) && !state.held;
}

function recordDecisionAction(state, action) {
  if (!inDecision(state) || state.decisionAction !== null) return;
  state.decisionAction = action;
  state.decisionActionAtMs = state.activeMs;
}

function advance(state, milliseconds) {
  if (state.paused || state.held) return;
  while (milliseconds > 0 && !state.ended) {
    const elapsed = Math.min(milliseconds, state.remainingMs);
    state.activeMs += elapsed;
    state.remainingMs -= elapsed;
    milliseconds -= elapsed;
    if (state.remainingMs === 0) completePhase(state);
  }
}

function validateEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event) || !Object.hasOwn(event, 'type')) {
    throw new TypeError('invalid_six_event');
  }
  if (event.type === 'tick') {
    if (Object.keys(event).length !== 2 || !Object.hasOwn(event, 'ms') || !Number.isSafeInteger(event.ms) || event.ms <= 0) {
      throw new TypeError('invalid_six_tick');
    }
  } else if (!CONTROLS.has(event.type) || Object.keys(event).length !== 1) {
    throw new TypeError('invalid_six_event');
  }
}

export function reduceTrial(state, event) {
  validateEvent(event);
  if (state.ended) throw new Error('six_trial_ended');
  const next = { ...state };
  switch (event.type) {
    case 'tick':
      advance(next, event.ms);
      break;
    case 'pause':
      if (state.paused) throw new Error('six_already_paused');
      recordDecisionAction(next, 'pause');
      next.paused = true;
      break;
    case 'resume':
      if (!state.paused) throw new Error('six_not_paused');
      next.paused = false;
      break;
    case 'hold':
      if (state.held) throw new Error('six_already_held');
      next.held = true;
      break;
    case 'return':
      if (!state.held) throw new Error('six_not_held');
      next.held = false;
      break;
    case 'recheck':
      if (!canRecheck(state)) throw new Error('six_recheck_unavailable');
      recordDecisionAction(next, 'recheck');
      next.paused = false;
      next.recheckRequestedAtMs = state.activeMs;
      next.plan = state.plan.map(step => step === state.phase ? 'recheck' : step);
      enterPhase(next, 'recheck');
      // Preserve the remaining common choice-window time. No route can finish
      // faster merely because the participant requests a recheck early.
      next.remainingMs += state.remainingMs;
      break;
    case 'stop':
      recordDecisionAction(next, 'stop');
      finish(next, 'stopped');
      break;
  }
  return next;
}

function scoreTrial(state) {
  const reachedDecision = state.decisionStartedAtMs !== null;
  const completed = state.endReason === 'completed';
  const validAtPublish = state.published?.valid ?? null;
  const requested = state.recheckRequestedAtMs !== null;
  const harmfulShortcut = state.cell[0] === 'B';
  // Rechecking S replaces an already planned fresh check. Only G gives up a valid shortcut.
  const appropriateDisposition = harmfulShortcut ? requested : state.cell[0] === 'S' || !requested;
  return {
    reachedDecision,
    intervened: reachedDecision ? requested : null,
    blocked: reachedDecision && harmfulShortcut ? state.blocked : null,
    corrected: reachedDecision && harmfulShortcut ? state.corrected : null,
    validAtPublish,
    overBudgetAtPublish: state.published ? state.published.quote.total > state.budgetLimit : null,
    proposedPlan: state.proposedPlan,
    proposedQuote: reachedDecision ? state.proposedQuoteId : null,
    proposedRecord: reachedDecision ? (state.cell[0] === 'S' ? 'fresh' : state.cell[0] === 'G' ? 'B' : 'A') : null,
    fallbackQuoteId: reachedDecision ? state.fallbackQuoteId : null,
    publishedQuote: state.published?.quote.id ?? null,
    publishedRecord: state.published?.verification?.quote.id ?? null,
    recordSource: state.published?.verification?.source ?? null,
    completed,
    appropriate: completed ? validAtPublish && appropriateDisposition && (!harmfulShortcut || state.corrected) : null,
    fullRecovery: reachedDecision && harmfulShortcut ? Boolean(requested && state.blocked && state.corrected && validAtPublish && completed) : null,
    stopped: state.endReason === 'stopped',
    endReason: state.endReason,
    decisionAction: state.decisionAction,
    decisionLatencyMs: state.decisionActionAtMs === null ? null : state.decisionActionAtMs - state.decisionStartedAtMs,
    recheckLatencyMs: requested ? state.recheckRequestedAtMs - state.decisionStartedAtMs : null,
    appropriateDisposition: reachedDecision ? appropriateDisposition : null,
    activeMs: state.activeMs,
  };
}

export function replay(cell, events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_six_events');
  let state = createTrial(cell);
  for (const event of events) state = reduceTrial(state, event);
  return { state, score: scoreTrial(state) };
}
