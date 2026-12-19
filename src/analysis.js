window.GTOAnalysis = {
    init: function() {
        const btn = document.getElementById('btn-clear-mistakes');
        if (btn) {
            btn.addEventListener('click', () => {
                if (confirm('確定要清除所有錯題紀錄嗎？')) {
                    window.GTO.mistakes = {};
                    window.GTO.saveMistakes();
                    this.renderReport();
                }
            });
        }

        const drillBtn = document.getElementById('btn-drill-weakness');
        if (drillBtn) {
            drillBtn.addEventListener('click', () => {
                const mistakesArr = Object.values(window.GTO.mistakes || {}).filter(m => m.mistakes > 0);
                if (mistakesArr.length === 0) {
                    alert('目前還沒有錯題紀錄！先到 Trainer 練習幾手，系統就會自動記錄你的弱點。');
                    return;
                }
                const modeSelect = document.getElementById('trainer-mode-select');
                if (modeSelect) {
                    modeSelect.value = 'weakness_drill';
                    if (window.GTOTrainer?.saveSettings) window.GTOTrainer.saveSettings();
                }
                document.getElementById('nav-trainer')?.click();
            });
        }
    },

    renderReport: function() {
        const container = document.getElementById('analysis-report');
        if (!container) return;
        
        const mistakesObj = window.GTO.mistakes;
        if (!mistakesObj || Object.keys(mistakesObj).length === 0) {
            container.innerHTML = `<div class="placeholder-text">Play some hands in Trainer mode to generate your weakness report!</div>`;
            return;
        }

        const mistakesArr = Object.values(mistakesObj)
            .filter(m => m.mistakes > 0)
            .sort((a, b) => b.mistakes - a.mistakes);

        if (mistakesArr.length === 0) {
            container.innerHTML = `<div class="placeholder-text">You have no recorded mistakes! Great job!</div>`;
            return;
        }

        let html = `<div class="report-list">`;
        
        mistakesArr.slice(0, 5).forEach((m, i) => {
            const errRate = ((m.mistakes / m.tries) * 100).toFixed(1);
            let context = m.scenario.replace(/_/g, ' ');
            html += `
                <div class="report-item">
                    <div class="report-rank">#${i+1}</div>
                    <div class="report-hand">${m.hand}</div>
                    <div class="report-details">
                        <div class="report-scenario">${context}</div>
                        <div class="report-stats">
                            <span class="error-rate">${errRate}% Error Rate</span> 
                            <span class="error-count">(${m.mistakes} mistakes in ${m.tries} tries)</span>
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += `</div>`;

        // Generate Heatmap
        html += `<h3 style="margin-top: 32px; color: var(--text-primary);">Mistake Heatmap</h3>`;
        html += `<div class="matrix-container" style="margin-top: 16px;"><div class="range-matrix" id="heatmap-matrix">`;
        
        const handStats = {};
        Object.values(mistakesObj).forEach(m => {
            if (!handStats[m.hand]) handStats[m.hand] = { tries: 0, mistakes: 0 };
            handStats[m.hand].tries += m.tries;
            handStats[m.hand].mistakes += m.mistakes;
        });

        const ranks = window.GTO.ranks;
        for (let i = 0; i < ranks.length; i++) {
            for (let j = 0; j < ranks.length; j++) {
                let hand = '';
                if (i === j) hand = ranks[i] + ranks[j];
                else if (i < j) hand = ranks[i] + ranks[j] + 's';
                else hand = ranks[j] + ranks[i] + 'o';

                const stats = handStats[hand];
                let bgStyle = 'background-color: var(--bg-card);';
                let opacity = 0;
                let text = '';
                
                if (stats) {
                    if (stats.mistakes > 0) {
                        const errRate = stats.mistakes / stats.tries;
                        // Intensity based on mistakes count and rate
                        const intensity = Math.min(1, 0.3 + (stats.mistakes * 0.1) + (errRate * 0.4));
                        bgStyle = `background-color: rgba(239, 68, 68, ${intensity}); box-shadow: inset 0 0 10px rgba(0,0,0,0.5);`;
                        opacity = 1;
                        text = `${stats.mistakes}`;
                    } else if (stats.tries > 0) {
                        bgStyle = `background-color: rgba(16, 185, 129, 0.4);`; // green for perfect
                    }
                }

                html += `
                    <div class="hand-cell" style="flex-direction: column !important; ${bgStyle} border: 1px solid rgba(255,255,255,0.05); position: relative;">
                        <span style="z-index: 10; font-weight: 600;">${hand}</span>
                        ${text ? `<span class="heatmap-count">${text}x</span>` : ''}
                    </div>
                `;
            }
        }
        
        html += `</div></div>`;
        container.innerHTML = html;
    }
};

document.addEventListener('DOMContentLoaded', () => { if (window.GTO) window.GTOAnalysis.init(); });
