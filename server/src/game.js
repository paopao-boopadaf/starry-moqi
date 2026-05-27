const LEVELS = [
  {
    level: 1,
    playerA: { word: '彩虹', taboo: null },
    playerB: { options: ['彩虹', '晚霞', '极光', '闪电'] },
    timeLimit: null, isSwap: false, type: 'single'
  },
  {
    level: 2,
    playerA: { word: '浪漫', taboo: null },
    playerB: { options: ['浪漫', '温柔', '甜蜜', '幸福'] },
    timeLimit: null, isSwap: false, type: 'single'
  },
  {
    level: 3,
    playerA: { word: '电影院', taboo: ['电影', '座位'] },
    playerB: { options: ['电影院', '游乐场', '图书馆', '咖啡厅'] },
    timeLimit: null, isSwap: false, type: 'single'
  },
  {
    level: 4,
    playerA: { word: '星空', taboo: null },
    playerB: { options: ['星空', '大海', '沙漠', '雪山', '草原', '森林'] },
    timeLimit: null, isSwap: false, type: 'single'
  },
  {
    level: 5,
    playerA: { word: '过山车', taboo: null },
    playerB: { options: ['过山车', '摩天轮', '旋转木马', '碰碰车'] },
    timeLimit: 60, isSwap: false, type: 'single'
  },
  {
    level: 6,
    rounds: [
      {
        playerA: { word: '太阳', taboo: null },
        playerB: { options: ['太阳', '月亮', '星星', '云朵'] }
      },
      {
        playerA: { word: '大海', taboo: null },
        playerB: { options: ['大海', '河流', '湖泊', '瀑布'] }
      }
    ],
    timeLimit: null, isSwap: false, type: 'double'
  },
  {
    level: 7,
    playerA: { word: '拥抱', taboo: null },
    playerB: { options: ['拥抱', '牵手', '亲吻', '对视'] },
    timeLimit: null, isSwap: true, type: 'single'
  },
  {
    level: 8,
    playerA: { word: '默契', taboo: ['默', '契'] },
    playerB: { options: ['默契', '缘分', '心有灵犀', '天生一对', '命中注定', '一见钟情'] },
    timeLimit: 60, isSwap: false, type: 'single'
  }
];

function getLevel(n) {
  const idx = n - 1;
  if (idx < 0 || idx >= LEVELS.length) return null;
  return LEVELS[idx];
}

function checkAnswer(level, answer, roundIndex) {
  if (level.type === 'double') {
    if (typeof roundIndex !== 'number' || roundIndex < 0 || roundIndex >= level.rounds.length) {
      return false;
    }
    const correct = level.rounds[roundIndex].playerB.options[0];
    return answer === correct;
  }
  const correct = level.playerB.options[0];
  return answer === correct;
}

module.exports = { LEVELS, getLevel, checkAnswer };
