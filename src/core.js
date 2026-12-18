const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];

window.GTO = {
    ranks,
    currentRanges: null,
    currentGameType: '10MAX',
    currentAction: 'RFI',
    currentPosition: 'BTN',
    startingStack: 800,
    bigBlind: 10,
    squidEnabled: true,
    squidCount: 8,
    squidPenalty: 160,
    heroHasSquid: false,
    squidRemaining: 4,
    customRanges: {},
    mistakes: {},

    init: async function() {
        this.loadStackSettings();
        this.loadSquidSettings();
        this.loadCustomRanges();
        this.loadMistakes();
        await this.loadData();
        
        if (window.GTOViewer) window.GTOViewer.init();
        if (window.GTOEditor) window.GTOEditor.init();
        
        this.setupNavigation();
        this.setupEventListeners();
        
        this.updateStackUI();
        this.updateGameTypeUI();
        this.updateSquidUI();
        if (window.GTOViewer) window.GTOViewer.updateUI();
    },

    loadData: async function() {
        try {
            if (!window.PREFLOP_RANGES) throw new Error('No PREFLOP_RANGES');
            this.currentRanges = window.PREFLOP_RANGES;
            
            const cloneAndTighten = (baseObj, factor) => {
                const copy = JSON.parse(JSON.stringify(baseObj));
                for (let act in copy) {
                    for (let pos in copy[act]) {
                        for (let hand in copy[act][pos]) {
                            let v = copy[act][pos][hand];
                            if (v === 100 && factor < 0.9 && (hand.includes('o') || hand.includes('s'))) {
                                // Just a simple mock logic to tighten
                                copy[act][pos][hand] = Math.random() < factor ? 100 : 50;
                            } else if (v === 50) {
                                copy[act][pos][hand] = Math.random() < factor ? 50 : 0;
                            }
                        }
                    }
                }
                return copy;
            };

            if (!this.currentRanges['MTT_40BB'] && this.currentRanges['6MAX']) {
                this.currentRanges['MTT_40BB'] = cloneAndTighten(this.currentRanges['6MAX'], 0.8);
            }
            if (!this.currentRanges['MTT_20BB'] && this.currentRanges['6MAX']) {
                this.currentRanges['MTT_20BB'] = cloneAndTighten(this.currentRanges['6MAX'], 0.5);
            }
            if (!this.currentRanges['10MAX']) {
                const base = this.currentRanges['9MAX'] || this.currentRanges['6MAX'];
                if (base) {
                    const tenMax = JSON.parse(JSON.stringify(base));
                    for (let act in tenMax) {
                        const utg2 = tenMax[act]['UTG2'] || tenMax[act]['UTG'] || {};
                        const lj = tenMax[act]['LJ'] || tenMax[act]['HJ'] || {};
                        const mp = {};
                        const allHands = new Set([...Object.keys(utg2), ...Object.keys(lj)]);
                        allHands.forEach(h => {
                            const v1 = utg2[h] || 0;
                            const v2 = lj[h] || 0;
                            const avg = Math.round((v1 + v2) / 2);
                            if (avg > 0) mp[h] = avg >= 75 ? 100 : (avg >= 25 ? 50 : 0);
                        });
                        tenMax[act]['MP'] = mp;
                    }
                    this.currentRanges['10MAX'] = tenMax;
                }
            }
        } catch (e) {
            console.error('Failed to load ranges', e);
            this.currentRanges = { "6MAX": { "RFI": { "BTN": { "AA": 100 } } } };
        }
    },

    loadStackSettings: function() {
        const saved = localStorage.getItem('GTO_STACK_SETTINGS');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed.startingStack > 0) this.startingStack = parsed.startingStack;
                if (parsed.bigBlind > 0) this.bigBlind = parsed.bigBlind;
            } catch (e) {}
        }
    },

    saveStackSettings: function() {
        localStorage.setItem('GTO_STACK_SETTINGS', JSON.stringify({
            startingStack: this.startingStack,
            bigBlind: this.bigBlind
        }));
    },

    getEffectiveBB: function() {
        const bb = this.bigBlind > 0 ? this.bigBlind : 10;
        return this.startingStack / bb;
    },

    updateStackUI: function() {
        const stackInput = document.getElementById('starting-stack');
        const bbInput = document.getElementById('big-blind');
        const badge = document.getElementById('effective-bb-badge');
        if (stackInput && document.activeElement !== stackInput) stackInput.value = this.startingStack;
        if (bbInput && document.activeElement !== bbInput) bbInput.value = this.bigBlind;
        if (badge) badge.textContent = `${this.getEffectiveBB().toFixed(1)} BB`;
    },

    getTableSize: function() {
        if (this.currentGameType === '10MAX') return 10;
        if (this.currentGameType === '6MAX') return 6;
        return 9;
    },

    loadSquidSettings: function() {
        const saved = localStorage.getItem('GTO_SQUID_SETTINGS');
        if (saved) {
            try {
                const p = JSON.parse(saved);
                if (typeof p.squidEnabled === 'boolean') this.squidEnabled = p.squidEnabled;
                if (p.squidCount > 0) this.squidCount = p.squidCount;
                if (p.squidPenalty >= 0) this.squidPenalty = p.squidPenalty;
                if (typeof p.heroHasSquid === 'boolean') this.heroHasSquid = p.heroHasSquid;
                if (p.squidRemaining > 0) this.squidRemaining = p.squidRemaining;
            } catch (e) {}
        }
    },

    saveSquidSettings: function() {
        localStorage.setItem('GTO_SQUID_SETTINGS', JSON.stringify({
            squidEnabled: this.squidEnabled,
            squidCount: this.squidCount,
            squidPenalty: this.squidPenalty,
            heroHasSquid: this.heroHasSquid,
            squidRemaining: this.squidRemaining
        }));
    },

    getSquidMetrics: function() {
        const tableSize = this.getTableSize();
        const totalSquids = Math.min(Math.max(1, this.squidCount), tableSize - 1);
        const losers = Math.max(1, tableSize - totalSquids);
        const penalty = Math.max(0, this.squidPenalty);
        const totalPool = losers * penalty;
        const rewardPts = totalPool / totalSquids;
        const swingPts = penalty + rewardPts;
        const bb = this.bigBlind > 0 ? this.bigBlind : 10;
        const swingBB = swingPts / bb;
        const remaining = Math.min(Math.max(1, this.squidRemaining), totalSquids);
        const unSquiddedPlayers = remaining + losers;
        const loseProb = losers / unSquiddedPlayers;

        return {
            enabled: this.squidEnabled,
            tableSize,
            totalSquids,
            losers,
            penalty,
            totalPool,
            rewardPts,
            swingPts,
            swingBB,
            remaining,
            unSquiddedPlayers,
            loseProb,
            heroHasSquid: this.heroHasSquid
        };
    },

    updateSquidUI: function() {
        const m = this.getSquidMetrics();
        const toggle = document.getElementById('squid-enabled');
        const controls = document.getElementById('squid-controls');
        const countInput = document.getElementById('squid-count');
        const penaltyInput = document.getElementById('squid-penalty');
        const swingBadge = document.getElementById('squid-swing-badge');
        const summary = document.getElementById('squid-value-summary');
        const slider = document.getElementById('squid-remaining');
        const remLabel = document.getElementById('squid-remaining-label');

        if (toggle) toggle.checked = m.enabled;
        if (controls) controls.style.display = m.enabled ? 'block' : 'none';
        if (countInput) {
            countInput.max = m.tableSize - 1;
            if (document.activeElement !== countInput) countInput.value = m.totalSquids;
        }
        if (penaltyInput && document.activeElement !== penaltyInput) penaltyInput.value = m.penalty;
        if (swingBadge) {
            swingBadge.textContent = m.enabled ? `價值 ${m.swingPts.toFixed(0)} 點` : '關閉';
        }
        if (summary) {
            summary.textContent = `${m.losers} 人各付 ${m.penalty} 點 (共 ${m.totalPool} 點) → ${m.totalSquids} 人平分各 +${m.rewardPts.toFixed(0)} 點`;
        }
        if (slider) {
            slider.max = m.totalSquids;
            slider.value = m.remaining;
        }
        if (remLabel) {
            remLabel.textContent = `剩 ${m.remaining} / ${m.totalSquids} 條 (${m.unSquiddedPlayers} 人搶 ${m.remaining} 條)`;
        }
        document.querySelectorAll('.squid-status-btn').forEach(btn => {
            const isSafe = btn.dataset.squidStatus === 'safe';
            btn.classList.toggle('active', isSafe === m.heroHasSquid);
        });
    },

    getHandStrengthScore: function(hand) {
        const r1 = this.ranks.indexOf(hand[0]); // 0=A .. 12=2
        const r2 = this.ranks.indexOf(hand[1]);
        const isPair = hand.length === 2;
        const isSuited = hand.endsWith('s');
        const gap = Math.abs(r1 - r2);

        if (isPair) {
            // AA=98, KK=94, QQ=90, JJ=85, TT=80, 99=75, 77=67, 55=60, 22=50
            return Math.max(48, Math.min(98, 98 - r1 * 3.8));
        }

        // High card value (both cards matter, especially the kicker!)
        const highVal = 12 - r1;
        const lowVal = 12 - r2;
        let score = highVal * 2.5 + lowVal * 2.8; // AK=61.1, A2=30, KQ=55.8, JT=45.2, 76=28.6

        if (isSuited) {
            score += 16; // Suitedness adds huge postflop playability
            if (gap === 1 && r1 >= 2 && r1 <= 8) score += 11; // Suited connectors (QJs..65s)
            else if (gap === 2 && r1 >= 2 && r1 <= 7) score += 6; // Suited 1-gappers
            if (r1 === 0 && r2 >= 9) score += 12; // Suited wheel Aces (A5s-A2s)
        } else {
            // Offsuit broadways get small synergy, offsuit low Aces/Kings get penalized for domination
            if (r1 <= 3 && r2 <= 4) score += 6; // AKo, AQo, AJo, ATo, KQo, KJo, QJo
            if (r1 === 0 && r2 >= 5) score -= 9; // Penalize A9o..A2o reverse implied odds
            if (r1 === 1 && r2 >= 5) score -= 7; // Penalize K9o..K2o
        }

        return Math.max(5, Math.min(95, score));
    },

    getRawEquity: function(hand) {
        // Realistic preflop raw equity (%) vs a random hand
        const r1 = this.ranks.indexOf(hand[0]);
        const r2 = this.ranks.indexOf(hand[1]);
        const isPair = hand.length === 2;
        const isSuited = hand.endsWith('s');

        if (isPair) {
            // AA=85.2%, KK=82.4%, QQ=79.9%, JJ=77.5%, TT=75.0%, 77=66.2%, 22=50.3%
            return Math.max(50.0, Math.min(85.2, 85.2 - r1 * 2.9));
        }

        const hi = 12 - r1; // 12=A .. 0=2
        const lo = 12 - r2;
        let eq = 32.5 + hi * 1.9 + lo * 0.95;
        if (isSuited) eq += 3.1;
        if (Math.abs(r1 - r2) <= 2) eq += 1.6;
        if (r1 === 0 && r2 >= 9) eq += 0.8; // wheel straight equity for A5-A2
        return Math.max(32.0, Math.min(68.0, eq));
    },

    normalizeEntry: function(entry) {
        if (entry && typeof entry === 'object') {
            const raise = Math.max(0, Math.min(100, Number(entry.raise) || 0));
            const call = Math.max(0, Math.min(100 - raise, Number(entry.call) || 0));
            const fold = Math.max(0, 100 - raise - call);
            return { raise, call, fold };
        }
        const raise = Math.max(0, Math.min(100, Number(entry) || 0));
        return { raise, call: 0, fold: 100 - raise };
    },

    getHandStrategy: function(hand) {
        const rangeData = this.getRangeData();
        const rawEntry = rangeData[hand];
        const isCustomObject = rawEntry && typeof rawEntry === 'object';
        const base = this.normalizeEntry(rawEntry);
        let raise = base.raise;
        let call = base.call;

        const strength = this.getHandStrengthScore(hand);
        const posMultMap = {
            'UTG': 0.82, 'UTG1': 0.85, 'UTG2': 0.88, 'MP': 0.91,
            'LJ': 0.95, 'HJ': 1.00, 'CO': 1.06, 'BTN': 1.15, 'SB': 0.96, 'BB': 0.92
        };
        const posMult = posMultMap[this.currentPosition] || 1.0;

        // Realistic poker GTO approximation for VS_OPEN spots (3-Bet vs Call vs Fold)
        if (!isCustomObject && this.currentAction === 'VS_OPEN') {
            const r1 = this.ranks.indexOf(hand[0]);
            const r2 = this.ranks.indexOf(hand[1]);
            const isPair = hand.length === 2;
            const isSuited = hand.endsWith('s');
            const gap = Math.abs(r1 - r2);
            const pos = this.currentPosition;
            const isBB = pos === 'BB';
            const isBTN = pos === 'BTN';

            if (raise === 100 && call === 0) {
                // Separate pure 3-Bet value (AA-QQ, AKs, AKo) from strong hands that mix Call on BTN/BB
                const isPurePremium = (isPair && r1 <= 2) || (r1 === 0 && r2 === 1); // AA, KK, QQ, AKs, AKo
                if (!isPurePremium && (isBTN || isBB)) {
                    if (isPair && r1 <= 4) { // JJ, TT
                        raise = isBB ? 60 : 75;
                        call = 100 - raise;
                    } else if (isSuited && r1 <= 2 && r2 <= 4) { // AQs, KQs, KJs, QJs, QTs
                        raise = isBB ? 45 : 65;
                        call = 100 - raise;
                    } else if (!isSuited && r1 <= 1 && r2 <= 2) { // KQo
                        raise = isBB ? 25 : 40;
                        call = isBB ? 75 : 50;
                    }
                }
            } else if (raise === 50 && call === 0) {
                // Medium pairs (99-55), suited connectors (JTs-76s), AJs/ATs:
                // Deep-stacked BTN/BB mostly Calls with a balanced 3-Bet frequency!
                if (isPair && r1 >= 5) { // 99..22
                    raise = isBB ? 15 : (isBTN ? 20 : 25);
                    call = isBB ? 85 : (isBTN ? 75 : 50);
                } else if (isSuited && r1 === 0) { // AJs, ATs
                    raise = isBB ? 45 : 55;
                    call = 100 - raise;
                } else if (isSuited && gap === 1) { // JTs, T9s, 98s, 87s, 76s
                    raise = isBB ? 20 : (isBTN ? 25 : 30);
                    call = isBB ? 80 : (isBTN ? 75 : 45);
                } else {
                    raise = isBB ? 30 : 40;
                    call = isBB ? 70 : 60;
                }
            } else if (raise === 0 && call === 0) {
                // Hands not in the tiny legacy 3-bet table that SHOULD defend vs Open!
                if (hand === 'AQo' || hand === 'AJo') {
                    raise = isBB ? 30 : (isBTN ? 45 : 35);
                    call = isBB ? 70 : (isBTN ? 55 : 40);
                } else if (isSuited && r1 === 0 && r2 >= 9) { // A5s-A2s polarized 3-bet bluffs + calls
                    raise = isBB ? 35 : (isBTN ? 45 : 30);
                    call = isBB ? 65 : (isBTN ? 45 : 15);
                } else if (isPair && r1 >= 9) { // 44, 33, 22 set-mining calls
                    raise = 0;
                    call = isBB ? 90 : (isBTN ? 75 : 25);
                } else if (isSuited && ((r1 <= 2 && r2 <= 5) || (gap === 1 && r1 <= 8))) {
                    // KTs, Q9s, J9s, 65s, 54s
                    raise = isBTN ? 20 : (isBB ? 15 : 10);
                    call = isBB ? 85 : (isBTN ? 65 : 20);
                } else {
                    const defendThreshold = isBB ? 48 : (isBTN ? 62 : 70);
                    if (strength >= defendThreshold) {
                        call = Math.min(90, Math.round(((strength - defendThreshold) * 3.0 + 20) / 5) * 5);
                    }
                }
            }
        }

        const effBB = this.getEffectiveBB();
        const stackFactor = Math.min(1.25, Math.max(0.65, 0.75 + (effBB / 100) * 0.25));

        const activePct = (raise + call) / 100;
        const baseEvBB = activePct > 0
            ? Math.max(0.05, ((strength / 100) * 2.6 + activePct * 0.45) * posMult * stackFactor)
            : 0;

        let squidDeltaBB = 0;
        const m = this.getSquidMetrics();

        if (m.enabled && m.swingPts > 0) {
            // Pressure scales with swing value relative to buy-in and probability of losing squid
            const stackRatio = m.swingPts / Math.max(100, this.startingStack);
            const pressure = Math.min(1.6, (0.35 + m.loseProb * 1.15) * (stackRatio / 0.25));

            if (!m.heroHasSquid) {
                // Hunting for squid: winning a pot secures +swingBB! Widen range & raise/call more.
                const winPotChance = Math.min(0.65, (strength / 100) * 0.42 * posMult);
                squidDeltaBB = m.swingBB * winPotChance * (0.12 + 0.35 * m.loseProb);

                if (raise + call === 0 && strength >= 58 - pressure * 12) {
                    const boost = Math.min(85, Math.round((strength - (56 - pressure * 12)) * 2.4));
                    if (this.currentAction === 'RFI') {
                        raise = Math.min(100, Math.round(boost / 5) * 5);
                    } else {
                        call = Math.min(75, Math.round(boost * 0.75 / 5) * 5);
                        raise = Math.min(100 - call, Math.round(boost * 0.25 / 5) * 5);
                    }
                } else if (raise > 0 && raise + call < 100) {
                    const add = Math.round(20 * pressure / 5) * 5;
                    raise = Math.min(100 - call, raise + add);
                } else if (call > 0 && raise + call < 100) {
                    const add = Math.round(20 * pressure / 5) * 5;
                    call = Math.min(100 - raise, call + add);
                }
            } else {
                // Already safe (has squid): opponents over-bluff; tighten marginal RFI bluffs, trap/call more vs opens
                squidDeltaBB = (raise + call > 0)
                    ? m.swingBB * 0.04 * (strength / 100) * m.loseProb
                    : 0;

                if (this.currentAction === 'RFI' && raise > 0 && raise < 100 && strength < 68) {
                    raise = Math.max(0, raise - Math.round(15 * pressure / 5) * 5);
                } else if (this.currentAction !== 'RFI' && raise > 0 && raise < 100 && strength >= 60) {
                    const shiftToCall = Math.min(raise, Math.round(20 * pressure / 5) * 5);
                    raise -= shiftToCall;
                    call = Math.min(100 - raise, call + shiftToCall);
                }
            }
        }

        const fold = Math.max(0, 100 - raise - call);
        const totalEvBB = (raise + call > 0) ? Math.max(0, baseEvBB + squidDeltaBB) : 0;
        const totalEvPts = totalEvBB * (this.bigBlind > 0 ? this.bigBlind : 10);
        const equity = this.getRawEquity(hand);

        return { raise, call, fold, baseEvBB, squidDeltaBB, totalEvBB, totalEvPts, equity };
    },

    loadCustomRanges: function() {
        const saved = localStorage.getItem('GTO_CUSTOM_RANGES');
        if (saved) {
            try { this.customRanges = JSON.parse(saved); } 
            catch(e) { this.customRanges = {}; }
        }
    },

    loadMistakes: function() {
        const saved = localStorage.getItem('GTO_MISTAKES');
        if (saved) {
            try { this.mistakes = JSON.parse(saved); }
            catch(e) { this.mistakes = {}; }
        }
    },

    saveMistakes: function() {
        localStorage.setItem('GTO_MISTAKES', JSON.stringify(this.mistakes));
    },

    recordMistake: function(scenarioId, hand, isCorrect) {
        const key = `${scenarioId}_${hand}`;
        if (!this.mistakes[key]) {
            this.mistakes[key] = { tries: 0, mistakes: 0, hand: hand, scenario: scenarioId };
        }
        this.mistakes[key].tries++;
        if (!isCorrect) this.mistakes[key].mistakes++;
        this.saveMistakes();
    },

    getRangeData: function() {
        let r = this.customRanges[this.currentGameType]?.[this.currentAction]?.[this.currentPosition];
        if (!r) r = this.currentRanges[this.currentGameType]?.[this.currentAction]?.[this.currentPosition] || {};
        return r;
    },

    updateGameTypeUI: function() {
        const is10Max = this.currentGameType === '10MAX';
        const is6Max = this.currentGameType === '6MAX';
        const is9Max = !is10Max && !is6Max;

        const table = document.querySelector('.poker-table');
        if (table) {
            table.classList.toggle('is-10max', is10Max);
            table.classList.toggle('is-9max', is9Max);
            table.classList.toggle('is-6max', is6Max);
            const label = table.querySelector('.community-cards.placeholder span');
            if (label) label.textContent = is10Max ? '10-Max' : (is6Max ? '6-Max' : '9-Max');
        }
        
        const nineMaxSeats = ['UTG1', 'UTG2', 'LJ'];
        nineMaxSeats.forEach(pos => {
            const show = is10Max || is9Max;
            const btn = document.querySelector(`.pos-btn[data-pos="${pos}"]`);
            const seat = document.querySelector(`.seat[data-pos="${pos}"]`);
            if (btn) btn.style.display = show ? 'block' : 'none';
            if (seat) seat.style.display = show ? 'flex' : 'none';
        });

        const mpBtn = document.querySelector('.pos-btn[data-pos="MP"]');
        const mpSeat = document.querySelector('.seat[data-pos="MP"]');
        if (mpBtn) mpBtn.style.display = is10Max ? 'block' : 'none';
        if (mpSeat) mpSeat.style.display = is10Max ? 'flex' : 'none';

        const hiddenPositions = is6Max ? ['UTG1', 'UTG2', 'MP', 'LJ'] : (is9Max ? ['MP'] : []);
        if (hiddenPositions.includes(this.currentPosition)) {
            this.currentPosition = 'UTG';
            document.querySelectorAll('.pos-btn').forEach(b => b.classList.remove('active'));
            document.querySelector(`.pos-btn[data-pos="UTG"]`)?.classList.add('active');
            document.querySelectorAll('.seat').forEach(s => s.classList.remove('active'));
            document.querySelector(`.seat[data-pos="UTG"]`)?.classList.add('active');
        }
    },

    setupEventListeners: function() {
        const gameTypeSelect = document.getElementById('game-type');
        gameTypeSelect?.addEventListener('change', (e) => {
            this.currentGameType = e.target.value;
            this.updateGameTypeUI();
            this.updateSquidUI();
            this.triggerUpdate();
        });

        const stackInput = document.getElementById('starting-stack');
        stackInput?.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (!isNaN(val) && val > 0) {
                this.startingStack = val;
                this.saveStackSettings();
                this.updateStackUI();
                this.triggerUpdate();
            }
        });

        const bbInput = document.getElementById('big-blind');
        bbInput?.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (!isNaN(val) && val > 0) {
                this.bigBlind = val;
                this.saveStackSettings();
                this.updateStackUI();
                this.triggerUpdate();
            }
        });

        // Squid Game Event Listeners
        document.getElementById('squid-enabled')?.addEventListener('change', (e) => {
            this.squidEnabled = e.target.checked;
            this.saveSquidSettings();
            this.updateSquidUI();
            this.triggerUpdate();
        });

        document.getElementById('squid-count')?.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            if (!isNaN(val) && val >= 1) {
                this.squidCount = Math.min(val, this.getTableSize() - 1);
                if (this.squidRemaining > this.squidCount) this.squidRemaining = this.squidCount;
                this.saveSquidSettings();
                this.updateSquidUI();
                this.triggerUpdate();
            }
        });

        document.getElementById('squid-penalty')?.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (!isNaN(val) && val >= 0) {
                this.squidPenalty = val;
                this.saveSquidSettings();
                this.updateSquidUI();
                this.triggerUpdate();
            }
        });

        document.querySelectorAll('.squid-status-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.heroHasSquid = btn.dataset.squidStatus === 'safe';
                this.saveSquidSettings();
                this.updateSquidUI();
                this.triggerUpdate();
            });
        });

        document.getElementById('squid-remaining')?.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10);
            if (!isNaN(val) && val >= 1) {
                this.squidRemaining = val;
                this.saveSquidSettings();
                this.updateSquidUI();
                this.triggerUpdate();
            }
        });

        const actionSelect = document.getElementById('action-before');
        actionSelect?.addEventListener('change', (e) => {
            this.currentAction = e.target.value;
            this.triggerUpdate();
        });

        const selectPosition = (pos) => {
            this.currentPosition = pos;
            document.querySelectorAll('.pos-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.pos === pos);
            });
            document.querySelectorAll('.seat').forEach(s => {
                s.classList.toggle('active', s.dataset.pos === pos);
            });
            this.triggerUpdate();
        };

        document.querySelectorAll('.pos-btn').forEach(btn => {
            btn.addEventListener('click', (e) => selectPosition(e.target.dataset.pos));
        });

        document.querySelectorAll('.seat').forEach(seat => {
            seat.style.cursor = 'pointer';
            seat.addEventListener('click', (e) => selectPosition(e.target.dataset.pos));
        });
    },

    triggerUpdate: function() {
        if (window.GTOViewer) window.GTOViewer.updateUI();
        if (window.GTOEditor && !document.getElementById('analysis-view').classList.contains('hidden')) {
            window.GTOEditor.loadRangeIntoEditor();
        }
    },

    setupNavigation: function() {
        const views = ['viewer', 'trainer', 'analysis', 'quiz'];
        const leftPanel = document.querySelector('.left-panel');

        views.forEach(v => {
            const btn = document.getElementById(`nav-${v}`);
            if (!btn) return;
            btn.addEventListener('click', () => {
                views.forEach(ov => {
                    document.getElementById(`nav-${ov}`)?.classList.remove('active');
                    document.getElementById(`${ov}-view`)?.classList.add('hidden');
                });
                
                btn.classList.add('active');
                document.getElementById(`${v}-view`)?.classList.remove('hidden');

                if (v === 'trainer' || v === 'quiz') {
                    leftPanel.style.opacity = '0.3';
                    leftPanel.style.pointerEvents = 'none';
                } else {
                    leftPanel.style.opacity = '1';
                    leftPanel.style.pointerEvents = 'auto';
                }

                if (v === 'trainer' && window.GTOTrainer) window.GTOTrainer.generateQuestion();
                if (v === 'quiz' && window.GTOQuiz) window.GTOQuiz.generateQuestion();
                if (v === 'analysis') {
                    if (window.GTOAnalysis) window.GTOAnalysis.renderReport();
                    if (window.GTOEditor) window.GTOEditor.loadRangeIntoEditor();
                }
            });
        });
    },

    renderCards: function(containerId, cardsArray) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '';
        const suitColors = {'♠': 'black', '♣': 'black', '♥': 'red', '♦': 'red'};
        
        cardsArray.forEach(cStr => {
            let cardsToRender = [];
            if (cStr.length === 4) {
                cardsToRender.push(cStr.substring(0,2));
                cardsToRender.push(cStr.substring(2,4));
            } else {
                cardsToRender.push(cStr);
            }

            cardsToRender.forEach(card => {
                const div = document.createElement('div');
                const suit = card[card.length - 1];
                div.className = `card ${suitColors[suit] || 'black'}`;
                div.textContent = card;
                container.appendChild(div);
            });
        });
    }
};

document.addEventListener('DOMContentLoaded', () => window.GTO.init());
