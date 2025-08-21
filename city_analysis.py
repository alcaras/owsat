#!/usr/bin/env python3
"""
Detailed city analysis for Old World saves
"""

import sys
from pathlib import Path
from src.parser.extractors import GameExtractor
from tabulate import tabulate

def analyze_cities(save_file):
    """Analyze cities in detail"""
    
    print(f"\n🏛️ DETAILED CITY ANALYSIS")
    print("="*120)
    
    # Extract game data
    extractor = GameExtractor(save_file)
    game = extractor.extract()
    
    # Get human players
    human_players = [p for p in game.players if p.is_human]
    
    for player in human_players:
        print(f"\n👑 {player.name.upper()} ({player.nation.replace('NATION_', '')})")
        print("-"*120)
        
        player_cities = game.get_cities_by_player(player.id)
        
        if not player_cities:
            print("No cities found")
            continue
            
        # Sort cities by population (largest first)
        player_cities.sort(key=lambda c: c.citizens, reverse=True)
        
        for i, city in enumerate(player_cities, 1):
            print(f"\n{i}. {city.name.replace('CITYNAME_', '')} {'(CAPITAL)' if city.is_capital else ''}")
            print("   " + "="*80)
            
            # Basic info
            print(f"   Population: {city.citizens} citizens")
            print(f"   Family: {city.family.replace('FAMILY_', '') if city.family else 'None'}")
            print(f"   Founded: Turn {city.founded_turn}")
            print(f"   Growth Progress: {city.growth_progress}")
            
            # Governor info
            if city.governor_id:
                # Find governor character
                governor = None
                if hasattr(game, 'characters'):
                    for char in game.characters:
                        if char.id == city.governor_id:
                            governor = char
                            break
                
                if governor:
                    print(f"   Governor: {governor.first_name} (Level {governor.level})")
                    print(f"            Stats: Wisdom {governor.wisdom}, Charisma {governor.charisma}")
                else:
                    print(f"   Governor: Character ID {city.governor_id}")
            else:
                print(f"   Governor: None")
            
            # Production breakdown
            if city.yield_progress:
                print(f"   Production per turn:")
                total_production = sum(city.yield_progress.values())
                for yield_type, amount in sorted(city.yield_progress.items()):
                    yield_name = yield_type.replace('YIELD_', '').title()
                    percentage = (amount / total_production * 100) if total_production > 0 else 0
                    print(f"     {yield_name}: {amount} ({percentage:.1f}%)")
                print(f"     TOTAL: {total_production}")
            
            # City efficiency metrics
            efficiency = city.get_production_efficiency()
            growth_rate = city.get_growth_rate()
            city_score = city.get_city_score()
            
            print(f"   Efficiency: {efficiency:.1f} production per citizen")
            if growth_rate != float('inf'):
                print(f"   Growth Rate: {growth_rate:.1f} turns to next citizen")
            else:
                print(f"   Growth Rate: Not growing")
            print(f"   City Score: {city_score}")
            
            # Extract additional data from raw XML if available
            raw_data = city.raw_data
            
            # Look for specialists
            specialists = []
            specialists_elem = raw_data.get('Specialists', {})
            if isinstance(specialists_elem, dict):
                for spec_type, count in specialists_elem.items():
                    if count > 0:
                        specialists.append(f"{spec_type.replace('SPECIALIST_', '')}: {count}")
            
            if specialists:
                print(f"   Specialists: {', '.join(specialists)}")
            else:
                print(f"   Specialists: None")
            
            # Look for improvements/buildings
            improvements = []
            improvements_elem = raw_data.get('Improvements', {})
            if isinstance(improvements_elem, dict):
                for imp_type in improvements_elem.keys():
                    improvements.append(imp_type.replace('IMPROVEMENT_', ''))
            
            if improvements:
                print(f"   Improvements: {', '.join(improvements[:5])}")  # Show first 5
                if len(improvements) > 5:
                    print(f"                 ... and {len(improvements) - 5} more")
            else:
                print(f"   Improvements: None found in save data")
            
            # Look for current production
            if city.current_production:
                print(f"   Currently Building: {city.current_production.replace('UNIT_', '').replace('IMPROVEMENT_', '')}")
            
    # City comparison table
    print(f"\n📊 CITY COMPARISON TABLE")
    print("="*120)
    
    all_cities = []
    for player in human_players:
        player_cities = game.get_cities_by_player(player.id)
        for city in player_cities:
            all_cities.append({
                'City': city.name.replace('CITYNAME_', ''),
                'Owner': player.name,
                'Pop': city.citizens,
                'Capital': '★' if city.is_capital else '',
                'Family': city.family.replace('FAMILY_', '') if city.family else '',
                'Founded': city.founded_turn,
                'Growth': city.growth_progress,
                'Production': sum(city.yield_progress.values()) if city.yield_progress else 0,
                'Efficiency': round(city.get_production_efficiency(), 1),
                'Score': city.get_city_score()
            })
    
    # Sort by city score
    all_cities.sort(key=lambda x: x['Score'], reverse=True)
    
    print(tabulate(all_cities, headers='keys', tablefmt='grid'))
    
    # Summary stats
    print(f"\n📈 CITY SUMMARY")
    print("-"*120)
    
    for player in human_players:
        player_cities = game.get_cities_by_player(player.id)
        if player_cities:
            total_pop = sum(c.citizens for c in player_cities)
            total_production = sum(sum(c.yield_progress.values()) if c.yield_progress else 0 for c in player_cities)
            avg_efficiency = sum(c.get_production_efficiency() for c in player_cities) / len(player_cities)
            largest_city = max(player_cities, key=lambda c: c.citizens)
            
            print(f"{player.name}:")
            print(f"  Total Cities: {len(player_cities)}")
            print(f"  Total Population: {total_pop}")
            print(f"  Total Production: {total_production:.0f}")
            print(f"  Average Efficiency: {avg_efficiency:.1f}")
            print(f"  Largest City: {largest_city.name.replace('CITYNAME_', '')} ({largest_city.citizens} pop)")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python city_analysis.py <save_file>")
        sys.exit(1)
    
    save_file = sys.argv[1]
    if not Path(save_file).exists():
        print(f"File not found: {save_file}")
        sys.exit(1)
    
    try:
        analyze_cities(save_file)
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)