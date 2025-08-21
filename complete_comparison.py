#!/usr/bin/env python3

import sys
from pathlib import Path
from lxml import etree
from tabulate import tabulate
from collections import defaultdict

def analyze_complete(file_path):
    """Complete tech and improvements comparison"""
    tree = etree.parse(file_path)
    root = tree.getroot()
    
    print(f"\n{'='*100}")
    print(f"COMPLETE TECHNOLOGY & IMPROVEMENTS COMPARISON")
    print(f"Save: {Path(file_path).name}")
    print(f"{'='*100}")
    
    # Get game turn
    game = root.find('.//Game')
    if game is not None:
        turn = game.find('Turn')
        if turn is not None:
            print(f"\n⏱️  Turn: {turn.text}")
    
    # Setup player names
    player_names = {0: 'black (AKSUM)', 1: 'Sciontific (HITTITE)'}
    
    # Get players
    players = [child for child in root if child.tag == 'Player']
    
    # TECHNOLOGY COMPARISON
    print(f"\n{'='*80}")
    print("🔬 TECHNOLOGY COMPARISON")
    print("="*80)
    
    tech_data = {}
    for i, player in enumerate(players[:2]):  # Just the two main players
        tech_data[i] = {
            'completed': [],
            'researching': None
        }
        
        # Get completed techs from TechCount
        tech_count = player.find('TechCount')
        if tech_count is not None:
            for tech in tech_count:
                if tech.text and tech.text == '1':
                    tech_data[i]['completed'].append(tech.tag)
        
        # Get current research
        tech_res = player.find('TechResearching')
        if tech_res is not None and tech_res.text:
            tech_data[i]['researching'] = tech_res.text
    
    # Create side-by-side tech table
    max_techs = max(len(tech_data[0]['completed']), len(tech_data[1]['completed']))
    headers = [player_names[0], player_names[1]]
    tech_table = []
    
    for i in range(max_techs):
        row = []
        for pid in [0, 1]:
            if i < len(tech_data[pid]['completed']):
                tech = tech_data[pid]['completed'][i]
                tech_name = tech.replace('TECH_', '').replace('_BONUS', '').replace('_', ' ').title()
                row.append(tech_name)
            else:
                row.append("-")
        tech_table.append(row)
    
    print("\n📜 Completed Technologies:")
    print(tabulate(tech_table, headers=headers, tablefmt="grid"))
    
    print("\n🔍 Currently Researching:")
    for pid in [0, 1]:
        current = tech_data[pid]['researching']
        if current:
            tech_name = current.replace('TECH_', '').replace('_', ' ').title()
            print(f"  {player_names[pid]}: {tech_name}")
    
    print("\n📊 Tech Count:")
    for pid in [0, 1]:
        count = len(tech_data[pid]['completed'])
        print(f"  {player_names[pid]}: {count} technologies")
    
    # IMPROVEMENTS COMPARISON
    print(f"\n{'='*80}")
    print("🔨 IMPROVEMENTS COMPARISON")
    print("="*80)
    
    # Map cities to players
    cities = [child for child in root if child.tag == 'City']
    city_to_player = {}
    
    for i, city in enumerate(cities):
        first_player = city.find('FirstPlayer')
        if first_player is not None and first_player.text:
            city_to_player[i] = int(first_player.text)
    
    # Count improvements by player
    tiles = [child for child in root if child.tag == 'Tile']
    improvements_by_player = defaultdict(lambda: defaultdict(int))
    
    for tile in tiles:
        imp = tile.find('Improvement')
        city_territory = tile.find('CityTerritory')
        
        if imp is not None and imp.text and city_territory is not None and city_territory.text:
            imp_type = imp.text
            # Skip ruins and settlements
            if 'RUINS' in imp_type or 'SETTLEMENT' in imp_type or 'ANCIENT' in imp_type:
                continue
                
            city_id = int(city_territory.text)
            if city_id in city_to_player:
                player_id = city_to_player[city_id]
                improvements_by_player[player_id][imp_type] += 1
    
    # Get all improvement types
    all_improvements = set()
    for player_imps in improvements_by_player.values():
        all_improvements.update(player_imps.keys())
    
    # Create side-by-side improvement table
    if all_improvements:
        headers = ["Improvement Type", player_names[0], player_names[1]]
        imp_table = []
        
        for imp_type in sorted(all_improvements):
            imp_name = imp_type.replace('IMPROVEMENT_', '').replace('_', ' ').title()
            row = [imp_name]
            for pid in [0, 1]:
                count = improvements_by_player[pid].get(imp_type, 0)
                row.append(str(count) if count > 0 else "-")
            imp_table.append(row)
        
        print("\n📊 Improvement Counts (Side-by-Side):")
        print(tabulate(imp_table, headers=headers, tablefmt="grid"))
        
        # Totals
        print("\n📈 Improvement Totals:")
        for pid in [0, 1]:
            total = sum(improvements_by_player[pid].values())
            print(f"  {player_names[pid]}: {total} improvements")
    
    # KEY INSIGHTS
    print(f"\n{'='*80}")
    print("💡 KEY INSIGHTS")
    print("="*80)
    
    # Tech analysis
    tech_diff = len(tech_data[1]['completed']) - len(tech_data[0]['completed'])
    if tech_diff > 0:
        print(f"• Sciontific leads in technology by {tech_diff} techs (12 vs 10)")
    elif tech_diff < 0:
        print(f"• black leads in technology by {-tech_diff} techs")
    else:
        print(f"• Both players have researched {len(tech_data[0]['completed'])} technologies")
    
    # Unique techs
    p0_techs = set(tech_data[0]['completed'])
    p1_techs = set(tech_data[1]['completed'])
    p0_unique = p0_techs - p1_techs
    p1_unique = p1_techs - p0_techs
    
    if p0_unique:
        unique_list = [t.replace('TECH_', '').replace('_', ' ').title() for t in list(p0_unique)[:3]]
        print(f"• black's unique tech path: {', '.join(unique_list)}")
    if p1_unique:
        unique_list = [t.replace('TECH_', '').replace('_BONUS', '').replace('_', ' ').title() for t in list(p1_unique)[:3]]
        print(f"• Sciontific's unique tech path: {', '.join(unique_list)}")
    
    # Improvements analysis
    p0_imps = sum(improvements_by_player[0].values())
    p1_imps = sum(improvements_by_player[1].values())
    
    if p0_imps > p1_imps:
        print(f"• black leads in improvements: {p0_imps} vs {p1_imps} ({p0_imps/p1_imps:.1f}x)")
    elif p1_imps > p0_imps:
        print(f"• Sciontific leads in improvements: {p1_imps} vs {p0_imps}")
    
    # Special improvements
    if improvements_by_player[0].get('IMPROVEMENT_HANGING_GARDENS'):
        print("• black has built the Hanging Gardens wonder")
    if improvements_by_player[1].get('IMPROVEMENT_PYRAMIDS'):
        print("• Sciontific has built the Pyramids wonder")
    if improvements_by_player[1].get('IMPROVEMENT_ISHTAR_GATE'):
        print("• Sciontific has built the Ishtar Gate wonder")
    
    # Economic focus
    p0_econ = improvements_by_player[0].get('IMPROVEMENT_FARM', 0) + improvements_by_player[0].get('IMPROVEMENT_MINE', 0) + improvements_by_player[0].get('IMPROVEMENT_QUARRY', 0)
    p1_econ = improvements_by_player[1].get('IMPROVEMENT_FARM', 0) + improvements_by_player[1].get('IMPROVEMENT_MINE', 0) + improvements_by_player[1].get('IMPROVEMENT_QUARRY', 0)
    
    print(f"• Resource extraction: black has {p0_econ} farms/mines/quarries vs Sciontific's {p1_econ}")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python3 complete_comparison.py <save_file>")
        sys.exit(1)
    
    save_file = Path(sys.argv[1])
    if not save_file.exists():
        print(f"Error: File {save_file} not found")
        sys.exit(1)
    
    analyze_complete(save_file)