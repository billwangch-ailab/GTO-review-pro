window.GTOViewer = {
    cellDisplayMode: 'ev_bb',
    _initialized: false,

    init: function() {
        if (this._initialized) return;
        this._initialized = true;
        this.generateMatrix();
        document.getElementById('cell-display-mode')?.addEventListener('change', (e) => {
            this.cellDisplayMode = e.target.value;
            this.updateUI();
        });
    },

    generateMatrix: function() {
        const container = document.getElementById('range-matrix');
        if (!container) return;
        container.innerHTML = '';

        const ranks = window.GTO.ranks;
        for (let r1 = 0; r1 < ranks.length; r1++) {
            for (let r2 = 0; r2 < ranks.length; r2++) {
                const cell = document.createElement('div');
                cell.className = 'hand-cell';
                
                let hand = '';
                if (r1 === r2) hand = ranks[r1] + ranks[r2]; // pair
                else if (r1 < r2) hand = ranks[r1] + ranks[r2] + 's'; // suited
                else hand = ranks[r2] + ranks[r1] + 'o'; // offsuit

                cell.dataset.hand = hand;
                
                const textSpan = document.createElement('span');
                textSpan.className = 'cell-hand';
                textSpan.textContent = hand;
                cell.appendChild(textSpan);

                const barsDiv = document.createElement('div');
                barsDiv.className = 'cell-bars';
                barsDiv.innerHTML = `
                    <div class="cell-bar-raise" style="width: 0%"></div>
                    <div class="cell-bar-call" style="width: 0%"></div>
                    <div class="cell-bar-fold" style="width: 100%"></div>
                `;
                cell.appendChild(barsDiv);

                const pctSpan = document.createElement('span');
                pctSpan.className = 'cell-pct';
                pctSpan.textContent = '';
                pctSpan.style.display = 'none';
                cell.appendChild(pctSpan);

                cell.addEventListener('mouseenter', () => {
                    if (!window.GTO.pinnedHand) this.showDetails(hand);
                });

                cell.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (window.GTO.pinnedHand === hand) {
                        // Unpin
                        window.GTO.pinnedHand = null;
                        cell.style.boxShadow = '';
                        cell.style.zIndex = '';
                        const hoverDetails = document.getElementById('hover-details');
                        if (hoverDetails) hoverDetails.style.opacity = '0.5';
                    } else {
                        // Unpin old
                        if (window.GTO.pinnedHand) {
                            const oldCell = document.querySelector(`.hand-cell[data-hand="${window.GTO.pinnedHand}"]`);
                            if (oldCell) {
                                oldCell.style.boxShadow = '';
                                oldCell.style.zIndex = '';
                            }
                        }
                        // Pin new
                        window.GTO.pinnedHand = hand;
                        cell.style.boxShadow = '0 0 0 3px #FBBF24, 0 0 15px rgba(251, 191, 36, 0.6)';
                        cell.style.zIndex = '10';
                        const hoverDetails = document.getElementById('hover-details');
                        if (hoverDetails) hoverDetails.style.opacity = '1';
                        this.showDetails(hand);
                    }
                });

                container.appendChild(cell);
            }
        }

        // Global click to unpin
        document.addEventListener('click', (e) => {
            if (window.GTO.pinnedHand && !e.target.closest('.hand-cell') && !e.target.closest('.hover-details')) {
                const oldCell = document.querySelector(`.hand-cell[data-hand="${window.GTO.pinnedHand}"]`);
                if (oldCell) {
                    oldCell.style.boxShadow = '';
                    oldCell.style.zIndex = '';
                }
                window.GTO.pinnedHand = null;
                const hoverDetails = document.getElementById('hover-details');
                if (hoverDetails) hoverDetails.style.opacity = '0.5';
            }
        });
    },

    updateUI: function() {
        const actionNames = { 'RFI': 'RFI', 'VS_OPEN': 'vs Open', 'VS_3BET': 'vs 3-Bet' };
        const titleEl = document.getElementById('current-range-title');
        const subTitleEl = document.getElementById('range-subtitle');
        const posLabel = window.GTO.getPositionLabel ? window.GTO.getPositionLabel(window.GTO.currentPosition) : window.GTO.currentPosition;
        const oppPos = window.GTO.openerPosition;
        const oppLabel = oppPos && window.GTO.getPositionLabel ? window.GTO.getPositionLabel(oppPos) : oppPos;

        if (titleEl) {
            if (window.GTO.currentAction === 'VS_OPEN' && oppLabel) {
                titleEl.textContent = `${posLabel} vs ${oppLabel} Open Range`;
            } else if (window.GTO.currentAction === 'VS_3BET' && oppLabel) {
                titleEl.textContent = `${posLabel} vs ${oppLabel} 3-Bet Range`;
            } else {
                titleEl.textContent = `${posLabel} ${actionNames[window.GTO.currentAction]} Range`;
            }
        }
        
        if (subTitleEl) {
            const stack = window.GTO.startingStack || 800;
            const effBB = window.GTO.getEffectiveBB ? window.GTO.getEffectiveBB() : 80;
            const m = window.GTO.getSquidMetrics ? window.GTO.getSquidMetrics() : null;
            let squidTag = '';
            if (m && m.enabled) {
                const oppSquidTag = ((window.GTO.currentAction === 'VS_OPEN' || window.GTO.currentAction === 'VS_3BET') && oppLabel)
                    ? ` · 對手${oppLabel}${m.openerHasSquid ? '已上岸' : '未上岸'}`
                    : '';
                squidTag = ` | 🦑 Hero${m.heroHasSquid ? '已上岸' : '未上岸'}${oppSquidTag} (剩 ${m.remaining}/${m.totalSquids} 條 · ${m.swingPts.toFixed(0)}點)`;
            }

            if (window.GTO.currentGameType === 'MTT_20BB') {
                subTitleEl.textContent = `20BB Effective (MTT Short Stack) | 買入 ${stack} 點${squidTag}`;
            } else if (window.GTO.currentGameType === 'MTT_40BB') {
                subTitleEl.textContent = `40BB Effective (MTT Medium Depth) | 買入 ${stack} 點${squidTag}`;
            } else {
                const tableLabel = window.GTO.currentGameType === '10MAX' ? '10-Max' : (window.GTO.currentGameType === '9MAX' ? '9-Max' : '6-Max');
                subTitleEl.textContent = `${tableLabel} | 買入 ${stack} 點 (${effBB.toFixed(1)}BB)${squidTag}`;
            }
        }

        let totalWeight = 0;
        let activeWeight = 0;

        document.querySelectorAll('#range-matrix .hand-cell').forEach(cell => {
            const hand = cell.dataset.hand;
            const strat = window.GTO.getHandStrategy(hand);
            
            const rBar = cell.querySelector('.cell-bar-raise');
            const cBar = cell.querySelector('.cell-bar-call');
            const fBar = cell.querySelector('.cell-bar-fold');
            if (rBar) rBar.style.width = `${strat.raise}%`;
            if (cBar) cBar.style.width = `${strat.call}%`;
            if (fBar) fBar.style.width = `${strat.fold}%`;
            
            const pctSpan = cell.querySelector('.cell-pct');
            if (pctSpan) {
                const activePct = strat.raise + strat.call;
                if (this.cellDisplayMode === 'ev_bb') {
                    if (strat.totalEvBB > 0) {
                        pctSpan.textContent = `+${strat.totalEvBB.toFixed(1)}`;
                        pctSpan.style.display = 'block';
                    } else {
                        pctSpan.style.display = 'none';
                    }
                } else if (this.cellDisplayMode === 'ev_pts') {
                    if (strat.totalEvPts > 0) {
                        pctSpan.textContent = `+${Math.round(strat.totalEvPts)}`;
                        pctSpan.style.display = 'block';
                    } else {
                        pctSpan.style.display = 'none';
                    }
                } else {
                    if (activePct > 0 && activePct < 100) {
                        pctSpan.textContent = `${activePct}%`;
                        pctSpan.style.display = 'block';
                    } else if (strat.raise > 0 && strat.call > 0) {
                        pctSpan.textContent = `${strat.raise}/${strat.call}`;
                        pctSpan.style.display = 'block';
                    } else {
                        pctSpan.style.display = 'none';
                    }
                }
            }

            let weight = 12;
            if (hand.length === 2) weight = 6;
            else if (hand.endsWith('s')) weight = 4;

            totalWeight += weight;
            activeWeight += weight * ((strat.raise + strat.call) / 100);
        });

        const overallFreq = totalWeight > 0 ? (activeWeight / totalWeight) * 100 : 0;
        const freqEl = document.getElementById('raise-freq');
        if (freqEl) freqEl.textContent = `${overallFreq.toFixed(1)}%`;

        if (window.GTO.pinnedHand) {
            this.showDetails(window.GTO.pinnedHand);
        }
    },

    showDetails: function(hand) {
        const details = document.getElementById('hover-details');
        if (!details) return;
        details.style.opacity = '';
        details.classList.add('visible');
        
        const handTitle = document.querySelector('.hover-hand');
        if (handTitle) handTitle.textContent = hand;

        const strat = window.GTO.getHandStrategy(hand);
        const eqEl = document.getElementById('hover-equity');
        if (eqEl && typeof strat.equity === 'number') {
            eqEl.textContent = `Equity: ${strat.equity.toFixed(1)}%`;
        }
        const evEl = document.getElementById('hover-ev');
        if (evEl) {
            evEl.textContent = strat.totalEvBB > 0
                ? `EV: +${strat.totalEvBB.toFixed(2)} BB (+${strat.totalEvPts.toFixed(1)} 點)`
                : `EV: 0.00 BB (0.0 點)`;
            evEl.style.color = strat.totalEvBB === 0 ? "var(--text-secondary)" : "#10B981";
        }

        const noteEl = document.getElementById('hover-squid-note');
        if (noteEl) {
            const m = window.GTO.getSquidMetrics();
            const hintPart = strat.tacticalHint ? ` ｜ ${strat.tacticalHint}` : '';
            if (m.enabled && strat.squidDeltaBB > 0) {
                const deltaPts = strat.squidDeltaBB * (window.GTO.bigBlind || 10);
                noteEl.textContent = `🦑 魷魚加成 +${strat.squidDeltaBB.toFixed(2)} BB (+${deltaPts.toFixed(1)} 點)｜基礎 EV +${strat.baseEvBB.toFixed(2)} BB${hintPart}`;
            } else if (m.enabled) {
                noteEl.textContent = `🦑 魷魚模式 (${m.heroHasSquid ? '已上岸' : '未上岸'}，單條 ${m.swingPts.toFixed(0)} 點)${hintPart}`;
            } else {
                noteEl.textContent = strat.tacticalHint || '';
            }
        }

        const rFill = document.getElementById('hover-raise-fill');
        const rPct = document.getElementById('hover-raise-pct');
        if (rFill) rFill.style.width = `${strat.raise}%`;
        if (rPct) rPct.textContent = `${strat.raise}%`;

        const cFill = document.getElementById('hover-call-fill');
        const cPct = document.getElementById('hover-call-pct');
        if (cFill) cFill.style.width = `${strat.call}%`;
        if (cPct) cPct.textContent = `${strat.call}%`;
        
        const fFill = document.getElementById('hover-fold-fill');
        const fPct = document.getElementById('hover-fold-pct');
        if (fFill) fFill.style.width = `${strat.fold}%`;
        if (fPct) fPct.textContent = `${strat.fold}%`;
    }
};
