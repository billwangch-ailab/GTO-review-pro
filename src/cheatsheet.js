window.GTOCheatSheet = {
    _initialized: false,
    activeTab: 'flashcards',
    activeCategory: '全部',
    allExpanded: false,

    init: function() {
        if (this._initialized) return;
        this._initialized = true;

        this.bindSubTabs();
        this.renderFlashcardFilters();
        this.renderFlashcards();
        this.renderOutsTable();
        this.renderPotOddsTable();
        this.bindCalculators();
        this.updateOutsCalc();
        this.updatePotOddsCalc();

        document.getElementById('btn-cs-go-quiz')?.addEventListener('click', () => {
            document.getElementById('nav-quiz')?.click();
        });

        document.getElementById('btn-toggle-all-cards')?.addEventListener('click', () => {
            this.allExpanded = !this.allExpanded;
            const btn = document.getElementById('btn-toggle-all-cards');
            if (btn) btn.textContent = this.allExpanded ? '全部收合' : '全部翻開';
            document.querySelectorAll('.flashcard').forEach(card => {
                card.classList.toggle('is-flipped', this.allExpanded);
            });
        });
    },

    bindSubTabs: function() {
        document.querySelectorAll('.cs-subtab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.csTab;
                if (!tab) return;
                this.activeTab = tab;
                document.querySelectorAll('.cs-subtab-btn').forEach(b => b.classList.toggle('active', b === btn));
                document.querySelectorAll('.cs-panel').forEach(p => {
                    p.classList.toggle('hidden', p.id !== `cs-panel-${tab}`);
                });
            });
        });
    },

    renderFlashcardFilters: function() {
        const wrap = document.getElementById('cs-category-filters');
        if (!wrap || !window.POKER_CHEATSHEET) return;

        const cats = ['全部', ...new Set(window.POKER_CHEATSHEET.flashcards.map(c => c.category))];
        wrap.innerHTML = '';
        cats.forEach(cat => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cs-filter-pill' + (cat === this.activeCategory ? ' active' : '');
            btn.textContent = cat;
            btn.addEventListener('click', () => {
                this.activeCategory = cat;
                this.allExpanded = false;
                const toggleBtn = document.getElementById('btn-toggle-all-cards');
                if (toggleBtn) toggleBtn.textContent = '全部翻開';
                wrap.querySelectorAll('.cs-filter-pill').forEach(b => b.classList.toggle('active', b === btn));
                this.renderFlashcards();
            });
            wrap.appendChild(btn);
        });
    },

    renderFlashcards: function() {
        const grid = document.getElementById('cs-flashcards-grid');
        if (!grid || !window.POKER_CHEATSHEET) return;

        const cards = window.POKER_CHEATSHEET.flashcards.filter(c =>
            this.activeCategory === '全部' || c.category === this.activeCategory
        );

        grid.innerHTML = '';
        cards.forEach(card => {
            const el = document.createElement('article');
            el.className = 'flashcard' + (this.allExpanded ? ' is-flipped' : '');
            el.tabIndex = 0;
            el.setAttribute('role', 'button');
            el.setAttribute('aria-label', card.frontTitle);

            const detailsHtml = card.details.map(d => `<li>${d}</li>`).join('');
            el.innerHTML = `
                <div class="flashcard-top">
                    <span class="fc-cat-badge">${card.category}</span>
                    <span class="fc-tag">${card.tag}</span>
                </div>
                <h3 class="fc-title">${card.frontTitle}</h3>
                <div class="fc-front-hint">${card.frontHint} <span class="fc-flip-icon">▼</span></div>
                <div class="fc-back">
                    <div class="fc-mantra">${card.mantra}</div>
                    <ul class="fc-details">${detailsHtml}</ul>
                </div>
            `;

            const toggle = () => el.classList.toggle('is-flipped');
            el.addEventListener('click', toggle);
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggle();
                }
            });

            grid.appendChild(el);
        });
    },

    renderOutsTable: function() {
        const tbody = document.getElementById('cs-outs-tbody');
        if (!tbody || !window.POKER_CHEATSHEET) return;

        tbody.innerHTML = window.POKER_CHEATSHEET.outsTable.map(row => `
            <tr>
                <td class="cs-td-main">
                    <div class="cs-draw-name">${row.draw}</div>
                    <div class="cs-draw-ex">${row.example}</div>
                </td>
                <td class="cs-td-num cs-highlight-outs">${row.outs}</td>
                <td class="cs-td-num">
                    <strong>${row.flopRule}</strong>
                    <span class="cs-exact-sub">(${row.flopExact})</span>
                </td>
                <td class="cs-td-num">
                    <strong>${row.turnRule}</strong>
                    <span class="cs-exact-sub">(${row.turnExact})</span>
                </td>
            </tr>
        `).join('');
    },

    renderPotOddsTable: function() {
        const tbody = document.getElementById('cs-potodds-tbody');
        if (!tbody || !window.POKER_CHEATSHEET) return;

        tbody.innerHTML = window.POKER_CHEATSHEET.potOddsTable.map(row => `
            <tr>
                <td class="cs-td-main"><strong>${row.sizing}</strong></td>
                <td class="cs-td-num">${row.ratio}</td>
                <td class="cs-td-num cs-highlight-call">${row.callEquity}</td>
                <td class="cs-td-num cs-highlight-bluff">${row.bluffFE}</td>
                <td class="cs-td-num cs-highlight-mdf">${row.mdf}</td>
                <td class="cs-td-num">${row.turnOuts}</td>
            </tr>
        `).join('');
    },

    bindCalculators: function() {
        const outsRange = document.getElementById('calc-outs-range');
        const outsInput = document.getElementById('calc-outs-input');

        outsRange?.addEventListener('input', (e) => {
            if (outsInput) outsInput.value = e.target.value;
            this.updateOutsCalc();
        });
        outsInput?.addEventListener('input', (e) => {
            let v = parseInt(e.target.value, 10);
            if (isNaN(v)) return;
            v = Math.max(1, Math.min(20, v));
            if (outsRange) outsRange.value = v;
            this.updateOutsCalc();
        });

        const potInput = document.getElementById('calc-pot-input');
        const betInput = document.getElementById('calc-bet-input');
        potInput?.addEventListener('input', () => this.updatePotOddsCalc());
        betInput?.addEventListener('input', () => this.updatePotOddsCalc());

        document.querySelectorAll('.cs-quick-bet-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const ratio = parseFloat(btn.dataset.betRatio);
                const pot = parseFloat(potInput?.value) || 100;
                if (betInput && !isNaN(ratio)) {
                    betInput.value = Math.round(pot * ratio * 10) / 10;
                    this.updatePotOddsCalc();
                }
            });
        });
    },

    updateOutsCalc: function() {
        const outsInput = document.getElementById('calc-outs-input');
        let outs = parseInt(outsInput?.value, 10);
        if (isNaN(outs)) outs = 9;
        outs = Math.max(1, Math.min(20, outs));

        const flopRule = outs >= 9 ? (outs * 4 - (outs - 8)) : (outs * 4);
        const flopExact = (1 - ((47 - outs) / 47) * ((46 - outs) / 46)) * 100;
        const turnRule = outs * 2;
        const turnExact = (outs / 46) * 100;

        const setEl = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        setEl('calc-outs-flop-rule', `${flopRule}%`);
        setEl('calc-outs-flop-exact', `精確 ${flopExact.toFixed(1)}%`);
        setEl('calc-outs-turn-rule', `${turnRule}%`);
        setEl('calc-outs-turn-exact', `精確 ${turnExact.toFixed(1)}%`);

        // Max pot-fraction bet you can profitably call on the Turn (exact)
        const maxTurnBetPct = turnExact < 50 ? (turnExact / (100 - 2 * turnExact)) * 100 : 200;
        const tipEl = document.getElementById('calc-outs-tip');
        if (tipEl) {
            tipEl.textContent = `💡 轉牌（只剩 1 張牌）拿 ${outs} 張乾淨 Outs 時，直接賠率最多可跟注約 ${Math.min(200, maxTurnBetPct).toFixed(0)}% 底池的下注（未含隱含賠率）。`;
        }
    },

    updatePotOddsCalc: function() {
        const pot = Math.max(0.1, parseFloat(document.getElementById('calc-pot-input')?.value) || 100);
        const bet = Math.max(0.1, parseFloat(document.getElementById('calc-bet-input')?.value) || 50);

        const sizingPct = (bet / pot) * 100;
        const totalPotAfterCall = pot + bet * 2;
        const callEquity = (bet / totalPotAfterCall) * 100;
        const ratio = (pot + bet) / bet;
        const bluffFE = (bet / (pot + bet)) * 100;
        const mdf = (pot / (pot + bet)) * 100;
        const approxTurnOuts = Math.ceil((callEquity / 100) * 46);
        const approxFlopOuts = Math.max(1, Math.ceil(callEquity / 4));

        const setEl = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        setEl('calc-po-sizing', `${sizingPct.toFixed(0)}% 池（賠率 ${ratio.toFixed(2)} : 1）`);
        setEl('calc-po-call-eq', `${callEquity.toFixed(1)}%`);
        setEl('calc-po-bluff-fe', `${bluffFE.toFixed(1)}%`);
        setEl('calc-po-mdf', `${mdf.toFixed(1)}%`);
        setEl('calc-po-outs-need', `Turn 約需 ${approxTurnOuts} outs ｜ Flop 2街約需 ${approxFlopOuts} outs`);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (window.GTO) window.GTOCheatSheet.init();
});
