class Room {
  constructor(code, socketA) {
    this.code = code;
    this.players = { playerA: socketA, playerB: null };
    this.currentLevel = 1;
    this.roundIndex = 0;
    this.gameState = 'WAITING'; // WAITING | PLAYING | LEVEL_COMPLETE | ALL_COMPLETE
    this.createdAt = Date.now();
    this.timeoutTimer = null;
    this.countdownTimer = null;
  }

  isFull() {
    return this.players.playerB !== null;
  }

  getOtherSocket(socketId) {
    return socketId === this.players.playerA
      ? this.players.playerB
      : this.players.playerA;
  }

  getRole(socketId) {
    if (socketId === this.players.playerA) return 'playerA';
    if (socketId === this.players.playerB) return 'playerB';
    return null;
  }
}

class RoomManager {
  constructor() {
    this.rooms = new Map();      // roomCode → Room
    this.socketRooms = new Map(); // socketId → roomCode
    this.expireTimers = new Map(); // roomCode → timeout
  }

  _generateCode() {
    for (let i = 0; i < 100; i++) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      if (!this.rooms.has(code)) return code;
    }
    return null;
  }

  createRoom(socketId) {
    // Remove any existing room this socket owns, but keep the code
    const existingCode = this.socketRooms.get(socketId);
    if (existingCode) this.removeRoom(existingCode);

    const code = existingCode || this._generateCode();
    if (!code) return null;

    const room = new Room(code, socketId);
    this.rooms.set(code, room);
    this.socketRooms.set(socketId, code);

    // Auto-expire after 10 minutes
    const timer = setTimeout(() => this.removeRoom(code), 10 * 60 * 1000);
    this.expireTimers.set(code, timer);

    return code;
  }

  joinRoom(code, socketId) {
    const room = this.rooms.get(code);
    if (!room) return null;
    if (room.isFull()) return null;
    if (room.players.playerA === socketId) return null;

    room.players.playerB = socketId;
    this.socketRooms.set(socketId, code);

    // Clear expire timer since game is starting
    const timer = this.expireTimers.get(code);
    if (timer) { clearTimeout(timer); this.expireTimers.delete(code); }

    return room;
  }

  getRoom(code) {
    return this.rooms.get(code) || null;
  }

  getRoomBySocket(socketId) {
    const code = this.socketRooms.get(socketId);
    if (!code) return null;
    return this.rooms.get(code) || null;
  }

  removeRoom(code) {
    const room = this.rooms.get(code);
    if (!room) return;

    const timer = this.expireTimers.get(code);
    if (timer) { clearTimeout(timer); this.expireTimers.delete(code); }

    if (room.countdownTimer) clearTimeout(room.countdownTimer);

    this.socketRooms.delete(room.players.playerA);
    if (room.players.playerB) this.socketRooms.delete(room.players.playerB);
    this.rooms.delete(code);
  }

  destroy() {
    for (const code of this.rooms.keys()) this.removeRoom(code);
  }
}

module.exports = { RoomManager };
