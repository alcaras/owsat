#!/usr/bin/env python3

import sys
from pathlib import Path
from lxml import etree
from tabulate import tabulate
from collections import defaultdict

def extract_game_data(file_path):
    """Extract techs and improvements from save file"""
    tree = etree.parse(file_path)
    root = tree.getroot()
    
    data = {
        'turn': None,
        'players': {},
        'improvements': defaultdict(lambda: defaultdict(int))
    }
    
    # Get game turn
    game = root.find('.//Game')
    if game is not None:
        turn = game.find('Turn')
        if turn is not None:
            data['turn'] = turn.text
    
    # Get player data
    players = [child for child in root if child.tag == 'Player']
    
    # Check who is human
    humans = root.find('Humans')
    human_indices = []
    if humans is not None:
        for i, ph in enumerate(humans):
            if ph.text == '1':
                human_indices.append(i)
    
    # Extract player names from cities (as backup)
    cities = [child for child in root if child.tag == 'City']
    player_names = {}
    for city in cities:
        player_id = city.find('miPlayer')
        name = city.find('mzName')
        if player_id is not None and player_id.text:
            pid = int(player_id.text)
            if pid not in player_names and name is not None:
                # Try to guess player name from city
                if 'ADULIS' in str(name.text) or 'HAWULTI' in str(name.text):
                    player_names[pid] = 'black (AKSUM)'
                elif 'HATTUSA' in str(name.text) or 'ANKUWA' in str(name.text):
                    player_names[pid] = 'Sciontific (HITTITE)'
    
    # If no names found, use generic
    if 0 not in player_names:
        player_names[0] = 'Player 0 (AI)'
    if 1 not in player_names:
        player_names[1] = 'Player 1 (Human)'
        
    # Extract tech data for each player
    for i, player in enumerate(players):
        player_data = {
            'name': player_names.get(i, f'Player {i}'),
            'is_human': i in human_indices,
            'techs_completed': [],
            'tech_researching': None,
            'tech_queue': []
        }
        
        # Get completed techs from TechCount
        tech_count = player.find('TechCount')
        if tech_count is not None:
            for tech in tech_count:
                if tech.text and tech.text == '1':  # Completed techs have value 1
                    player_data['techs_completed'].append(tech.tag)
        
        # Get current research
        tech_res = player.find('TechResearching')
        if tech_res is not None and tech_res.text:
            player_data['tech_researching'] = tech_res.text
        
        # Get tech queue if exists
        tech_queue = player.find('TechQueued')
        if tech_queue is not None:
            for tech in tech_queue:
                player_data['tech_queue'].append(tech.tag)
        
        data['players'][i] = player_data
    
    # Extract improvements from tiles
    tiles = [child for child in root if child.tag == 'Tile']
    improvements_by_player = defaultdict(lambda: defaultdict(int))
    total_improvements = 0
    
    for tile in tiles:
        improvement = tile.find('Improvement')
        if improvement is not None and improvement.text:
            imp_type = improvement.text
            
            # Skip ruins and settlements
            if 'RUINS' in imp_type or 'SETTLEMENT' in imp_type:
                continue
                
            total_improvements += 1
            
            # Try to determine owner from tile
            player_elem = tile.find('Player')
            if player_elem is not None and player_elem.text:
                player_id = int(player_elem.text)
                improvements_by_player[player_id][imp_type] += 1
            else:
                # Check if tile has a city to determine owner
                city_elem = tile.find('City')
                if city_elem is not None and city_elem.text:
                    city_id = int(city_elem.text)
                    # Find which player owns this city
                    for city in cities:
                        city_id_elem = city.find('miID')
                        player_id_elem = city.find('miPlayer')
                        if city_id_elem is not None and city_id_elem.text == str(city_id):
                            if player_id_elem is not None and player_id_elem.text:
                                player_id = int(player_id_elem.text)
                                improvements_by_player[player_id][imp_type] += 1
                                break
    
    data['improvements'] = improvements_by_player
    data['total_improvements'] = total_improvements
    
    return data

def format_tech_name(tech):
    """Format tech name for display"""
    if not tech:
        return "None"
    return tech.replace('TECH_', '').replace('_BONUS', '').replace('_', ' ').title()

def format_improvement_name(imp):
    """Format improvement name for display"""
    return imp.replace('IMPROVEMENT_', '').replace('_', ' ').title()

def main(file_path):
    """Main analysis function"""
    print(f"\n{'='*100}")
    print(f"TECHNOLOGY & IMPROVEMENTS COMPARISON")
    print(f"Save: {Path(file_path).name}")
    print(f"{'='*100}")
    
    # Extract data
    data = extract_game_data(file_path)
    
    if data['turn']:
        print(f"\n⏱️  Turn: {data['turn']}")
    
    # Get human players
    human_players = [pid for pid, pdata in data['players'].items() if pdata['is_human'] or pid == 0]
    
    print(f"\n🔬 TECHNOLOGY COMPARISON")
    print("-" * 80)
    
    # Create tech comparison table
    max_techs = max(len(p['techs_completed']) for p in data['players'].values())
    
    if max_techs > 0:
        headers = [data['players'][pid]['name'] for pid in human_players]
        tech_table = []
        
        for i in range(max_techs):
            row = []
            for pid in human_players:
                techs = data['players'][pid]['techs_completed']
                if i < len(techs):
                    row.append(format_tech_name(techs[i]))
                else:
                    row.append("-")
            tech_table.append(row)
        
        print("\n📜 Completed Technologies (in order):")
        print(tabulate(tech_table, headers=headers, tablefmt="grid"))
    
    # Current research
    print("\n🔍 Current Research:")
    for pid in human_players:
        player = data['players'][pid]
        current = format_tech_name(player['tech_researching'])
        print(f"  {player['name']}: {current}")
    
    # Tech counts
    print("\n📊 Technology Progress:")
    for pid in human_players:
        player = data['players'][pid]
        count = len(player['techs_completed'])
        print(f"  {player['name']}: {count} technologies completed")
    
    print(f"\n🔨 IMPROVEMENTS COMPARISON")
    print("-" * 80)
    
    if data['total_improvements'] > 0:
        # Get all improvement types
        all_improvements = set()
        for player_imps in data['improvements'].values():
            all_improvements.update(player_imps.keys())
        
        if all_improvements:
            # Create improvement comparison table
            headers = ["Improvement Type"] + [data['players'][pid]['name'] for pid in human_players]
            imp_table = []
            
            for imp_type in sorted(all_improvements):
                row = [format_improvement_name(imp_type)]
                for pid in human_players:
                    count = data['improvements'].get(pid, {}).get(imp_type, 0)
                    row.append(str(count) if count > 0 else "-")
                imp_table.append(row)
            
            print("\n📊 Improvement Counts:")
            print(tabulate(imp_table, headers=headers, tablefmt="grid"))
            
            # Total improvements
            print("\n📈 Improvement Totals:")
            for pid in human_players:
                total = sum(data['improvements'].get(pid, {}).values())
                print(f"  {data['players'][pid]['name']}: {total} improvements")
    else:
        print("\nNo player-built improvements found (only ruins and settlements detected)")
    
    print(f"\n💡 KEY INSIGHTS")
    print("-" * 80)
    
    # Tech comparison
    tech_counts = {pid: len(data['players'][pid]['techs_completed']) for pid in human_players}
    if len(human_players) >= 2:
        p1, p2 = human_players[:2]
        if tech_counts[p1] > tech_counts[p2]:
            print(f"• {data['players'][p1]['name']} leads in technology: {tech_counts[p1]} vs {tech_counts[p2]}")
        elif tech_counts[p2] > tech_counts[p1]:
            print(f"• {data['players'][p2]['name']} leads in technology: {tech_counts[p2]} vs {tech_counts[p1]}")
        else:
            print(f"• Both players have {tech_counts[p1]} technologies")
    
    # Check for unique techs
    if len(human_players) >= 2:
        p1, p2 = human_players[:2]
        p1_techs = set(data['players'][p1]['techs_completed'])
        p2_techs = set(data['players'][p2]['techs_completed'])
        
        p1_unique = p1_techs - p2_techs
        p2_unique = p2_techs - p1_techs
        
        if p1_unique:
            print(f"• {data['players'][p1]['name']} unique techs: {', '.join(format_tech_name(t) for t in list(p1_unique)[:3])}")
        if p2_unique:
            print(f"• {data['players'][p2]['name']} unique techs: {', '.join(format_tech_name(t) for t in list(p2_unique)[:3])}")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python3 tech_and_improvements.py <save_file>")
        sys.exit(1)
    
    save_file = Path(sys.argv[1])
    if not save_file.exists():
        print(f"Error: File {save_file} not found")
        sys.exit(1)
    
    main(save_file)