// ===== Star field background =====
(function createStars() {
  const container = document.getElementById('stars-container');
  for (let i = 0; i < 80; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random() * 2.5 + 1;
    star.style.cssText = [
      `width:${size}px`, `height:${size}px`,
      `left:${Math.random() * 100}%`, `top:${Math.random() * 100}%`,
      `--duration:${Math.random() * 3 + 2}s`,
      `--delay:${Math.random() * 5}s`
    ].join(';');
    container.appendChild(star);
  }
})();

// ===== DOM refs =====
const $ = (s) => document.querySelector(s);
const lobbyScreen = $('#lobby-screen');
const gameScreen = $('#game-screen');
const gameMain = $('#game-main');
const feedback = $('#feedback');
const gameOver = $('#game-over');
const errorToast = $('#error-toast');
const statusEl = $('#status');

// ===== Socket connection =====
const socket = io();
let currentRoom = null;
let myRole = null;

// ===== Lobby handlers =====
$('#btn-create').addEventListener('click', () => {
  socket.emit('create-room');
  showStatus('正在创建房间...');
  $('#btn-create').disabled = true;
});

$('#btn-join').addEventListener('click', () => {
  const code = $('#input-code').value.trim();
  if (code.length !== 6 || !/^\d{6}$/.test(code)) {
    showToast('请输入6位数字房间号');
    return;
  }
  socket.emit('join-room', { roomCode: code });
  showStatus('正在加入房间...');
  $('#btn-join').disabled = true;
});

$('#input-code').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('#btn-join').click();
});

$('#input-code').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
});

// ===== Socket event handlers =====
socket.on('room-created', ({ roomCode }) => {
  currentRoom = roomCode;
  hideStatus();
  $('#btn-create').remove();
  $('#btn-join').remove();
  const divider = document.querySelector('.divider');
  if (divider) divider.remove();
  $('#input-code').remove();

  const display = document.createElement('div');
  display.className = 'room-code-display';
  display.innerHTML = `<div class="label">房间号</div><div class="code">${roomCode}</div>`;
  lobbyScreen.insertBefore(display, statusEl);

  showStatus('等待另一半加入...');
});

socket.on('room-joined', ({ success, error, roomCode }) => {
  if (!success) {
    showToast(error);
    hideStatus();
    $('#btn-join').disabled = false;
    return;
  }
  currentRoom = roomCode;
  hideStatus();
});

socket.on('player-joined', () => {
  hideStatus();
  showToast('Ta 来了！准备开始');
});

socket.on('level-start', ({ level, totalLevels, role, data, timeLimit }) => {
  hideStatus();
  hideFeedback();
  hideGameOver();
  myRole = role;
  showGameScreen();
  updateLevelBadge(level, totalLevels);
  updateRoleLabel(role);
  updateTimer(timeLimit);

  if (role === 'describer') {
    renderDescriberView(data);
  } else {
    renderGuesserView(data);
  }
});

socket.on('answer-result', ({ correct, message }) => {
  if (correct) {
    showFeedback('🎉', '默契满分！', '3 秒后进入下一关...');
  } else if (message) {
    showToast(message);
  }
});

socket.on('game-over', () => {
  showGameOver();
});

socket.on('player-disconnect', () => {
  showToast('Ta 掉线了，等待重连...');
});

socket.on('room-expired', () => {
  showToast('房间已过期，请刷新页面重新开始');
});

// ===== UI rendering functions =====
function renderDescriberView(data) {
  let html = '<div class="word-display"><div class="word-card">';
  html += `<div class="word">${escapeHtml(data.word)}</div>`;
  if (data.taboo && data.taboo.length > 0) {
    html += '<div class="taboo-tags">';
    data.taboo.forEach(t => { html += `<span class="taboo-tag">${escapeHtml(t)}</span>`; });
    html += '</div>';
  }
  html += '</div></div>';
  gameMain.innerHTML = html;
  $('#game-status').textContent = '向 Ta 描述这个词，不要说禁忌词哦 💬';
}

function renderGuesserView(data) {
  let html = '<div class="options-list">';
  data.options.forEach((opt) => {
    html += `<button class="btn btn-option" data-answer="${escapeHtml(opt)}"
              onclick="submitAnswer(this)">${escapeHtml(opt)}</button>`;
  });
  html += '</div>';
  gameMain.innerHTML = html;
  $('#game-status').textContent = '听 Ta 的描述，选一个答案 👂';
}

function submitAnswer(btn) {
  btn.parentElement.querySelectorAll('.btn-option').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  btn.disabled = true;
  setTimeout(() => {
    socket.emit('submit-answer', { answer: btn.dataset.answer });
  }, 400);
}

window.submitAnswer = submitAnswer;

function updateLevelBadge(current, total) {
  $('#current-level').textContent = current;
  $('#total-levels').textContent = total;
}

function updateRoleLabel(role) {
  $('#role-label').textContent = role === 'describer' ? '🎙️ 你来描述' : '🤔 你来猜';
}

function updateTimer(timeLimit) {
  const timerEl = $('#timer');
  if (!timeLimit) {
    timerEl.classList.remove('active', 'urgent');
    timerEl.textContent = '';
    return;
  }
  let remaining = timeLimit;
  timerEl.classList.add('active');
  timerEl.classList.remove('urgent');
  timerEl.textContent = remaining + 's';

  if (timerEl._interval) clearInterval(timerEl._interval);
  timerEl._interval = setInterval(() => {
    remaining--;
    if (remaining <= 0) {
      clearInterval(timerEl._interval);
      timerEl.textContent = '0s';
      timerEl.classList.add('urgent');
    } else if (remaining <= 10) {
      timerEl.textContent = remaining + 's';
      timerEl.classList.add('urgent');
    } else {
      timerEl.textContent = remaining + 's';
    }
  }, 1000);
}

function showGameScreen() {
  gameScreen.classList.remove('hidden');
  if (lobbyScreen) lobbyScreen.classList.add('hidden');
}

function showFeedback(emoji, message, subMessage) {
  $('#feedback-emoji').textContent = emoji;
  $('#feedback-message').textContent = message;
  $('#feedback-sub').textContent = subMessage || '';
  feedback.classList.remove('hidden');
}

function hideFeedback() {
  feedback.classList.add('hidden');
}

function showGameOver() {
  gameOver.classList.remove('hidden');
}

function hideGameOver() {
  gameOver.classList.add('hidden');
}

function showToast(message) {
  errorToast.textContent = message;
  errorToast.classList.remove('hidden');
  if (errorToast._timer) clearTimeout(errorToast._timer);
  errorToast._timer = setTimeout(() => {
    errorToast.classList.add('hidden');
  }, 3000);
}

function showStatus(message) {
  statusEl.textContent = message;
  statusEl.classList.remove('hidden');
}

function hideStatus() {
  statusEl.classList.add('hidden');
  statusEl.textContent = '';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
