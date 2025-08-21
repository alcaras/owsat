#!/usr/bin/env python3

import sys
from pathlib import Path
from lxml import etree
from tabulate import tabulate
from collections import defaultdict

def analyze_save(file_path):
    """Comprehensive analysis of Old World save file"""
    tree = etree.parse(file_path)
    root = tree.getroot()
    
    print(f"\n{'='*100}")
    print(f"COMPREHENSIVE GAME ANALYSIS - {Path(file_path).name}")
    print(f"{'='*100}")
    
    # Get game info
    game = root.find('.//Game')
    if game:
        turn = game.find('Turn')
        if turn is not None:
            print(f"\n⏱️  Turn: {turn.text}")
    
    # Identify human players
    humans = root.find('Humans')
    human_indices = []
    if humans is not None:
        for i, ph in enumerate(humans):
            if ph.text == '1':
                human_indices.append(i)
    
    print(f"👥 Human Players: {human_indices}")
    
    # Get Player elements
    players = [child for child in root if child.tag == 'Player']
    print(f"📊 Total Players: {len(players)}")
    
    # Analyze each player
    player_data = {}
    for i, player in enumerate(players):
        if i not in human_indices:
            continue  # Skip AI players
            
        data = {
            'index': i,
            'is_human': i in human_indices,
            'tech_researching': None,
            'tech_queue': [],
            'legitimacy': None,
            'cities': [],
            'units': [],
            'resources': {}
        }
        
        # Get tech info
        tech_res = player.find('TechResearching')
        if tech_res is not None:
            data['tech_researching'] = tech_res.text
        
        # Get legitimacy
        legitimacy = player.find('Legitimacy')
        if legitimacy is not None:
            data['legitimacy'] = legitimacy.text
        
        # Get resources (yields)
        yields = player.find('YieldStockpile')
        if yields is not None:
            for yield_elem in yields:
                data['resources'][yield_elem.tag] = yield_elem.text
        
        player_data[i] = data
    
    # Count cities by player
    cities = [child for child in root if child.tag == 'City']
    city_counts = defaultdict(int)
    for city in cities:
        player_elem = city.find('miPlayer')
        if player_elem is not None and player_elem.text:
            player_id = int(player_elem.text)
            city_counts[player_id] += 1
            if player_id in player_data:
                name_elem = city.find('mzName')
                city_name = name_elem.text if name_elem is not None else 'Unknown'
                player_data[player_id]['cities'].append(city_name)
    
    # Count units by player
    units = [child for child in root if child.tag == 'Unit']
    unit_counts = defaultdict(int)
    unit_types = defaultdict(lambda: defaultdict(int))
    for unit in units:
        player_elem = unit.find('miPlayer')
        unit_type = unit.find('zType')
        if player_elem is not None and player_elem.text:
            player_id = int(player_elem.text)
            unit_counts[player_id] += 1
            if unit_type is not None and unit_type.text:
                unit_types[player_id][unit_type.text] += 1
    
    print("\n" + "="*80)
    print("PLAYER COMPARISON")
    print("="*80)
    
    # Display player comparison
    headers = ["Player", "Cities", "Units", "Tech Researching", "Legitimacy"]
    table_data = []
    
    for player_id in sorted(human_indices):
        if player_id in player_data:
            data = player_data[player_id]
            tech = data['tech_researching'].replace('TECH_', '').replace('_', ' ').title() if data['tech_researching'] else 'None'
            row = [
                f"Player {player_id}",
                city_counts.get(player_id, 0),
                unit_counts.get(player_id, 0),
                tech,
                data['legitimacy'] or 'N/A'
            ]
            table_data.append(row)
    
    print(tabulate(table_data, headers=headers, tablefmt="grid"))
    
    # Resources comparison
    print("\n" + "="*80)
    print("RESOURCE STOCKPILES")
    print("="*80)
    
    resource_headers = ["Resource"]
    for player_id in sorted(human_indices):
        resource_headers.append(f"Player {player_id}")
    
    # Get all resource types
    all_resources = set()
    for player_id in human_indices:
        if player_id in player_data:
            all_resources.update(player_data[player_id]['resources'].keys())
    
    resource_table = []
    for resource in sorted(all_resources):
        row = [resource.replace('YIELD_', '').title()]
        for player_id in sorted(human_indices):
            if player_id in player_data:
                value = player_data[player_id]['resources'].get(resource, '0')
                row.append(value)
        resource_table.append(row)
    
    if resource_table:
        print(tabulate(resource_table, headers=resource_headers, tablefmt="grid"))
    
    # Cities details
    print("\n" + "="*80)
    print("CITIES BY PLAYER")
    print("="*80)
    
    for player_id in sorted(human_indices):
        if player_id in player_data:
            cities_list = player_data[player_id]['cities']
            print(f"\nPlayer {player_id} ({len(cities_list)} cities):")
            for city in cities_list:
                print(f"  • {city}")
    
    # Military composition
    print("\n" + "="*80)
    print("MILITARY COMPOSITION")
    print("="*80)
    
    for player_id in sorted(human_indices):
        if player_id in unit_types:
            print(f"\nPlayer {player_id} Units:")
            for unit_type, count in sorted(unit_types[player_id].items(), key=lambda x: x[1], reverse=True):
                unit_name = unit_type.replace('UNIT_', '').replace('_', ' ').title()
                print(f"  • {unit_name}: {count}")
    
    # Look for improvements in tiles
    print("\n" + "="*80)
    print("TILE IMPROVEMENTS")
    print("="*80)
    
    improvement_counts = defaultdict(lambda: defaultdict(int))
    tiles_checked = 0
    tiles_with_improvements = 0
    
    for tile in root.xpath('//Tile'):
        tiles_checked += 1
        improvement = tile.find('Improvement')
        if improvement is not None and improvement.text:
            tiles_with_improvements += 1
            # Try to determine owner
            player_elem = tile.find('Player')
            if player_elem is not None and player_elem.text:
                player_id = int(player_elem.text)
                improvement_counts[player_id][improvement.text] += 1
    
    print(f"Checked {tiles_checked} tiles, found {tiles_with_improvements} with improvements")
    
    if improvement_counts:
        for player_id in sorted(human_indices):
            if player_id in improvement_counts:
                print(f"\nPlayer {player_id} Improvements:")
                for imp_type, count in sorted(improvement_counts[player_id].items()):
                    imp_name = imp_type.replace('IMPROVEMENT_', '').replace('_', ' ').title()
                    print(f"  • {imp_name}: {count}")
    else:
        print("No improvement data found in tiles")
    
    # Victory conditions
    print("\n" + "="*80)
    print("VICTORY PROGRESS")
    print("="*80)
    
    for player_id in sorted(human_indices):
        if player_id in player_data:
            data = player_data[player_id]
            print(f"\nPlayer {player_id}:")
            print(f"  Legitimacy: {data['legitimacy'] or 'N/A'}")
            print(f"  Cities: {city_counts.get(player_id, 0)}")
            print(f"  Military Units: {unit_counts.get(player_id, 0)}")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python3 full_game_analyzer.py <save_file>")
        sys.exit(1)
    
    save_file = Path(sys.argv[1])
    if not save_file.exists():
        print(f"Error: File {save_file} not found")
        sys.exit(1)
    
    analyze_save(save_file)