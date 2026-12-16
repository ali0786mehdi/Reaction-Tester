// ==========================================
// --- VIEW ROUTER ---
// ==========================================
function switchGame(gameName) {
    if (gameName !== 'reaction') cancelHiddenRound();
    document.querySelectorAll('.game-view').forEach(view => {
        view.classList.remove('active');
        view.classList.add('hidden');
    });

    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    const selectedView = document.getElementById(`view-${gameName}`);
    selectedView.classList.remove('hidden');
    selectedView.classList.add('active');

    document.getElementById(`btn-${gameName}`).classList.add('active');
}

// ==========================================
// --- REACTION TESTER LOGIC ---
// ==========================================

const elements = {
    playArea: document.getElementById('play-area'),
    target: document.getElementById('target'),
    overlay: document.getElementById('message-overlay'),
    mainMessage: document.getElementById('main-message'),
    subMessage: document.getElementById('sub-message'),
    roundDisplay: document.getElementById('round-display'),
    avgTimeDisplay: document.getElementById('average-time'),
    bestTimeDisplay: document.getElementById('best-time')
};

const state = {
    status: 'start', 
    currentRound: 0,
    maxRounds: 5,
    reactionTimes: [],
    startTime: 0,
    timeoutId: null
};

if (elements.overlay) {
    elements.overlay.addEventListener('pointerdown', e => {
        if (e.isPrimary && e.button === 0) handleOverlayClick(e);
    });
    elements.overlay.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) handleOverlayClick(e);
        }
    });
}
if (elements.playArea) elements.playArea.addEventListener('pointerdown', handleEarlyClick);
if (elements.target) elements.target.addEventListener('pointerdown', handleTargetClick);


// Time spent in a different view should never become a reaction score.
function cancelHiddenRound() {
    if (state.status !== 'waiting' && state.status !== 'ready') return;
    clearTimeout(state.timeoutId);
    elements.target.classList.add('hidden');
    state.status = 'start';
    showOverlay('Round interrupted', 'Click to retry this round');
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelHiddenRound();
});

function handleOverlayClick(e) {
    e.stopPropagation(); 
    if (state.status === 'start' || state.status === 'finished') {
        resetGameStatsIfNeeded();
        startRound();
    }
}

function startRound() {
    state.status = 'waiting';
    elements.overlay.classList.add('hidden');
    elements.target.classList.add('hidden');
    elements.roundDisplay.innerText = `${state.currentRound + 1}/${state.maxRounds}`;

    const delay = Math.floor(Math.random() * 2500) + 1000;
    state.timeoutId = setTimeout(() => {
        spawnTarget();
    }, delay);
}

function spawnTarget() {
    state.status = 'ready';
    elements.target.classList.remove('hidden');
    const maxX = elements.playArea.clientWidth - elements.target.clientWidth;
    const maxY = elements.playArea.clientHeight - elements.target.clientHeight;
    
    const randomX = Math.floor(Math.random() * maxX);
    const randomY = Math.floor(Math.random() * maxY);

    elements.target.style.left = `${randomX}px`;
    elements.target.style.top = `${randomY}px`;
    state.startTime = performance.now();
}

function handleTargetClick(e) {
    if (!e.isPrimary || e.button !== 0) return;
    e.stopPropagation(); 
    if (state.status !== 'ready') return;

    const endTime = performance.now();
    const reactionTime = (endTime - state.startTime) / 1000; 

    elements.target.classList.add('hidden');
    state.reactionTimes.push(reactionTime);
    state.currentRound++;

    updateDashboardStats();

    if (state.currentRound >= state.maxRounds) {
        endGame();
    } else {
        showOverlay(`Time: ${reactionTime.toFixed(3)}s`, "Click to start next round");
        state.status = 'start';
    }
}

function handleEarlyClick(e) {
    if (!e.isPrimary || e.button !== 0) return;
    if (state.status === 'waiting') {
        clearTimeout(state.timeoutId);
        showOverlay("Too Soon!", "You clicked before the target appeared.");
        elements.target.classList.add('hidden');
        state.status = 'start';
    }
}

function showOverlay(mainText, subText) {
    elements.mainMessage.innerText = mainText;
    elements.subMessage.innerText = subText;
    elements.overlay.classList.remove('hidden');
}

function updateDashboardStats() {
    const sum = state.reactionTimes.reduce((a, b) => a + b, 0);
    const avg = sum / state.reactionTimes.length;
    elements.avgTimeDisplay.innerText = `${avg.toFixed(3)}s`;

    const best = Math.min(...state.reactionTimes);
    elements.bestTimeDisplay.innerText = `${best.toFixed(3)}s`;
}

function renderRoundResults() {
    const times = state.reactionTimes;
    const best = Math.min(...times);
    const worst = Math.max(...times);
    const mean = times.reduce((sum, t) => sum + t, 0) / times.length;
    const scale = worst || 1;
    const list = document.getElementById('round-bars');
    list.replaceChildren();
    list.style.setProperty('--average', `${100 * mean / scale}%`);
    for (const [i, time] of times.entries()) {
        const row = document.createElement('li');
        const track = document.createElement('span');
        const bar = document.createElement('span');
        const rank = best === worst ? 'Tied' : time === best ? 'Best' : time === worst ? 'Worst' : '';
        bar.className = 'round-bar ' + rank.toLowerCase();
        bar.style.width = `${100 * time / scale}%`;
        track.className = 'round-track';
        track.append(bar);
        const label = document.createElement('span');
        label.textContent = `${time.toFixed(3)}s ${rank}`.trim();
        row.append(`Round ${i + 1}`, track, label);
        list.append(row);
    }
    document.getElementById('results-summary').textContent = `Dotted line: average ${mean.toFixed(3)}s`;
    document.getElementById('reaction-results').hidden = false;
}

function endGame() {
    renderRoundResults();
    state.status = 'finished';
    const finalAvg = elements.avgTimeDisplay.innerText;
    showOverlay("Test Complete", `Your average time was ${finalAvg}. Click to play again.`);
}

function resetGameStatsIfNeeded() {
    if (state.status === 'finished') {
        document.getElementById('reaction-results').hidden = true;
        state.currentRound = 0;
        state.reactionTimes = [];
        elements.avgTimeDisplay.innerText = "0.000s";
        elements.bestTimeDisplay.innerText = "0.000s";
        elements.roundDisplay.innerText = `1/${state.maxRounds}`;
    }
}
