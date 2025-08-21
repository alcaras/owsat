#!/usr/bin/env python3

import sys
from pathlib import Path
from lxml import etree
from tabulate import tabulate
from collections import defaultdict

def parse_save(file_path):
    """Parse save file and extract key data"""
    tree = etree.parse(file_path)
    root = tree.getroot()
    
    game_data = {
        'turn': None,
        'year': None,
        'players': [],
        'cities': [],
        'units': [],
        'techs': defaultdict(list),
        'improvements': defaultdict(lambda: defaultdict(int)),
        'wonders': defaultdict(list)
    }
    
    # Extract game info
    game = root.find('.//Game')
    if game is not None:
        turn_elem = game.find('Turn')
        if turn_elem is not None:
            game_data['turn'] = turn_elem.text
            game_data['year'] = turn_elem.text
    
    # Find all cities and group by player
    cities_by_player = defaultdict(list)
    for city in root.xpath('.//Cities/City'):
        player_id = city.get('Player')
        city_name = city.get('Name', 'Unknown')
        cities_by_player[player_id].append({
            'name': city_name,
            'id': city.get('ID'),
            'player': player_id
        })
        game_data['cities'].append({
            'name': city_name,
            'player': player_id
        })
    
    # Find all units and group by player
    units_by_player = defaultdict(list)
    for unit in root.xpath('.//Units/Unit'):
        player_id = unit.get('Player')
        unit_type = unit.get('Type', 'Unknown')
        units_by_player[player_id].append({
            'type': unit_type,
            'id': unit.get('ID'),
            'player': player_id
        })
        game_data['units'].append({
            'type': unit_type,
            'player': player_id
        })
    
    # Identify human players from cities and units
    human_players = set()
    
    # Check PlayerHuman flags
    humans = root.find('.//Humans')
    if humans is not None:
        for i, ph in enumerate(humans.findall('PlayerHuman')):
            if ph.text == '1':
                human_players.add(str(i))
    
    # If no humans found, assume players with most cities are human
    if not human_players and cities_by_player:
        sorted_players = sorted(cities_by_player.keys(), 
                              key=lambda p: len(cities_by_player[p]), 
                              reverse=True)
        human_players = set(sorted_players[:2])  # Top 2 for duel
    
    # Extract player names from various sources
    player_names = {}
    
    # Try from Nation elements
    nations = root.findall('.//Nation')
    for i, nation in enumerate(nations):
        if nation.text and nation.text != 'NONE':
            player_names[str(i)] = nation.text.replace('NATION_', '')
    
    # Build player data
    for player_id in human_players:
        player_data = {
            'id': player_id,
            'name': player_names.get(player_id, f'Player {player_id}'),
            'cities': cities_by_player.get(player_id, []),
            'units': units_by_player.get(player_id, []),
            'city_count': len(cities_by_player.get(player_id, [])),
            'unit_count': len(units_by_player.get(player_id, []))
        }
        game_data['players'].append(player_data)
    
    # Extract technologies for each player
    for tech_elem in root.xpath('.//TechCompleted'):
        player_id = tech_elem.get('Player')
        tech_type = tech_elem.get('Type', 'Unknown')
        if player_id in human_players:
            game_data['techs'][player_id].append(tech_type)
    
    # Extract improvements from city tiles
    for city in root.xpath('.//Cities/City'):
        player_id = city.get('Player')
        if player_id in human_players:
            for tile in city.xpath('.//CityTile'):
                imp = tile.find('.//Improvement')
                if imp is not None:
                    imp_type = imp.get('Type', 'Unknown')
                    game_data['improvements'][player_id][imp_type] += 1
    
    # Extract wonders
    for city in root.xpath('.//Cities/City'):
        player_id = city.get('Player')
        city_name = city.get('Name', 'Unknown')
        if player_id in human_players:
            for wonder in city.xpath('.//ProjectCompleted'):
                wonder_type = wonder.get('Type', '')
                if 'WONDER' in wonder_type:
                    game_data['wonders'][player_id].append({
                        'type': wonder_type,
                        'city': city_name
                    })
    
    return game_data

def format_name(text):
    """Format game constant names"""
    if not text:
        return "None"
    return text.replace('TECH_', '').replace('IMPROVEMENT_', '').replace('PROJECT_', '').replace('_', ' ').title()

def analyze_techs(game_data):
    """Analyze and display technology comparison"""
    print("\n🔬 TECHNOLOGY COMPARISON")
    print("-" * 80)
    
    if not game_data['players']:
        print("No players found")
        return
    
    # Get max tech count
    max_techs = 0
    for player in game_data['players']:
        player_techs = game_data['techs'].get(player['id'], [])
        max_techs = max(max_techs, len(player_techs))
    
    if max_techs == 0:
        # Try alternative extraction method
        print("No technologies found in standard format, checking alternative structure...")
        return
    
    # Create tech comparison table
    headers = [p['name'] for p in game_data['players']]
    tech_table = []
    
    for i in range(max_techs):
        row = []
        for player in game_data['players']:
            player_techs = game_data['techs'].get(player['id'], [])
            if i < len(player_techs):
                row.append(format_name(player_techs[i]))
            else:
                row.append("-")
        tech_table.append(row)
    
    if tech_table:
        print("\n📜 Completed Technologies (in order):")
        print(tabulate(tech_table, headers=headers, tablefmt="grid"))
    
    # Tech counts
    print("\n📊 Technology Counts:")
    for player in game_data['players']:
        tech_count = len(game_data['techs'].get(player['id'], []))
        print(f"  {player['name']}: {tech_count} technologies")

def analyze_improvements(game_data):
    """Analyze and display improvements comparison"""
    print("\n🔨 IMPROVEMENTS COMPARISON")
    print("-" * 80)
    
    if not game_data['players']:
        print("No players found")
        return
    
    # Get all improvement types
    all_improvements = set()
    for player in game_data['players']:
        player_imps = game_data['improvements'].get(player['id'], {})
        all_improvements.update(player_imps.keys())
    
    if not all_improvements:
        print("No improvements found")
        return
    
    # Create improvement comparison table
    headers = ["Improvement Type"] + [p['name'] for p in game_data['players']]
    imp_table = []
    
    for imp_type in sorted(all_improvements):
        row = [format_name(imp_type)]
        for player in game_data['players']:
            count = game_data['improvements'].get(player['id'], {}).get(imp_type, 0)
            row.append(str(count) if count > 0 else "-")
        imp_table.append(row)
    
    print("\n📊 Improvement Counts:")
    print(tabulate(imp_table, headers=headers, tablefmt="grid"))
    
    # Total improvements
    print("\n📈 Improvement Totals:")
    for player in game_data['players']:
        total = sum(game_data['improvements'].get(player['id'], {}).values())
        print(f"  {player['name']}: {total} improvements")

def analyze_wonders(game_data):
    """Analyze and display wonders"""
    print("\n🏛️ WONDERS")
    print("-" * 80)
    
    for player in game_data['players']:
        wonders = game_data['wonders'].get(player['id'], [])
        print(f"\n{player['name']}:")
        if wonders:
            for wonder in wonders:
                print(f"  • {format_name(wonder['type'])} (in {wonder['city']})")
        else:
            print("  • No wonders built")

def main(save_file):
    print(f"\n📊 COMPREHENSIVE GAME ANALYSIS")
    print(f"Save: {save_file}")
    print("=" * 80)
    
    # Parse save file
    game_data = parse_save(save_file)
    
    # Display game info
    if game_data['turn']:
        print(f"\n⏱️ Turn: {game_data['turn']} | Year: {game_data['year']}")
    
    # Display player overview
    if game_data['players']:
        print(f"\n👥 PLAYERS ({len(game_data['players'])} human players)")
        print("-" * 40)
        for player in game_data['players']:
            print(f"  {player['name']}: {player['city_count']} cities, {player['unit_count']} units")
    else:
        print("\n⚠️ No human players identified")
    
    # Analyze technologies
    analyze_techs(game_data)
    
    # Analyze improvements
    analyze_improvements(game_data)
    
    # Analyze wonders
    analyze_wonders(game_data)
    
    # Key insights
    print("\n💡 KEY INSIGHTS")
    print("-" * 80)
    
    if len(game_data['players']) >= 2:
        p1, p2 = game_data['players'][:2]
        
        # City comparison
        if p1['city_count'] > p2['city_count']:
            print(f"• {p1['name']} has more cities: {p1['city_count']} vs {p2['city_count']}")
        elif p2['city_count'] > p1['city_count']:
            print(f"• {p2['name']} has more cities: {p2['city_count']} vs {p1['city_count']}")
        
        # Unit comparison  
        if p1['unit_count'] > p2['unit_count']:
            print(f"• {p1['name']} has larger military: {p1['unit_count']} vs {p2['unit_count']} units")
        elif p2['unit_count'] > p1['unit_count']:
            print(f"• {p2['name']} has larger military: {p2['unit_count']} vs {p1['unit_count']} units")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python3 comprehensive_analyzer.py <save_file>")
        sys.exit(1)
    
    save_file = Path(sys.argv[1])
    if not save_file.exists():
        print(f"Error: File {save_file} not found")
        sys.exit(1)
    
    main(save_file)