#!/usr/bin/env python3
"""
Extract unit data from Old World XML files
"""

import xml.etree.ElementTree as ET
from pathlib import Path

def extract_unit_data():
    """Extract unit strength and other stats from game XML"""
    
    unit_file = Path("XML/Infos/unit.xml")
    if not unit_file.exists():
        print(f"Unit file not found: {unit_file}")
        return
    
    tree = ET.parse(unit_file)
    root = tree.getroot()
    
    units = {}
    
    for entry in root.findall('Entry'):
        unit_type_elem = entry.find('zType')
        if unit_type_elem is None or not unit_type_elem.text:
            continue
            
        unit_type = unit_type_elem.text
        
        # Extract key stats
        unit_data = {'type': unit_type}
        
        # Strength
        strength_elem = entry.find('iStrength')
        if strength_elem is not None and strength_elem.text:
            unit_data['strength'] = int(strength_elem.text)
        
        # HP
        hp_elem = entry.find('iHPMax')
        if hp_elem is not None and hp_elem.text:
            unit_data['hp'] = int(hp_elem.text)
            
        # Movement
        move_elem = entry.find('iMovement')
        if move_elem is not None and move_elem.text:
            unit_data['movement'] = int(move_elem.text)
            
        # Production cost
        prod_elem = entry.find('iProduction')
        if prod_elem is not None and prod_elem.text:
            unit_data['production'] = int(prod_elem.text)
            
        # Check if it's melee
        melee_elem = entry.find('bMelee')
        unit_data['melee'] = melee_elem is not None and melee_elem.text == '1'
        
        # Check if it's ranged
        range_min_elem = entry.find('iRangeMin')
        range_max_elem = entry.find('iRangeMax')
        unit_data['ranged'] = (range_min_elem is not None and range_min_elem.text and 
                              range_max_elem is not None and range_max_elem.text)
        
        units[unit_type] = unit_data
    
    return units

def print_unit_data():
    """Print unit data in a readable format"""
    units = extract_unit_data()
    
    print("OLD WORLD UNIT DATA")
    print("="*80)
    
    # Filter units that appear in our save files
    save_units = [
        'UNIT_WARRIOR', 'UNIT_SLINGER', 'UNIT_MILITIA', 'UNIT_ONAGER', 
        'UNIT_JAVELINEER_1', 'UNIT_JAVELINEER_2', 'UNIT_CLUBTHROWER_1', 
        'UNIT_CLUBTHROWER_2', 'UNIT_AXEMAN', 'UNIT_AFRICAN_ELEPHANT',
        'UNIT_MARAUDER_1', 'UNIT_MARAUDER_2', 'UNIT_SKIRMISHER_1', 
        'UNIT_SKIRMISHER_2', 'UNIT_GAESATA_1', 'UNIT_WARLORD_1',
        'UNIT_WORKER', 'UNIT_SETTLER', 'UNIT_SCOUT'
    ]
    
    print(f"{'Unit Type':<25} {'Strength':<8} {'HP':<4} {'Move':<4} {'Cost':<4} {'Type':<10}")
    print("-"*80)
    
    for unit_type in save_units:
        if unit_type in units:
            unit = units[unit_type]
            strength = unit.get('strength', 0)
            hp = unit.get('hp', 0)
            movement = unit.get('movement', 0)
            cost = unit.get('production', 0)
            
            unit_class = "Civilian"
            if strength > 0:
                if unit.get('ranged'):
                    unit_class = "Ranged"
                elif unit.get('melee'):
                    unit_class = "Melee"
                else:
                    unit_class = "Military"
            
            print(f"{unit_type:<25} {strength:<8} {hp:<4} {movement:<4} {cost:<4} {unit_class:<10}")
        else:
            print(f"{unit_type:<25} {'NOT FOUND'}")
    
    # Show all military units with strength > 0
    print(f"\nALL MILITARY UNITS:")
    print("-"*80)
    
    military_units = {k: v for k, v in units.items() if v.get('strength', 0) > 0}
    for unit_type, data in sorted(military_units.items(), key=lambda x: x[1].get('strength', 0)):
        strength = data.get('strength', 0)
        hp = data.get('hp', 0)
        cost = data.get('production', 0)
        print(f"{unit_type:<30} Str:{strength:<3} HP:{hp:<3} Cost:{cost}")

if __name__ == "__main__":
    print_unit_data()