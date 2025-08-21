"""
Old World unit strength database
Based on game balance and unit types
"""

# Base combat strength for Old World units
UNIT_STRENGTHS = {
    # Early Military Units
    'UNIT_WARRIOR': 12,
    'UNIT_SLINGER': 8, 
    'UNIT_MILITIA': 10,
    'UNIT_ARCHER': 10,
    'UNIT_SKIRMISHER_1': 6,
    'UNIT_SKIRMISHER_2': 8,
    'UNIT_JAVELINEER_1': 8,
    'UNIT_JAVELINEER_2': 10,
    'UNIT_CLUBTHROWER_1': 10,
    'UNIT_CLUBTHROWER_2': 12,
    'UNIT_MARAUDER_1': 14,
    'UNIT_MARAUDER_2': 16,
    'UNIT_GAESATA_1': 12,
    'UNIT_WARLORD_1': 18,
    'UNIT_AXEMAN': 14,
    
    # Advanced Military Units
    'UNIT_SPEARMAN': 14,
    'UNIT_SWORDSMAN': 16,
    'UNIT_HORSEMAN': 18,
    'UNIT_CHARIOT': 16,
    'UNIT_PHALANX': 20,
    'UNIT_LEGION': 22,
    'UNIT_CAVALRY': 24,
    
    # Siege Units
    'UNIT_ONAGER': 6,  # Low combat strength but siege capability
    'UNIT_CATAPULT': 8,
    'UNIT_BALLISTA': 10,
    'UNIT_SIEGE_TOWER': 4,
    'UNIT_BATTERING_RAM': 6,
    
    # Special Units
    'UNIT_AFRICAN_ELEPHANT': 20,
    'UNIT_WAR_ELEPHANT': 22,
    'UNIT_AMAZON': 14,
    'UNIT_BERSERKER': 16,
    'UNIT_CHAMPION': 18,
    
    # Naval Units
    'UNIT_BIREME': 14,
    'UNIT_TRIREME': 18,
    'UNIT_GALLEY': 12,
    'UNIT_SHIP': 10,
    
    # Civilian Units (no combat strength)
    'UNIT_WORKER': 0,
    'UNIT_SETTLER': 0,
    'UNIT_SCOUT': 2,  # Very weak combat
    'UNIT_BUILDER': 0,
}

def get_unit_strength(unit_type: str) -> int:
    """Get base combat strength for a unit type"""
    if not unit_type:
        return 0
    
    # Remove UNIT_ prefix if present
    clean_type = unit_type.replace('UNIT_', '')
    
    # Try exact match first
    if unit_type in UNIT_STRENGTHS:
        return UNIT_STRENGTHS[unit_type]
    
    # Try without UNIT_ prefix
    if clean_type in UNIT_STRENGTHS:
        return UNIT_STRENGTHS[clean_type]
    
    # Default estimates based on unit name patterns
    if any(word in unit_type.upper() for word in ['WARRIOR', 'SPEAR', 'SWORD']):
        return 14
    elif any(word in unit_type.upper() for word in ['ARCHER', 'SLINGER', 'JAVELIN']):
        return 10
    elif any(word in unit_type.upper() for word in ['CAVALRY', 'HORSE']):
        return 20
    elif any(word in unit_type.upper() for word in ['SIEGE', 'CATAPULT', 'ONAGER']):
        return 6
    elif any(word in unit_type.upper() for word in ['ELEPHANT']):
        return 20
    elif any(word in unit_type.upper() for word in ['WORKER', 'SETTLER', 'BUILDER']):
        return 0
    else:
        # Unknown military unit, estimate medium strength
        return 12

def get_all_unit_types():
    """Get all known unit types"""
    return list(UNIT_STRENGTHS.keys())