const currentTimeEl = document.getElementById('current-time');
const currentDateEl = document.getElementById('current-date');
const alarmInput    = document.getElementById('alarm-input');
const alarmLabelEl  = document.getElementById('alarm-label');
const addBtn        = document.getElementById('add-btn');
const alarmList     = document.getElementById('alarm-list');
const emptyMsg      = document.getElementById('empty-msg');
const alarmCount    = document.getElementById('alarm-count');
const ringOverlay   = document.getElementById('ring-overlay');
const ringLabel     = document.getElementById('ring-label');
const ringTime      = document.getElementById('ring-time');
const dismissBtn    = document.getElementById('dismiss-btn');

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let ringingId = null;
let audioCtx = null;
let gainNode = null;
let oscillators = [];

function pad(n) { return String(n).padStart(2, '0'); }

function tick() {
  const now = new Date();
  const h = pad(now.getHours());
  const m = pad(now.getMinutes());
  const s = pad(now.getSeconds());
  currentTimeEl.textContent = `${h}:${m}:${s}`;
  currentDateEl.textContent = `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()} ${now.getFullYear()}`;

  const hhmm = `${h}:${m}`;
  const hhmmss = `${h}:${m}:${s}`;

  if (ringingId === null) {
    for (const alarm of alarms) {
      if (!alarm.active) continue;
      if (alarm.time === hhmm && s === '00') {
        triggerAlarm(alarm);
        break;
      }
    }
  }
}

function triggerAlarm(alarm) {
  ringingId = alarm.id;
  ringLabel.textContent = alarm.label || '';
  ringTime.textContent  = alarm.time;
  ringOverlay.classList.remove('hidden');
  startRingSound();
}

function startRingSound() {
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.connect(audioCtx.destination);

    const freqs = [880, 1100, 880, 1320];
    let t = audioCtx.currentTime;
    oscillators = [];

    function scheduleBeeps() {
      freqs.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.12);
        osc.connect(gainNode);
        osc.start(t + i * 0.12);
        osc.stop(t + i * 0.12 + 0.1);
        oscillators.push(osc);
      });
      t += 0.8;
    }

    for (let i = 0; i < 30; i++) scheduleBeeps();
  } catch (_) {}
}

function stopRingSound() {
  try {
    oscillators.forEach(o => { try { o.stop(); } catch(_){} });
    oscillators = [];
    if (audioCtx) { audioCtx.close(); audioCtx = null; }
  } catch (_) {}
}

dismissBtn.addEventListener('click', () => {
  stopRingSound();
  ringOverlay.classList.add('hidden');
  ringingId = null;
});

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function renderAlarms() {
  alarmList.innerHTML = '';
  emptyMsg.style.display = alarms.length === 0 ? 'block' : 'none';
  alarmCount.textContent = alarms.length > 0 ? alarms.length : '';

  alarms.forEach(alarm => {
    const li = document.createElement('li');
    li.className = 'alarm-item' + (alarm.active ? ' active' : '');
    li.dataset.id = alarm.id;

    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.className = 'alarm-toggle';
    toggle.checked = alarm.active;
    toggle.addEventListener('change', () => {
      alarm.active = toggle.checked;
      li.classList.toggle('active', alarm.active);
      saveAlarms();
    });

    const info = document.createElement('div');
    info.className = 'alarm-info';

    const timeText = document.createElement('span');
    timeText.className = 'alarm-time-text';
    timeText.textContent = alarm.time;

    const labelText = document.createElement('span');
    labelText.className = 'alarm-label-text';
    labelText.textContent = alarm.label || '';

    info.appendChild(timeText);
    if (alarm.label) info.appendChild(labelText);

    const del = document.createElement('button');
    del.className = 'delete-btn';
    del.textContent = '✕';
    del.title = 'Delete alarm';
    del.addEventListener('click', () => {
      alarms = alarms.filter(a => a.id !== alarm.id);
      saveAlarms();
      renderAlarms();
    });

    li.appendChild(toggle);
    li.appendChild(info);
    li.appendChild(del);
    alarmList.appendChild(li);
  });
}

addBtn.addEventListener('click', () => {
  const time = alarmInput.value;
  if (!time) { alarmInput.focus(); return; }

  alarms.push({
    id: Date.now(),
    time,
    label: alarmLabelEl.value.trim(),
    active: true,
  });
  alarmInput.value = '';
  alarmLabelEl.value = '';
  saveAlarms();
  renderAlarms();
});

alarmInput.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn.click(); });
alarmLabelEl.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn.click(); });

renderAlarms();
setInterval(tick, 1000);
tick();
