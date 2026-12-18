window.GTOStorage = {
    _initialized: false,

    init: function() {
        if (this._initialized) return;
        this._initialized = true;

        const openBtn = document.getElementById('btn-open-backup');
        const modal = document.getElementById('backup-modal');
        const closeBtn = document.getElementById('btn-close-backup');

        openBtn?.addEventListener('click', () => this.openModal());
        closeBtn?.addEventListener('click', () => this.closeModal());
        modal?.addEventListener('click', (e) => {
            if (e.target === modal) this.closeModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
                this.closeModal();
            }
        });

        // Full backup export / import
        document.getElementById('btn-export-backup-json')?.addEventListener('click', () => this.exportFullBackup());
        document.getElementById('btn-import-backup-json')?.addEventListener('click', () => {
            document.getElementById('input-import-backup-json')?.click();
        });
        document.getElementById('input-import-backup-json')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (file) this.importFullBackupFile(file);
            e.target.value = '';
        });

        // Current range CSV / JSON export (both in modal and in Editor toolbar)
        document.getElementById('btn-export-range-csv')?.addEventListener('click', () => this.exportCurrentRangeCSV());
        document.getElementById('btn-export-range-json')?.addEventListener('click', () => this.exportCurrentRangeJSON());
        document.getElementById('btn-editor-export-csv')?.addEventListener('click', () => this.exportCurrentRangeCSV());

        // Solver range import (file upload or pasted text)
        document.getElementById('btn-import-solver-file')?.addEventListener('click', () => {
            document.getElementById('input-import-solver-file')?.click();
        });
        document.getElementById('btn-editor-import-solver')?.addEventListener('click', () => {
            this.openModal('solver');
        });
        document.getElementById('input-import-solver-file')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (file) this.importSolverFile(file);
            e.target.value = '';
        });
        document.getElementById('btn-apply-solver-text')?.addEventListener('click', () => {
            const ta = document.getElementById('solver-import-textarea');
            if (!ta || !ta.value.trim()) {
                this.showStatus('請先貼上 CSV / JSON / PioSOLVER 範圍文字，或選擇檔案匯入。', 'error');
                return;
            }
            this.applySolverText(ta.value.trim());
        });
    },

    openModal: function(focusSection) {
        const modal = document.getElementById('backup-modal');
        if (!modal) return;
        modal.classList.remove('hidden');
        this.updateModalSummary();
        this.showStatus('');
        if (focusSection === 'solver') {
            document.getElementById('solver-import-textarea')?.focus();
        }
    },

    closeModal: function() {
        document.getElementById('backup-modal')?.classList.add('hidden');
    },

    showStatus: function(msg, type = 'info') {
        const el = document.getElementById('backup-status-msg');
        if (!el) return;
        el.textContent = msg;
        el.className = `backup-status-msg ${msg ? type : ''}`;
    },

    getCurrentSpotLabel: function() {
        const g = window.GTO;
        const pos = g.getPositionLabel ? g.getPositionLabel(g.currentPosition) : g.currentPosition;
        const opp = g.openerPosition && g.getPositionLabel ? g.getPositionLabel(g.openerPosition) : g.openerPosition;
        if (g.currentAction === 'VS_OPEN' && opp) return `${g.currentGameType} · ${pos} vs ${opp} Open`;
        if (g.currentAction === 'VS_3BET' && opp) return `${g.currentGameType} · ${pos} vs ${opp} 3-Bet`;
        return `${g.currentGameType} · ${pos} ${g.currentAction}`;
    },

    updateModalSummary: function() {
        const g = window.GTO;
        const summaryEl = document.getElementById('backup-data-summary');
        const spotEl = document.getElementById('solver-target-spot');

        if (summaryEl) {
            let customCount = 0;
            for (const gt in g.customRanges) {
                for (const act in g.customRanges[gt]) {
                    customCount += Object.keys(g.customRanges[gt][act] || {}).length;
                }
            }
            const mistakeCount = Object.keys(g.mistakes || {}).length;
            const notesLen = (localStorage.getItem('GTO_NOTES') || '').length;
            summaryEl.textContent = `目前本機資料：自訂範圍 ${customCount} 組 ｜ 錯題紀錄 ${mistakeCount} 筆 ｜ 筆記 ${notesLen} 字 ｜ 買入 ${g.startingStack}/${g.bigBlind} (${g.squidEnabled ? `魷魚 ${g.squidCount} 條` : '一般桌'})`;
        }
        if (spotEl) {
            spotEl.textContent = `匯入目標局勢：${this.getCurrentSpotLabel()}`;
        }
    },

    downloadFile: function(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    getDateStamp: function() {
        const d = new Date();
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
    },

    exportFullBackup: function() {
        const g = window.GTO;
        const payload = {
            app: 'GTO-Review-Pro',
            schemaVersion: 2,
            exportedAt: new Date().toISOString(),
            stackSettings: {
                startingStack: g.startingStack,
                bigBlind: g.bigBlind
            },
            squidSettings: {
                squidEnabled: g.squidEnabled,
                squidCount: g.squidCount,
                squidPenalty: g.squidPenalty,
                heroHasSquid: g.heroHasSquid,
                squidRemaining: g.squidRemaining,
                openerPosition: g.openerPosition,
                openerHasSquid: g.openerHasSquid
            },
            customRanges: g.customRanges || {},
            mistakes: g.mistakes || {},
            notes: localStorage.getItem('GTO_NOTES') || '',
            trainerSettings: (() => {
                try { return JSON.parse(localStorage.getItem('GTO_TRAINER_SETTINGS') || 'null'); }
                catch (e) { return null; }
            })()
        };

        const filename = `gto-review-pro-backup-${this.getDateStamp()}.json`;
        this.downloadFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        this.showStatus(`✅ 已匯出完整備份檔：${filename}`, 'success');
    },

    importFullBackupFile: function(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const parsed = JSON.parse(String(e.target.result || ''));
                if (!parsed || typeof parsed !== 'object') {
                    throw new Error('無效的 JSON 結構');
                }
                const isFullBackup = parsed.app === 'GTO-Review-Pro' ||
                    'customRanges' in parsed || 'mistakes' in parsed || 'squidSettings' in parsed || 'stackSettings' in parsed;

                if (!isFullBackup) {
                    // Maybe the user picked a single-range JSON file here; try Solver parser!
                    const singleRange = this.parseSolverRangeText(String(e.target.result || ''));
                    if (Object.keys(singleRange).length > 0) {
                        this.saveParsedRangeToCurrentSpot(singleRange);
                        return;
                    }
                    throw new Error('找不到可辨識的備份欄位（customRanges / mistakes / settings）');
                }

                const g = window.GTO;
                if (parsed.stackSettings) {
                    if (parsed.stackSettings.startingStack > 0) g.startingStack = Number(parsed.stackSettings.startingStack);
                    if (parsed.stackSettings.bigBlind > 0) g.bigBlind = Number(parsed.stackSettings.bigBlind);
                    g.saveStackSettings();
                }
                if (parsed.squidSettings) {
                    const s = parsed.squidSettings;
                    if (typeof s.squidEnabled === 'boolean') g.squidEnabled = s.squidEnabled;
                    if (s.squidCount > 0) g.squidCount = Number(s.squidCount);
                    if (s.squidPenalty >= 0) g.squidPenalty = Number(s.squidPenalty);
                    if (typeof s.heroHasSquid === 'boolean') g.heroHasSquid = s.heroHasSquid;
                    if (s.squidRemaining > 0) g.squidRemaining = Number(s.squidRemaining);
                    if (typeof s.openerPosition === 'string') g.openerPosition = s.openerPosition;
                    if (typeof s.openerHasSquid === 'boolean') g.openerHasSquid = s.openerHasSquid;
                    g.saveSquidSettings();
                }
                if (parsed.customRanges && typeof parsed.customRanges === 'object') {
                    g.customRanges = parsed.customRanges;
                    localStorage.setItem('GTO_CUSTOM_RANGES', JSON.stringify(g.customRanges));
                }
                if (parsed.mistakes && typeof parsed.mistakes === 'object') {
                    g.mistakes = parsed.mistakes;
                    g.saveMistakes();
                }
                if (typeof parsed.notes === 'string') {
                    localStorage.setItem('GTO_NOTES', parsed.notes);
                    const notesArea = document.getElementById('notes-textarea');
                    if (notesArea) notesArea.value = parsed.notes;
                }
                if (parsed.trainerSettings && typeof parsed.trainerSettings === 'object') {
                    localStorage.setItem('GTO_TRAINER_SETTINGS', JSON.stringify(parsed.trainerSettings));
                    if (window.GTOTrainer && window.GTOTrainer.loadSettings) {
                        window.GTOTrainer.loadSettings();
                    }
                }

                g.updateStackUI();
                g.updateGameTypeUI();
                g.ensureValidOpponentPosition();
                g.updateOpenerUI();
                g.updateSquidUI();
                g.triggerUpdate();
                if (window.GTOAnalysis) window.GTOAnalysis.renderReport();
                this.updateModalSummary();

                this.showStatus(`✅ 備份還原成功！所有設定、自訂範圍、錯題紀錄與筆記皆已更新。`, 'success');
            } catch (err) {
                this.showStatus(`❌ 匯入失敗：${err.message}`, 'error');
            }
        };
        reader.readAsText(file);
    },

    getAll169Hands: function() {
        const ranks = window.GTO.ranks;
        const hands = [];
        for (let r1 = 0; r1 < ranks.length; r1++) {
            for (let r2 = 0; r2 < ranks.length; r2++) {
                if (r1 === r2) hands.push(ranks[r1] + ranks[r2]);
                else if (r1 < r2) hands.push(ranks[r1] + ranks[r2] + 's');
                else hands.push(ranks[r2] + ranks[r1] + 'o');
            }
        }
        return hands;
    },

    exportCurrentRangeCSV: function() {
        const g = window.GTO;
        const hands = this.getAll169Hands();
        const lines = ['Hand,Raise,Call,Fold,EV_BB,EV_Pts'];
        hands.forEach(h => {
            const s = g.getHandStrategy(h);
            lines.push(`${h},${s.raise},${s.call},${s.fold},${s.totalEvBB.toFixed(2)},${s.totalEvPts.toFixed(1)}`);
        });

        const key = g.getCustomRangeKey ? g.getCustomRangeKey() : g.currentPosition;
        const filename = `gto-range-${g.currentGameType}-${g.currentAction}-${key}-${this.getDateStamp()}.csv`;
        this.downloadFile(filename, lines.join('\n'), 'text/csv;charset=utf-8');
        this.showStatus(`✅ 已匯出目前範圍 CSV：${filename}`, 'success');
    },

    exportCurrentRangeJSON: function() {
        const g = window.GTO;
        const hands = this.getAll169Hands();
        const rangeObj = {};
        hands.forEach(h => {
            const s = g.getHandStrategy(h);
            if (s.raise > 0 || s.call > 0) {
                rangeObj[h] = { raise: s.raise, call: s.call, fold: s.fold };
            }
        });

        const key = g.getCustomRangeKey ? g.getCustomRangeKey() : g.currentPosition;
        const payload = {
            meta: {
                gameType: g.currentGameType,
                action: g.currentAction,
                position: g.currentPosition,
                openerPosition: g.openerPosition,
                squidEnabled: g.squidEnabled,
                heroHasSquid: g.heroHasSquid,
                openerHasSquid: g.openerHasSquid,
                squidRemaining: g.squidRemaining
            },
            range: rangeObj
        };

        const filename = `gto-range-${g.currentGameType}-${g.currentAction}-${key}-${this.getDateStamp()}.json`;
        this.downloadFile(filename, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        this.showStatus(`✅ 已匯出目前範圍 JSON：${filename}`, 'success');
    },

    normalizeHandName: function(raw) {
        if (!raw) return null;
        const cleaned = String(raw).trim().replace(/^["']|["']$/g, '');
        if (!cleaned) return null;
        const ranks = window.GTO.ranks;
        const upper = cleaned.toUpperCase();

        if (upper.length === 2 && upper[0] === upper[1] && ranks.includes(upper[0])) {
            return upper;
        }
        if (upper.length === 3 && (upper[2] === 'S' || upper[2] === 'O')) {
            const r1 = ranks.indexOf(upper[0]);
            const r2 = ranks.indexOf(upper[1]);
            if (r1 !== -1 && r2 !== -1 && r1 !== r2) {
                const hi = r1 < r2 ? upper[0] : upper[1];
                const lo = r1 < r2 ? upper[1] : upper[0];
                return `${hi}${lo}${upper[2].toLowerCase()}`;
            }
        }
        return null;
    },

    normalizePctValue: function(val) {
        if (val === undefined || val === null || val === '') return 0;
        const str = String(val).trim();
        const hasPercent = str.endsWith('%');
        const num = parseFloat(str.replace('%', ''));
        if (isNaN(num) || num <= 0) return 0;
        if (!hasPercent && num > 0 && num <= 1) {
            return Math.min(100, Math.round(num * 100));
        }
        return Math.min(100, Math.round(num));
    },

    parseSolverRangeText: function(text) {
        const result = {};
        const trimmed = text.trim();
        if (!trimmed) return result;

        // 1. Try JSON first
        if (trimmed.startsWith('{')) {
            try {
                const obj = JSON.parse(trimmed);
                const source = (obj.range && typeof obj.range === 'object') ? obj.range : obj;
                for (const k in source) {
                    const hand = this.normalizeHandName(k);
                    if (!hand) continue;
                    const v = source[k];
                    if (v && typeof v === 'object') {
                        const r = this.normalizePctValue(v.raise ?? v.r ?? v.bet ?? 0);
                        const c = Math.min(100 - r, this.normalizePctValue(v.call ?? v.c ?? 0));
                        if (r > 0 || c > 0) result[hand] = { raise: r, call: c, fold: Math.max(0, 100 - r - c) };
                    } else {
                        const r = this.normalizePctValue(v);
                        if (r > 0) result[hand] = { raise: r, call: 0, fold: 100 - r };
                    }
                }
                if (Object.keys(result).length > 0) return result;
            } catch (e) {}
        }

        // 2. Try CSV / TSV lines (e.g. "Hand,Raise,Call,Fold" or "AKs,75,25,0")
        const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        let csvHits = 0;
        const csvResult = {};
        lines.forEach(line => {
            if (/^hand[\s,;]/i.test(line)) return; // skip header
            const parts = line.split(/[,\t;]+/).map(p => p.trim());
            if (parts.length >= 2) {
                const hand = this.normalizeHandName(parts[0]);
                if (hand) {
                    const r = this.normalizePctValue(parts[1]);
                    const c = parts.length >= 3 ? Math.min(100 - r, this.normalizePctValue(parts[2])) : 0;
                    if (r > 0 || c > 0) {
                        csvResult[hand] = { raise: r, call: c, fold: Math.max(0, 100 - r - c) };
                    }
                    csvHits++;
                }
            }
        });
        if (csvHits >= 1) return csvResult;

        // 3. Try PioSOLVER / GTO Wizard / Flopzilla token string (e.g., "AA:1,KK:1,AKs:0.75,AQs:65/35,QJs")
        const tokens = trimmed.split(/[\s,;]+/).filter(Boolean);
        tokens.forEach(tok => {
            const colonIdx = tok.indexOf(':');
            if (colonIdx !== -1) {
                const hand = this.normalizeHandName(tok.slice(0, colonIdx));
                if (!hand) return;
                const valPart = tok.slice(colonIdx + 1);
                if (valPart.includes('/')) {
                    const [rRaw, cRaw] = valPart.split('/');
                    const r = this.normalizePctValue(rRaw);
                    const c = Math.min(100 - r, this.normalizePctValue(cRaw));
                    if (r > 0 || c > 0) result[hand] = { raise: r, call: c, fold: Math.max(0, 100 - r - c) };
                } else {
                    const r = this.normalizePctValue(valPart);
                    if (r > 0) result[hand] = { raise: r, call: 0, fold: 100 - r };
                }
            } else {
                const hand = this.normalizeHandName(tok);
                if (hand) {
                    result[hand] = { raise: 100, call: 0, fold: 0 };
                }
            }
        });

        return result;
    },

    importSolverFile: function(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = String(e.target.result || '');
            const ta = document.getElementById('solver-import-textarea');
            if (ta) ta.value = text.slice(0, 12000);
            this.applySolverText(text);
        };
        reader.readAsText(file);
    },

    saveParsedRangeToCurrentSpot: function(parsedRange) {
        const g = window.GTO;
        const key = g.getCustomRangeKey ? g.getCustomRangeKey() : g.currentPosition;
        if (!g.customRanges[g.currentGameType]) g.customRanges[g.currentGameType] = {};
        if (!g.customRanges[g.currentGameType][g.currentAction]) g.customRanges[g.currentGameType][g.currentAction] = {};
        g.customRanges[g.currentGameType][g.currentAction][key] = parsedRange;

        localStorage.setItem('GTO_CUSTOM_RANGES', JSON.stringify(g.customRanges));
        g.triggerUpdate();
        if (window.GTOEditor) window.GTOEditor.loadRangeIntoEditor();
        this.updateModalSummary();

        const count = Object.keys(parsedRange).length;
        this.showStatus(`✅ 成功匯入 ${count} 組手牌到「${this.getCurrentSpotLabel()}」並已儲存！`, 'success');
    },

    applySolverText: function(text) {
        const parsed = this.parseSolverRangeText(text);
        const count = Object.keys(parsed).length;
        if (count === 0) {
            this.showStatus('❌ 無法解析任何手牌，請確認格式為 CSV (Hand,Raise,Call)、JSON 或 PioSOLVER (AA:1,AKs:0.75)。', 'error');
            return;
        }
        this.saveParsedRangeToCurrentSpot(parsed);
    }
};

document.addEventListener('DOMContentLoaded', () => { if (window.GTO) window.GTOStorage.init(); });
