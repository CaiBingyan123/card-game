// 遊戲卡牌數據
const cardEmojis = ['🍎', '🍌', '🍒', '🍊', '🍇', '🍓', '🥝', '🍉'];

// 遊戲狀態
let gameState = {
    cards: [],
    flipped: [],
    matched: [],
    moves: 0,
    difficulty: 'easy',
    gameActive: true,
    hintUsed: false
};

// 儲存最佳成績
const bestScores = {
    easy: localStorage.getItem('bestScore_easy') ? parseInt(localStorage.getItem('bestScore_easy')) : null,
    medium: localStorage.getItem('bestScore_medium') ? parseInt(localStorage.getItem('bestScore_medium')) : null,
    hard: localStorage.getItem('bestScore_hard') ? parseInt(localStorage.getItem('bestScore_hard')) : null
};

// 獲取難度配置
function getDifficultyConfig(difficulty) {
    const configs = {
        easy: { rows: 2, cols: 4, cards: 8 },
        medium: { rows: 3, cols: 4, cards: 12 },
        hard: { rows: 4, cols: 4, cards: 16 }
    };
    return configs[difficulty] || configs.easy;
}

// 初始化遊戲
function initGame(difficulty = 'easy') {
    gameState.difficulty = difficulty;
    gameState.cards = [];
    gameState.flipped = [];
    gameState.matched = [];
    gameState.moves = 0;
    gameState.gameActive = true;
    gameState.hintUsed = false;

    const config = getDifficultyConfig(difficulty);
    const cardSet = [];

    // 創建卡牌對
    for (let i = 0; i < config.cards / 2; i++) {
        cardSet.push(cardEmojis[i % cardEmojis.length]);
        cardSet.push(cardEmojis[i % cardEmojis.length]);
    }

    // 打亂卡牌
    gameState.cards = cardSet.sort(() => Math.random() - 0.5);

    // 渲染遊戲板
    renderBoard(difficulty);
    updateStats();
    clearMessage();
}

// 渲染遊戲板
function renderBoard(difficulty) {
    const gameBoard = document.getElementById('gameBoard');
    gameBoard.innerHTML = '';

    const config = getDifficultyConfig(difficulty);
    gameBoard.style.gridTemplateColumns = `repeat(${config.cols}, 1fr)`;

    gameState.cards.forEach((emoji, index) => {
        const card = document.createElement('button');
        card.className = 'card';
        card.dataset.index = index;
        card.textContent = '?';

        // 檢查是否已翻轉或匹配
        if (gameState.matched.includes(index)) {
            card.classList.add('matched');
            card.textContent = emoji;
        } else if (gameState.flipped.includes(index)) {
            card.classList.add('flipped');
            card.textContent = emoji;
        }

        card.addEventListener('click', () => flipCard(index));
        gameBoard.appendChild(card);
    });
}

// 翻牌
function flipCard(index) {
    // 檢查是否可以翻牌
    if (!gameState.gameActive) return;
    if (gameState.matched.includes(index)) return;
    if (gameState.flipped.includes(index)) return;
    if (gameState.flipped.length >= 2) return;

    // 翻牌
    gameState.flipped.push(index);

    if (gameState.flipped.length === 1) {
        // 只翻了一張牌
        renderBoard(gameState.difficulty);
    } else if (gameState.flipped.length === 2) {
        // 翻了兩張牌，檢查是否配對
        gameState.moves++;
        checkMatch();
    }
}

// 檢查是否配對
function checkMatch() {
    const [index1, index2] = gameState.flipped;
    const card1 = gameState.cards[index1];
    const card2 = gameState.cards[index2];

    if (card1 === card2) {
        // 配對成功
        gameState.matched.push(index1, index2);
        gameState.flipped = [];
        renderBoard(gameState.difficulty);
        updateStats();

        // 檢查是否完成遊戲
        if (gameState.matched.length === gameState.cards.length) {
            completeGame();
        } else {
            showMessage(`✨ 配對成功！`, 'success');
        }
    } else {
        // 配對失敗，延遲後翻回
        showMessage(`❌ 未配對，再試一次！`, 'error');
        gameState.gameActive = false;

        setTimeout(() => {
            gameState.flipped = [];
            gameState.gameActive = true;
            renderBoard(gameState.difficulty);
        }, 1500);
    }

    updateStats();
}

// 遊戲完成
function completeGame() {
    gameState.gameActive = false;
    showMessage(`🎉 恭喜！你用 ${gameState.moves} 次翻牌完成遊戲！`, 'success');

    // 更新最佳成績
    const currentBest = bestScores[gameState.difficulty];
    if (!currentBest || gameState.moves < currentBest) {
        bestScores[gameState.difficulty] = gameState.moves;
        localStorage.setItem(`bestScore_${gameState.difficulty}`, gameState.moves);
        showMessage(`🏆 新的最佳成績！`, 'success');
    }

    updateStats();
}

// 更新統計信息
function updateStats() {
    document.getElementById('moves').textContent = gameState.moves;
    document.getElementById('matches').textContent = gameState.matched.length / 2;

    const bestScore = bestScores[gameState.difficulty];
    document.getElementById('bestScore').textContent = bestScore ? bestScore : '-';
}

// 顯示提示
function showHint() {
    if (gameState.hintUsed) {
        showMessage('💡 已經使用過提示了！', 'error');
        return;
    }

    // 找到還未配對的卡牌
    const unmatched = gameState.cards
        .map((card, index) => ({ card, index }))
        .filter(item => !gameState.matched.includes(item.index));

    if (unmatched.length < 2) return;

    // 隨機選擇一對未配對的卡牌
    const randomPair = [];
    const firstCard = unmatched[Math.floor(Math.random() * unmatched.length)];
    randomPair.push(firstCard.index);

    // 找到匹配的卡牌
    const matchingCard = unmatched.find(
        item => item !== firstCard && item.card === firstCard.card
    );
    if (matchingCard) {
        randomPair.push(matchingCard.index);
    }

    // 高亮提示卡牌
    randomPair.forEach(index => {
        const card = document.querySelector(`[data-index="${index}"]`);
        if (card) {
            card.classList.add('hint');
            setTimeout(() => card.classList.remove('hint'), 500);
        }
    });

    gameState.hintUsed = true;
    document.getElementById('hintBtn').disabled = true;
    showMessage(`💡 提示已使用！配對數字標記高亮的卡牌`, 'success');
}

// 顯示消息
function showMessage(text, type = 'success') {
    const messageEl = document.getElementById('message');
    messageEl.textContent = text;
    messageEl.className = `message ${type}`;

    if (type === 'success' || type === 'error') {
        setTimeout(clearMessage, 3000);
    }
}

// 清除消息
function clearMessage() {
    const messageEl = document.getElementById('message');
    messageEl.textContent = '';
    messageEl.className = 'message';
}

// 事件監聽
document.getElementById('resetBtn').addEventListener('click', () => {
    initGame(gameState.difficulty);
});

document.getElementById('hintBtn').addEventListener('click', showHint);

// 難度選擇
document.querySelectorAll('.difficulty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const difficulty = btn.dataset.difficulty;
        initGame(difficulty);
    });
});

// 頁面載入時初始化遊戲
window.addEventListener('load', () => {
    initGame('easy');
});
