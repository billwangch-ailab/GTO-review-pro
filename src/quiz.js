window.GTOQuiz = {
    score: 0,
    total: 0,
    currentQuestion: null,
    selectedCategory: 'all',
    questionQueue: [],
    _initialized: false,

    CATEGORY_LABELS: {
        outs: '🎯 Outs & 42 法則',
        pot_odds: '💰 底池賠率',
        bluff_mdf: '🎭 詐唬 & MDF',
        combo_equity: '🃏 組合數 & 勝率',
        concepts: '💡 實戰口訣 & 魷魚局'
    },

    init: function() {
        if (this._initialized) return;
        this._initialized = true;

        document.getElementById('btn-quiz-next')?.addEventListener('click', () => this.generateQuestion());
        document.getElementById('quiz-category-select')?.addEventListener('change', (e) => {
            this.selectedCategory = e.target.value;
            this.questionQueue = [];
            this.generateQuestion();
        });
        document.getElementById('btn-quiz-open-cheatsheet')?.addEventListener('click', () => {
            document.getElementById('nav-cheatsheet')?.click();
        });
    },

    getFilteredPool: function() {
        if (!window.QUIZ_QUESTIONS) return [];
        if (this.selectedCategory === 'all') return window.QUIZ_QUESTIONS;
        return window.QUIZ_QUESTIONS.filter(q => q.category === this.selectedCategory);
    },

    refillQueue: function() {
        const pool = [...this.getFilteredPool()];
        // Fisher-Yates shuffle
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        // Avoid repeating the exact same question back-to-back across refills
        if (this.currentQuestion && pool.length > 1 && pool[0].id === this.currentQuestion.id) {
            [pool[0], pool[pool.length - 1]] = [pool[pool.length - 1], pool[0]];
        }
        this.questionQueue = pool;
    },

    generateQuestion: function() {
        const pool = this.getFilteredPool();
        if (pool.length === 0) return;

        document.getElementById('quiz-feedback')?.classList.add('hidden');

        if (this.questionQueue.length === 0) {
            this.refillQueue();
        }
        const q = this.questionQueue.shift();
        this.currentQuestion = q;

        const catBadge = document.getElementById('quiz-category-badge');
        if (catBadge) {
            catBadge.textContent = this.CATEGORY_LABELS[q.category] || '撲克測驗';
        }

        const scenarioEl = document.getElementById('quiz-scenario');
        if (scenarioEl) scenarioEl.textContent = q.scenario;

        const qTextEl = document.getElementById('quiz-question-text');
        if (qTextEl) qTextEl.textContent = q.question;

        const boardEl = document.getElementById('quiz-board');
        if (q.board && q.board.length > 0) {
            boardEl?.classList.remove('hidden');
            window.GTO.renderCards('quiz-board', q.board);
        } else {
            if (boardEl) {
                boardEl.innerHTML = '';
                boardEl.classList.add('hidden');
            }
        }

        const handEl = document.getElementById('quiz-hand');
        if (q.hand) {
            handEl?.classList.remove('hidden');
            window.GTO.renderCards('quiz-hand', [q.hand]);
        } else {
            if (handEl) {
                handEl.innerHTML = '';
                handEl.classList.add('hidden');
            }
        }

        const optsContainer = document.getElementById('quiz-options');
        if (!optsContainer) return;
        optsContainer.innerHTML = '';

        q.options.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-btn';
            btn.dataset.idx = idx;
            btn.textContent = opt;
            btn.onclick = () => this.submitAnswer(idx);
            optsContainer.appendChild(btn);
        });
    },

    submitAnswer: function(idx) {
        if (!this.currentQuestion) return;
        this.total++;
        const isCorrect = (idx === this.currentQuestion.correctIndex);

        if (isCorrect) this.score++;

        const scoreEl = document.getElementById('quiz-score');
        const totalEl = document.getElementById('quiz-total');
        if (scoreEl) scoreEl.textContent = this.score;
        if (totalEl) totalEl.textContent = this.total;

        document.querySelectorAll('.quiz-btn').forEach(b => {
            b.disabled = true;
            const bIdx = parseInt(b.dataset.idx, 10);
            if (bIdx === this.currentQuestion.correctIndex) {
                b.classList.add('is-correct');
            } else if (bIdx === idx && !isCorrect) {
                b.classList.add('is-wrong');
            }
        });

        const fb = document.getElementById('quiz-feedback');
        if (fb) {
            fb.classList.remove('hidden');
            fb.className = 'trainer-feedback ' + (isCorrect ? 'correct' : 'incorrect');
        }
        const titleEl = document.getElementById('quiz-feedback-title');
        const descEl = document.getElementById('quiz-feedback-desc');
        if (titleEl) titleEl.textContent = isCorrect ? '✅ 答對了！' : '❌ 答錯了！';
        if (descEl) descEl.textContent = this.currentQuestion.feedback;
    }
};

document.addEventListener('DOMContentLoaded', () => { if (window.GTO) window.GTOQuiz.init(); });
