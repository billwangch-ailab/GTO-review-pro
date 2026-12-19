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
    openerPosition: 'CO',
    openerHasSquid: false,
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
        if (window.GTOStorage) window.GTOStorage.init();
        if (window.GTOCheatSheet) window.GTOCheatSheet.init();
        
        this.setupNavigation();
        this.setupEventListeners();
        
        this.updateStackUI();
        this.updateGameTypeUI();
        this.ensureValidOpponentPosition();
        this.updateOpenerUI();
        this.updateSquidUI();
        this.setupMobileSetupToggle();
        this.updateMobileSetupSummary();
        if (window.GTOViewer) window.GTOViewer.updateUI();
    },

    loadData: async function() {
        try {
            if (!window.PREFLOP_RANGES) throw new Error('No PREFLOP_RANGES');
            this.currentRanges = window.PREFLOP_RANGES;
            
            if (!this.currentRanges['MTT_40BB'] && this.currentRanges['9MAX']) {
                this.currentRanges['MTT_40BB'] = JSON.parse(JSON.stringify(this.currentRanges['9MAX']));
            }
            if (!this.currentRanges['MTT_20BB'] && this.currentRanges['9MAX']) {
                this.currentRanges['MTT_20BB'] = JSON.parse(JSON.stringify(this.currentRanges['9MAX']));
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

    getTableSize: function(gameType) {
        const gt = gameType || this.currentGameType;
        if (gt === '10MAX') return 10;
        if (gt === '6MAX') return 6;
        return 9;
    },

    getPositionsForGameType: function(gameType) {
        const gt = gameType || this.currentGameType;
        if (gt === '10MAX') return ['UTG', 'UTG1', 'UTG2', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
        if (gt === '6MAX') return ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
        return ['UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
    },

    getPositionLabel: function(pos) {
        const map = { 'UTG1': 'UTG+1', 'UTG2': 'UTG+2' };
        return map[pos] || pos;
    },

    getValidOpponentPositions: function(gameType, heroPos, action) {
        const positions = this.getPositionsForGameType(gameType);
        const idx = positions.indexOf(heroPos);
        if (idx === -1) return [];
        if (action === 'VS_OPEN') {
            return positions.slice(0, idx);
        }
        if (action === 'VS_3BET') {
            const after = positions.slice(idx + 1);
            return after.length > 0 ? after : positions.slice(0, idx);
        }
        return [];
    },

    ensureValidOpponentPosition: function() {
        const valid = this.getValidOpponentPositions(this.currentGameType, this.currentPosition, this.currentAction);
        if (valid.length === 0) {
            this.openerPosition = null;
            return;
        }
        if (!valid.includes(this.openerPosition)) {
            if (this.currentAction === 'VS_OPEN') {
                if (valid.includes('CO')) this.openerPosition = 'CO';
                else if (valid.includes('HJ')) this.openerPosition = 'HJ';
                else this.openerPosition = valid[valid.length - 1];
            } else {
                if (valid.includes('BTN')) this.openerPosition = 'BTN';
                else if (valid.includes('BB')) this.openerPosition = 'BB';
                else this.openerPosition = valid[0];
            }
        }
    },

    updateOpenerUI: function() {
        const group = document.getElementById('opener-context-group');
        const select = document.getElementById('opener-position');
        const labelEl = document.getElementById('opener-pos-label');
        const noteEl = document.getElementById('opener-note');
        const squidRow = document.getElementById('opener-squid-group');

        const isVsSpot = this.currentAction === 'VS_OPEN' || this.currentAction === 'VS_3BET';
        if (group) group.style.display = isVsSpot ? 'flex' : 'none';

        // Update mini table opener seat highlight
        document.querySelectorAll('.seat').forEach(s => {
            const isOpener = isVsSpot && this.openerPosition && s.dataset.pos === this.openerPosition;
            s.classList.toggle('opener', Boolean(isOpener));
        });

        if (!isVsSpot) return;

        if (labelEl) {
            labelEl.textContent = this.currentAction === 'VS_OPEN' ? '對手開池位置 (Opener)' : '對手 3-Bet 位置 (Villain)';
        }

        const valid = this.getValidOpponentPositions(this.currentGameType, this.currentPosition, this.currentAction);
        if (select) {
            select.innerHTML = '';
            if (valid.length === 0) {
                const opt = document.createElement('option');
                opt.value = '';
                opt.textContent = '無前置開池位置 (UTG 先手)';
                select.appendChild(opt);
                select.disabled = true;
            } else {
                select.disabled = false;
                valid.forEach(pos => {
                    const opt = document.createElement('option');
                    opt.value = pos;
                    opt.textContent = this.getPositionLabel(pos);
                    if (pos === this.openerPosition) opt.selected = true;
                    select.appendChild(opt);
                });
            }
        }

        if (squidRow) {
            squidRow.style.display = (this.squidEnabled && valid.length > 0) ? 'block' : 'none';
            squidRow.querySelectorAll('.opener-squid-btn').forEach(btn => {
                const isSafe = btn.dataset.openerSquid === 'safe';
                btn.classList.toggle('active', isSafe === this.openerHasSquid);
            });
        }

        if (noteEl) {
            if (valid.length === 0) {
                noteEl.textContent = 'UTG 為最先行動位；請切換 Hero 位置 (如 BTN / BB) 來檢視針對特定開池位的策略。';
            } else if (this.currentAction === 'VS_OPEN') {
                const tightMap = { UTG: '極緊', UTG1: '很緊', UTG2: '偏緊', MP: '中緊', LJ: '中等', HJ: '略寬', CO: '偏寬偷盲', BTN: '極寬偷盲', SB: '最寬盲戰' };
                const baseDesc = tightMap[this.openerPosition] || '中等';
                const squidDesc = this.squidEnabled
                    ? (this.openerHasSquid ? ' · 對手已上岸 (更保守/重價值)' : ' · 對手未上岸 (更寬/急搶魷魚)')
                    : '';
                noteEl.textContent = `${this.getPositionLabel(this.openerPosition)} 開池範圍：${baseDesc}${squidDesc}`;
            } else {
                const squidDesc = this.squidEnabled
                    ? (this.openerHasSquid ? '對手已上岸：3-Bet 偏重價值' : '對手未上岸：3-Bet 詐唬與搶池頻率高')
                    : '標準 3-Bet 對抗範圍';
                noteEl.textContent = `${this.getPositionLabel(this.openerPosition)} 3-Bet｜${squidDesc}`;
            }
        }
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
                if (typeof p.openerPosition === 'string') this.openerPosition = p.openerPosition;
                if (typeof p.openerHasSquid === 'boolean') this.openerHasSquid = p.openerHasSquid;
            } catch (e) {}
        }
    },

    saveSquidSettings: function() {
        localStorage.setItem('GTO_SQUID_SETTINGS', JSON.stringify({
            squidEnabled: this.squidEnabled,
            squidCount: this.squidCount,
            squidPenalty: this.squidPenalty,
            heroHasSquid: this.heroHasSquid,
            squidRemaining: this.squidRemaining,
            openerPosition: this.openerPosition,
            openerHasSquid: this.openerHasSquid
        }));
    },

    getSquidMetrics: function(overrides) {
        const o = overrides || {};
        const gameType = o.gameType || this.currentGameType;
        const enabled = o.squidEnabled !== undefined ? o.squidEnabled : this.squidEnabled;
        const rawCount = o.squidCount !== undefined ? o.squidCount : this.squidCount;
        const rawPenalty = o.squidPenalty !== undefined ? o.squidPenalty : this.squidPenalty;
        const rawRemaining = o.squidRemaining !== undefined ? o.squidRemaining : this.squidRemaining;
        const heroHasSquid = o.heroHasSquid !== undefined ? o.heroHasSquid : this.heroHasSquid;
        const openerHasSquid = o.openerHasSquid !== undefined ? o.openerHasSquid : this.openerHasSquid;
        const bbVal = o.bigBlind !== undefined ? o.bigBlind : this.bigBlind;

        const tableSize = this.getTableSize(gameType);
        const totalSquids = Math.min(Math.max(1, rawCount), tableSize - 1);
        const losers = Math.max(1, tableSize - totalSquids);
        const penalty = Math.max(0, rawPenalty);
        const totalPool = losers * penalty;
        const rewardPts = totalPool / totalSquids;
        const swingPts = penalty + rewardPts;
        const bb = bbVal > 0 ? bbVal : 10;
        const swingBB = swingPts / bb;
        const remaining = Math.min(Math.max(1, rawRemaining), totalSquids);
        const unSquiddedPlayers = remaining + losers;
        const loseProb = losers / unSquiddedPlayers;

        return {
            enabled,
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
            heroHasSquid,
            openerHasSquid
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
        document.querySelectorAll('.squid-status-btn[data-squid-status]').forEach(btn => {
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

    getHandStrategy: function(hand, overrides) {
        const o = overrides || {};
        const gameType = o.gameType || this.currentGameType;
        const action = o.action || this.currentAction;
        const pos = o.position || this.currentPosition;
        const openerPos = o.openerPosition !== undefined ? o.openerPosition : this.openerPosition;
        const startingStack = o.startingStack !== undefined ? o.startingStack : this.startingStack;
        const bigBlind = o.bigBlind !== undefined ? o.bigBlind : this.bigBlind;

        const rangeData = this.getRangeData({ gameType, action, position: pos, openerPosition: openerPos });
        const rawEntry = rangeData[hand];
        const isCustomRange = this.hasCustomRange({ gameType, action, position: pos, openerPosition: openerPos });
        const base = this.normalizeEntry(rawEntry);
        let raise = base.raise;
        let call = base.call;

        const strength = this.getHandStrengthScore(hand);
        const posMultMap = {
            'UTG': 0.82, 'UTG1': 0.85, 'UTG2': 0.88, 'MP': 0.91,
            'LJ': 0.95, 'HJ': 1.00, 'CO': 1.06, 'BTN': 1.15, 'SB': 0.96, 'BB': 0.92
        };
        const posMult = posMultMap[pos] || 1.0;

        const r1 = this.ranks.indexOf(hand[0]);
        const r2 = this.ranks.indexOf(hand[1]);
        const isPair = hand.length === 2;
        const isSuited = hand.endsWith('s');
        const gap = Math.abs(r1 - r2);
        const isPurePremium = (isPair && r1 <= 2) || (r1 === 0 && r2 === 1); // AA, KK, QQ, AKs, AKo

        const m = this.getSquidMetrics({
            gameType,
            squidEnabled: o.squidEnabled,
            squidCount: o.squidCount,
            squidPenalty: o.squidPenalty,
            heroHasSquid: o.heroHasSquid,
            openerHasSquid: o.openerHasSquid,
            squidRemaining: o.squidRemaining,
            bigBlind
        });

        const openerTightnessMap = {
            'UTG': 1.00, 'UTG1': 0.90, 'UTG2': 0.82, 'MP': 0.72,
            'LJ': 0.60, 'HJ': 0.48, 'CO': 0.30, 'BTN': 0.14, 'SB': 0.08, 'BB': 0.50
        };
        const openerTightness = openerPos ? (openerTightnessMap[openerPos] ?? 0.48) : 0.48;
        let totalOppShift = 0;

        // Realistic poker GTO approximation for VS_OPEN spots (3-Bet vs Call vs Fold)
        if (!isCustomRange && action === 'VS_OPEN') {
            const isBB = pos === 'BB';
            const isBTN = pos === 'BTN';

            if (raise === 100 && call === 0) {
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
                    raise = isBTN ? 20 : (isBB ? 15 : 10);
                    call = isBB ? 85 : (isBTN ? 65 : 20);
                } else {
                    const defendThreshold = isBB ? 48 : (isBTN ? 62 : 70);
                    if (strength >= defendThreshold) {
                        call = Math.min(90, Math.round(((strength - defendThreshold) * 3.0 + 20) / 5) * 5);
                    }
                }
            }

            // Apply Opener Position + Opener Squid Status adjustments!
            if (openerPos) {
                const posShift = (0.48 - openerTightness) * 1.05; // UTG: -0.55, HJ: 0, CO: +0.19, BTN: +0.36, SB: +0.42
                let oppSquidShift = 0;
                if (m.enabled && m.swingPts > 0) {
                    const oppIntensity = 0.35 + m.loseProb * 0.85;
                    if (!m.openerHasSquid) {
                        // Opener is hunting a squid -> steals MUCH wider, especially CO/BTN/SB
                        oppSquidShift = 0.24 * oppIntensity * (1.25 - openerTightness * 0.45);
                    } else {
                        // Opener is already safe -> opens tight & value-heavy, especially EP
                        oppSquidShift = -0.28 * oppIntensity * (0.75 + openerTightness * 0.55);
                    }
                }
                totalOppShift = Math.max(-0.85, Math.min(0.85, posShift + oppSquidShift));

                if (!isPurePremium) {
                    if (totalOppShift < -0.05) {
                        // Facing a TIGHTER opener (e.g. UTG or already-safe opener): tighten defense & shift light 3-bets to calls/folds
                        const tightAmt = Math.abs(totalOppShift);
                        const foldFloor = 55 + tightAmt * 26;
                        if (strength < foldFloor) {
                            const cutRatio = Math.min(0.92, ((foldFloor - strength) / 28) * (0.55 + tightAmt * 0.65));
                            raise = Math.max(0, Math.round((raise * (1 - cutRatio * 1.15)) / 5) * 5);
                            call = Math.max(0, Math.round((call * (1 - cutRatio * 0.95)) / 5) * 5);
                        } else if (raise > 0 && strength < 84) {
                            // Medium-strong hands (JJ, TT, AQs, KQs) 3-bet less and call more vs tight UTG/safe open
                            const shift = Math.min(raise, Math.round((raise * tightAmt * 0.45) / 5) * 5);
                            raise -= shift;
                            call = Math.min(100 - raise, call + shift);
                        }
                    } else if (totalOppShift > 0.05) {
                        // Facing a LOOSER opener (e.g. CO/BTN steal, especially un-safe opener): widen 3-bet re-steals & calls!
                        const looseAmt = totalOppShift;
                        if (raise + call > 0) {
                            const extra3Bet = Math.round((18 * looseAmt) / 5) * 5;
                            const totalActive = Math.min(100, Math.round(((raise + call) + 25 * looseAmt) / 5) * 5);
                            // Convert some calls & folds into 3-bets to punish wide stealers
                            const newRaise = Math.min(totalActive, raise + extra3Bet);
                            const newCall = Math.max(0, totalActive - newRaise);
                            raise = newRaise;
                            call = newCall;
                        } else {
                            const wideThreshold = (isBB ? 44 : (isBTN ? 54 : 60)) - looseAmt * 16;
                            if (strength >= wideThreshold) {
                                const vpip = Math.min(85, Math.round(((strength - wideThreshold) * 2.8 + 15) / 5) * 5);
                                const isBluffCandidate = (isSuited && (r1 === 0 || gap <= 2)) || (isPair);
                                const rShare = isBluffCandidate ? 0.35 : 0.2;
                                raise = Math.round((vpip * rShare) / 5) * 5;
                                call = Math.min(100 - raise, vpip - raise);
                            }
                        }
                    }
                }
            }
        } else if (!isCustomRange && action === 'VS_3BET' && openerPos && m.enabled && m.swingPts > 0) {
            const oppIntensity = 0.35 + m.loseProb * 0.85;
            if (!m.openerHasSquid) {
                // Villain hasn't got a squid -> 3-bets lighter to grab pot -> defend slightly wider
                totalOppShift = 0.20 * oppIntensity;
                if (!isPurePremium && raise + call > 0 && raise + call < 100) {
                    call = Math.min(100 - raise, call + Math.round((15 * oppIntensity) / 5) * 5);
                } else if (raise + call === 0 && strength >= 66 - oppIntensity * 8) {
                    call = Math.min(60, Math.round(((strength - (64 - oppIntensity * 8)) * 2.5) / 5) * 5);
                }
            } else {
                // Villain is safe -> 3-bet is super nutted -> fold marginal hands
                totalOppShift = -0.25 * oppIntensity;
                if (!isPurePremium && strength < 72) {
                    raise = Math.max(0, Math.round((raise * (1 - 0.35 * oppIntensity)) / 5) * 5);
                    call = Math.max(0, Math.round((call * (1 - 0.30 * oppIntensity)) / 5) * 5);
                }
            }
        }

        const effBB = startingStack / (bigBlind > 0 ? bigBlind : 10);
        const stackFactor = Math.min(1.25, Math.max(0.65, 0.75 + (effBB / 100) * 0.25));

        const activePct = (raise + call) / 100;
        const oppEvMult = 1 + totalOppShift * 0.16;
        const baseEvBB = activePct > 0
            ? Math.max(0.05, ((strength / 100) * 2.6 + activePct * 0.45) * posMult * stackFactor * oppEvMult)
            : 0;

        let squidDeltaBB = 0;

        if (m.enabled && m.swingPts > 0 && !isCustomRange) {
            const stackRatio = m.swingPts / Math.max(100, startingStack);
            const pressure = Math.min(1.6, (0.35 + m.loseProb * 1.15) * (stackRatio / 0.25));

            if (!m.heroHasSquid) {
                const winPotChance = Math.min(0.65, (strength / 100) * 0.42 * posMult * (1 + totalOppShift * 0.12));
                squidDeltaBB = m.swingBB * winPotChance * (0.12 + 0.35 * m.loseProb);

                // Don't recklessly widen trash against an already-safe EP opener!
                const tightGuard = totalOppShift < -0.35 ? Math.abs(totalOppShift) * 14 : 0;

                if (raise + call === 0 && strength >= 58 - pressure * 12 + tightGuard) {
                    const boost = Math.min(85, Math.round((strength - (56 - pressure * 12 + tightGuard)) * 2.4));
                    if (action === 'RFI') {
                        raise = Math.min(100, Math.round(boost / 5) * 5);
                    } else {
                        call = Math.min(75, Math.round(boost * 0.75 / 5) * 5);
                        raise = Math.min(100 - call, Math.round(boost * 0.25 / 5) * 5);
                    }
                } else if (raise > 0 && raise + call < 100) {
                    const add = Math.round(20 * pressure * (totalOppShift < -0.3 ? 0.5 : 1) / 5) * 5;
                    raise = Math.min(100 - call, raise + add);
                } else if (call > 0 && raise + call < 100) {
                    const add = Math.round(20 * pressure * (totalOppShift < -0.3 ? 0.5 : 1) / 5) * 5;
                    call = Math.min(100 - raise, call + add);
                }
            } else {
                squidDeltaBB = (raise + call > 0)
                    ? m.swingBB * 0.04 * (strength / 100) * m.loseProb
                    : 0;

                if (action === 'RFI' && raise > 0 && raise < 100 && strength < 68) {
                    raise = Math.max(0, raise - Math.round(15 * pressure / 5) * 5);
                } else if (action !== 'RFI' && raise > 0 && raise < 100 && strength >= 60) {
                    const shiftToCall = Math.min(raise, Math.round(20 * pressure / 5) * 5);
                    raise -= shiftToCall;
                    call = Math.min(100 - raise, call + shiftToCall);
                }
            }
        } else if (m.enabled && m.swingPts > 0 && isCustomRange) {
            // Preserve custom frequencies verbatim, still estimate Squid EV bonus
            if (!m.heroHasSquid && (raise + call > 0)) {
                const winPotChance = Math.min(0.65, (strength / 100) * 0.42 * posMult);
                squidDeltaBB = m.swingBB * winPotChance * (0.12 + 0.35 * m.loseProb);
            } else if (m.heroHasSquid && (raise + call > 0)) {
                squidDeltaBB = m.swingBB * 0.04 * (strength / 100) * m.loseProb;
            }
        }

        const fold = Math.max(0, 100 - raise - call);
        const totalEvBB = (raise + call > 0) ? Math.max(0, baseEvBB + squidDeltaBB) : 0;
        const totalEvPts = totalEvBB * (bigBlind > 0 ? bigBlind : 10);
        const equity = this.getRawEquity(hand);

        // Concise tactical explanation for Viewer & Trainer feedback
        let tacticalHint = '';
        if (action === 'VS_OPEN' && openerPos) {
            const oppLbl = this.getPositionLabel(openerPos);
            if (m.enabled) {
                if (!m.openerHasSquid && openerTightness <= 0.40) {
                    tacticalHint = `對手 ${oppLbl} 未上岸偷盲範圍極寬，建議積極 3-Bet 反偷或寬防守。`;
                } else if (m.openerHasSquid && openerTightness >= 0.70) {
                    tacticalHint = `對手 ${oppLbl} 已上岸仍從前位開池，範圍極緊重價值，邊緣牌須紀律棄牌。`;
                } else if (m.openerHasSquid) {
                    tacticalHint = `對手 ${oppLbl} 已上岸開池偏保守，減少輕率 3-Bet 詐唬。`;
                } else if (!m.heroHasSquid) {
                    tacticalHint = `你與 ${oppLbl} 皆未上岸（剩 ${m.remaining}/${m.totalSquids} 條），搶池獎勵高，可適度放寬進池與 3-Bet。`;
                } else {
                    tacticalHint = `你已上岸面對未上岸 ${oppLbl}，可多用中強牌 Call 抓對手過度激進。`;
                }
            } else {
                tacticalHint = openerTightness >= 0.70
                    ? `面對前位 ${oppLbl} 緊開池，縮緊跟注與 3-Bet 範圍。`
                    : (openerTightness <= 0.35 ? `面對後位 ${oppLbl} 寬偷盲，放大 3-Bet 與防守頻率。` : `面對中位 ${oppLbl} 標準開池範圍。`);
            }
        } else if (action === 'VS_3BET' && openerPos && m.enabled) {
            const oppLbl = this.getPositionLabel(openerPos);
            tacticalHint = m.openerHasSquid
                ? `已上岸的 ${oppLbl} 進行 3-Bet 通常極強，邊緣牌建議棄牌。`
                : `未上岸的 ${oppLbl} 3-Bet 頻率偏高（搶魷魚），可適度放寬防守。`;
        } else if (m.enabled) {
            tacticalHint = !m.heroHasSquid
                ? `未上岸（剩 ${m.remaining}/${m.totalSquids} 條，單條 ${m.swingPts.toFixed(0)} 點）：進池搶鍋 EV 明顯提升。`
                : `已上岸：避開高波動邊緣開池，專注抓未上岸對手的過度詐唬。`;
        }

        return { raise, call, fold, baseEvBB, squidDeltaBB, totalEvBB, totalEvPts, equity, isCustom: isCustomRange, tacticalHint };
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

    recordMistake: function(scenarioId, hand, isCorrect, meta) {
        const key = `${scenarioId}_${hand}`;
        if (!this.mistakes[key]) {
            this.mistakes[key] = { tries: 0, mistakes: 0, hand: hand, scenario: scenarioId };
        }
        this.mistakes[key].tries++;
        if (!isCorrect) this.mistakes[key].mistakes++;
        if (meta) this.mistakes[key].meta = meta;
        this.saveMistakes();
    },

    getCustomRangeKey: function(position, action, openerPosition) {
        const pos = position || this.currentPosition;
        const act = action || this.currentAction;
        const opp = openerPosition !== undefined ? openerPosition : this.openerPosition;
        if ((act === 'VS_OPEN' || act === 'VS_3BET') && opp) {
            return `${pos}_vs_${opp}`;
        }
        return pos;
    },

    hasCustomRange: function(overrides) {
        const o = overrides || {};
        const gt = o.gameType || this.currentGameType;
        const act = o.action || this.currentAction;
        const pos = o.position || this.currentPosition;
        const opp = o.openerPosition !== undefined ? o.openerPosition : this.openerPosition;

        const specificKey = this.getCustomRangeKey(pos, act, opp);
        if (this.customRanges[gt]?.[act]?.[specificKey]) return true;
        if (specificKey !== pos && this.customRanges[gt]?.[act]?.[pos]) return true;
        return false;
    },

    getRangeData: function(overrides) {
        const o = overrides || {};
        const gt = o.gameType || this.currentGameType;
        const act = o.action || this.currentAction;
        const pos = o.position || this.currentPosition;
        const opp = o.openerPosition !== undefined ? o.openerPosition : this.openerPosition;

        const specificKey = this.getCustomRangeKey(pos, act, opp);
        let r = this.customRanges[gt]?.[act]?.[specificKey];
        if (!r && specificKey !== pos) {
            r = this.customRanges[gt]?.[act]?.[pos];
        }
        if (!r) r = this.currentRanges?.[gt]?.[act]?.[pos] || {};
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
            this.ensureValidOpponentPosition();
            this.updateOpenerUI();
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
            this.updateOpenerUI();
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

        document.querySelectorAll('.squid-status-btn[data-squid-status]').forEach(btn => {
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
            this.ensureValidOpponentPosition();
            this.updateOpenerUI();
            this.triggerUpdate();
        });

        const openerSelect = document.getElementById('opener-position');
        openerSelect?.addEventListener('change', (e) => {
            this.openerPosition = e.target.value || null;
            this.saveSquidSettings();
            this.updateOpenerUI();
            this.triggerUpdate();
        });

        document.querySelectorAll('.opener-squid-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.openerHasSquid = btn.dataset.openerSquid === 'safe';
                this.saveSquidSettings();
                this.updateOpenerUI();
                this.triggerUpdate();
            });
        });

        const selectPosition = (pos) => {
            this.currentPosition = pos;
            document.querySelectorAll('.pos-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.pos === pos);
            });
            document.querySelectorAll('.seat').forEach(s => {
                s.classList.toggle('active', s.dataset.pos === pos);
            });
            this.ensureValidOpponentPosition();
            this.updateOpenerUI();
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

    setupMobileSetupToggle: function() {
        const toggleBtn = document.getElementById('btn-toggle-setup');
        const leftPanel = document.querySelector('.left-panel');
        const arrow = document.getElementById('setup-toggle-arrow');
        if (!toggleBtn || !leftPanel) return;

        // Default collapsed on narrow screens so the 13x13 matrix is immediately visible
        const setCollapsed = (collapsed) => {
            leftPanel.classList.toggle('is-collapsed', collapsed);
            toggleBtn.setAttribute('aria-expanded', String(!collapsed));
            if (arrow) arrow.textContent = collapsed ? '展開 ▼' : '收合 ▲';
        };

        if (window.innerWidth <= 960) {
            setCollapsed(true);
        }

        toggleBtn.addEventListener('click', () => {
            const isNowCollapsed = !leftPanel.classList.contains('is-collapsed');
            setCollapsed(isNowCollapsed);
        });
    },

    updateMobileSetupSummary: function() {
        const el = document.getElementById('mobile-setup-summary');
        if (!el) return;
        const pos = this.getPositionLabel ? this.getPositionLabel(this.currentPosition) : this.currentPosition;
        const effBB = this.getEffectiveBB ? Math.round(this.getEffectiveBB()) : 80;
        const gtShort = { '10MAX': '10M', '9MAX': '9M', '6MAX': '6M', 'MTT_20BB': '20BB', 'MTT_40BB': '40BB' };
        const actMap = { RFI: 'RFI', VS_OPEN: 'vsO', VS_3BET: 'vs3B' };
        const actLabel = actMap[this.currentAction] || this.currentAction;
        const m = this.getSquidMetrics ? this.getSquidMetrics() : null;
        const squidStr = m && m.enabled ? ` · 🦑${m.remaining}/${m.totalSquids}` : '';
        el.textContent = `${gtShort[this.currentGameType] || this.currentGameType} · ${effBB}BB · ${pos} ${actLabel}${squidStr}`;
    },

    triggerUpdate: function() {
        this.updateMobileSetupSummary();
        if (window.GTOViewer) window.GTOViewer.updateUI();
        if (window.GTOEditor && !document.getElementById('analysis-view').classList.contains('hidden')) {
            window.GTOEditor.loadRangeIntoEditor();
        }
    },

    setupNavigation: function() {
        const views = ['viewer', 'trainer', 'analysis', 'quiz', 'cheatsheet'];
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

                if (leftPanel) {
                    leftPanel.classList.toggle('panel-inactive', v === 'trainer' || v === 'quiz' || v === 'cheatsheet');
                }

                if (v === 'trainer' && window.GTOTrainer) window.GTOTrainer.generateQuestion();
                if (v === 'quiz' && window.GTOQuiz) window.GTOQuiz.generateQuestion();
                if (v === 'cheatsheet' && window.GTOCheatSheet) window.GTOCheatSheet.init();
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
