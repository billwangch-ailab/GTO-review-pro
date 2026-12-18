window.GTOTrainer = {
    timerInterval: null,
    timeLeft: 0,
    currentQuestion: null,
    score: 0,
    total: 0,
    streak: 0,
    _initialized: false,

    init: function() {
        if (this._initialized) return;
        this._initialized = true;

        this.loadSettings();

        document.getElementById('btn-next')?.addEventListener('click', () => this.generateQuestion());
        document.getElementById('btn-bet')?.addEventListener('click', () => this.submitAnswer('bet'));
        document.getElementById('btn-check')?.addEventListener('click', () => this.submitAnswer('check'));
        document.getElementById('btn-raise')?.addEventListener('click', () => this.submitAnswer('raise'));
        document.getElementById('btn-call')?.addEventListener('click', () => this.submitAnswer('call'));
        document.getElementById('btn-fold')?.addEventListener('click', () => this.submitAnswer('fold'));
        
        document.getElementById('trainer-timer-setting')?.addEventListener('change', () => {
            this.saveSettings();
            const controls = document.querySelector('.trainer-controls');
            if (controls && !controls.classList.contains('hidden')) {
                this.startTimer();
            }
        });

        document.getElementById('trainer-mode-select')?.addEventListener('change', () => {
            this.saveSettings();
            this.generateQuestion();
        });

        // Add Keyboard Shortcuts
        document.addEventListener('keydown', (e) => {
            // Check if trainer is active and not in an input/textarea
            const trainerView = document.getElementById('trainer-view');
            if (!trainerView || trainerView.classList.contains('hidden')) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            const key = e.key.toLowerCase();
            const feedbackHidden = document.getElementById('trainer-feedback').classList.contains('hidden');

            if (feedbackHidden) {
                // Answering phase
                if (key === 'r') {
                    const btn = document.getElementById('btn-raise');
                    if (!btn.classList.contains('hidden')) btn.click();
                } else if (key === 'f') {
                    const btn = document.getElementById('btn-fold');
                    if (!btn.classList.contains('hidden')) btn.click();
                } else if (key === 'c') {
                    const callBtn = document.getElementById('btn-call');
                    const checkBtn = document.getElementById('btn-check');
                    if (callBtn && !callBtn.classList.contains('hidden')) callBtn.click();
                    else if (checkBtn && !checkBtn.classList.contains('hidden')) checkBtn.click();
                } else if (key === 'b') {
                    const btn = document.getElementById('btn-bet');
                    if (!btn.classList.contains('hidden')) btn.click();
                }
            } else {
                // Feedback phase
                if (key === ' ' || key === 'enter') {
                    e.preventDefault();
                    document.getElementById('btn-next').click();
                }
            }
        });
    },

    loadSettings: function() {
        const timerEl = document.getElementById('trainer-timer-setting');
        const modeEl = document.getElementById('trainer-mode-select');
        let timerVal = '600'; // Default: 60s (Thinker)
        let modeVal = 'squid_dynamic';

        const saved = localStorage.getItem('GTO_TRAINER_SETTINGS');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed.timerSetting && timerEl && [...timerEl.options].some(o => o.value === String(parsed.timerSetting))) {
                    timerVal = String(parsed.timerSetting);
                }
                if (parsed.trainerMode && modeEl && [...modeEl.options].some(o => o.value === String(parsed.trainerMode))) {
                    modeVal = String(parsed.trainerMode);
                }
            } catch (e) {}
        }

        if (timerEl) timerEl.value = timerVal;
        if (modeEl) modeEl.value = modeVal;
    },

    saveSettings: function() {
        const timerEl = document.getElementById('trainer-timer-setting');
        const modeEl = document.getElementById('trainer-mode-select');
        localStorage.setItem('GTO_TRAINER_SETTINGS', JSON.stringify({
            timerSetting: timerEl ? timerEl.value : '600',
            trainerMode: modeEl ? modeEl.value : 'squid_dynamic'
        }));
    },

    startTimer: function() {
        clearInterval(this.timerInterval);
        const timerBar = document.getElementById('timer-bar');
        const timerSettingEl = document.getElementById('trainer-timer-setting');
        const val = timerSettingEl ? timerSettingEl.value : '600';
        
        let durationTicks;
        if (val === 'smart') {
            if (!this.currentQuestion) durationTicks = 100;
            else if (this.currentQuestion.type === 'postflop') durationTicks = 150;
            else {
                const r = this.currentQuestion.raisePct || 0;
                const c = this.currentQuestion.callPct || 0;
                const f = this.currentQuestion.foldPct !== undefined ? this.currentQuestion.foldPct : (100 - r - c);
                if (r === 100 || c === 100 || f === 100) durationTicks = 40; // 4 seconds for pure decision
                else durationTicks = 150; // 15 seconds for mixed/hard
            }
        } else {
            durationTicks = parseInt(val, 10);
        }
        
        if (!timerBar) return;
        timerBar.style.transition = 'none';
        timerBar.style.width = '100%';
        timerBar.style.backgroundColor = 'var(--color-mixed)';

        if (durationTicks >= 999999) {
            timerBar.style.display = 'none'; // Hide timer for infinite
            return; // Don't start interval
        }
        timerBar.style.display = 'block';

        this.timeLeft = durationTicks;
        const totalTime = durationTicks;

        setTimeout(() => {
            timerBar.style.transition = 'width 0.1s linear, background-color 0.5s ease';
        }, 50);

        this.timerInterval = setInterval(() => {
            this.timeLeft--;
            const pct = (this.timeLeft / totalTime) * 100;
            timerBar.style.width = `${pct}%`;
            
            if (pct < 30) timerBar.style.backgroundColor = 'var(--color-raise)';
            else if (pct < 60) timerBar.style.backgroundColor = '#F59E0B';

            if (this.timeLeft <= 0) {
                clearInterval(this.timerInterval);
                this.submitAnswer('timeout');
            }
        }, 100);
    },

    generateQuestion: function() {
        if (!window.GTO.currentRanges) return;
        
        document.getElementById('trainer-feedback').classList.add('hidden');
        document.querySelector('.trainer-controls').classList.remove('hidden');

        document.getElementById('btn-bet').classList.add('hidden');
        document.getElementById('btn-check').classList.add('hidden');
        document.getElementById('btn-raise').classList.remove('hidden');
        document.getElementById('btn-call').classList.remove('hidden');
        document.getElementById('btn-fold').classList.remove('hidden');
        document.getElementById('trainer-board').classList.add('hidden');

        const squidContextEl = document.getElementById('trainer-squid-context');
        if (squidContextEl) {
            squidContextEl.innerHTML = '';
            squidContextEl.classList.add('hidden');
        }

        const modeSelect = document.getElementById('trainer-mode-select');
        const trainerMode = modeSelect ? modeSelect.value : 'squid_dynamic';

        if (trainerMode === 'all_random' && window.POSTFLOP_SCENARIOS && Math.random() < 0.2) {
            const pf = window.POSTFLOP_SCENARIOS[Math.floor(Math.random() * window.POSTFLOP_SCENARIOS.length)];
            this.currentQuestion = pf;
            
            document.getElementById('trainer-scenario').textContent = `POSTFLOP | ${pf.street}`;
            document.getElementById('trainer-hand-name').textContent = pf.scenario;

            window.GTO.renderCards('trainer-cards', [pf.hand]);
            window.GTO.renderCards('trainer-board', pf.board);
            document.getElementById('trainer-board').classList.remove('hidden');

            document.getElementById('btn-raise').classList.add('hidden');
            if (pf.facingBet === 0) {
                document.getElementById('btn-bet').classList.remove('hidden');
                document.getElementById('btn-check').classList.remove('hidden');
                document.getElementById('btn-call').classList.add('hidden');
            }

            this.startTimer();
            return;
        }

        const g = window.GTO;
        const currentRanges = g.currentRanges;
        const ranks = g.ranks;

        const gameTypes = Object.keys(currentRanges);
        const gType = (trainerMode === 'all_random')
            ? gameTypes[Math.floor(Math.random() * gameTypes.length)]
            : g.currentGameType;

        const actions = Object.keys(currentRanges[gType]);
        // Weight RFI (40%), VS_OPEN (45%), VS_3BET (15%) for realistic table frequency
        let act = actions[Math.floor(Math.random() * actions.length)];
        if (actions.includes('RFI') && actions.includes('VS_OPEN') && actions.includes('VS_3BET')) {
            const rAct = Math.random();
            act = rAct < 0.40 ? 'RFI' : (rAct < 0.85 ? 'VS_OPEN' : 'VS_3BET');
        }

        const allPositions = g.getPositionsForGameType ? g.getPositionsForGameType(gType) : Object.keys(currentRanges[gType][act]);
        // For VS_OPEN, Hero cannot be UTG (no prior opener); for RFI, Hero cannot be BB (BB gets a walk)
        let eligiblePositions = allPositions;
        if (act === 'VS_OPEN') eligiblePositions = allPositions.filter(p => p !== 'UTG');
        else if (act === 'RFI') eligiblePositions = allPositions.filter(p => p !== 'BB');
        const pos = eligiblePositions[Math.floor(Math.random() * eligiblePositions.length)];

        let openerPos = null;
        if (act === 'VS_OPEN' || act === 'VS_3BET') {
            const validOpp = g.getValidOpponentPositions ? g.getValidOpponentPositions(gType, pos, act) : [];
            if (validOpp.length > 0) {
                openerPos = validOpp[Math.floor(Math.random() * validOpp.length)];
            }
        }

        // Determine Squid context for this question
        const squidEnabled = (trainerMode === 'squid_dynamic') ? true : g.squidEnabled;
        const tableSize = g.getTableSize ? g.getTableSize(gType) : 10;
        const squidCount = Math.min(Math.max(1, g.squidCount || 8), tableSize - 1);
        let heroHasSquid = g.heroHasSquid;
        let openerHasSquid = g.openerHasSquid;
        let squidRemaining = Math.min(Math.max(1, g.squidRemaining || 4), squidCount);

        if (squidEnabled && trainerMode !== 'squid_locked') {
            // Randomize remaining squids (1..squidCount) & safe status with bias toward hunting spots
            squidRemaining = 1 + Math.floor(Math.random() * squidCount);
            heroHasSquid = Math.random() < 0.32;
            openerHasSquid = Math.random() < 0.45;
        }

        const ctx = {
            gameType: gType,
            action: act,
            position: pos,
            openerPosition: openerPos,
            squidEnabled,
            squidCount,
            squidPenalty: g.squidPenalty,
            heroHasSquid,
            openerHasSquid,
            squidRemaining,
            startingStack: g.startingStack,
            bigBlind: g.bigBlind
        };

        const pureActions = [];
        const pureFolds = [];
        const mixedHands = [];
        const stratCache = {};

        for (let r1 = 0; r1 < ranks.length; r1++) {
            for (let r2 = 0; r2 < ranks.length; r2++) {
                let h = '';
                if (r1 === r2) h = ranks[r1] + ranks[r2];
                else if (r1 < r2) h = ranks[r1] + ranks[r2] + 's';
                else h = ranks[r2] + ranks[r1] + 'o';

                const s = g.getHandStrategy(h, ctx);
                stratCache[h] = s;
                if (s.raise === 100 || s.call === 100) pureActions.push(h);
                else if (s.fold === 100) pureFolds.push(h);
                else mixedHands.push(h);
            }
        }

        let targetCategory = [];
        const rand = Math.random();

        if (rand < 0.60 && mixedHands.length > 0) targetCategory = mixedHands;
        else if (rand < 0.85 && pureActions.length > 0) targetCategory = pureActions;
        else if (pureFolds.length > 0) targetCategory = pureFolds;
        else targetCategory = [...pureActions, ...pureFolds, ...mixedHands];

        const hand = targetCategory[Math.floor(Math.random() * targetCategory.length)];
        const strat = stratCache[hand];
        const metrics = g.getSquidMetrics(ctx);

        this.currentQuestion = {
            gameType: gType,
            action: act,
            position: pos,
            openerPosition: openerPos,
            hand: hand,
            raisePct: strat.raise,
            callPct: strat.call,
            foldPct: strat.fold,
            totalEvBB: strat.totalEvBB,
            totalEvPts: strat.totalEvPts,
            squidDeltaBB: strat.squidDeltaBB,
            tacticalHint: strat.tacticalHint,
            squidMetrics: metrics,
            type: 'preflop'
        };

        const posLbl = g.getPositionLabel ? g.getPositionLabel(pos) : pos;
        const oppLbl = openerPos && g.getPositionLabel ? g.getPositionLabel(openerPos) : openerPos;
        const effBB = (g.startingStack / (g.bigBlind > 0 ? g.bigBlind : 10)).toFixed(0);
        const tableTag = gType === '10MAX' ? '10-Max' : (gType === '9MAX' ? '9-Max' : (gType === '6MAX' ? '6-Max' : gType));

        let spotText = `${tableTag} (${effBB}BB) | ${posLbl} RFI`;
        if (act === 'VS_OPEN' && oppLbl) spotText = `${tableTag} (${effBB}BB) | ${posLbl} vs ${oppLbl} Open`;
        else if (act === 'VS_3BET' && oppLbl) spotText = `${tableTag} (${effBB}BB) | ${posLbl} vs ${oppLbl} 3-Bet`;

        document.getElementById('trainer-scenario').textContent = spotText;
        document.getElementById('trainer-hand-name').textContent = hand;

        // Render Squid Context Pills on Trainer Board
        if (squidContextEl && metrics.enabled) {
            const urgentClass = metrics.remaining <= 2 ? 'urgent' : '';
            const heroPillClass = metrics.heroHasSquid ? 'safe' : 'hunting';
            const heroPillText = metrics.heroHasSquid ? 'Hero: 已上岸' : 'Hero: 未上岸 (搶魷魚)';
            let pillsHtml = `
                <span class="trainer-squid-pill ${urgentClass}">🦑 剩 ${metrics.remaining}/${metrics.totalSquids} 條 (${metrics.unSquiddedPlayers}人搶${metrics.remaining}條 · ${metrics.swingPts.toFixed(0)}點)</span>
                <span class="trainer-squid-pill ${heroPillClass}">${heroPillText}</span>
            `;
            if ((act === 'VS_OPEN' || act === 'VS_3BET') && oppLbl) {
                const oppPillClass = metrics.openerHasSquid ? 'safe' : 'hunting';
                const oppPillText = metrics.openerHasSquid
                    ? `對手 ${oppLbl}: 已上岸 (偏緊)`
                    : `對手 ${oppLbl}: 未上岸 (偏寬)`;
                pillsHtml += `<span class="trainer-squid-pill ${oppPillClass}">${oppPillText}</span>`;
            }
            squidContextEl.innerHTML = pillsHtml;
            squidContextEl.classList.remove('hidden');
        }

        const suits = ['♠', '♥', '♦', '♣'];
        let s1 = suits[Math.floor(Math.random() * suits.length)];
        let s2 = suits[Math.floor(Math.random() * suits.length)];
        if (hand.endsWith('s')) s2 = s1;
        else if (hand.length === 3 || hand.length === 2) {
            while (s1 === s2) s2 = suits[Math.floor(Math.random() * suits.length)];
        }

        window.GTO.renderCards('trainer-cards', [hand[0]+s1, hand[1]+s2]);
        this.startTimer();
    },

    submitAnswer: function(userAction) {
        if (!this.currentQuestion) return;
        clearInterval(this.timerInterval);
        
        this.total++;
        let isCorrect = false;
        let correctStr = '';

        if (this.currentQuestion.type === 'postflop') {
            if (userAction === 'timeout') {
                correctStr = `Time's up! Correct action was ${this.currentQuestion.correctAction}.`;
            } else {
                isCorrect = (userAction === this.currentQuestion.correctAction);
                correctStr = this.currentQuestion.feedback;
            }
            window.GTO.recordMistake(`Postflop_${this.currentQuestion.street}`, this.currentQuestion.hand, isCorrect);
        } else {
            const q = this.currentQuestion;
            const raisePct = q.raisePct || 0;
            const callPct = q.callPct || 0;
            const foldPct = q.foldPct !== undefined ? q.foldPct : (100 - raisePct - callPct);
            const freqSummary = `Raise ${raisePct}% / Call ${callPct}% / Fold ${foldPct}%`;

            if (userAction === 'timeout') {
                correctStr = `時間到！正確頻率為 ${freqSummary}`;
            } else {
                const actionMap = { raise: raisePct, call: callPct, fold: foldPct };
                const chosenPct = actionMap[userAction] || 0;
                if (chosenPct > 0) isCorrect = true;
                if (raisePct === 100) correctStr = 'Raise 100%';
                else if (callPct === 100) correctStr = 'Call 100%';
                else if (foldPct === 100) correctStr = 'Fold 100%';
                else correctStr = `混合頻率（${freqSummary}）`;
            }

            const evInfo = q.totalEvBB > 0
                ? `｜EV: +${q.totalEvBB.toFixed(2)} BB (+${q.totalEvPts.toFixed(0)} 點${q.squidDeltaBB > 0 ? `，含魷魚 +${q.squidDeltaBB.toFixed(2)} BB` : ''})`
                : '';
            const hintInfo = q.tacticalHint ? ` ${q.tacticalHint}` : '';
            correctStr = `${correctStr}${evInfo}${hintInfo}`;

            const oppPart = q.openerPosition ? `_vs${q.openerPosition}` : '';
            const squidPart = q.squidMetrics?.enabled ? `_Squid(${q.squidMetrics.remaining}/${q.squidMetrics.totalSquids})` : '';
            const scenarioId = `${q.gameType}_${q.position}_${q.action}${oppPart}${squidPart}`;
            window.GTO.recordMistake(scenarioId, q.hand, isCorrect);
        }

        if (isCorrect) {
            this.score++;
            this.streak++;
        } else {
            this.streak = 0;
        }

        document.getElementById('trainer-score').textContent = this.score;
        document.getElementById('trainer-total').textContent = this.total;
        
        const streakBoard = document.getElementById('streak-board');
        if (this.streak > 0) {
            streakBoard.classList.remove('hidden');
            document.getElementById('trainer-streak').textContent = this.streak;
        } else {
            streakBoard.classList.add('hidden');
        }

        document.querySelector('.trainer-controls').classList.add('hidden');
        const feedbackEl = document.getElementById('trainer-feedback');
        feedbackEl.classList.remove('hidden');
        
        if (isCorrect) {
            feedbackEl.className = 'trainer-feedback correct';
            document.getElementById('feedback-title').textContent = '✅ Correct!';
            document.getElementById('feedback-desc').textContent = this.currentQuestion.type === 'postflop' ? correctStr : `${this.currentQuestion.hand} 建議策略：${correctStr}`;
        } else {
            feedbackEl.className = 'trainer-feedback incorrect';
            document.getElementById('feedback-title').textContent = userAction === 'timeout' ? '⏰ Timeout!' : '❌ Incorrect!';
            document.getElementById('feedback-desc').textContent = this.currentQuestion.type === 'postflop' ? correctStr : `${this.currentQuestion.hand} 正確策略：${correctStr}`;
        }
    }
};

document.addEventListener('DOMContentLoaded', () => { if (window.GTO) window.GTOTrainer.init(); });
