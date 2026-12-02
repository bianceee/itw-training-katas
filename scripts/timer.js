// Kata timer, same behaviour as itw-sandbox: starts with `npm run kata`, counts toward the README's
// "~N min" target, can be paused, and stops when every check passes.
// Shown in the terminal checklist and as a bar on the kata page (injected by timerPlugin).

export function createTimer(targetMinutes) {
  let elapsed = 0;
  let running = true;
  let done = false;
  let lastTick = Date.now();

  function sync() {
    if (!running) return;
    const now = Date.now();
    elapsed += now - lastTick;
    lastTick = now;
  }

  return {
    toggle() {
      if (done) return;
      sync();
      running = !running;
      lastTick = Date.now();
    },
    finish() {
      if (done) return;
      sync();
      running = false;
      done = true;
    },
    snapshot() {
      sync();
      return { seconds: Math.floor(elapsed / 1000), target: targetMinutes * 60, running, done };
    },
  };
}

export function clock(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

// 'done' | 'paused' | 'overtime' | 'warning' (75% of the target) | 'running'
export function timerState({ seconds, target, running, done }) {
  if (done) return 'done';
  if (!running) return 'paused';
  if (seconds >= target) return 'overtime';
  if (seconds >= target * 0.75) return 'warning';
  return 'running';
}

// Vite plugin: /__kata/timer endpoints + a timer bar at the top of the kata page.
export function timerPlugin(timer) {
  return {
    name: 'kata-timer',
    configureServer(server) {
      server.middlewares.use('/__kata/timer', (req, res) => {
        if (req.method === 'POST') timer.toggle();
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(timer.snapshot()));
      });
    },
    transformIndexHtml() {
      return [
        { tag: 'style', children: WIDGET_CSS, injectTo: 'head' },
        { tag: 'script', attrs: { type: 'module' }, children: WIDGET_JS, injectTo: 'body' },
      ];
    },
  };
}

const WIDGET_CSS = `
#kata-timer { position: fixed; top: 12px; right: 12px; z-index: 9999; display: flex; align-items: center; gap: 10px;
  padding: 8px 10px 8px 14px; border-radius: 12px; background: #0f1222; color: #e8eaf6; font: 500 13px system-ui, sans-serif;
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.25); }
#kata-timer .time { font: 500 18px ui-monospace, Menlo, monospace; white-space: nowrap; }
#kata-timer .target { font-size: 12px; color: #8a90b0; margin-left: 4px; }
#kata-timer .bar { width: 90px; height: 6px; border-radius: 99px; background: #191d33; overflow: hidden; }
#kata-timer .fill { height: 100%; width: 0; background: #3ecf8e; transition: width 0.4s linear, background 0.3s; }
#kata-timer button { all: unset; cursor: pointer; width: 28px; height: 28px; display: grid; place-items: center; border-radius: 8px; background: #191d33; }
#kata-timer button:hover { background: #262b4a; }
#kata-timer button:focus-visible { outline: 2px solid #5468ff; }
#kata-timer[data-state='warning'] .fill { background: #f5b942; }
#kata-timer[data-state='overtime'] .fill { background: #ff5c7a; }
#kata-timer[data-state='overtime'] .time { color: #ff5c7a; }
#kata-timer[data-state='paused'] .time { opacity: 0.5; }
#kata-timer[data-state='done'] .time { color: #3ecf8e; }
#kata-timer[data-state='done'] button { display: none; }
@media (max-width: 480px) { #kata-timer .bar { display: none; } }
`;

const WIDGET_JS = `
const box = document.createElement('div');
box.id = 'kata-timer';
box.setAttribute('role', 'timer');
box.innerHTML = '<span class="time">00:00</span><span class="target"></span><div class="bar"><div class="fill"></div></div><button type="button" aria-label="Pause timer">❚❚</button>';
document.body.append(box);

${clock.toString()}
${timerState.toString()}

function show(snapshot) {
  const state = timerState(snapshot);
  box.dataset.state = state;
  box.querySelector('.time').textContent = state === 'done' ? 'Done ' + clock(snapshot.seconds) : clock(snapshot.seconds);
  box.querySelector('.target').textContent = '/ ' + clock(snapshot.target);
  box.querySelector('.fill').style.width = Math.min(snapshot.seconds / snapshot.target, 1) * 100 + '%';
  const button = box.querySelector('button');
  button.textContent = snapshot.running ? '❚❚' : '▶';
  button.setAttribute('aria-label', snapshot.running ? 'Pause timer' : 'Resume timer');
}

async function refresh(method = 'GET') {
  try {
    show(await (await fetch('/__kata/timer', { method })).json());
  } catch {
    box.remove(); // server stopped
    clearInterval(intervalId);
  }
}

box.querySelector('button').addEventListener('click', () => refresh('POST'));
const intervalId = setInterval(refresh, 1000);
refresh();
`;
