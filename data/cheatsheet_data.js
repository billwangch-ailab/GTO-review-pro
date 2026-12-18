window.POKER_CHEATSHEET = {
    flashcards: [
        {
            id: 'fc-42',
            category: '數學法則',
            tag: 'Rule of 4 & 2',
            frontTitle: '42 法則：怎麼秒算聽牌勝率？',
            frontHint: '點開查看 Flop / Turn 速算公式與進階校正',
            mantra: '「翻牌乘 4、轉牌乘 2；超過 8 張 Outs 記得微扣！」',
            details: [
                'Flop → River（還有 2 張牌）：勝率 ≈ Outs × 4%。例：同花聽牌 9 outs ≈ 36%（精確 35.0%）。',
                'Turn → River（只剩 1 張牌）：勝率 ≈ Outs × 2%。例：兩頭順 8 outs ≈ 16%（精確 17.4%）。',
                '進階校正（9+ Outs 時）：Flop→River 用「Outs × 4 − (Outs − 8)」更準。例：15 outs → 60 − 7 = 53%（精確 54.1%）。'
            ]
        },
        {
            id: 'fc-pot-odds',
            category: '數學法則',
            tag: 'Pot Odds',
            frontTitle: '底池賠率口訣：對手下注該不該跟？',
            frontHint: '點開查看盈虧平衡公式與秒記數字',
            mantra: '「跟注額 ÷（跟完後的總底池）＝ 最低所需勝率」',
            details: [
                '秒記三組黃金數字：面對 1/3 池需 20%、面對 1/2 池需 25%、面對滿池需 33.3%。',
                '公式：Call ÷ (Pot + Bet + Call)。只要你的勝率（含隱含賠率）大於此門檻就是 +EV 跟注。',
                '常見陷阱：很多人忘記把「自己要跟注的錢」加進分母，導致高估所需勝率！'
            ]
        },
        {
            id: 'fc-bluff-fe',
            category: '數學法則',
            tag: 'Bluff Equity',
            frontTitle: '詐唬要對手棄牌幾次才回本？',
            frontHint: '點開查看詐唬盈虧平衡公式',
            mantra: '「下注額 ÷（底池 + 下注額）＝ 所需最低棄牌率」',
            details: [
                '打 1/3 池：對手只要棄牌 > 25%，純空氣詐唬就直接盈利。',
                '打 1/2 池：對手棄牌 > 33.3% 回本；打滿池：需要對手棄牌 > 50% 回本。',
                '若你的詐唬牌還帶有聽牌勝率（Semi-bluff），實際需要的棄牌率會比公式更低！'
            ]
        },
        {
            id: 'fc-mdf',
            category: '數學法則',
            tag: 'MDF',
            frontTitle: 'MDF 最小防守頻率怎麼算？何時可破例？',
            frontHint: '點開查看 MDF 公式與剝削調整',
            mantra: '「MDF ＝ 1 − 詐唬所需棄牌率 ＝ 底池 ÷（底池 + 下注額）」',
            details: [
                '面對 1/3 池需守 75%、面對 1/2 池需守 66.7%、面對滿池需守 50%。',
                '作用：在 GTO 平衡下，守住 MDF 可以讓對手的純空氣詐唬無法靠無腦下注賺錢。',
                '實戰剝削：如果對手在河牌極少詐唬（緊玩家打大注），大膽「低於 MDF 過度棄牌」反而最賺錢！'
            ]
        },
        {
            id: 'fc-implied',
            category: '籌碼與下注',
            tag: 'Implied Odds',
            frontTitle: '隱含賠率 vs 反向隱含賠率',
            frontHint: '點開了解為何 55 / 76s 喜歡深籌碼，而 A8o 很危險',
            mantra: '「看牌後中大牌能多贏 → 隱含賠率；中了卻輸更大 → 反向隱含賠率」',
            details: [
                '小口袋對（22–66）中暗三條很隱蔽，深籌碼（80–100BB+）時值得以較差直接賠率跟注抓套池。',
                '弱踢腳大牌（A9o、KJo、QTo）面對前位開池即使中頂對也常被 AK/AQ/KQ 壓制，具有嚴重反向隱含賠率。',
                '有效籌碼越淺（如 20BB），隱含賠率越低，大高牌價值上升、小同花連張價值下降。'
            ]
        },
        {
            id: 'fc-spr',
            category: '籌碼與下注',
            tag: 'SPR',
            frontTitle: 'SPR（籌碼底池比）實戰口訣',
            frontHint: '點開查看低 / 中 / 高 SPR 的套池門檻',
            mantra: '「SPR ≤ 3 頂對敢打光；SPR ≥ 8 單對只控池」',
            details: [
                '公式：SPR = 有效剩餘籌碼 ÷ 翻牌時底池大小。',
                '低 SPR（≤ 3，常見於 3-Bet / 4-Bet 池）：頂對好踢腳、超對基本就是堅果，勇於打價值與全下。',
                '高 SPR（≥ 8，常見於深籌碼單次加注池）：單對多半只值兩條街價值，面對河牌大加注要懂得放手。'
            ]
        },
        {
            id: 'fc-position',
            category: '位置與範圍',
            tag: 'Position',
            frontTitle: '為什麼「位置」是德州撲克最大武器？',
            frontHint: '點開查看 IP（後位）的三大結構優勢',
            mantra: '「後位看光再行動，免費看牌、精準價值、輕鬆偷池」',
            details: [
                '資訊優勢：永遠在對手表態後才做決定，大幅降低犯錯率。',
                '勝率實現（Equity Realization）：後位可以用 check back 免費看轉牌/河牌，邊緣聽牌比前位值錢得多。',
                '10 人桌參考：UTG 開池僅約 12%，BTN 可放寬至約 45%，位置越靠後進池越寬！'
            ]
        },
        {
            id: 'fc-polar',
            category: '位置與範圍',
            tag: 'Range Shape',
            frontTitle: '極化範圍 vs 線性範圍怎麼選？',
            frontHint: '點開區分 Polarized 與 Linear 的適用時機',
            mantra: '「對手會棄牌打極化；對手愛跟注打線性」',
            details: [
                '極化範圍（Polarized）：由「超強牌 + 帶阻擋牌詐唬（如 A5s）」組成，中等牌用過牌/跟注抓詐唬；適合大注與河牌。',
                '線性範圍（Linear / Merged）：由最強一路往下排，幾乎不帶垃圾詐唬；適合對付跟注站（Calling Station）或在位置差時做 3-Bet。'
            ]
        },
        {
            id: 'fc-blockers',
            category: '位置與範圍',
            tag: 'Blockers',
            frontTitle: '阻擋牌（Blockers）與組合數口訣',
            frontHint: '點開速記 6 / 4 / 12 組合規則與阻擋概念',
            mantra: '「對子 6、同花 4、雜色 12；手握堅果花 A 最適合詐唬」',
            details: [
                '翻前總組合 1,326 組：每種對子 6 組、同花 4 組、雜色 12 組（例：AK 共 4 + 12 = 16 組）。',
                '阻擋牌效應：若牌面 3 張黑桃，你拿著 A♠ 就能直接鎖死對手所有堅果同花，大幅提高詐唬成功率。',
                '抓詐唬（Bluff-catching）原則相反：希望手牌「不阻擋」對手錯失的聽牌！'
            ]
        },
        {
            id: 'fc-domination',
            category: '位置與範圍',
            tag: 'Domination',
            frontTitle: '避開被壓制（Domination）原則',
            frontHint: '點開理解為何 87s 常比 K9o 更好面對開池',
            mantra: '「面對緊範圍，同花連張好過弱踢腳大牌」',
            details: [
                '當緊前位（如 UTG）開池時，範圍裡充滿 AK/AQ/AJ/KQ。你用 ATo、KJo 跟注極易落入 30% vs 70% 的被壓制局。',
                '反觀 87s、76s 等同花連張幾乎不會被對手的 AK/AA 壓制，反而能做出順子、同花與隱蔽兩對反殺大對子。'
            ]
        },
        {
            id: 'fc-squid-hunt',
            category: '魷魚局心法',
            tag: 'Squid Hunting',
            frontTitle: '有限魷魚：未上岸（搶魷魚）實戰口訣',
            frontHint: '點開查看剩餘魷魚越少時的調整原則',
            mantra: '「未上岸搶鍋最值錢；剩越少條越要主動搶主動權」',
            details: [
                '每贏下一池就能直接鎖定「免罰金 + 平分獎池」的雙向價值（Swing），翻前偷盲與 3-Bet 反偷 EV 暴增。',
                '面對「已上岸」玩家開池時，對方範圍偏緊重價值，別無腦拿垃圾牌硬撞；優先針對其他「未上岸」對手的寬偷盲做反偷！',
                '剩最後 1–2 條魷魚時，底池外掛價值極高，翻前放棄棄牌率低、翻後難打的被動跟注，優先加注拿主動權。'
            ]
        },
        {
            id: 'fc-squid-safe',
            category: '魷魚局心法',
            tag: 'Squid Safe',
            frontTitle: '有限魷魚：已上岸（保守抓雞）實戰口訣',
            frontHint: '點開查看拿到魷魚後的剝削打法',
            mantra: '「上岸不陪瘋搶鍋，專抓未上岸的過度詐唬」',
            details: [
                '你已免疫罰金，再拿一池沒有額外魷魚獎金；減少邊緣垃圾牌開池，避免捲入高波動大底池。',
                '未上岸對手為了搶最後幾條魷魚，偷盲、C-bet 與詐唬頻率都會大幅超標——拿中強牌多用 Call 抓詐唬最賺！'
            ]
        }
    ],

    outsTable: [
        { draw: '口袋對補暗三 (Set) / 兩對補葫蘆', outs: 2, flopRule: '8%', flopExact: '8.4%', turnRule: '4%', turnExact: '4.3%', example: '7♠7♦ on A♣K♥2♦' },
        { draw: '卡順聽牌 (Gutshot)', outs: 4, flopRule: '16%', flopExact: '16.5%', turnRule: '8%', turnExact: '8.7%', example: 'J♠T♠ on K♦9♣3♥' },
        { draw: '一對補兩對或三條', outs: 5, flopRule: '20%', flopExact: '20.4%', turnRule: '10%', turnExact: '10.9%', example: 'A♠T♠ on K♥T♣4♦' },
        { draw: '兩張高牌 (2 Overcards)', outs: 6, flopRule: '24%', flopExact: '24.1%', turnRule: '12%', turnExact: '13.0%', example: 'A♦K♣ on J♠8♥3♦' },
        { draw: '兩頭順聽牌 (OESD)', outs: 8, flopRule: '32%', flopExact: '31.5%', turnRule: '16%', turnExact: '17.4%', example: '8♠7♠ on 9♦6♣2♥' },
        { draw: '同花聽牌 (Flush Draw)', outs: 9, flopRule: '36%', flopExact: '35.0%', turnRule: '18%', turnExact: '19.6%', example: 'A♠Q♠ on K♠8♠3♦' },
        { draw: '同花 + 卡順 / 同花 + 1張高牌', outs: 12, flopRule: '44%*', flopExact: '45.0%', turnRule: '24%', turnExact: '26.1%', example: 'A♠T♠ on K♠Q♦4♠' },
        { draw: '同花 + 兩頭順 (Combo Draw)', outs: 15, flopRule: '53%*', flopExact: '54.1%', turnRule: '30%', turnExact: '32.6%', example: 'J♠T♠ on 9♠8♠2♦' }
    ],

    potOddsTable: [
        { sizing: '25% (1/4 池)', ratio: '5 : 1', callEquity: '16.7%', bluffFE: '20.0%', mdf: '80.0%', turnOuts: '≈ 8 outs' },
        { sizing: '33% (1/3 池)', ratio: '4 : 1', callEquity: '20.0%', bluffFE: '25.0%', mdf: '75.0%', turnOuts: '≈ 10 outs' },
        { sizing: '50% (1/2 池)', ratio: '3 : 1', callEquity: '25.0%', bluffFE: '33.3%', mdf: '66.7%', turnOuts: '≈ 12 outs' },
        { sizing: '67% (2/3 池)', ratio: '2.5 : 1', callEquity: '28.6%', bluffFE: '40.0%', mdf: '60.0%', turnOuts: '≈ 14 outs' },
        { sizing: '75% (3/4 池)', ratio: '2.33 : 1', callEquity: '30.0%', bluffFE: '42.9%', mdf: '57.1%', turnOuts: '≈ 14 outs' },
        { sizing: '100% (滿池)', ratio: '2 : 1', callEquity: '33.3%', bluffFE: '50.0%', mdf: '50.0%', turnOuts: '≈ 16 outs' },
        { sizing: '150% (1.5x 超池)', ratio: '1.67 : 1', callEquity: '37.5%', bluffFE: '60.0%', mdf: '40.0%', turnOuts: '≈ 18 outs' },
        { sizing: '200% (2x 超池)', ratio: '1.5 : 1', callEquity: '40.0%', bluffFE: '66.7%', mdf: '33.3%', turnOuts: '≈ 19 outs' }
    ]
};
