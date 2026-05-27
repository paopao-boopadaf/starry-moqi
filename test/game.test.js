const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { LEVELS, getLevel, checkAnswer } = require('../server/src/game');

describe('getLevel', () => {
  it('returns level definition for valid level number', () => {
    const level = getLevel(1);
    assert.equal(level.level, 1);
  });

  it('returns null for invalid level number', () => {
    assert.equal(getLevel(0), null);
    assert.equal(getLevel(9), null);
  });
});

describe('checkAnswer', () => {
  it('returns true for correct answer', () => {
    const level = getLevel(1);
    const correctAnswer = level.playerB.options[0];
    assert.equal(checkAnswer(level, correctAnswer), true);
  });

  it('returns false for wrong answer', () => {
    const level = getLevel(1);
    const wrongAnswer = level.playerB.options[1];
    assert.equal(checkAnswer(level, wrongAnswer), false);
  });

  it('handles double-round levels', () => {
    const level = getLevel(6);
    const answer1 = level.rounds[0].playerB.options[0];
    assert.equal(checkAnswer(level, answer1, 0), true);
    assert.equal(checkAnswer(level, answer1, 1), false);
  });

  it('returns false for invalid roundIndex on double level', () => {
    const level = getLevel(6);
    const answer1 = level.rounds[0].playerB.options[0];
    assert.equal(checkAnswer(level, answer1, undefined), false);
    assert.equal(checkAnswer(level, answer1, -1), false);
    assert.equal(checkAnswer(level, answer1, 99), false);
  });
});

describe('LEVELS', () => {
  it('has 8 levels', () => {
    assert.equal(LEVELS.length, 8);
  });

  it('each level has level number and valid structure', () => {
    LEVELS.forEach((lvl, i) => {
      assert.equal(lvl.level, i + 1);
      assert.ok(lvl.type);
      if (lvl.type === 'single') {
        assert.ok(lvl.playerA);
        assert.ok(lvl.playerB);
        assert.ok(Array.isArray(lvl.playerB.options));
      } else if (lvl.type === 'double') {
        assert.ok(lvl.rounds);
        assert.ok(Array.isArray(lvl.rounds));
        lvl.rounds.forEach(r => {
          assert.ok(r.playerA);
          assert.ok(r.playerB);
          assert.ok(Array.isArray(r.playerB.options));
        });
      }
    });
  });
});
