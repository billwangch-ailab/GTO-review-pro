window.POSTFLOP_SCENARIOS = [
    {
        id: 'pf-1',
        type: 'postflop',
        street: 'Flop',
        scenario: 'You raised preflop from BTN. BB called. Flop comes dry.',
        board: ['A♠', '8♦', '3♣'],
        hand: 'A♥Q♥',
        pot: 5.5,
        facingBet: 0,
        correctAction: 'bet',
        feedback: 'Top Pair Good Kicker on a dry board. Betting a small sizing for value is standard.'
    },
    {
        id: 'pf-2',
        type: 'postflop',
        street: 'Turn',
        scenario: 'You C-bet the flop, BB check-raises. You call. Turn completes the flush.',
        board: ['8♠', '9♠', '2♦', 'J♠'],
        hand: 'A♣A♦',
        pot: 18.5,
        facingBet: 12.0,
        correctAction: 'fold',
        feedback: 'BB check-raised flop and is now betting big on a turn that completes the flush and straights. Overpair without a spade is a fold here.'
    },
    {
        id: 'pf-3',
        type: 'postflop',
        street: 'River',
        scenario: 'Action checked through on turn. River pairs the board.',
        board: ['Q♥', 'J♥', '9♣', '4♠', '4♦'],
        hand: 'A♠K♠',
        pot: 8.0,
        facingBet: 0,
        correctAction: 'check',
        feedback: 'Ace high has showdown value, but betting will only get called by better hands. Check to realize equity.'
    },
    {
        id: 'pf-4',
        type: 'postflop',
        street: 'Flop',
        scenario: '3-Bet pot. You are out of position. Board is very wet.',
        board: ['J♠', 'T♠', '7♦'],
        hand: 'A♠K♠',
        pot: 20.0,
        facingBet: 0,
        correctAction: 'bet',
        feedback: 'Nut flush draw + 2 overcards on a wet board. Betting as a semi-bluff is high EV to deny equity.'
    },
    {
        id: 'pf-5',
        type: 'postflop',
        street: 'Turn',
        scenario: 'You checked back Flop. Turn is a blank. Opponent bets 75% pot.',
        board: ['K♥', '5♣', '2♠', '7♦'],
        hand: 'Q♥J♥',
        pot: 12.0,
        facingBet: 9.0,
        correctAction: 'fold',
        feedback: 'You only have Queen high with no direct draws against a large turn bet. Fold.'
    }
];

window.QUIZ_QUESTIONS = [
    // --- Outs & 42 法則 (outs) ---
    {
        id: 'q-1',
        category: 'outs',
        scenario: 'Flop 堅果同花聽牌 (Flush Draw)',
        board: ['2♠', '8♠', 'K♦'],
        hand: 'A♠Q♠',
        question: '你目前有幾張 Outs 可以湊成同花？',
        options: ['8 outs', '9 outs', '12 outs', '15 outs'],
        correctIndex: 1,
        feedback: '一副牌共有 13 張黑桃，手牌佔 2 張、牌面佔 2 張，剩餘 13 − 4 = 9 張 Outs。'
    },
    {
        id: 'q-2',
        category: 'outs',
        scenario: 'Flop 兩頭順聽牌 (OESD · 42 法則)',
        board: ['5♣', '6♥', 'K♦'],
        hand: '7♠8♠',
        question: '翻牌有 8 張 Outs（任何 4 或 9）。用「42 法則」速算，到河牌前中順子的機率大約是多少？',
        options: ['16%', '24%', '32%', '40%'],
        correctIndex: 2,
        feedback: 'Flop 還有 Turn、River 兩張牌，套用「乘 4」法則：8 outs × 4 ≈ 32%（精確值 31.5%）。'
    },
    {
        id: 'q-3',
        category: 'outs',
        scenario: 'Turn 兩頭順聽牌 (只剩 1 張牌)',
        board: ['5♣', '6♥', 'K♦', '2♣'],
        hand: '7♠8♠',
        question: '轉牌沒中，現在只剩河牌 1 張牌。用「42 法則」估計中順子的勝率約為多少？',
        options: ['8%', '16%', '24%', '32%'],
        correctIndex: 1,
        feedback: 'Turn 只剩 1 張牌，套用「乘 2」法則：8 outs × 2 ≈ 16%（精確值 8/46 = 17.4%）。'
    },
    {
        id: 'q-4',
        category: 'outs',
        scenario: 'Flop 組合聽牌 (同花 + 兩頭順)',
        board: ['9♠', '8♠', '2♦'],
        hand: 'J♠T♠',
        question: '你同時有同花聽牌 + 兩頭順聽牌，扣除重複計算的牌後，一共有幾張乾淨的 Outs？',
        options: ['12 outs', '15 outs', '17 outs', '19 outs'],
        correctIndex: 1,
        feedback: '9 張黑桃 + 8 張順子牌（Q、7）= 17，但 Q♠ 和 7♠ 被重複算了 2 次，所以是 17 − 2 = 15 outs（Flop→River 勝率高達 ~54%！）。'
    },
    {
        id: 'q-5',
        category: 'outs',
        scenario: 'Flop 卡順聽牌 (Gutshot)',
        board: ['K♦', '9♣', '3♥'],
        hand: 'J♠T♠',
        question: '你現在是卡順（只缺 Q）。共有幾張 Outs？到河牌前大約有多少機率中順？',
        options: ['4 outs（約 16%）', '6 outs（約 24%）', '8 outs（約 32%）', '4 outs（約 8%）'],
        correctIndex: 0,
        feedback: '卡順只有 4 張 Q（4 outs）。翻牌到河牌還有兩張牌：4 × 4 ≈ 16%（精確 16.5%）；若到轉牌剩一張則是 4 × 2 ≈ 8%。'
    },
    {
        id: 'q-6',
        category: 'outs',
        scenario: 'Turn 口袋對子找暗三條 (Set)',
        board: ['A♣', 'K♥', '8♦', '2♠'],
        hand: '7♠7♦',
        question: '轉牌時你只剩河牌一張牌，想中暗三條（7）反超，有幾張 Outs？機率大約多少？',
        options: ['2 outs（約 4%）', '2 outs（約 8%）', '4 outs（約 8%）', '6 outs（約 12%）'],
        correctIndex: 0,
        feedback: '牌庫只剩 2 張 7（2 outs），轉牌到河牌套用 ×2 法則：2 × 2 ≈ 4%（精確 2/46 = 4.3%）。'
    },

    // --- 底池賠率與跟注決策 (pot_odds) ---
    {
        id: 'q-7',
        category: 'pot_odds',
        scenario: '面對河牌 1/2 底池下注',
        board: ['2♥', '7♣', '9♦', 'K♠', 'A♥'],
        hand: '8♥8♠',
        question: '底池 100，對手下注 50（半池）。你需要至少多少勝率（Pot Odds）跟注才不虧？',
        options: ['20%', '25%', '33.3%', '50%'],
        correctIndex: 1,
        feedback: '你要跟注 50 去贏總底池 200（原池 100 + 對手 50 + 你的 50）：50 ÷ 200 = 25%。記得把自己的跟注額算進分母！'
    },
    {
        id: 'q-8',
        category: 'pot_odds',
        scenario: '面對 1/3 底池小下注',
        board: ['Q♠', '9♦', '4♣', '2♥'],
        hand: 'A♥J♦',
        question: '底池 90，對手下注 30（1/3 池）。跟注盈虧平衡所需的最低勝率是多少？',
        options: ['16.7%', '20%', '25%', '33.3%'],
        correctIndex: 1,
        feedback: '總底池 = 90 + 30 + 30 = 150。所需勝率 = 30 ÷ 150 = 20%（賠率 4 : 1）。'
    },
    {
        id: 'q-9',
        category: 'pot_odds',
        scenario: '面對滿池 (100% Pot) 下注',
        board: ['J♥', 'T♦', '6♣', '3♠', '2♦'],
        hand: 'K♥J♣',
        question: '底池 100，對手打滿池 100。你需要至少多少勝率跟注才划算？',
        options: ['25%', '30%', '33.3%', '50%'],
        correctIndex: 2,
        feedback: '總底池 = 100 + 100 + 100 = 300。所需勝率 = 100 ÷ 300 = 33.3%（賠率 2 : 1）。'
    },
    {
        id: 'q-10',
        category: 'pot_odds',
        scenario: '面對 2/3 底池下注',
        board: ['K♠', '8♥', '5♦', 'J♣'],
        hand: 'Q♦J♦',
        question: '底池 150，對手下注 100（約 2/3 池）。跟注所需的最低勝率最接近哪一個？',
        options: ['25.0%', '28.6%', '33.3%', '40.0%'],
        correctIndex: 1,
        feedback: '總底池 = 150 + 100 + 100 = 350。所需勝率 = 100 ÷ 350 = 28.6%（速查表：2/3 池 ≈ 28.6%）。'
    },
    {
        id: 'q-11',
        category: 'pot_odds',
        scenario: 'Turn 聽牌賠率實戰：卡順面對 3/4 池大注',
        board: ['K♦', '9♣', '3♥', '2♠'],
        hand: 'J♠T♠',
        question: '轉牌你只有乾淨卡順（4 outs ≈ 8.7%），對手下 3/4 池（需要 30% 勝率），且對手籌碼很淺沒什麼隱含賠率。應該怎麼做？',
        options: ['直接跟注看河牌', '直接棄牌 (Fold)', '加注全下', '只要有聽牌就一定跟'],
        correctIndex: 1,
        feedback: '你的勝率僅 ~8.7%，遠低於 3/4 池所需的 30%，加上沒有足夠隱含賠率補差額，標準直接棄牌！'
    },
    {
        id: 'q-12',
        category: 'pot_odds',
        scenario: 'Turn 聽牌賠率實戰：同花聽牌面對 1/3 池',
        board: ['K♠', '8♠', '3♦', '2♣'],
        hand: 'A♠Q♠',
        question: '轉牌你有堅果同花聽牌（9 outs ≈ 19.6%），對手下注 1/3 池（直接賠率需 20%），且雙方後手還很深。最佳決策是？',
        options: ['因為 19.6% < 20% 必須棄牌', '果斷跟注（加上高牌與隱含賠率大幅 +EV）', '永遠只看直接賠率不看後手', '跟注會虧很多錢'],
        correctIndex: 1,
        feedback: '直接勝率 19.6% 幾乎打平 20% 門檻，且你還有 A/Q 可能反超與中同花後的巨大隱含賠率，這是一個極佳的 +EV 跟注！'
    },

    // --- 詐唬棄牌率與 MDF (bluff_mdf) ---
    {
        id: 'q-13',
        category: 'bluff_mdf',
        scenario: '河牌純空氣詐唬：打半池 (50% Pot)',
        board: ['A♣', 'T♠', '6♠', '2♦', '9♥'],
        hand: '8♠7♠',
        question: '河牌你的聽牌全部錯失，決定純空氣詐唬打 1/2 底池（底池 100 打 50）。對手需要至少棄牌多少百分比，這次詐唬才回本？',
        options: ['25%', '33.3%', '50%', '66.7%'],
        correctIndex: 1,
        feedback: '詐唬所需棄牌率 = 下注額 ÷ (底池 + 下注額) = 50 ÷ (100 + 50) = 33.3%。注意這裡分母「不加」對手的跟注！'
    },
    {
        id: 'q-14',
        category: 'bluff_mdf',
        scenario: '河牌純空氣詐唬：打滿池 (100% Pot)',
        board: ['K♥', 'J♦', '4♠', '2♣', '8♥'],
        hand: 'Q♠T♠',
        question: '河牌你用錯失兩頭順打滿池（底池 100 打 100）純詐唬，對手需要棄牌超過幾成才會盈利？',
        options: ['33.3%', '40%', '50%', '66.7%'],
        correctIndex: 2,
        feedback: '100 ÷ (100 + 100) = 50%。打滿池純詐唬，只要對手有一半以上時間棄牌就賺錢。'
    },
    {
        id: 'q-15',
        category: 'bluff_mdf',
        scenario: '最小防守頻率 (MDF)：面對半池下注',
        board: ['Q♦', '9♣', '5♠', '3♥', '2♣'],
        hand: 'A♦9♦',
        question: '對手在河牌打 1/2 底池，為了不讓對手的純空氣無腦詐唬直接盈利，GTO 的最小防守頻率（MDF）是多少？',
        options: ['50%', '60%', '66.7%', '75%'],
        correctIndex: 2,
        feedback: 'MDF = 底池 ÷ (底池 + 下注額) = 100 ÷ (100 + 50) = 66.7%（等於 1 − 33.3%）。'
    },
    {
        id: 'q-16',
        category: 'bluff_mdf',
        scenario: '最小防守頻率 (MDF)：面對 1/3 底池下注',
        board: ['J♠', '7♦', '4♣', '2♥', 'T♠'],
        hand: 'K♠7♠',
        question: '面對對手 1/3 底池的小下注，理論上的 MDF（最小防守頻率）是多少？',
        options: ['60%', '66.7%', '75%', '80%'],
        correctIndex: 2,
        feedback: 'MDF = 1 ÷ (1 + 1/3) = 3/4 = 75%。面對小注需要防守得非常寬！'
    },
    {
        id: 'q-17',
        category: 'bluff_mdf',
        scenario: 'MDF 實戰剝削觀念',
        board: ['A♠', 'K♦', 'Q♣', '8♥', '3♠'],
        hand: 'K♥9♥',
        question: '一個非常緊、幾乎不在河牌詐唬的玩家突然對你打滿池。關於 MDF（50%），哪個觀念最正確？',
        options: ['不管對手是誰都必須死守 50%', '對手詐唬嚴重不足時，可以大幅低於 MDF 棄牌剝削他', '對手越緊越應該多跟注抓詐唬', 'MDF 只在翻前有用'],
        correctIndex: 1,
        feedback: 'MDF 是用來防範「會平衡詐唬」的對手。如果對手範圍幾乎全是價值牌，放棄邊緣抓詐唬牌（過度棄牌）才是最 +EV 的剝削！'
    },

    // --- 組合數與基礎勝率 (combo_equity) ---
    {
        id: 'q-18',
        category: 'combo_equity',
        scenario: '翻前手牌組合數 (Combos)',
        board: [],
        hand: 'A♠K♠',
        question: '發牌前，整副牌中總共有幾種 AK（包含同花 AKs 與雜色 AKo）的組合？',
        options: ['8 組', '12 組', '16 組', '24 組'],
        correctIndex: 2,
        feedback: '口訣「對子 6、同花 4、雜色 12」：4 組 AKs + 12 組 AKo = 16 組 AK。'
    },
    {
        id: 'q-19',
        category: 'combo_equity',
        scenario: '阻擋牌與剩餘組合數 (Card Removal)',
        board: ['A♦', '7♣', '2♠'],
        hand: 'K♠Q♠',
        question: '翻牌已經出現了一張 A♦，對手手裡還可能拿到幾種 AA 的組合？',
        options: ['6 組', '4 組', '3 組', '1 組'],
        correctIndex: 2,
        feedback: '牌庫只剩 3 張 A（A♠、A♥、A♣），任選 2 張共有 C(3,2) = 3 組 AA（直接比翻前少了一半！）。'
    },
    {
        id: 'q-20',
        category: 'combo_equity',
        scenario: '翻前基礎勝率：AA vs 隨機手牌',
        board: [],
        hand: 'A♠A♥',
        question: '翻前全下時，AA 面對對手任意隨機兩張牌的大約勝率是多少？',
        options: ['65%', '75%', '85%', '95%'],
        correctIndex: 2,
        feedback: 'AA 翻前對抗隨機手牌的勝率約為 85%（85.2%）。'
    },
    {
        id: 'q-21',
        category: 'combo_equity',
        scenario: '翻前經典對決：大對子 vs 小對子',
        board: [],
        hand: 'Q♠Q♥',
        question: '翻前全下 QQ 對上 88（沒有阻擋關係），QQ 的勝率大約是多少？',
        options: ['約 60% vs 40%', '約 70% vs 30%', '約 80% vs 20%', '約 90% vs 10%'],
        correctIndex: 2,
        feedback: '經典口訣：大對子對小對子約 80% vs 20%（4 : 1 領先）；對子對兩張高牌（如 JJ vs AK）則是俗稱跑馬約 55% vs 45%。'
    },

    // --- 經典實戰口訣 / SPR / 魷魚局 (concepts) ---
    {
        id: 'q-22',
        category: 'concepts',
        scenario: 'SPR（籌碼底池比）實戰應用',
        board: ['A♦', '9♣', '4♠'],
        hand: 'A♠K♦',
        question: '在 3-Bet 底池中，翻牌底池是 25BB，有效剩餘籌碼是 60BB（SPR = 2.4）。你拿 AK 擊中頂對頂踢腳，下列哪個原則最正確？',
        options: ['SPR 很低（≤ 3），頂對好踢腳已足夠打光全下', '單對任何時候都不能全下，必須過牌棄牌', 'SPR 越高單對越適合打光', '只有暗三條以上才能在低 SPR 下注'],
        correctIndex: 0,
        feedback: '口訣：「SPR ≤ 3 頂對敢打光；SPR ≥ 8 單對只控池」。在 SPR 2.4 的 3-Bet 池中，AK 頂對頂踢腳是極強價值牌，準備打光很標準。'
    },
    {
        id: 'q-23',
        category: 'concepts',
        scenario: '阻擋牌與 4-Bet 詐唬選牌',
        board: [],
        hand: 'A♠5♠',
        question: '為什麼 GTO 常選用 A5s 作為翻前 4-Bet 詐唬牌，而不是 K9o？',
        options: ['因為 A5s 一定比對手大牌強', '握有 A 阻擋對手 AA/AK 組合，且被跟注後仍有同花與輪子順潛力', '因為 5 是幸運數字', '因為 K9o 應該 100% 全下'],
        correctIndex: 1,
        feedback: 'A5s 完美符合極化詐唬兩大要素：① 手握一張 A 阻擋對手的 AA/AK 繼續範圍；② 萬一被跟注，還有同花與 A2345 順子的翻後可玩性！'
    },
    {
        id: 'q-24',
        category: 'concepts',
        scenario: '有限魷魚局：已上岸 vs 未上岸調整',
        board: [],
        hand: 'K♦Q♦',
        question: '10 人有限魷魚局剩最後 2 條魷魚。你「已上岸」，面對「未上岸」的 CO 位寬偷盲開池，以下哪種思維最正確？',
        options: ['繼續用超多垃圾牌瘋狂 3-Bet 搶池', '對方急著搶最後魷魚會開池與持續下注過寬，多用中強牌跟注抓他過度激進', '反正已上岸，每把牌都該直接棄牌', '未上岸玩家一定只玩 AA/KK'],
        correctIndex: 1,
        feedback: '魷魚局口訣：「上岸不陪瘋搶鍋，專抓未上岸的過度詐唬」。已上岸無須承擔額外波動，面對急於搶池的寬範圍對手，用有可玩性的中強牌抓雞最賺 EV！'
    }
];
