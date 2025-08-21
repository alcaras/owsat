#!/usr/bin/env python3

import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from collections import defaultdict
from tabulate import tabulate
import textwrap

def parse_save_file(file_path):
    tree = ET.parse(file_path)
    root = tree.getroot()
    return root

def extract_techs(root, player_id):
    techs = []
    tech_queue = []
    
    player = root.find(f".//Player[@zPlayer='{player_id}']")
    if player is None:
        return techs, tech_queue, None
    
    for tech in player.findall(".//TechCompleted"):
        tech_type = tech.get('zType', 'Unknown')
        techs.append(tech_type)
    
    tech_researching = player.find(".//TechResearching")
    if tech_researching is not None:
        current_tech = tech_researching.get('zType', 'None')
    else:
        current_tech = None
    
    for tech in player.findall(".//TechQueued"):
        tech_type = tech.get('zType', 'Unknown')
        tech_queue.append(tech_type)
    
    return techs, tech_queue, current_tech

def extract_improvements(root, player_id):
    improvements = defaultdict(int)
    improvement_details = []
    
    cities = root.findall(f".//City[@miPlayer='{player_id}']")
    
    for city in cities:
        city_name = city.get('mzName', 'Unknown')
        city_tiles = city.findall(".//CityTile")
        
        for tile in city_tiles:
            improvement = tile.find(".//Improvement")
            if improvement is not None:
                imp_type = improvement.get('zType', 'Unknown')
                improvements[imp_type] += 1
                
                tile_id = tile.get('iTile', 'Unknown')
                improvement_details.append({
                    'city': city_name,
                    'type': imp_type,
                    'tile': tile_id
                })
    
    return improvements, improvement_details

def extract_wonders(root, player_id):
    wonders = []
    
    cities = root.findall(f".//City[@miPlayer='{player_id}']")
    
    for city in cities:
        city_name = city.get('mzName', 'Unknown')
        
        for wonder in city.findall(".//ProjectCompleted[@zType]"):
            wonder_type = wonder.get('zType', '')
            if 'WONDER' in wonder_type:
                wonders.append((wonder_type, city_name))
    
    return wonders

def format_tech_name(tech):
    if not tech:
        return "None"
    return tech.replace('TECH_', '').replace('_', ' ').title()

def format_improvement_name(imp):
    return imp.replace('IMPROVEMENT_', '').replace('_', ' ').title()

def main(save_file):
    print(f"\n📚 TECHNOLOGY & IMPROVEMENTS COMPARISON")
    print(f"Save: {save_file}")
    print("=" * 80)
    
    root = parse_save_file(save_file)
    
    players = []
    for player in root.findall(".//Player[@zType='PLAYER_HUMAN']"):
        player_id = player.get('iPlayer')
        name = player.get('mzName', f'Player {player_id}')
        nation = player.get('zNation', 'Unknown')
        players.append({'id': player_id, 'name': name, 'nation': nation})
    
    if len(players) != 2:
        print(f"⚠️  Found {len(players)} players, expected 2 for duel analysis")
        if len(players) > 2:
            players = players[:2]
    
    print("\n🔬 TECHNOLOGY PATHS")
    print("-" * 80)
    
    tech_data = []
    for player in players:
        techs, queue, current = extract_techs(root, player['id'])
        tech_data.append({
            'player': player,
            'completed': techs,
            'current': current,
            'queue': queue
        })
    
    max_techs = max(len(td['completed']) for td in tech_data)
    
    tech_table = []
    headers = [f"{p['player']['name']} ({p['player']['nation'].replace('NATION_', '')})" 
               for p in tech_data]
    
    for i in range(max_techs):
        row = []
        for td in tech_data:
            if i < len(td['completed']):
                row.append(format_tech_name(td['completed'][i]))
            else:
                row.append("-")
        tech_table.append(row)
    
    if tech_table:
        print("\n📜 Completed Technologies (in order):")
        print(tabulate(tech_table, headers=headers, tablefmt="grid"))
    
    print("\n🔍 Current Research:")
    for td in tech_data:
        player_name = td['player']['name']
        current = format_tech_name(td['current'])
        print(f"  {player_name}: {current}")
    
    print("\n📋 Research Queue:")
    for td in tech_data:
        player_name = td['player']['name']
        queue = [format_tech_name(t) for t in td['queue']]
        if queue:
            print(f"  {player_name}: {' → '.join(queue)}")
        else:
            print(f"  {player_name}: Empty")
    
    print("\n🔨 IMPROVEMENTS COMPARISON")
    print("-" * 80)
    
    improvements_data = []
    for player in players:
        improvements, details = extract_improvements(root, player['id'])
        improvements_data.append({
            'player': player,
            'improvements': improvements,
            'details': details
        })
    
    all_improvement_types = set()
    for data in improvements_data:
        all_improvement_types.update(data['improvements'].keys())
    
    all_improvement_types = sorted(all_improvement_types)
    
    if all_improvement_types:
        imp_comparison = []
        for imp_type in all_improvement_types:
            row = [format_improvement_name(imp_type)]
            for data in improvements_data:
                count = data['improvements'].get(imp_type, 0)
                row.append(str(count) if count > 0 else "-")
            imp_comparison.append(row)
        
        headers = ["Improvement Type"] + [p['player']['name'] for p in players]
        print("\n📊 Improvement Counts:")
        print(tabulate(imp_comparison, headers=headers, tablefmt="grid"))
        
        print("\n📈 Improvement Totals:")
        for data in improvements_data:
            total = sum(data['improvements'].values())
            print(f"  {data['player']['name']}: {total} improvements")
    
    print("\n🏛️ WONDERS")
    print("-" * 80)
    
    for player in players:
        wonders = extract_wonders(root, player['id'])
        print(f"\n{player['name']}:")
        if wonders:
            for wonder, city in wonders:
                wonder_name = wonder.replace('PROJECT_', '').replace('_', ' ').title()
                print(f"  • {wonder_name} (in {city})")
        else:
            print("  • No wonders built")
    
    print("\n💡 KEY INSIGHTS")
    print("-" * 80)
    
    tech_counts = [len(td['completed']) for td in tech_data]
    if tech_counts[0] != tech_counts[1]:
        leader_idx = 0 if tech_counts[0] > tech_counts[1] else 1
        print(f"• {tech_data[leader_idx]['player']['name']} leads in technology with {tech_counts[leader_idx]} techs vs {tech_counts[1-leader_idx]}")
    else:
        print(f"• Both players have researched {tech_counts[0]} technologies")
    
    imp_totals = [sum(data['improvements'].values()) for data in improvements_data]
    if imp_totals[0] != imp_totals[1]:
        leader_idx = 0 if imp_totals[0] > imp_totals[1] else 1
        print(f"• {improvements_data[leader_idx]['player']['name']} has more improvements: {imp_totals[leader_idx]} vs {imp_totals[1-leader_idx]}")
    
    for i, data in enumerate(improvements_data):
        farms = data['improvements'].get('IMPROVEMENT_FARM', 0)
        quarries = data['improvements'].get('IMPROVEMENT_QUARRY', 0)
        mines = data['improvements'].get('IMPROVEMENT_MINE', 0)
        if farms >= 5:
            print(f"• {data['player']['name']} has strong agricultural focus with {farms} farms")
        if quarries + mines >= 5:
            print(f"• {data['player']['name']} has strong resource extraction with {quarries} quarries and {mines} mines")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python tech_improvements_comparison.py <save_file>")
        sys.exit(1)
    
    save_file = Path(sys.argv[1])
    if not save_file.exists():
        print(f"Error: File {save_file} not found")
        sys.exit(1)
    
    main(save_file)