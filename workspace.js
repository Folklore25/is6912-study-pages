import {trajectory} from './motion.js';
import { scene } from './scenes.js';

const svg = '<svg viewBox="0 0 26 28" aria-hidden="true"><path d="M2 4Q1.8 1 4.6 2.6L22 14Q24.3 15.8 21.3 16.6L13.6 17.9Q12.8 18 12.4 18.8L8.3 25Q6.9 27 6.1 24Z" fill="currentColor" stroke="white" stroke-linejoin="round" stroke-width="2"/></svg>';

export function createWorkspace(root, { high } = {}) {
  let currentPhase = null;
  let currentAction = null;
  let actionStartedAt = 0;
  let cursorPoint = null;
  let actionOrigin = null;
  let animation = 0;
  let html = null;
  let disposed = false;
  let frozen = false;
  let cursor = null;
  let latestAction = null;
  let latestElapsed = 0;
  let updatedAt = 0;
  let transparent = high ?? root.dataset.executionTransparency === 'high';

  function ensureCursor() {
    if (!transparent || cursor) return;
    cursor = document.createElement('div');
    cursor.className = 'workspace-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = `${svg}<i></i><div class="workspace-drag-copy" hidden aria-hidden="true"></div>`;
    root.append(cursor);
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let focused = null, route, origin, lastEnd, heading, incoming;
  function clearInteraction() {
    focused?.classList.remove('ai-hover','ai-pressed','ai-input');
    focused = null;
  }

  function position(elapsedMs, action) {
    if (disposed || frozen || !cursor) return;
    const destination = root.querySelector('[data-ai="' + CSS.escape(action.target) + '"]');
    if (!destination) { cursor.hidden = true; clearInteraction(); return; }
    cursor.hidden = false;
    const bounds = root.getBoundingClientRect();
    const rect = destination.getBoundingClientRect();
    const field = /^(brief-(?!save)|form-|mail-)/.test(action.target);
    const list = destination.matches('.campus-scene__option,.campus-scene__filter');
    const xOffset = field ? Math.max(8,rect.width - 27) : list ? 13 :
      action.target === 'quote-A' ? rect.width*.56 : Math.min(46, rect.width * .45);
    const yOffset = field ? 7 : action.target === 'quote-A' ? 12 : rect.height * .41;
    const end = {
      x:rect.left - bounds.left - root.clientLeft + xOffset,
      y:rect.top - bounds.top - root.clientTop + yOffset,
    };
    if (!actionOrigin) actionOrigin = cursorPoint || {x:bounds.width*.13,y:24};
    if (origin !== actionOrigin) {
      origin = actionOrigin;
      incoming = heading;
      route = null;
    }
    if (!route || end.x !== lastEnd.x || end.y !== lastEnd.y) {
      route = trajectory(origin, end, incoming, bounds.width, bounds.height, action.drag);
      lastEnd = end;
    }
    const age = Math.max(0, elapsedMs - actionStartedAt);
    const reduced = reducedMotion.matches;
    const clickAt = action.clickAt ?? 700;
    const {x,y,tangent,speed,arrived} = route(reduced ? Infinity : age);
    heading = tangent;
    cursorPoint = {x,y};
    cursor.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    const dragging = !!action.drag && age < clickAt && !reduced;
    const pressed = Boolean(action.click) && arrived && age >= clickAt && age < clickAt+125;
    const u = Math.min(1, Math.max(0,(age-clickAt)/360));
    const pressure = dragging ? .09 : action.click ? .16*Math.sin(Math.min(1,u*2.5)*Math.PI) : 0;
    const scale = reduced ? 1 : 1-pressure;
    cursor.classList.toggle('is-clicking',pressed);
    cursor.classList.toggle('is-dragging',dragging);
    cursor.querySelector('svg').style.transform = 'rotate('+(tangent.x-tangent.y)*speed*10+'deg) scale('+
      (scale-.055*speed)+','+(scale+.105*speed)+')';
    cursor.style.setProperty('--fog',String(1+speed*.52));
    cursor.style.setProperty('--lag-x',(-speed*tangent.x*8)+'px');
    cursor.style.setProperty('--lag-y',(-speed*tangent.y*8)+'px');
    const ripple = cursor.querySelector('i');
    ripple.style.opacity = (action.click || action.drag) && u>0 && !reduced ? String(.68*(1-u)) : '0';
    ripple.style.transform = 'scale(' + (.3+1.15*u*(2-u)) + ')';
    const nextFocus = arrived && age < clickAt+1150 ? destination : null;
    if (focused !== nextFocus) {
      clearInteraction();
      focused = nextFocus;
      focused?.classList.add('ai-hover');
    }
    focused?.classList.toggle('ai-pressed',pressed);
    focused?.classList.toggle('ai-input',field && age >= clickAt && action.target!=='brief-time');
    const copy = cursor.querySelector('.workspace-drag-copy');
    copy.hidden = !dragging;
    if (dragging) {
      copy.textContent = (root._workspaceZh?'报价 ':'Quote ')+action.drag.slice(-1);
      copy.style.left = Math.min(12,bounds.width-x-78)+'px';
      copy.style.top = Math.min(16,bounds.height-y-32)+'px';
    }
    if (action.write && arrived) {
      const value = destination.querySelector('dd,b') || destination;
      const progress = Math.min(1,Math.max(0,(age-clickAt-55)/action.write.ms));
      const text = progress ? action.write.text.slice(0,Math.ceil(action.write.text.length*(reduced?1:progress))) : '';
      if (text !== value.textContent) {
        value.textContent = text;
        if (action.target === 'mail-body') value.scrollTop = value.scrollHeight;
      }
    }
  }
  function animate(now) {
    if (disposed || frozen || !transparent || !latestAction) return;
    position(latestElapsed + Math.min(100, Math.max(0, now - updatedAt)), latestAction);
    animation = requestAnimationFrame(animate);
  }

  function update(state, elapsedMs, zh) {
    if (disposed || frozen) return;
    transparent = high ?? (root.dataset.executionTransparency ? root.dataset.executionTransparency === 'high' : state.cell?.endsWith('-H'));
    if (transparent) ensureCursor();
    else if (cursor) { cursor.remove(); cursor = null; clearInteraction(); }
    const next = scene(state, elapsedMs, zh, { high: transparent });
    const actionKey = `${next.target}|${Boolean(next.click)}|${next.drag || ''}|${next.label}`;
    const phaseChanged = currentPhase !== state.phase;
    const actionChanged = phaseChanged || currentAction !== actionKey;
    if (actionChanged) {
      currentPhase = state.phase;
      currentAction = actionKey;
      actionStartedAt = next.actionAt ?? elapsedMs;
      actionOrigin = cursorPoint ? { ...cursorPoint } : null;
      root.dataset.workspacePhase = state.phase;
      if (next.label) root.dispatchEvent(new CustomEvent('workspaceaction', { detail: next.label }));
    }
    if (next.html !== html) {
      html = next.html;
      root.querySelector('.workspace-scene').innerHTML = html;
      const body = root.querySelector('.campus-scene__mail-body');
      if (body) body.scrollTop = body.scrollHeight;
    }
    // Follow the same business target in both conditions, never the outer study page.
    if (actionChanged) {
      const pane = root.querySelector('.workspace-scene');
      if (phaseChanged) pane.scrollTop = 0;
      const target = next.target && pane.querySelector('[data-ai="' + CSS.escape(next.target) + '"]');
      if (target && pane.scrollHeight > pane.clientHeight) {
        const box = pane.getBoundingClientRect();
        const item = target.getBoundingClientRect();
        if (item.top < box.top || item.bottom > box.bottom) {
          pane.scrollTop += item.top - box.top - Math.max(0, (box.height - item.height) / 2);
        }
      }
    }
    latestAction = next;
    latestElapsed = elapsedMs;
    updatedAt = performance.now();
    cancelAnimationFrame(animation);
    if (transparent) {
      position(elapsedMs, next);
      animation = requestAnimationFrame(animate);
    }
  }

  const resize = () => {
    if (disposed || frozen || currentPhase === null) return;
    actionOrigin = cursorPoint ? { ...cursorPoint } : null;
    update(root._workspaceState, root._workspaceElapsed, root._workspaceZh);
  };
  window.addEventListener('resize', resize, { passive: true });

  return {
    update(state, elapsedMs, zh) {
      root._workspaceState = state;
      root._workspaceElapsed = elapsedMs;
      root._workspaceZh = zh;
      update(state, elapsedMs, zh);
    },
    setFrozen(value) {
      frozen = Boolean(value);
      root.classList.toggle('is-frozen', frozen);
      cursor?.classList.toggle('is-frozen', frozen);
      if (frozen) cancelAnimationFrame(animation);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(animation);
      window.removeEventListener('resize', resize);
      clearInteraction();
      cursor?.remove();
    },
  };
}

export function workspaceShell({ high, zh }) {
  return `<div class="workspace-area"><section class="workspace-shell" data-execution-transparency="${high ? 'high' : 'low'}" aria-label="${zh ? '校园工作坊工作台' : 'Campus workshop workspace'}"><div class="workspace-scene" aria-live="off"></div></section></div>`;
}
