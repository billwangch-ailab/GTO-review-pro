window.GTOTrainer = {
    timerInterval: null,
    timeLeft: 0,
    currentQuestion: null,
    score: 0,
    total: 0,
    streak: 0,
    postflopQueue: [],
    lastWeaknessKey: null,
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
        document.getElementById('btn-toggle-review-matrix')?.addEventListener('click', () => this.toggleReviewMatrix());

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

        // Keyboard Shortcuts
        document.addEventListener('keydown', (e) => {
            const trainerView = document.getElementById('trainer-view');
            if (!trainerView || trainerView.classList.contains('hidden')) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

            const key = e.key.toLowerCase();
            const feedbackHidden = document.getElementById('trainer-feedback').classList.contains('hidden');

            if (feedbackHidden) {
                if (key === 'r') {
                    const btn = document.getElementById('btn-raise');
                    if (btn && !btn.classList.contains('hidden')) btn.click();
                } else if (key === 'f') {
                    const btn = document.getElementById('btn-fold');
                    if (btn && !btn.classList.contains('hidden')) btn.click();
                } else if (key === 'c') {
                    const callBtn = document.getElementById('btn-call');
                    const checkBtn = document.getElementById('btn-check');
                    if (callBtn && !callBtn.classList.contains('hidden')) callBtn.click();
                    else if (checkBtn && !checkBtn.classList.contains('hidden')) checkBtn.click();
                } else if (key === 'b') {
                    const btn = document.getElementById('btn-bet');
                    if (btn && !btn.classList.contains('hidden')) btn.click();
                }
            } else {
                if (key === ' ' || key === 'enter') {
                    e.preventDefault();
                    document.getElementById('btn-next')?.click();
                } else if (key === 'm') {
                    const revBtn = document.getElementById('btn-toggle-review-matrix');
                    if (revBtn && !revBtn.classList.contains('hidden')) revBtn.click();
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
            else if (this.currentQuestion.type === 'postflop') durationTicks = 200;
            else {
                const r = this.currentQuestion.raisePct || 0;
                const c = this.currentQuestion.callPct || 0;
                const f = this.currentQuestion.foldPct !== undefined ? this.currentQuestion.foldPct : (100 - r - c);
                if (r === 100 || c === 100 || f === 100) durationTicks = 50;
                else durationTicks = 150;
            }
        } else {
            durationTicks = parseInt(val, 10);
        }

        if (!timerBar) return;
        timerBar.style.transition = 'none';
        timerBar.style.width = '100%';
        timerBar.style.backgroundColor = 'var(--color-mixed)';

        if (durationTicks >= 999999) {
            timerBar.style.display = 'none';
            return;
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

    resetFeedbackAndControls: function() {
        document.getElementById('trainer-feedback')?.classList.add('hidden');
        document.getElementById('trainer-review-wrap')?.classList.add('hidden');
        const revBtn = document.getElementById('btn-toggle-review-matrix');
        if (revBtn) {
            revBtn.classList.add('hidden');
            revBtn.textContent = '🗺️ 查看當下 13×13 範圍圖';
        }

        document.querySelector('.trainer-controls')?.classList.remove('hidden');
        document.getElementById('btn-bet')?.classList.add('hidden');
        document.getElementById('btn-check')?.classList.add('hidden');
        document.getElementById('btn-raise')?.classList.remove('hidden');
        document.getElementById('btn-call')?.classList.remove('hidden');
        document.getElementById('btn-fold')?.classList.remove('hidden');
        document.getElementById('trainer-board')?.classList.add('hidden');

        const handNameEl = document.getElementById('trainer-hand-name');
        if (handNameEl) handNameEl.classList.remove('is-scenario-desc');

        const squidContextEl = document.getElementById('trainer-squid-context');
        if (squidContextEl) {
            squidContextEl.innerHTML = '';
            squidContextEl.classList.add('hidden');
        }
    },

    nextPostflopScenario: function() {
        if (!window.POSTFLOP_SCENARIOS || window.POSTFLOP_SCENARIOS.length === 0) return null;
        if (this.postflopQueue.length === 0) {
            const copy = [...window.POSTFLOP_SCENARIOS];
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            if (this.currentQuestion?.type === 'postflop' && copy.length > 1 && copy[0].id === this.currentQuestion.id) {
                [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
            }
            this.postflopQueue = copy;
        }
        return this.postflopQueue.shift();
    },

    presentPostflopQuestion: function(pf, extraPill) {
        this.currentQuestion = pf;

        const catPart = pf.category ? ` · ${pf.category}` : '';
        const posPart = (pf.heroPos && pf.villainPos) ? ` (${pf.heroPos} vs ${pf.villainPos})` : '';
        document.getElementById('trainer-scenario').textContent = `POSTFLOP | ${pf.street}${catPart}${posPart}`;

        const handNameEl = document.getElementById('trainer-hand-name');
        if (handNameEl) {
            handNameEl.textContent = pf.scenario;
            handNameEl.classList.add('is-scenario-desc');
        }

        const squidContextEl = document.getElementById('trainer-squid-context');
        if (squidContextEl) {
            const effStack = pf.effectiveStack || 90;
            const pot = pf.pot || 10;
            const spr = (effStack / pot).toFixed(1);
            let pills = '';
            if (extraPill) pills += `<span class="trainer-squid-pill urgent">${extraPill}</span>`;
            pills += `<span class="trainer-squid-pill pf-pill">底池 ${pot} BB</span>`;
            pills += `<span class="trainer-squid-pill pf-pill">有效後手 ${effStack} BB · SPR ${spr}</span>`;
            if (pf.facingBet > 0) {
                const pct = Math.round((pf.facingBet / Math.max(1, pot - pf.facingBet)) * 100);
                pills += `<span class="trainer-squid-pill hunting">面對下注 ${pf.facingBet} BB (~${pct}% 池)</span>`;
            } else {
                pills += `<span class="trainer-squid-pill safe">輪到你行動 (未面對下注)</span>`;
            }
            if (pf.squidTag) {
                pills += `<span class="trainer-squid-pill urgent">${pf.squidTag}</span>`;
            }
            squidContextEl.innerHTML = pills;
            squidContextEl.classList.remove('hidden');
        }

        window.GTO.renderCards('trainer-cards', [pf.hand]);
        window.GTO.renderCards('trainer-board', pf.board);
        document.getElementById('trainer-board').classList.remove('hidden');

        if (pf.facingBet === 0) {
            document.getElementById('btn-bet').classList.remove('hidden');
            document.getElementById('btn-check').classList.remove('hidden');
            document.getElementById('btn-raise').classList.add('hidden');
            document.getElementById('btn-call').classList.add('hidden');
            document.getElementById('btn-fold').classList.add('hidden');
        } else {
            document.getElementById('btn-bet').classList.add('hidden');
            document.getElementById('btn-check').classList.add('hidden');
            document.getElementById('btn-raise').classList.remove('hidden');
            document.getElementById('btn-call').classList.remove('hidden');
            document.getElementById('btn-fold').classList.remove('hidden');
        }

        this.startTimer();
    },

    parseLegacyWeaknessMistake: function(m) {
        const g = window.GTO;
        if (m.meta) return m.meta;

        // Legacy postflop mistake format: "Postflop_Flop"
        if (m.scenario && m.scenario.startsWith('Postflop_') && window.POSTFLOP_SCENARIOS) {
            const match = window.POSTFLOP_SCENARIOS.find(pf => pf.hand === m.hand);
            if (match) return { type: 'postflop', postflopId: match.id };
            return null;
        }

        // Legacy preflop format: "10MAX_BTN_VS_OPEN_vsCO_Squid(4/8)"
        const parts = (m.scenario || '').split('_');
        let gt = parts[0] || g.currentGameType;
        let idx = 1;
        if (gt === 'MTT' && parts[1]) {
            gt = `MTT_${parts[1]}`;
            idx = 2;
        }
        if (!g.currentRanges?.[gt]) gt = g.currentGameType;

        const pos = parts[idx] || 'BTN';
        let act = 'RFI';
        if (m.scenario.includes('VS_OPEN')) act = 'VS_OPEN';
        else if (m.scenario.includes('VS_3BET')) act = 'VS_3BET';

        const vsMatch = m.scenario.match(/_vs([A-Z0-9]+)/);
        const openerPos = vsMatch ? vsMatch[1] : null;
        const sqMatch = m.scenario.match(/Squid\((\d+)\/(\d+)\)/);

        return {
            type: 'preflop',
            ctx: {
                gameType: gt,
                action: act,
                position: pos,
                openerPosition: openerPos,
                squidEnabled: Boolean(sqMatch),
                squidCount: sqMatch ? parseInt(sqMatch[2], 10) : g.squidCount,
                squidPenalty: g.squidPenalty,
                heroHasSquid: false,
                openerHasSquid: false,
                squidRemaining: sqMatch ? parseInt(sqMatch[1], 10) : g.squidRemaining,
                startingStack: g.startingStack,
                bigBlind: g.bigBlind
            }
        };
    },

    pickWeaknessQuestion: function() {
        const mistakesObj = window.GTO.mistakes || {};
        const entries = Object.entries(mistakesObj)
            .filter(([, m]) => m && m.mistakes > 0)
            .map(([key, m]) => ({
                key,
                m,
                weight: m.mistakes * (1 + m.mistakes / Math.max(1, m.tries))
            }));

        if (entries.length === 0) return null;

        let candidates = entries;
        if (entries.length > 1 && this.lastWeaknessKey) {
            candidates = entries.filter(e => e.key !== this.lastWeaknessKey);
        }

        const totalWeight = candidates.reduce((acc, e) => acc + e.weight, 0);
        let r = Math.random() * totalWeight;
        let picked = candidates[0];
        for (const c of candidates) {
            r -= c.weight;
            if (r <= 0) {
                picked = c;
                break;
            }
        }
        this.lastWeaknessKey = picked.key;
        return picked.m;
    },

    presentPreflopQuestion: function(ctx, forcedHand, extraPill) {
        const g = window.GTO;
        const ranks = g.ranks;
        let hand = forcedHand;
        let strat;

        if (hand) {
            strat = g.getHandStrategy(hand, ctx);
        } else {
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

            hand = targetCategory[Math.floor(Math.random() * targetCategory.length)];
            strat = stratCache[hand];
        }

        const metrics = g.getSquidMetrics(ctx);
        this.currentQuestion = {
            gameType: ctx.gameType,
            action: ctx.action,
            position: ctx.position,
            openerPosition: ctx.openerPosition,
            hand: hand,
            raisePct: strat.raise,
            callPct: strat.call,
            foldPct: strat.fold,
            totalEvBB: strat.totalEvBB,
            totalEvPts: strat.totalEvPts,
            squidDeltaBB: strat.squidDeltaBB,
            tacticalHint: strat.tacticalHint,
            squidMetrics: metrics,
            ctx: ctx,
            type: 'preflop'
        };

        const posLbl = g.getPositionLabel ? g.getPositionLabel(ctx.position) : ctx.position;
        const oppLbl = ctx.openerPosition && g.getPositionLabel ? g.getPositionLabel(ctx.openerPosition) : ctx.openerPosition;
        const effBB = ((ctx.startingStack || g.startingStack) / ((ctx.bigBlind || g.bigBlind) > 0 ? (ctx.bigBlind || g.bigBlind) : 10)).toFixed(0);
        const tableTag = ctx.gameType === '10MAX' ? '10-Max' : (ctx.gameType === '9MAX' ? '9-Max' : (ctx.gameType === '6MAX' ? '6-Max' : ctx.gameType));

        let spotText = `${tableTag} (${effBB}BB) | ${posLbl} RFI`;
        if (ctx.action === 'VS_OPEN' && oppLbl) spotText = `${tableTag} (${effBB}BB) | ${posLbl} vs ${oppLbl} Open`;
        else if (ctx.action === 'VS_3BET' && oppLbl) spotText = `${tableTag} (${effBB}BB) | ${posLbl} vs ${oppLbl} 3-Bet`;

        document.getElementById('trainer-scenario').textContent = spotText;
        document.getElementById('trainer-hand-name').textContent = hand;

        const squidContextEl = document.getElementById('trainer-squid-context');
        if (squidContextEl && (metrics.enabled || extraPill)) {
            let pillsHtml = '';
            if (extraPill) {
                pillsHtml += `<span class="trainer-squid-pill urgent">${extraPill}</span>`;
            }
            if (metrics.enabled) {
                const urgentClass = metrics.remaining <= 2 ? 'urgent' : '';
                const heroPillClass = metrics.heroHasSquid ? 'safe' : 'hunting';
                const heroPillText = metrics.heroHasSquid ? 'Hero: 已上岸' : 'Hero: 未上岸 (搶魷魚)';
                pillsHtml += `
                    <span class="trainer-squid-pill ${urgentClass}">🦑 剩 ${metrics.remaining}/${metrics.totalSquids} 條 (${metrics.unSquiddedPlayers}人搶${metrics.remaining}條 · ${metrics.swingPts.toFixed(0)}點)</span>
                    <span class="trainer-squid-pill ${heroPillClass}">${heroPillText}</span>
                `;
                if ((ctx.action === 'VS_OPEN' || ctx.action === 'VS_3BET') && oppLbl) {
                    const oppPillClass = metrics.openerHasSquid ? 'safe' : 'hunting';
                    const oppPillText = metrics.openerHasSquid
                        ? `對手 ${oppLbl}: 已上岸 (偏緊)`
                        : `對手 ${oppLbl}: 未上岸 (偏寬)`;
                    pillsHtml += `<span class="trainer-squid-pill ${oppPillClass}">${oppPillText}</span>`;
                }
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

        window.GTO.renderCards('trainer-cards', [hand[0] + s1, hand[1] + s2]);
        this.startTimer();
    },

    generateQuestion: function() {
        if (!window.GTO.currentRanges) return;
        this.resetFeedbackAndControls();

        const modeSelect = document.getElementById('trainer-mode-select');
        const trainerMode = modeSelect ? modeSelect.value : 'squid_dynamic';

        // 1. Dedicated Postflop Trainer Mode
        if (trainerMode === 'postflop_only') {
            const pf = this.nextPostflopScenario();
            if (pf) {
                this.presentPostflopQuestion(pf);
                return;
            }
        }

        // 2. Weakness Drill Mode (drills recorded mistakes!)
        let extraPill = null;
        if (trainerMode === 'weakness_drill') {
            const weak = this.pickWeaknessQuestion();
            if (weak) {
                const parsed = this.parseLegacyWeaknessMistake(weak);
                const errRate = Math.round((weak.mistakes / Math.max(1, weak.tries)) * 100);
                const badge = `🎯 弱點專刷（過去錯誤 ${weak.mistakes}/${weak.tries} · ${errRate}%）`;
                if (parsed?.type === 'postflop' && window.POSTFLOP_SCENARIOS) {
                    const pf = window.POSTFLOP_SCENARIOS.find(p => p.id === parsed.postflopId);
                    if (pf) {
                        this.presentPostflopQuestion(pf, badge);
                        return;
                    }
                } else if (parsed?.type === 'preflop' && parsed.ctx) {
                    this.presentPreflopQuestion(parsed.ctx, weak.hand, badge);
                    return;
                }
            } else {
                extraPill = '🎯 尚無錯題紀錄：先刷幾手累積弱點！';
            }
        }

        // 3. Mixed Random Mode (30% Postflop)
        if (trainerMode === 'all_random' && window.POSTFLOP_SCENARIOS && Math.random() < 0.30) {
            const pf = this.nextPostflopScenario();
            if (pf) {
                this.presentPostflopQuestion(pf);
                return;
            }
        }

        // 4. Preflop Question Generation
        const g = window.GTO;
        const currentRanges = g.currentRanges;
        const gameTypes = Object.keys(currentRanges);
        const gType = (trainerMode === 'all_random')
            ? gameTypes[Math.floor(Math.random() * gameTypes.length)]
            : g.currentGameType;

        const actions = Object.keys(currentRanges[gType]);
        let act = actions[Math.floor(Math.random() * actions.length)];
        if (actions.includes('RFI') && actions.includes('VS_OPEN') && actions.includes('VS_3BET')) {
            const rAct = Math.random();
            act = rAct < 0.40 ? 'RFI' : (rAct < 0.85 ? 'VS_OPEN' : 'VS_3BET');
        }

        const allPositions = g.getPositionsForGameType ? g.getPositionsForGameType(gType) : Object.keys(currentRanges[gType][act]);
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

        const squidEnabled = (trainerMode === 'squid_dynamic' || trainerMode === 'weakness_drill') ? true : g.squidEnabled;
        const tableSize = g.getTableSize ? g.getTableSize(gType) : 10;
        const squidCount = Math.min(Math.max(1, g.squidCount || 8), tableSize - 1);
        let heroHasSquid = g.heroHasSquid;
        let openerHasSquid = g.openerHasSquid;
        let squidRemaining = Math.min(Math.max(1, g.squidRemaining || 4), squidCount);

        if (squidEnabled && trainerMode !== 'squid_locked') {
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

        this.presentPreflopQuestion(ctx, null, extraPill);
    },

    toggleReviewMatrix: function() {
        const wrap = document.getElementById('trainer-review-wrap');
        const btn = document.getElementById('btn-toggle-review-matrix');
        if (!wrap || !this.currentQuestion || this.currentQuestion.type !== 'preflop') return;

        const willShow = wrap.classList.contains('hidden');
        if (willShow) {
            this.renderReviewMatrix();
            wrap.classList.remove('hidden');
            if (btn) btn.textContent = '🗺️ 收合 13×13 範圍圖';
        } else {
            wrap.classList.add('hidden');
            if (btn) btn.textContent = '🗺️ 查看當下 13×13 範圍圖';
        }
    },

    renderReviewMatrix: function() {
        const container = document.getElementById('trainer-review-matrix');
        const titleEl = document.getElementById('trainer-review-title');
        const q = this.currentQuestion;
        if (!container || !q || q.type !== 'preflop' || !q.ctx) return;

        const g = window.GTO;
        const ranks = g.ranks;
        if (titleEl) {
            const scenarioTxt = document.getElementById('trainer-scenario')?.textContent || '';
            titleEl.textContent = `${scenarioTxt}（金框：${q.hand}）`;
        }

        let html = '';
        for (let r1 = 0; r1 < ranks.length; r1++) {
            for (let r2 = 0; r2 < ranks.length; r2++) {
                let h = '';
                if (r1 === r2) h = ranks[r1] + ranks[r2];
                else if (r1 < r2) h = ranks[r1] + ranks[r2] + 's';
                else h = ranks[r2] + ranks[r1] + 'o';

                const s = g.getHandStrategy(h, q.ctx);
                const isTarget = h === q.hand ? ' is-target-hand' : '';
                html += `
                    <div class="mini-cell${isTarget}" title="${h}: Raise ${s.raise}% / Call ${s.call}% / Fold ${s.fold}%">
                        <div class="cell-bars">
                            <div class="cell-bar-raise" style="width: ${s.raise}%"></div>
                            <div class="cell-bar-call" style="width: ${s.call}%"></div>
                            <div class="cell-bar-fold" style="width: ${s.fold}%"></div>
                        </div>
                        <span>${h}</span>
                    </div>
                `;
            }
        }
        container.innerHTML = html;
    },

    submitAnswer: function(userAction) {
        if (!this.currentQuestion) return;
        clearInterval(this.timerInterval);

        this.total++;
        let isCorrect = false;
        let correctStr = '';

        const actionZhMap = { bet: 'Bet（下注）', check: 'Check（過牌）', raise: 'Raise（加注）', call: 'Call（跟注）', fold: 'Fold（棄牌）' };

        if (this.currentQuestion.type === 'postflop') {
            const pf = this.currentQuestion;
            const correctLabel = actionZhMap[pf.correctAction] || pf.correctAction;
            if (userAction === 'timeout') {
                correctStr = `時間到！建議動作為 ${correctLabel}。${pf.feedback}`;
            } else {
                isCorrect = (userAction === pf.correctAction);
                correctStr = isCorrect
                    ? `${pf.feedback}`
                    : `建議動作：${correctLabel}。${pf.feedback}`;
            }
            const scId = `Postflop_${pf.street}_${pf.id}`;
            window.GTO.recordMistake(scId, pf.hand, isCorrect, { type: 'postflop', postflopId: pf.id });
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
            window.GTO.recordMistake(scenarioId, q.hand, isCorrect, { type: 'preflop', ctx: q.ctx });

            // Reveal the 13x13 range review toggle button for Preflop questions
            document.getElementById('btn-toggle-review-matrix')?.classList.remove('hidden');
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
            document.getElementById('feedback-title').textContent = '✅ 答對了！';
            document.getElementById('feedback-desc').textContent = this.currentQuestion.type === 'postflop'
                ? correctStr
                : `${this.currentQuestion.hand} 建議策略：${correctStr}`;
        } else {
            feedbackEl.className = 'trainer-feedback incorrect';
            document.getElementById('feedback-title').textContent = userAction === 'timeout' ? '⏰ 時間到！' : '❌ 答錯了！';
            document.getElementById('feedback-desc').textContent = this.currentQuestion.type === 'postflop'
                ? correctStr
                : `${this.currentQuestion.hand} 正確策略：${correctStr}`;
        }
    }
};

document.addEventListener('DOMContentLoaded', () => { if (window.GTO) window.GTOTrainer.init(); });
