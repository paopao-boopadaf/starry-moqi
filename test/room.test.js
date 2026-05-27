const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { RoomManager } = require('../server/src/room');

describe('RoomManager', () => {
  let rm;

  beforeEach(() => {
    rm = new RoomManager();
  });

  afterEach(() => {
    rm.destroy();
  });

  it('creates a room with 6-digit code', () => {
    const code = rm.createRoom('socket-a');
    assert.equal(code.length, 6);
    assert.ok(/^\d{6}$/.test(code));
  });

  it('joins an existing room', () => {
    const code = rm.createRoom('socket-a');
    const room = rm.joinRoom(code, 'socket-b');
    assert.ok(room);
    assert.equal(room.players.playerA, 'socket-a');
    assert.equal(room.players.playerB, 'socket-b');
  });

  it('returns null when joining non-existent room', () => {
    assert.equal(rm.joinRoom('999999', 'socket-x'), null);
  });

  it('returns null when joining a full room', () => {
    const code = rm.createRoom('socket-a');
    rm.joinRoom(code, 'socket-b');
    assert.equal(rm.joinRoom(code, 'socket-c'), null);
  });

  it('returns null when joining own room', () => {
    const code = rm.createRoom('socket-a');
    assert.equal(rm.joinRoom(code, 'socket-a'), null);
  });

  it('gets room by code', () => {
    const code = rm.createRoom('socket-a');
    const room = rm.getRoom(code);
    assert.equal(room.code, code);
  });

  it('gets room by socket ID', () => {
    rm.createRoom('socket-a');
    const room = rm.getRoomBySocket('socket-a');
    assert.ok(room);
  });

  it('removes a room', () => {
    const code = rm.createRoom('socket-a');
    rm.removeRoom(code);
    assert.equal(rm.getRoom(code), null);
  });

  it('handles duplicate create (replaces old room)', () => {
    const code = rm.createRoom('socket-a');
    const code2 = rm.createRoom('socket-a');
    assert.equal(code, code2);
    assert.equal(rm.getRoomBySocket('socket-b'), null);
  });
});
