#!/usr/bin/env python3
"""
Detailed analysis tool for Old World duels/multiplayer games
Provides side-by-side player comparison with accurate metrics
"""

import sys
from pathlib import Path
from src.parser.extractors import GameExtractor
from src.analyzer.economy import EconomyAnalyzer
from src.analyzer.military import MilitaryAnalyzer
from tabulate import tabulate

def analyze_duel(save_file):
    """Analyze a duel/multiplayer save with detailed comparison"""
    
    print(f"\nAnalyzing: {save_file}")
    print("="*80)
    
    # Extract game data
    extractor = GameExtractor(save_file)
    game = extractor.extract()
    
    # Get actual human players (not tribes/barbarians)
    human_players = [p for p in game.players if p.is_human]
    
    # Also identify tribe units
    all_units = game.units
    tribe_units = [u for u in all_units if u.player_id not in [p.id for p in human_players] and u.tribe and u.tribe != 'NONE']
    
    print(f"\n📊 GAME OVERVIEW")
    print(f"Game: {game.game_name}")
    print(f"Turn: {game.current_turn} | Year: {game.year}")
    print(f"Mode: {game.game_mode} | Map: {game.map_size}")
    print(f"Human Players: {len(human_players)}")
    print(f"Total Cities: {len(game.cities)}")
    print(f"Total Units: {len(all_units)} (including {len(tribe_units)} tribal units)")
    
    if len(human_players) != 2:
        print(f"\n⚠️  Found {len(human_players)} human players, expected 2 for duel")
    
    # Detailed player comparison
    print(f"\n👥 PLAYER COMPARISON")
    print("-"*80)
    
    comparison_data = []
    
    for player in human_players[:2]:  # Focus on first 2 human players
        player_cities = game.get_cities_by_player(player.id)
        player_units = game.get_units_by_player(player.id)
        
        # Separate unit types
        military_units = [u for u in player_units if u.is_military]
        workers = [u for u in player_units if u.is_worker]
        settlers = [u for u in player_units if u.is_settler]
        scouts = [u for u in player_units if u.is_scout]
        
        # Calculate actual military strength (sum of unit strength/combat effectiveness)
        total_strength = sum(u.get_combat_effectiveness() for u in military_units)
        
        comparison_data.append({
            'Player': player.name,
            'Nation': player.nation.replace('NATION_', ''),
            'Cities': len(player_cities),
            'Population': sum(c.citizens for c in player_cities),
            'Military Units': len(military_units),
            'Military Strength': int(total_strength),
            'Workers': len(workers),
            'Settlers': len(settlers),
            'Scouts': len(scouts),
        })
    
    # Display comparison table
    print(tabulate(comparison_data, headers='keys', tablefmt='grid'))
    
    # Resource breakdown
    print(f"\n💰 RESOURCE BREAKDOWN")
    print("-"*80)
    
    resource_data = []
    
    for player in human_players[:2]:
        resource_data.append({
            'Player': player.name,
            'Civics': f"{player.civics:,}",
            'Training': f"{player.training:,}",
            'Science': f"{player.science:,}",
            'Money': f"{player.money:,}",
            'Food': f"{player.food:,}",
            'Iron': f"{player.iron:,}",
            'Stone': f"{player.stone:,}",
            'Wood': f"{player.wood:,}",
            'TOTAL': f"{player.total_yields:,}"
        })
    
    print(tabulate(resource_data, headers='keys', tablefmt='grid'))
    
    # Calculate ratios if 2 players
    if len(human_players) >= 2:
        p1, p2 = human_players[0], human_players[1]
        
        print(f"\n📈 COMPARATIVE ANALYSIS")
        print("-"*80)
        
        # Economic comparison
        eco_ratio = p1.total_yields / p2.total_yields if p2.total_yields > 0 else float('inf')
        if eco_ratio > 1:
            print(f"Economy: {p1.name} leads by {eco_ratio:.1f}x")
        else:
            print(f"Economy: {p2.name} leads by {1/eco_ratio:.1f}x")
        
        # Military comparison
        p1_units = game.get_units_by_player(p1.id)
        p2_units = game.get_units_by_player(p2.id)
        
        p1_military = [u for u in p1_units if u.is_military]
        p2_military = [u for u in p2_units if u.is_military]
        
        p1_strength = sum(u.get_combat_effectiveness() for u in p1_military)
        p2_strength = sum(u.get_combat_effectiveness() for u in p2_military)
        
        if p1_strength > 0 or p2_strength > 0:
            if p1_strength > p2_strength:
                ratio = p1_strength / p2_strength if p2_strength > 0 else float('inf')
                print(f"Military: {p1.name} leads by {ratio:.1f}x strength")
            else:
                ratio = p2_strength / p1_strength if p1_strength > 0 else float('inf')
                print(f"Military: {p2.name} leads by {ratio:.1f}x strength")
        else:
            print(f"Military: Both players have minimal military")
        
        # City comparison  
        p1_cities = len(game.get_cities_by_player(p1.id))
        p2_cities = len(game.get_cities_by_player(p2.id))
        print(f"Cities: {p1.name} has {p1_cities}, {p2.name} has {p2_cities}")
        
        # Tech comparison
        if p1.tech_researching and p2.tech_researching:
            print(f"Research: {p1.name} → {p1.tech_researching.replace('TECH_', '')}")
            print(f"Research: {p2.name} → {p2.tech_researching.replace('TECH_', '')}")
    
    # Top cities
    print(f"\n🏛️ TOP CITIES BY POPULATION")
    print("-"*80)
    
    city_data = []
    for city in sorted(game.cities, key=lambda c: c.citizens, reverse=True)[:6]:
        player = game.get_player_by_id(city.player_id)
        city_data.append({
            'City': city.name.replace('CITYNAME_', ''),
            'Owner': player.name if player else 'Unknown',
            'Population': city.citizens,
            'Culture': city.culture,
            'Production': sum(city.yield_progress.values())
        })
    
    print(tabulate(city_data, headers='keys', tablefmt='grid'))
    
    # Tribal threats
    if tribe_units:
        print(f"\n⚔️ TRIBAL THREATS")
        print("-"*80)
        
        tribe_breakdown = {}
        for unit in tribe_units:
            tribe_name = unit.tribe.replace('TRIBE_', '')
            if tribe_name not in tribe_breakdown:
                tribe_breakdown[tribe_name] = {'count': 0, 'types': set()}
            tribe_breakdown[tribe_name]['count'] += 1
            if unit.unit_type:
                tribe_breakdown[tribe_name]['types'].add(unit.unit_type.replace('UNIT_', ''))
        
        for tribe, info in tribe_breakdown.items():
            print(f"{tribe}: {info['count']} units - {', '.join(info['types'])}")
    
    # Victory progress if available
    print(f"\n🏆 VICTORY PROGRESS")
    print("-"*80)
    
    for player in human_players[:2]:
        print(f"{player.name}: {player.victory_points} victory points, {player.legitimacy} legitimacy")
    
    return game

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python analyze_duel.py <save_file>")
        sys.exit(1)
    
    save_file = sys.argv[1]
    if not Path(save_file).exists():
        print(f"File not found: {save_file}")
        sys.exit(1)
    
    try:
        analyze_duel(save_file)
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)