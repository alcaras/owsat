#!/usr/bin/env python3
"""
Parse Old World XML files to extract bonus card data and generate JavaScript mappings.
Based on owtt's parser logic.
"""

import xml.etree.ElementTree as ET
from pathlib import Path
import json

class BonusDataParser:
    def __init__(self):
        self.bonus_values = {}
        
    def load_bonus_values(self, file_path):
        """Load bonus values from Bonuses.xml"""
        if not file_path.exists():
            print(f"Warning: {file_path} not found")
            return
            
        tree = ET.parse(file_path)
        root = tree.getroot()
        
        # Create lookup for bonus values
        for bonus in root.findall(".//Entry"):
            bonus_type = bonus.find("zType")
            if bonus_type is None or not bonus_type.text:
                continue
                
            bonus_id = bonus_type.text
            bonus_data = {"yields": {}, "other": {}}
            
            # Extract values from aiGlobalYields
            global_yields = bonus.find("aiGlobalYields")
            if global_yields is not None:
                for yield_entry in global_yields.findall("Entry"):
                    yield_type = yield_entry.find("zType")
                    yield_value = yield_entry.find("iValue")
                    if yield_type is not None and yield_value is not None:
                        yield_name = yield_type.text.replace("YIELD_", "").lower()
                        bonus_data["yields"][yield_name] = int(yield_value.text)
            
            self.bonus_values[bonus_id] = bonus_data
    
    def get_bonus_value(self, tech_id, yield_type):
        """Get bonus value for a specific tech and yield type"""
        bonus_key = f"BONUS_{tech_id}"
        if bonus_key in self.bonus_values:
            return self.bonus_values[bonus_key]["yields"].get(yield_type.lower(), 0)
        return 0
    
    def generate_bonus_mappings(self):
        """Generate bonus card mappings with exact values like owtt"""
        mappings = {}
        
        # Define the bonus techs we care about
        bonus_techs = [
            'TECH_HUSBANDRY_BONUS_FOOD',
            'TECH_STONECUTTING_BONUS_STONE', 
            'TECH_ADMINISTRATION_BONUS_WORKER',
            'TECH_ARISTOCRACY_BONUS_BORDERS',
            'TECH_PHALANX_BONUS_ORDERS',
            'TECH_STEEL_BONUS_TRAINING',
            'TECH_SOVEREIGNTY_BONUS_CIVICS',
            'TECH_COINAGE_BONUS_MONEY',
            'TECH_FORESTRY_BONUS_SCIENTIST',
            'TECH_NAVIGATION_BONUS_BIREME',
            'TECH_SPOKED_WHEEL_BONUS_CHARIOT',
            'TECH_DRAMA_BONUS_SETTLER',
            'TECH_HITTITE_CHARIOT_1_BONUS',
            'TECH_HITTITE_CHARIOT_2_BONUS',
            'TECH_LIGHT_CHARIOT_BONUS',
            'TECH_AFRICAN_ELEPHANT_BONUS',
            'TECH_TURRETED_ELEPHANT_BONUS',
            'TECH_MOUNTED_LANCER_BONUS',
            'TECH_HOPLITE_BONUS',
            'TECH_PHALANGITE_BONUS',
            'TECH_HASTATUS_BONUS',
            'TECH_LEGIONARY_BONUS',
            'TECH_MEDJAY_ARCHER_BONUS',
            'TECH_BEJA_ARCHER_BONUS'
        ]
        
        for tech_id in bonus_techs:
            tech_id_upper = tech_id.upper()
            
            # Determine bonus description using owtt logic
            if "STONE" in tech_id_upper and "STONECUTTING" in tech_id_upper:
                stone_value = self.get_bonus_value(tech_id, "stone")
                mappings[tech_id] = f"Stone Boost (+{stone_value} Stone)" if stone_value > 0 else "Stone Boost (+200 Stone)"
            elif "WORKER" in tech_id_upper:
                mappings[tech_id] = "Free Worker (+1 Worker)"
            elif "FOOD" in tech_id_upper:
                food_value = self.get_bonus_value(tech_id, "food")
                mappings[tech_id] = f"Food Boost (+{food_value} Food)" if food_value > 0 else "Food Boost (+200 Food)"
            elif "SETTLER" in tech_id_upper:
                mappings[tech_id] = "Free Settler (+1 Settler)"
            elif "BORDERS" in tech_id_upper:
                mappings[tech_id] = "Border Boost (Border Growth)"
            elif "ORDERS" in tech_id_upper:
                orders_value = self.get_bonus_value(tech_id, "orders")
                mappings[tech_id] = f"Orders Boost (+{orders_value} Orders)" if orders_value > 0 else "Orders Boost (+20 Orders)"
            elif "MONEY" in tech_id_upper:
                money_value = self.get_bonus_value(tech_id, "money")
                mappings[tech_id] = f"Money Boost (+{money_value} Money)" if money_value > 0 else "Money Boost (+4000 Money)"
            elif "SCIENTIST" in tech_id_upper:
                mappings[tech_id] = "Free Scientist (Free Scientist)"
            elif "CIVICS" in tech_id_upper:
                civics_value = self.get_bonus_value(tech_id, "civics")
                mappings[tech_id] = f"Civics Boost (+{civics_value} Civics)" if civics_value > 0 else "Civics Boost (+800 Civics)"
            elif "TRAINING" in tech_id_upper:
                training_value = self.get_bonus_value(tech_id, "training")
                mappings[tech_id] = f"Training Boost (+{training_value} Training)" if training_value > 0 else "Training Boost (+800 Training)"
            elif "BIREME" in tech_id_upper:
                mappings[tech_id] = "Free Bireme (+1 Bireme)"
            elif "CHARIOT" in tech_id_upper and "HITTITE" in tech_id_upper:
                mappings[tech_id] = "Free Hittite Chariot (+1 Hittite Chariot)"
            elif "CHARIOT" in tech_id_upper and "LIGHT" in tech_id_upper:
                mappings[tech_id] = "Free Light Chariot (+1 Light Chariot)"
            elif "CHARIOT" in tech_id_upper:
                mappings[tech_id] = "Free Chariot (+1 Chariot)"
            elif "ELEPHANT" in tech_id_upper and "AFRICAN" in tech_id_upper:
                mappings[tech_id] = "Free African Elephant (+1 African Elephant)"
            elif "ELEPHANT" in tech_id_upper and "TURRETED" in tech_id_upper:
                mappings[tech_id] = "Free Turreted Elephant (+2 Turreted Elephant)"
            elif "LANCER" in tech_id_upper:
                mappings[tech_id] = "Free Mounted Lancer (+2 Mounted Lancer)"
            elif "HOPLITE" in tech_id_upper:
                mappings[tech_id] = "Free Hoplite (+1 Hoplite)"
            elif "PHALANGITE" in tech_id_upper:
                mappings[tech_id] = "Free Phalangite (+1 Phalangite)"
            elif "HASTATUS" in tech_id_upper:
                mappings[tech_id] = "Free Hastatus (+1 Hastatus)"
            elif "LEGIONARY" in tech_id_upper:
                mappings[tech_id] = "Free Legionary (+2 Legionary)"
            elif "MEDJAY" in tech_id_upper:
                mappings[tech_id] = "Free Medjay (+1 Medjay)"
            elif "BEJA" in tech_id_upper:
                mappings[tech_id] = "Free Beja Archer (+2 Beja Archer)"
        
        return mappings
    
    def generate_javascript_file(self, output_path):
        """Generate JavaScript file with bonus mappings"""
        mappings = self.generate_bonus_mappings()
        
        js_content = """// Auto-generated bonus card mappings from Old World XML files
// Based on owtt parser logic

const BONUS_CARD_NAMES = {
"""
        
        for tech_id, name in sorted(mappings.items()):
            js_content += f"    '{tech_id}': '{name}',\n"
        
        js_content += """};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BONUS_CARD_NAMES;
}
"""
        
        with open(output_path, 'w') as f:
            f.write(js_content)
        
        print(f"Generated {output_path} with {len(mappings)} bonus card mappings")

def main():
    parser = BonusDataParser()
    
    # Look for XML files in common locations
    xml_paths = [
        Path("XML/Infos/Bonuses.xml"),
        Path("../owtt/XML/Infos/Bonuses.xml"),
        Path("/Users/dominik/Library/CloudStorage/Dropbox/cc/owtt/XML/Infos/Bonuses.xml")
    ]
    
    bonus_xml = None
    for path in xml_paths:
        if path.exists():
            bonus_xml = path
            break
    
    if bonus_xml:
        print(f"Loading bonus data from {bonus_xml}")
        parser.load_bonus_values(bonus_xml)
    else:
        print("Warning: No Bonuses.xml found, using default values")
    
    # Generate JavaScript file
    output_path = Path("js/bonusCardData.js")
    parser.generate_javascript_file(output_path)

if __name__ == "__main__":
    main()