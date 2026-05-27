const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { RoomManager } = require('./room');
const { LEVELS, getLevel, checkAnswer } = require('./game');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || '*' }
});
const rm = new RoomManager();

const PUBLIC_DIR = path.join(__dirname, '..', '..', 'public');
app.use(express.static(PUBLIC_DIR));

function buildLevelData(level, role, room) {
  const isSwapped = level.isSwap;
  const effectiveRole = isSwapped
    ? (role === 'playerA' ? 'playerB' : 'playerA')
    : role;

  if (level.type === 'double') {
    const round = level.rounds[room.roundIndex];
    if (!round) return {};
    if (effectiveRole === 'playerA') {
      return { word: round.playerA.word, taboo: round.playerA.taboo };
    } else {
      return { options: round.playerB.options };
    }
  }

  if (effectiveRole === 'playerA') {
    return { word: level.playerA.word, taboo: level.playerA.taboo };
  } else {
    return { options: level.playerB.options };
  }
}

function sendLevelToPlayers(room, io) {
  const level = getLevel(room.currentLevel);
  if (!level) return;

  const roleA = room.getRole(room.players.playerA);
  const roleB = room.getRole(room.players.playerB);
  const dataA = buildLevelData(level, roleA, room);
  const dataB = buildLevelData(level, roleB, room);

  io.to(room.players.playerA).emit('level-start', {
    level: room.currentLevel,
    totalLevels: LEVELS.length,
    role: level.isSwap ? 'guesser' : 'describer',
    data: dataA,
    timeLimit: level.timeLimit
  });

  io.to(room.players.playerB).emit('level-start', {
    level: room.currentLevel,
    totalLevels: LEVELS.length,
    role: level.isSwap ? 'describer' : 'guesser',
    data: dataB,
    timeLimit: level.timeLimit
  });

  room.gameState = 'PLAYING';

  // Always clear any previous timer first
  if (room.countdownTimer) {
    clearTimeout(room.countdownTimer);
    room.countdownTimer = null;
  }

  if (level.timeLimit) {
    room.countdownTimer = setTimeout(() => {
      if (room.gameState !== 'PLAYING') return;
      io.to(room.players.playerA).emit('answer-result', { correct: false, message: '时间到！再试一次' });
      io.to(room.players.playerB).emit('answer-result', { correct: false, message: '时间到！再试一次' });
      sendLevelToPlayers(room, io);
    }, level.timeLimit * 1000);
  }
}

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('create-room', () => {
    const code = rm.createRoom(socket.id);
    if (code) {
      socket.join(code);
      socket.emit('room-created', { roomCode: code });
    } else {
      console.error('Failed to generate room code');
    }
  });

  socket.on('join-room', ({ roomCode }) => {
    const room = rm.joinRoom(roomCode, socket.id);
    if (!room) {
      socket.emit('room-joined', { success: false, error: '房间不存在或已满' });
      return;
    }
    socket.join(roomCode);
    socket.emit('room-joined', { success: true, roomCode });
    io.to(roomCode).emit('player-joined');
    room.gameState = 'PLAYING';
    room.currentLevel = 1;
    room.roundIndex = 0;
    sendLevelToPlayers(room, io);
  });

  socket.on('submit-answer', ({ answer }) => {
    const room = rm.getRoomBySocket(socket.id);
    if (!room || room.gameState !== 'PLAYING') return;

    const level = getLevel(room.currentLevel);
    if (!level) {
      console.error(`No level found for currentLevel=${room.currentLevel}`);
      return;
    }

    const correct = checkAnswer(level, answer, room.roundIndex);

    if (correct) {
      if (level.type === 'double' && room.roundIndex === 0) {
        room.roundIndex = 1;
        if (room.countdownTimer) { clearTimeout(room.countdownTimer); room.countdownTimer = null; }
        sendLevelToPlayers(room, io);
        return;
      }

      room.gameState = 'LEVEL_COMPLETE';
      room.roundIndex = 0;
      if (room.countdownTimer) { clearTimeout(room.countdownTimer); room.countdownTimer = null; }

      io.to(room.code).emit('answer-result', { correct: true });

      setTimeout(() => {
        room.currentLevel++;
        const nextLevel = getLevel(room.currentLevel);
        if (nextLevel) {
          sendLevelToPlayers(room, io);
        } else {
          room.gameState = 'ALL_COMPLETE';
          io.to(room.code).emit('game-over');
          setTimeout(() => rm.removeRoom(room.code), 5 * 60 * 1000);
        }
      }, 3000);
    } else {
      io.to(room.code).emit('answer-result', { correct: false, message: '不太对，再想想？' });
      // Do NOT reset the timer on wrong answer — let the original countdown continue
    }
  });

  socket.on('disconnect', () => {
    const room = rm.getRoomBySocket(socket.id);
    if (!room) return;

    if (room.gameState === 'WAITING' && room.players.playerB === null) {
      rm.removeRoom(room.code);
      return;
    }

    const other = room.getOtherSocket(socket.id);
    if (other) io.to(other).emit('player-disconnect');

    setTimeout(() => {
      const currentRoom = rm.getRoomBySocket(socket.id);
      if (currentRoom && currentRoom.code === room.code) {
        if (other) io.to(other).emit('room-expired');
        rm.removeRoom(room.code);
      }
    }, 90 * 1000);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

process.on('SIGTERM', () => { rm.destroy(); server.close(); });
process.on('SIGINT', () => { rm.destroy(); server.close(); });
