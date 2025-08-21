#!/usr/bin/env python3
"""
Detailed side-by-side breakdown for Old World duel analysis
"""

import sys
from pathlib import Path
from src.parser.extractors import GameExtractor
from real_unit_strength_db import get_real_unit_strength, get_unit_tier
from tabulate import tabulate

def detailed_breakdown(save_file):
    """Create detailed side-by-side breakdown"""
    
    print(f"\nDETAILED SIDE-BY-SIDE BREAKDOWN")
    print("="*100)
    
    # Extract game data
    extractor = GameExtractor(save_file)
    game = extractor.extract()
    
    # Get human players
    human_players = [p for p in game.players if p.is_human]
    
    if len(human_players) != 2:
        print(f"Expected 2 players, found {len(human_players)}")
        return
    
    p1, p2 = human_players[0], human_players[1]
    
    # 💰 RESOURCE BREAKDOWN
    print(f"\n💰 RESOURCE BREAKDOWN")
    print("-"*100)
    
    resources = [
        ('Civics', p1.civics, p2.civics),
        ('Training', p1.training, p2.training),
        ('Science', p1.science, p2.science),
        ('Money', p1.money, p2.money),
        ('Food', p1.food, p2.food),
        ('Iron', p1.iron, p2.iron),
        ('Stone', p1.stone, p2.stone),
        ('Wood', p1.wood, p2.wood),
    ]
    
    print(f"{'Resource':<12} {p1.name:<15} {p2.name:<15} {'Leader':<15} {'Ratio'}")
    print("-"*100)
    
    for resource, val1, val2 in resources:
        if val1 > val2:
            leader = p1.name
            ratio = f"{val1/val2:.1f}x" if val2 > 0 else "∞"
        elif val2 > val1:
            leader = p2.name
            ratio = f"{val2/val1:.1f}x" if val1 > 0 else "∞"
        else:
            leader = "Tied"
            ratio = "1.0x"
            
        print(f"{resource:<12} {val1:<15,} {val2:<15,} {leader:<15} {ratio}")
    
    total1 = p1.total_yields
    total2 = p2.total_yields
    if total1 > total2:
        leader = p1.name
        ratio = f"{total1/total2:.1f}x"
    else:
        leader = p2.name
        ratio = f"{total2/total1:.1f}x"
    
    print("-"*100)
    print(f"{'TOTAL':<12} {total1:<15,} {total2:<15,} {leader:<15} {ratio}")
    
    # ⚔️ MILITARY BREAKDOWN
    print(f"\n⚔️ MILITARY BREAKDOWN")
    print("-"*100)
    
    # Get military units for each player
    p1_units = game.get_units_by_player(p1.id)
    p2_units = game.get_units_by_player(p2.id)
    
    p1_military = [u for u in p1_units if u.is_military]
    p2_military = [u for u in p2_units if u.is_military]
    
    # Count by type
    def count_units_by_type(units):
        counts = {}
        for unit in units:
            unit_type = unit.unit_type
            if unit_type not in counts:
                counts[unit_type] = {
                    'count': 0,
                    'total_strength': 0,
                    'base_strength': get_real_unit_strength(unit_type),
                    'tier': get_unit_tier(unit_type)
                }
            counts[unit_type]['count'] += 1
            counts[unit_type]['total_strength'] += unit.get_combat_effectiveness()
        return counts
    
    p1_counts = count_units_by_type(p1_military)
    p2_counts = count_units_by_type(p2_military)
    
    # All unit types from both players
    all_types = set(p1_counts.keys()) | set(p2_counts.keys())
    
    print(f"{'Unit Type':<20} {'Tier':<10} {'Str':<4} {p1.name + ' Count':<12} {p1.name + ' Total':<12} {p2.name + ' Count':<12} {p2.name + ' Total':<12}")
    print("-"*100)
    
    p1_total_strength = 0
    p2_total_strength = 0
    
    for unit_type in sorted(all_types):
        base_strength = get_real_unit_strength(unit_type)
        tier = get_unit_tier(unit_type)
        
        p1_count = p1_counts.get(unit_type, {'count': 0, 'total_strength': 0})['count']
        p1_strength = p1_counts.get(unit_type, {'count': 0, 'total_strength': 0})['total_strength']
        p2_count = p2_counts.get(unit_type, {'count': 0, 'total_strength': 0})['count']
        p2_strength = p2_counts.get(unit_type, {'count': 0, 'total_strength': 0})['total_strength']
        
        p1_total_strength += p1_strength
        p2_total_strength += p2_strength
        
        unit_display = unit_type.replace('UNIT_', '')
        
        print(f"{unit_display:<20} {tier:<10} {base_strength:<4} {p1_count:<12} {p1_strength:<12.0f} {p2_count:<12} {p2_strength:<12.0f}")
    
    print("-"*100)
    print(f"{'TOTAL MILITARY':<35} {len(p1_military):<12} {p1_total_strength:<12.0f} {len(p2_military):<12} {p2_total_strength:<12.0f}")
    
    # Military analysis
    if p1_total_strength > p2_total_strength:
        mil_leader = p1.name
        mil_ratio = f"{p1_total_strength/p2_total_strength:.1f}x"
    else:
        mil_leader = p2.name
        mil_ratio = f"{p2_total_strength/p1_total_strength:.1f}x"
    
    print(f"\nMilitary Leader: {mil_leader} ({mil_ratio})")
    
    # 🏛️ COMPOSITION ANALYSIS
    print(f"\n🏛️ UNIT COMPOSITION ANALYSIS")
    print("-"*100)
    
    def analyze_composition(counts, player_name):
        total_units = sum(data['count'] for data in counts.values())
        total_strength = sum(data['total_strength'] for data in counts.values())
        
        tier_breakdown = {}
        for unit_type, data in counts.items():
            tier = get_unit_tier(unit_type)
            if tier not in tier_breakdown:
                tier_breakdown[tier] = {'count': 0, 'strength': 0}
            tier_breakdown[tier]['count'] += data['count']
            tier_breakdown[tier]['strength'] += data['total_strength']
        
        print(f"\n{player_name} Composition:")
        for tier, data in sorted(tier_breakdown.items()):
            count_pct = (data['count'] / total_units * 100) if total_units > 0 else 0
            strength_pct = (data['strength'] / total_strength * 100) if total_strength > 0 else 0
            print(f"  {tier}: {data['count']} units ({count_pct:.1f}%), {data['strength']:.0f} strength ({strength_pct:.1f}%)")
        
        avg_strength = total_strength / total_units if total_units > 0 else 0
        print(f"  Average unit strength: {avg_strength:.1f}")
        
        return tier_breakdown
    
    p1_comp = analyze_composition(p1_counts, p1.name)
    p2_comp = analyze_composition(p2_counts, p2.name)
    
    # 📊 STRATEGIC ASSESSMENT
    print(f"\n📊 STRATEGIC ASSESSMENT")
    print("-"*100)
    
    # Check for siege units
    siege_units = ['UNIT_ONAGER', 'UNIT_CATAPULT', 'UNIT_BALLISTA', 'UNIT_MANGONEL', 'UNIT_BATTERING_RAM', 'UNIT_SIEGE_TOWER']
    p1_siege = sum(p1_counts.get(unit, {'count': 0})['count'] for unit in siege_units)
    p2_siege = sum(p2_counts.get(unit, {'count': 0})['count'] for unit in siege_units)
    
    print(f"Siege Capability:")
    print(f"  {p1.name}: {p1_siege} siege units")
    print(f"  {p2.name}: {p2_siege} siege units")
    
    # Check for advanced units
    advanced_units = [unit for unit, data in p1_counts.items() if get_real_unit_strength(unit) >= 60]
    advanced_units.extend([unit for unit, data in p2_counts.items() if get_real_unit_strength(unit) >= 60])
    
    if advanced_units:
        print(f"\nAdvanced Units (60+ strength):")
        for unit in set(advanced_units):
            p1_count = p1_counts.get(unit, {'count': 0})['count']
            p2_count = p2_counts.get(unit, {'count': 0})['count']
            if p1_count > 0 or p2_count > 0:
                print(f"  {unit.replace('UNIT_', '')}: {p1.name}={p1_count}, {p2.name}={p2_count}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python detailed_breakdown.py <save_file>")
        sys.exit(1)
    
    save_file = sys.argv[1]
    if not Path(save_file).exists():
        print(f"File not found: {save_file}")
        sys.exit(1)
    
    try:
        detailed_breakdown(save_file)
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)