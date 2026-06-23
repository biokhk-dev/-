/* ==========================================================================
   Emoji Random Selector - Main Application Script
   ========================================================================== */

// 1. A rich array of cute emojis (animals, fruits, desserts, expressions, items)
const EMOJI_LIST = [
    "🦁", "🐱", "🐶", "🦊", "🐻", "🐼", "🐨", "🐯", "🐰", "🐹", 
    "🐭", "🐸", "🐷", "🐣", "🐧", "🦄", "🐝", "🐙", "🐬", "🦖",
    "🍎", "🍓", "🍒", "🍑", "🍋", "🍉", "🍇", "🥑", "🥕", "🍄",
    "🍪", "🍩", "🍦", "🍰", "🧁", "🍔", "🍕", "🍟", "🍙", "🍡",
    "🌟", "🌈", "🎈", "🎀", "🧸", "🍀", "💎", "🔮", "🔥", "⚡️",
    "💖", "👻", "👽", "🤖", "🎨", "🚀", "🎸", "⚽️", "🧩", "🛹"
];

// 2. Pastel colors for card backgrounds (matching style.css CSS variables)
const PASTEL_COLORS = [
    "var(--pastel-yellow)",
    "var(--pastel-pink)",
    "var(--pastel-blue)",
    "var(--pastel-green)",
    "var(--pastel-purple)",
    "var(--pastel-orange)"
];

// 3. Sample names to load initially or when clicking "샘플 로드"
const SAMPLE_NAMES = [
    "라이언", "어피치", "무지", "네오", "프로도", "제이지", "튜브", "콘",
    "춘식이", "제이알", "레오", "샐리", "초코", "코니", "브라운", "문"
];

// 4. Application State
let state = {
    students: [],           // Array of student objects: { id, name, emoji, bgColor, isDrawn }
    drawnHistory: [],       // Array of history objects: { timestamp, winners: [...] }
    isDrawing: false        // Lock during drawing animation
};

// ==========================================================================
// Helper Functions
// ==========================================================================

// String hashing to consistently map name -> emoji & background color
function getHashValue(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
}

// Generate student object from name
function createStudent(name) {
    const cleanedName = name.trim();
    const hash = getHashValue(cleanedName);
    const emoji = EMOJI_LIST[hash % EMOJI_LIST.length];
    const bgColor = PASTEL_COLORS[hash % PASTEL_COLORS.length];
    return {
        id: 'student_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        name: cleanedName,
        emoji: emoji,
        bgColor: bgColor,
        isDrawn: false
    };
}

// Format timestamp to cute Korean format (hh:mm:ss)
function formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
}

// ==========================================================================
// DOM Elements
// ==========================================================================
const elNamesTextarea = document.getElementById('student-names');
const elBtnLoadSample = document.getElementById('btn-load-sample');
const elBtnClearNames = document.getElementById('btn-clear-names');
const elBtnMinus = document.getElementById('btn-minus');
const elBtnPlus = document.getElementById('btn-plus');
const elPickCountInput = document.getElementById('pick-count');
const elPreventDuplicate = document.getElementById('prevent-duplicate');
const elBtnDraw = document.getElementById('btn-draw');
const elHistoryList = document.getElementById('history-list');
const elBtnClearHistory = document.getElementById('btn-clear-history');
const elTotalCount = document.getElementById('total-count');
const elRemainingCount = document.getElementById('remaining-count');
const elBtnResetPool = document.getElementById('btn-reset-pool');
const elCardsGrid = document.getElementById('cards-grid');
const elEmptyState = document.getElementById('empty-state');
const elWinnerOverlay = document.getElementById('winner-overlay');
const elWinnerCardsContainer = document.getElementById('winner-cards-container');
const elBtnCloseWinner = document.getElementById('btn-close-winner');

// ==========================================================================
// Core Render Logic
// ==========================================================================

// Parse names from textarea, update state, and render grid
function updateStudentListFromInput() {
    const rawText = elNamesTextarea.value;
    // Split by newlines, commas, or slashes
    const names = rawText
        .split(/[\n,\/]+/)
        .map(n => n.trim())
        .filter(n => n.length > 0);

    // Keep existing student states (isDrawn) if name matches, else create new
    const newStudents = names.map(name => {
        const existing = state.students.find(s => s.name === name);
        if (existing) {
            return existing;
        } else {
            return createStudent(name);
        }
    });

    state.students = newStudents;
    saveToLocalStorage();
    renderGrid();
    updateStats();
}

// Render grid cards
function renderGrid() {
    elCardsGrid.innerHTML = '';
    
    if (state.students.length === 0) {
        elEmptyState.style.display = 'flex';
        elCardsGrid.style.display = 'none';
        return;
    }

    elEmptyState.style.display = 'none';
    elCardsGrid.style.display = 'grid';

    state.students.forEach(student => {
        const card = document.createElement('div');
        card.className = 'student-card';
        card.id = student.id;
        card.style.backgroundColor = student.bgColor;
        
        if (student.isDrawn) {
            card.classList.add('drawn-out');
        }

        // Toggle drawn status manually by clicking cards
        card.addEventListener('click', () => {
            if (state.isDrawing) return;
            student.isDrawn = !student.isDrawn;
            saveToLocalStorage();
            renderGrid();
            updateStats();
        });

        card.innerHTML = `
            <div class="student-emoji">${student.emoji}</div>
            <div class="student-name">${student.name}</div>
        `;
        elCardsGrid.appendChild(card);
    });
}

// Update counts at header
function updateStats() {
    const total = state.students.length;
    const drawn = state.students.filter(s => s.isDrawn).length;
    const remaining = total - drawn;

    elTotalCount.textContent = total;
    elRemainingCount.textContent = remaining;

    // Validate pick count bounds
    const currentVal = parseInt(elPickCountInput.value) || 1;
    if (elPreventDuplicate.checked && currentVal > remaining && remaining > 0) {
        elPickCountInput.value = remaining;
    }
}

// Render history records
function renderHistory() {
    elHistoryList.innerHTML = '';
    
    if (state.drawnHistory.length === 0) {
        elHistoryList.innerHTML = '<li class="history-empty">아직 추첨 이력이 없습니다.</li>';
        return;
    }

    state.drawnHistory.forEach((record, index) => {
        const li = document.createElement('li');
        li.className = 'history-item';
        
        const winnersText = record.winners.map(w => `${w.emoji} ${w.name}`).join(', ');
        
        li.innerHTML = `
            <div class="history-item-left">
                <span class="history-winner-badge">${state.drawnHistory.length - index}회차</span>
                <span>${winnersText}</span>
            </div>
            <span class="history-time">${record.timestamp}</span>
        `;
        elHistoryList.appendChild(li);
    });
}

// ==========================================================================
// Drawing Logic & Animations
// ==========================================================================

function startDrawing() {
    if (state.isDrawing || state.students.length === 0) return;

    const pickCount = parseInt(elPickCountInput.value) || 1;
    const preventDup = elPreventDuplicate.checked;
    
    // Filter candidate pool
    const candidates = preventDup 
        ? state.students.filter(s => !s.isDrawn)
        : [...state.students];

    if (candidates.length === 0) {
        alert("추첨 가능한 남은 학생이 없습니다! 추첨 풀을 리셋하거나 학생을 추가해 주세요.");
        return;
    }

    if (pickCount > candidates.length) {
        alert(`설정한 인원(${pickCount}명)이 선택 가능한 남은 학생 수(${candidates.length}명)보다 많습니다!`);
        return;
    }

    // Lock UI state
    state.isDrawing = true;
    toggleControlsDisabled(true);

    // Determine Winners in advance (fair draw)
    const shuffledPool = [...candidates].sort(() => Math.random() - 0.5);
    const winners = shuffledPool.slice(0, pickCount);

    // Dynamic easing shuffle intervals (speed ramps up then slows down for suspense)
    const shuffleSteps = 22;
    let currentStep = 0;
    const baseGridCards = Array.from(elCardsGrid.querySelectorAll('.student-card:not(.drawn-out)'));
    
    if (baseGridCards.length === 0) {
        // Fallback safety if DOM differs from state
        endDrawingSequence(winners);
        return;
    }

    function runShuffleStep() {
        // Clear previous highlights
        baseGridCards.forEach(c => c.classList.remove('active-shuffle'));

        // Highlight random active card
        const randIndex = Math.floor(Math.random() * baseGridCards.length);
        baseGridCards[randIndex].classList.add('active-shuffle');

        currentStep++;

        if (currentStep < shuffleSteps) {
            // Easing calculation: slow -> fast -> slow
            let nextDelay = 50; // default fast speed
            if (currentStep < 5) {
                // start slightly slower
                nextDelay = 180 - (currentStep * 30);
            } else if (currentStep > shuffleSteps - 7) {
                // slow down at the end for tension
                const finalPhase = currentStep - (shuffleSteps - 7);
                nextDelay = 50 + (finalPhase * finalPhase * 40);
            }
            
            setTimeout(runShuffleStep, nextDelay);
        } else {
            // Shake the screen/stage slightly on final select
            elCardsGrid.classList.add('shake-element');
            
            setTimeout(() => {
                elCardsGrid.classList.remove('shake-element');
                // Remove all shuffle styling
                baseGridCards.forEach(c => c.classList.remove('active-shuffle'));
                
                // End sequence and show winners
                endDrawingSequence(winners);
            }, 600);
        }
    }

    runShuffleStep();
}

function endDrawingSequence(winners) {
    // 1. Mark winners as drawn in State
    if (elPreventDuplicate.checked) {
        winners.forEach(winner => {
            const student = state.students.find(s => s.id === winner.id);
            if (student) student.isDrawn = true;
        });
    }

    // 2. Add to History
    const record = {
        timestamp: formatTime(new Date()),
        winners: winners.map(w => ({ name: w.name, emoji: w.emoji }))
    };
    state.drawnHistory.unshift(record); // Add to front of history

    // 3. Save & update view
    saveToLocalStorage();
    renderGrid();
    updateStats();
    renderHistory();

    // 4. Setup modal celebration elements
    elWinnerCardsContainer.innerHTML = '';
    winners.forEach(winner => {
        const cardClone = document.createElement('div');
        cardClone.className = 'student-card';
        cardClone.style.backgroundColor = winner.bgColor;
        cardClone.innerHTML = `
            <div class="student-emoji">${winner.emoji}</div>
            <div class="student-name">${winner.name}</div>
        `;
        elWinnerCardsContainer.appendChild(cardClone);
    });

    // 5. Open Modal & Fire Confetti
    elWinnerOverlay.classList.add('show');
    
    // Confetti explosion bursts
    const end = Date.now() + 1500;
    
    // Confetti animation frame
    (function frame() {
        confetti({
            particleCount: 4,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#FEE500', '#3C1E1E', '#F8BBD0', '#B3E5FC', '#C8E6C9']
        });
        confetti({
            particleCount: 4,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#FEE500', '#3C1E1E', '#F8BBD0', '#B3E5FC', '#C8E6C9']
        });

        if (Date.now() < end) {
            requestAnimationFrame(frame);
        }
    }());

    // Unlock UI
    state.isDrawing = false;
    toggleControlsDisabled(false);
}

// Disable/Enable control buttons during drawing
function toggleControlsDisabled(disabled) {
    elNamesTextarea.disabled = disabled;
    elBtnLoadSample.disabled = disabled;
    elBtnClearNames.disabled = disabled;
    elBtnMinus.disabled = disabled;
    elBtnPlus.disabled = disabled;
    elPickCountInput.disabled = disabled;
    elPreventDuplicate.disabled = disabled;
    elBtnDraw.disabled = disabled;
    elBtnResetPool.disabled = disabled;
    elBtnClearHistory.disabled = disabled;
    
    if (disabled) {
        elBtnDraw.style.opacity = '0.6';
        elBtnDraw.style.cursor = 'not-allowed';
    } else {
        elBtnDraw.style.opacity = '1';
        elBtnDraw.style.cursor = 'pointer';
    }
}

// ==========================================================================
// Local Storage Persistence
// ==========================================================================
function saveToLocalStorage() {
    localStorage.setItem('emoji_random_selector_state', JSON.stringify({
        textareaVal: elNamesTextarea.value,
        students: state.students,
        drawnHistory: state.drawnHistory,
        pickCount: elPickCountInput.value,
        preventDuplicate: elPreventDuplicate.checked
    }));
}

function loadFromLocalStorage() {
    const raw = localStorage.getItem('emoji_random_selector_state');
    if (raw) {
        try {
            const data = JSON.parse(raw);
            elNamesTextarea.value = data.textareaVal || '';
            state.students = data.students || [];
            state.drawnHistory = data.drawnHistory || [];
            elPickCountInput.value = data.pickCount || 1;
            elPreventDuplicate.checked = data.preventDuplicate !== undefined ? data.preventDuplicate : true;
        } catch (e) {
            console.error("Local storage parsing failed, resetting data.", e);
        }
    }
}

// ==========================================================================
// Event Listeners & Bootstrapping
// ==========================================================================

function init() {
    loadFromLocalStorage();

    // Event: Textarea edits
    elNamesTextarea.addEventListener('input', updateStudentListFromInput);

    // Event: Load Sample names
    elBtnLoadSample.addEventListener('click', () => {
        elNamesTextarea.value = SAMPLE_NAMES.join(', ');
        updateStudentListFromInput();
    });

    // Event: Clear Names
    elBtnClearNames.addEventListener('click', () => {
        if (confirm("정말로 학생 명단을 전부 비우시겠습니까?")) {
            elNamesTextarea.value = '';
            state.students = [];
            saveToLocalStorage();
            renderGrid();
            updateStats();
        }
    });

    // Stepper buttons control
    elBtnMinus.addEventListener('click', () => {
        const val = Math.max(1, (parseInt(elPickCountInput.value) || 1) - 1);
        elPickCountInput.value = val;
        updateStats();
        saveToLocalStorage();
    });
    
    elBtnPlus.addEventListener('click', () => {
        const val = (parseInt(elPickCountInput.value) || 1) + 1;
        elPickCountInput.value = val;
        updateStats();
        saveToLocalStorage();
    });

    elPickCountInput.addEventListener('change', () => {
        let val = parseInt(elPickCountInput.value) || 1;
        if (val < 1) val = 1;
        elPickCountInput.value = val;
        updateStats();
        saveToLocalStorage();
    });

    elPreventDuplicate.addEventListener('change', () => {
        updateStats();
        saveToLocalStorage();
    });

    // Event: 추첨 풀 리셋 (Reset Pool)
    elBtnResetPool.addEventListener('click', () => {
        if (state.students.length === 0) return;
        state.students.forEach(s => s.isDrawn = false);
        saveToLocalStorage();
        renderGrid();
        updateStats();
    });

    // Event: Clear History
    elBtnClearHistory.addEventListener('click', () => {
        if (state.drawnHistory.length === 0) return;
        if (confirm("추첨 히스토리를 전부 삭제하시겠습니까?")) {
            state.drawnHistory = [];
            saveToLocalStorage();
            renderHistory();
        }
    });

    // Event: 추첨 시작
    elBtnDraw.addEventListener('click', startDrawing);

    // Event: Close winner modal
    elBtnCloseWinner.addEventListener('click', () => {
        elWinnerOverlay.classList.remove('show');
    });

    // Render initial views
    if (state.students.length > 0) {
        renderGrid();
        updateStats();
    } else {
        // Auto-load sample names if empty on first load
        elNamesTextarea.value = SAMPLE_NAMES.join(', ');
        updateStudentListFromInput();
    }
    renderHistory();
}

// Run bootstrapping once DOM is ready
document.addEventListener('DOMContentLoaded', init);
if (document.readyState === "interactive" || document.readyState === "complete") {
    init();
}
