"""
Real Old World unit strength database extracted from game XML files
"""

# Actual unit strengths from XML/Infos/unit.xml
REAL_UNIT_STRENGTHS = {
    # Civilian Units (strength but not really military)
    'UNIT_WORKER': 30,
    'UNIT_SETTLER': 30,
    'UNIT_SCOUT': 30,
    'UNIT_CARAVAN': 30,
    
    # Religious Units
    'UNIT_ZOROASTRIANISM_DISCIPLE': 30,
    'UNIT_JUDAISM_DISCIPLE': 30,
    'UNIT_CHRISTIANITY_DISCIPLE': 30,
    'UNIT_MANICHAEISM_DISCIPLE': 30,
    
    # Early Military (Str 30-40)
    'UNIT_MILITIA': 30,
    'UNIT_MARAUDER_1': 30,
    'UNIT_SKIRMISHER_1': 30,
    'UNIT_NOMAD_MARAUDER_1': 30,
    'UNIT_NOMAD_SKIRMISHER_1': 30,
    
    'UNIT_WARRIOR': 40,
    'UNIT_SLINGER': 40,
    'UNIT_MARAUDER_2': 40,
    'UNIT_SKIRMISHER_2': 40,
    'UNIT_NOMAD_MARAUDER_2': 40,
    'UNIT_NOMAD_SKIRMISHER_2': 40,
    
    # Mid Military (Str 50)
    'UNIT_CONSCRIPT': 50,
    'UNIT_AXEMAN': 50,
    'UNIT_SPEARMAN': 50,
    'UNIT_ARCHER': 50,
    'UNIT_CHARIOT': 50,
    'UNIT_CAMEL_ARCHER': 50,
    'UNIT_WARLORD_1': 50,
    'UNIT_JAVELINEER_1': 50,
    'UNIT_NOMAD_WARLORD_1': 50,
    'UNIT_GAESATA_1': 50,
    'UNIT_HUSCARL_1': 50,
    'UNIT_CLUBTHROWER_1': 50,
    'UNIT_PELTAST_1': 50,
    'UNIT_AMAZON_CAVALRY_1': 50,
    'UNIT_LIBYAN_CAVALRY_1': 50,
    
    # Advanced Military (Str 60)
    'UNIT_MACEMAN': 60,
    'UNIT_HORSEMAN': 60,
    'UNIT_HORSE_ARCHER': 60,
    'UNIT_WAR_ELEPHANT': 60,
    'UNIT_BALLISTA': 60,
    'UNIT_ONAGER': 60,
    'UNIT_BIREME': 60,
    'UNIT_BATTERING_RAM': 60,
    'UNIT_AKKADIAN_ARCHER': 60,
    'UNIT_AFRICAN_ELEPHANT': 60,
    'UNIT_LIGHT_CHARIOT': 60,
    'UNIT_HOPLITE': 60,
    'UNIT_PALTON_CAVALRY': 60,
    'UNIT_HASTATUS': 60,
    'UNIT_WARLORD_2': 60,
    'UNIT_JAVELINEER_2': 60,
    'UNIT_NOMAD_WARLORD_2': 60,
    'UNIT_GAESATA_2': 60,
    'UNIT_HUSCARL_2': 60,
    'UNIT_CLUBTHROWER_2': 60,
    'UNIT_PELTAST_2': 60,
    'UNIT_AMAZON_CAVALRY_2': 60,
    'UNIT_LIBYAN_CAVALRY_2': 60,
    'UNIT_HITTITE_CHARIOT_1': 60,
    'UNIT_MEDJAY_ARCHER': 60,
    'UNIT_DMT_WARRIOR': 60,
    
    # Elite Military (Str 80)
    'UNIT_SWORDSMAN': 80,
    'UNIT_PIKEMAN': 80,
    'UNIT_LONGBOWMAN': 80,
    'UNIT_CROSSBOWMAN': 80,
    'UNIT_MANGONEL': 80,
    'UNIT_TRIREME': 80,
    'UNIT_SIEGE_TOWER': 80,
    'UNIT_CIMMERIAN_ARCHER': 80,
    'UNIT_TURRETED_ELEPHANT': 80,
    'UNIT_MOUNTED_LANCER': 80,
    'UNIT_PHALANGITE': 80,
    'UNIT_CATAPHRACT_ARCHER': 80,
    'UNIT_LEGIONARY': 80,
    'UNIT_HITTITE_CHARIOT_2': 80,
    'UNIT_BEJA_ARCHER': 80,
    'UNIT_SHOTELAI': 80,
    
    # Legendary Military (Str 100)
    'UNIT_CATAPHRACT': 100,
    'UNIT_POLYBOLOS': 100,
    'UNIT_DROMON': 100,
}

def get_real_unit_strength(unit_type: str) -> int:
    """Get real combat strength for a unit type from game data"""
    if not unit_type:
        return 0
    
    return REAL_UNIT_STRENGTHS.get(unit_type, 0)

def is_civilian_unit(unit_type: str) -> bool:
    """Check if unit is civilian (worker, settler, scout, etc.)"""
    civilian_types = {
        'UNIT_WORKER', 'UNIT_SETTLER', 'UNIT_SCOUT', 'UNIT_CARAVAN',
        'UNIT_ZOROASTRIANISM_DISCIPLE', 'UNIT_JUDAISM_DISCIPLE', 
        'UNIT_CHRISTIANITY_DISCIPLE', 'UNIT_MANICHAEISM_DISCIPLE'
    }
    return unit_type in civilian_types

def get_unit_tier(unit_type: str) -> str:
    """Get unit tier based on strength"""
    strength = get_real_unit_strength(unit_type)
    
    if is_civilian_unit(unit_type):
        return "Civilian"
    elif strength == 0:
        return "Unknown"
    elif strength <= 30:
        return "Militia"
    elif strength <= 40:
        return "Early"
    elif strength <= 50:
        return "Regular"
    elif strength <= 60:
        return "Advanced"
    elif strength <= 80:
        return "Elite"
    else:
        return "Legendary"