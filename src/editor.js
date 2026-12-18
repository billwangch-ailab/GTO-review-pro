window.GTOEditor = {
    isPainting: false,
    brushRaise: 100,
    brushCall: 0,
    _initialized: false,

    init: function() {
        if (this._initialized) return;
        this._initialized = true;
        this.generateEditMatrix();
        this.setupBrushControls();
        document.getElementById('btn-save-range')?.addEventListener('click', () => this.saveCustomRange());
        document.getElementById('btn-clear-range')?.addEventListener('click', () => this.clearEditor());
    },

    setupBrushControls: function() {
        const presetSelect = document.getElementById('edit-action');
        const raiseInput = document.getElementById('brush-raise');
        const callInput = document.getElementById('brush-call');
        const foldLabel = document.getElementById('brush-fold');

        const syncInputs = (changed) => {
            let r = Math.max(0, Math.min(100, parseInt(raiseInput?.value || 0, 10) || 0));
            let c = Math.max(0, Math.min(100, parseInt(callInput?.value || 0, 10) || 0));
            if (r + c > 100) {
                if (changed === 'raise') c = 100 - r;
                else r = 100 - c;
            }
            this.brushRaise = r;
            this.brushCall = c;
            if (raiseInput) raiseInput.value = r;
            if (callInput) callInput.value = c;
            if (foldLabel) foldLabel.textContent = 100 - r - c;
        };

        presetSelect?.addEventListener('change', (e) => {
            const parts = e.target.value.split(',');
            if (parts.length === 2) {
                if (raiseInput) raiseInput.value = parseInt(parts[0], 10) || 0;
                if (callInput) callInput.value = parseInt(parts[1], 10) || 0;
                syncInputs('raise');
            }
        });

        raiseInput?.addEventListener('input', () => syncInputs('raise'));
        callInput?.addEventListener('input', () => syncInputs('call'));
        syncInputs('raise');
    },

    applyCellVisual: function(cell, raise, call) {
        const fold = Math.max(0, 100 - raise - call);
        cell.dataset.raise = raise;
        cell.dataset.call = call;
        const rBar = cell.querySelector('.cell-bar-raise');
        const cBar = cell.querySelector('.cell-bar-call');
        const fBar = cell.querySelector('.cell-bar-fold');
        if (rBar) rBar.style.width = `${raise}%`;
        if (cBar) cBar.style.width = `${call}%`;
        if (fBar) fBar.style.width = `${fold}%`;
    },

    generateEditMatrix: function() {
        const container = document.getElementById('edit-matrix');
        if (!container) return;
        container.innerHTML = '';

        const ranks = window.GTO.ranks;
        for (let r1 = 0; r1 < ranks.length; r1++) {
            for (let r2 = 0; r2 < ranks.length; r2++) {
                const cell = document.createElement('div');
                cell.className = 'hand-cell';
                
                let hand = '';
                if (r1 === r2) hand = ranks[r1] + ranks[r2];
                else if (r1 < r2) hand = ranks[r1] + ranks[r2] + 's';
                else hand = ranks[r2] + ranks[r1] + 'o';

                cell.dataset.hand = hand;
                cell.dataset.raise = '0';
                cell.dataset.call = '0';
                
                const textSpan = document.createElement('span');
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

                cell.addEventListener('mousedown', () => {
                    this.isPainting = true;
                    this.paintCell(cell);
                });
                cell.addEventListener('mouseenter', () => {
                    if (this.isPainting) this.paintCell(cell);
                });

                container.appendChild(cell);
            }
        }

        document.addEventListener('mouseup', () => this.isPainting = false);
        document.addEventListener('mouseleave', () => this.isPainting = false);

        // Touch drag-painting support for mobile devices
        container.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            if (!touch) return;
            const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('.hand-cell');
            if (target && container.contains(target)) {
                e.preventDefault();
                this.isPainting = true;
                this.paintCell(target);
            }
        }, { passive: false });

        container.addEventListener('touchmove', (e) => {
            if (!this.isPainting) return;
            const touch = e.touches[0];
            if (!touch) return;
            e.preventDefault();
            const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest('.hand-cell');
            if (target && container.contains(target)) {
                this.paintCell(target);
            }
        }, { passive: false });

        container.addEventListener('touchend', () => { this.isPainting = false; });
        container.addEventListener('touchcancel', () => { this.isPainting = false; });
    },

    paintCell: function(cell) {
        this.applyCellVisual(cell, this.brushRaise, this.brushCall);
    },

    loadRangeIntoEditor: function() {
        const g = window.GTO;
        const spotLabelEl = document.getElementById('editor-spot-label');
        if (spotLabelEl && window.GTOStorage) {
            spotLabelEl.textContent = `編輯中：${window.GTOStorage.getCurrentSpotLabel()}`;
        }

        document.querySelectorAll('#edit-matrix .hand-cell').forEach(cell => {
            const hand = cell.dataset.hand;
            const strat = g.getHandStrategy ? g.getHandStrategy(hand) : { raise: 0, call: 0 };
            this.applyCellVisual(cell, strat.raise, strat.call);
        });
    },

    saveCustomRange: function() {
        const rangeData = {};
        document.querySelectorAll('#edit-matrix .hand-cell').forEach(cell => {
            const raise = parseInt(cell.dataset.raise, 10) || 0;
            const call = parseInt(cell.dataset.call, 10) || 0;
            if (raise > 0 || call > 0) {
                rangeData[cell.dataset.hand] = { raise, call, fold: Math.max(0, 100 - raise - call) };
            }
        });

        const g = window.GTO;
        const key = g.getCustomRangeKey ? g.getCustomRangeKey() : g.currentPosition;
        if (!g.customRanges[g.currentGameType]) g.customRanges[g.currentGameType] = {};
        if (!g.customRanges[g.currentGameType][g.currentAction]) g.customRanges[g.currentGameType][g.currentAction] = {};
        g.customRanges[g.currentGameType][g.currentAction][key] = rangeData;

        localStorage.setItem('GTO_CUSTOM_RANGES', JSON.stringify(g.customRanges));
        const label = window.GTOStorage ? window.GTOStorage.getCurrentSpotLabel() : `${g.currentGameType} ${key}`;
        alert(`自訂頻率範圍已儲存 (${label})！`);
        g.triggerUpdate();
    },

    clearEditor: function() {
        document.querySelectorAll('#edit-matrix .hand-cell').forEach(cell => {
            this.applyCellVisual(cell, 0, 0);
        });
    }
};

document.addEventListener('DOMContentLoaded', () => { if (window.GTO) window.GTOEditor.init(); });
