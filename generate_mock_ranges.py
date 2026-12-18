import json

ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']

POSITIONS = {
    '6MAX': ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
    '9MAX': ['UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
    '10MAX': ['UTG', 'UTG1', 'UTG2', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
    'MTT_40BB': ['UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
    'MTT_20BB': ['UTG', 'UTG1', 'UTG2', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
}

# Target realistic GTO RFI frequencies (fraction of 1326 combos) by game type and position
RFI_TARGETS = {
    '10MAX': {
        'UTG': 0.115, 'UTG1': 0.135, 'UTG2': 0.155, 'MP': 0.175,
        'LJ': 0.200, 'HJ': 0.235, 'CO': 0.300, 'BTN': 0.440, 'SB': 0.380, 'BB': 0.0,
    },
    '9MAX': {
        'UTG': 0.120, 'UTG1': 0.140, 'UTG2': 0.165,
        'LJ': 0.195, 'HJ': 0.235, 'CO': 0.300, 'BTN': 0.440, 'SB': 0.380, 'BB': 0.0,
    },
    '6MAX': {
        'UTG': 0.175, 'HJ': 0.225, 'CO': 0.300, 'BTN': 0.450, 'SB': 0.400, 'BB': 0.0,
    },
    'MTT_40BB': {
        'UTG': 0.130, 'UTG1': 0.150, 'UTG2': 0.175,
        'LJ': 0.205, 'HJ': 0.245, 'CO': 0.315, 'BTN': 0.460, 'SB': 0.410, 'BB': 0.0,
    },
    'MTT_20BB': {
        'UTG': 0.110, 'UTG1': 0.125, 'UTG2': 0.150,
        'LJ': 0.175, 'HJ': 0.215, 'CO': 0.280, 'BTN': 0.400, 'SB': 0.360, 'BB': 0.0,
    },
}


def all_hands():
    out = []
    for i, r1 in enumerate(ranks):
        for j, r2 in enumerate(ranks):
            if i == j:
                out.append((r1 + r2, 6, i, j, True, False))
            elif i < j:
                out.append((r1 + r2 + 's', 4, i, j, False, True))
            else:
                out.append((r2 + r1 + 'o', 12, j, i, False, False))
    return out


def rfi_playability_score(hand, i, j, is_pair, is_suited, short_stack=False):
    """Deterministic GTO-like preflop opening priority score (0..100)."""
    gap = abs(i - j)
    if is_pair:
        # AA=100, KK=97, QQ=94, JJ=90, TT=86, 99=82, 88=78, 77=74, 66=70, 55=65, 44=60, 33=56, 22=53
        base = 100 - i * 3.85
        if short_stack and i >= 8:  # 66..22 still solid shove/open at 20BB
            base += 2.0
        return base

    hi = 12 - i  # A=12 .. 2=0
    lo = 12 - j

    if is_suited:
        score = 30.0 + hi * 3.15 + lo * 2.55
        if i == 0:  # Suited Aces: A5s/A4s wheel synergy
            score += 7.5
            if j in (9, 10):  # A5s, A4s
                score += 6.5 if not short_stack else 2.5
            elif j in (11, 12):  # A3s, A2s
                score += 3.5 if not short_stack else 1.0
        elif i == 1:  # Suited Kings
            score += 3.0
        if gap == 1 and 2 <= i <= 8:  # QJs..65s suited connectors
            score += 13.0 if not short_stack else 4.0
        elif gap == 2 and 2 <= i <= 7:  # QTs..75s suited 1-gappers
            score += 7.0 if not short_stack else 1.5
        elif gap == 3 and 2 <= i <= 5:  # Q9s..96s
            score += 2.5 if not short_stack else 0.0
        return score
    else:
        score = 16.0 + hi * 3.25 + lo * 2.45
        if i <= 3 and j <= 4:  # Broadways AKo..JTo
            score += 9.5 if not short_stack else 13.0
        if i == 0 and j >= 5:  # A9o..A2o dominated in deep cash, better at 20BB
            score -= 6.5 if not short_stack else 1.0
        if i == 1 and j >= 5:  # K9o..K2o
            score -= 6.0 if not short_stack else 2.5
        if gap >= 5 and i >= 2:
            score -= 4.0
        return score


def build_rfi_range(game_type, pos):
    target = RFI_TARGETS[game_type][pos]
    if target <= 0:
        return {}

    short_stack = (game_type == 'MTT_20BB')
    hands = all_hands()
    scored = []
    for hand, w, i, j, is_pair, is_suited in hands:
        s = rfi_playability_score(hand, i, j, is_pair, is_suited, short_stack=short_stack)
        scored.append((s, hand, w))
    scored.sort(key=lambda x: x[0], reverse=True)

    target_combos = target * 1326.0
    pure_cutoff = target_combos * 0.86
    mix_cutoff = target_combos * 1.03

    cum = 0.0
    out = {}
    for s, hand, w in scored:
        if cum + w <= pure_cutoff:
            out[hand] = 100
            cum += w
        elif cum < mix_cutoff:
            # Smooth deterministic mixed frequency at the boundary (75% -> 50% -> 25%)
            progress = (cum - pure_cutoff) / max(1.0, (mix_cutoff - pure_cutoff))
            freq = 75 if progress < 0.35 else (50 if progress < 0.72 else 25)
            out[hand] = freq
            cum += w * (freq / 100.0)
        else:
            break
    return out


def build_vs_open_base(game_type, pos):
    """Base VS_OPEN raise-anchor range (core.js expands 3-bet / call mix by Hero & Opener position)."""
    short_stack = (game_type == 'MTT_20BB')
    pos_list = POSITIONS[game_type]
    btn_idx = pos_list.index('BTN')
    if pos in ('SB', 'BB'):
        tightness = 0.22
    else:
        tightness = 1.0 - (pos_list.index(pos) / max(1, btn_idx))

    out = {}
    for hand, w, i, j, is_pair, is_suited in all_hands():
        v1 = 14 - i
        v2 = 14 - j
        gap = v1 - v2
        val = 0
        if is_pair:
            if v1 >= 8 + tightness * 3:
                val = 100
            elif v1 >= (6 if short_stack else 5):
                val = 50
        elif is_suited:
            if v1 >= 12 and gap <= 2:
                val = 100
            elif i == 0 and v2 >= 10:
                val = 50
            elif not short_stack and gap == 1 and 6 <= v2 <= 10 and tightness < 0.75:
                val = 50
        else:
            if v1 >= 13 and gap <= 1:  # AKo, AQo, KQo
                val = 100 if (v1 == 14 and v2 == 13) else (100 if tightness < 0.6 else 50)
        if val > 0:
            out[hand] = val
    return out


def build_vs_3bet_range(game_type, pos):
    """Realistic GTO VS_3BET range with 4-Bet (raise) + Call + Fold frequencies."""
    short_stack = (game_type == 'MTT_20BB')
    # Position looseness: 0.0 = UTG (tightest), 1.0 = BTN/SB (widest vs 3-bet)
    looseness_map = {
        'UTG': 0.00, 'UTG1': 0.10, 'UTG2': 0.20, 'MP': 0.30,
        'LJ': 0.42, 'HJ': 0.56, 'CO': 0.75, 'BTN': 1.00, 'SB': 0.85, 'BB': 0.50,
    }
    loose = looseness_map.get(pos, 0.5)
    if game_type == '6MAX' and pos == 'UTG':
        loose = 0.35

    out = {}
    for hand, w, i, j, is_pair, is_suited in all_hands():
        r = 0
        c = 0
        if is_pair:
            if i == 0:  # AA
                r, c = (100, 0) if short_stack else (85, 15)
            elif i == 1:  # KK
                r, c = (100, 0) if short_stack else (90, 10)
            elif i == 2:  # QQ
                r = 100 if short_stack else (45 if loose < 0.35 else 65)
                c = 100 - r
            elif i == 3:  # JJ
                r = 80 if short_stack else (15 if loose < 0.5 else 30)
                c = 100 - r
            elif i == 4:  # TT
                r = 50 if short_stack else (0 if loose < 0.6 else 15)
                c = 100 - r if not short_stack else 40
            elif i == 5:  # 99
                r = 25 if short_stack and loose >= 0.5 else 0
                c = 50 if loose < 0.3 else (85 if loose < 0.7 else 100)
                if short_stack:
                    c = max(0, min(100 - r, c - 25))
            elif i == 6:  # 88
                c = 25 if loose < 0.35 else (70 if loose < 0.75 else 100)
                if short_stack:
                    c = max(0, c - 35)
            elif i == 7:  # 77
                c = 0 if loose < 0.4 else (50 if loose < 0.8 else 85)
                if short_stack:
                    c = max(0, c - 35)
            elif i == 8 and not short_stack and loose >= 0.7:  # 66
                c = 50 if loose < 0.9 else 75
            elif i == 9 and not short_stack and loose >= 0.85:  # 55
                c = 50
        elif is_suited:
            if i == 0 and j == 1:  # AKs
                r = 100 if short_stack else (75 if loose < 0.4 else 85)
                c = 100 - r
            elif i == 0 and j == 2:  # AQs
                r = 65 if short_stack else (20 if loose < 0.5 else 35)
                c = 100 - r
            elif i == 0 and j == 3:  # AJs
                r = 25 if short_stack else (0 if loose < 0.6 else 15)
                c = 60 if loose < 0.3 else (85 if loose < 0.7 else 85)
                if r + c > 100:
                    c = 100 - r
            elif i == 0 and j == 4:  # ATs
                c = 25 if loose < 0.35 else (75 if loose < 0.75 else 95)
            elif i == 0 and j in (9, 10):  # A5s, A4s polarized 4-bet bluffs
                if loose >= 0.35:
                    r = 45 if (j == 9 and loose >= 0.65) else 30
                    c = 20 if (not short_stack and loose >= 0.75) else 0
            elif i == 0 and j in (5, 6) and loose >= 0.75:  # A9s, A8s (late pos call)
                c = 50 if j == 5 else (35 if loose >= 0.9 else 0)
            elif i == 1 and j == 2:  # KQs
                r = 25 if (not short_stack and loose >= 0.65) else 0
                c = 70 if loose < 0.35 else (100 - r)
            elif i == 1 and j == 3:  # KJs
                c = 25 if loose < 0.4 else (75 if loose < 0.75 else 95)
            elif i == 1 and j == 4 and loose >= 0.55:  # KTs
                c = 50 if loose < 0.85 else 80
            elif i == 2 and j == 3:  # QJs
                c = 25 if loose < 0.4 else (70 if loose < 0.8 else 95)
            elif i == 2 and j == 4 and loose >= 0.6:  # QTs
                c = 45 if loose < 0.85 else 75
            elif i == 3 and j == 4 and not short_stack:  # JTs
                c = 25 if loose < 0.4 else (65 if loose < 0.8 else 90)
            elif i == 4 and j == 5 and not short_stack and loose >= 0.5:  # T9s
                c = 45 if loose < 0.8 else 80
            elif i == 5 and j == 6 and not short_stack and loose >= 0.65:  # 98s
                c = 40 if loose < 0.85 else 70
            elif i == 6 and j == 7 and not short_stack and loose >= 0.8:  # 87s
                c = 50
        else:
            if i == 0 and j == 1:  # AKo
                r = 100 if short_stack else (60 if loose < 0.4 else 75)
                c = 100 - r
            elif i == 0 and j == 2:  # AQo
                r = 35 if (short_stack and loose >= 0.5) else (15 if loose >= 0.75 else 0)
                c = 35 if loose < 0.3 else (65 if loose < 0.75 else 75)
                if r + c > 100:
                    c = 100 - r
            elif i == 0 and j == 3 and loose >= 0.75:  # AJo
                c = 35 if loose < 0.9 else 55
            elif i == 1 and j == 2 and loose >= 0.65:  # KQo
                r = 15 if (not short_stack and loose >= 0.85) else 0
                c = 40 if loose < 0.85 else 55

        r = max(0, min(100, int(round(r / 5) * 5)))
        c = max(0, min(100 - r, int(round(c / 5) * 5)))
        if r > 0 or c > 0:
            out[hand] = {'raise': r, 'call': c, 'fold': 100 - r - c}
    return out


def main():
    data = {}
    for gt, pos_list in POSITIONS.items():
        data[gt] = {'RFI': {}, 'VS_OPEN': {}, 'VS_3BET': {}}
        for pos in pos_list:
            data[gt]['RFI'][pos] = build_rfi_range(gt, pos)
            data[gt]['VS_OPEN'][pos] = build_vs_open_base(gt, pos)
            data[gt]['VS_3BET'][pos] = build_vs_3bet_range(gt, pos)

    with open('data/preflop_ranges.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, separators=(',', ':'))

    with open('data/preflop_ranges.js', 'w', encoding='utf-8') as f:
        f.write('window.PREFLOP_RANGES = ' + json.dumps(data, separators=(',', ':')) + ';')

    # Print verification summary
    for gt in POSITIONS:
        print(f'=== {gt} ===')
        for act in ('RFI', 'VS_3BET'):
            parts = []
            for pos in POSITIONS[gt]:
                r_combos = 0.0
                c_combos = 0.0
                for h, v in data[gt][act][pos].items():
                    w = 6 if len(h) == 2 else (4 if h.endswith('s') else 12)
                    if isinstance(v, dict):
                        r_combos += w * (v['raise'] / 100.0)
                        c_combos += w * (v['call'] / 100.0)
                    else:
                        r_combos += w * (v / 100.0)
                vpip = (r_combos + c_combos) / 1326.0 * 100
                if act == 'RFI':
                    parts.append(f'{pos}:{vpip:.1f}%')
                else:
                    rp = r_combos / 1326.0 * 100
                    cp = c_combos / 1326.0 * 100
                    parts.append(f'{pos}:{vpip:.1f}%(4B {rp:.1f}/C {cp:.1f})')
            print(f'  {act}: ' + ', '.join(parts))


if __name__ == '__main__':
    main()
