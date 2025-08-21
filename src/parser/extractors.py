"""
Data extractors for Old World save files
Extract and transform XML data into model objects
"""

from typing import List, Dict, Any, Optional
from lxml import etree
import logging

from ..models import Game, Player, City, Unit, Character
from .save_parser import SaveParser

logger = logging.getLogger(__name__)


class GameExtractor:
    """Extract complete game data from save file"""
    
    def __init__(self, save_path: str):
        """
        Initialize extractor with save file path
        
        Args:
            save_path: Path to save file
        """
        self.parser = SaveParser(save_path)
        self.game = None
        
    def extract(self) -> Game:
        """Extract all game data and return Game object"""
        # Load the save file
        self.parser.load()
        
        # Create base game object from metadata
        summary = self.parser.get_summary()
        self.game = Game.from_parser_data(summary)
        
        # Extract all entities
        self._extract_players()
        self._extract_cities()
        self._extract_units()
        self._extract_characters()
        
        # Link entities together
        self._link_entities()
        
        return self.game
        
    def _extract_players(self) -> None:
        """Extract all players from save"""
        player_elements = self.parser.get_players()
        
        # Get list of human players
        humans_elem = self.parser.root.find('.//Humans')
        human_player_ids = []
        if humans_elem is not None:
            for player_human in humans_elem.findall('.//PlayerHuman'):
                if player_human.text:
                    human_player_ids.append(player_human.text)
        
        for elem in player_elements:
            player_data = self.parser.extract_player_data(elem)
            is_human = player_data.get('id') in human_player_ids
            player = Player.from_parser_data(player_data, is_human=is_human)
            
            # Count cities and units for this player
            player.num_cities = len([c for c in self.parser.get_cities() 
                                    if c.get('Player') == player.id])
            player.num_units = len([u for u in self.parser.get_units() 
                                  if u.get('Player') == player.id])
            
            self.game.players.append(player)
            
    def _extract_cities(self) -> None:
        """Extract all cities from save"""
        city_elements = self.parser.get_cities()
        
        for elem in city_elements:
            city_data = self.parser.extract_city_data(elem)
            city = City.from_parser_data(city_data)
            self.game.cities.append(city)
            
    def _extract_units(self) -> None:
        """Extract all units from save"""
        unit_elements = self.parser.get_units()
        
        for elem in unit_elements:
            unit_data = self.parser.extract_unit_data(elem)
            unit = Unit.from_parser_data(unit_data)
            
            # Extract additional unit data
            self._extract_unit_details(elem, unit)
            
            self.game.units.append(unit)
            
    def _extract_unit_details(self, elem: etree.Element, unit: Unit) -> None:
        """Extract additional unit details from element"""
        # Extract HP if available
        hp_elem = elem.find('.//HP')
        if hp_elem is not None and hp_elem.text:
            try:
                unit.hp = int(hp_elem.text)
            except ValueError:
                pass
                
        # Extract promotions
        promotions_elem = elem.find('.//Promotions')
        if promotions_elem is not None:
            unit.promotions = [p.tag for p in promotions_elem]
            
        # Extract unit traits
        traits_elem = elem.find('.//UnitTraits')
        if traits_elem is not None:
            unit.traits = [t.tag for t in traits_elem]
            
    def _extract_characters(self) -> None:
        """Extract all characters from save"""
        character_elements = self.parser.get_characters()
        
        characters = []
        for elem in character_elements:
            char_data = self._extract_character_data(elem)
            character = Character.from_parser_data(char_data)
            characters.append(character)
            
        # Store characters in game object (extend the Game model if needed)
        if not hasattr(self.game, 'characters'):
            self.game.characters = characters
            
    def _extract_character_data(self, elem: etree.Element) -> Dict[str, Any]:
        """Extract character data from element"""
        char_data = {
            'ID': elem.get('ID'),
            'BirthTurn': elem.get('BirthTurn'),
            'Player': elem.get('Player'),
            'Gender': elem.get('Gender'),
        }
        
        # Extract simple text fields
        text_fields = ['FirstName', 'NicknameType', 'Portrait', 'Level', 
                      'Tribe', 'Family', 'Job', 'DeathTurn']
        for field in text_fields:
            field_elem = elem.find(f'.//{field}')
            if field_elem is not None and field_elem.text:
                char_data[field] = field_elem.text
                
        # Extract ratings
        ratings = {}
        rating_elem = elem.find('.//Rating')
        if rating_elem is not None:
            for stat in rating_elem:
                try:
                    ratings[stat.tag] = int(stat.text)
                except (ValueError, TypeError):
                    ratings[stat.tag] = 0
        char_data['Rating'] = ratings
        
        # Extract traits
        traits = {}
        traits_elem = elem.find('.//TraitTurn')
        if traits_elem is not None:
            for trait in traits_elem:
                try:
                    traits[trait.tag] = int(trait.text)
                except (ValueError, TypeError):
                    traits[trait.tag] = 0
        char_data['TraitTurn'] = traits
        
        return char_data
        
    def _link_entities(self) -> None:
        """Link entities together (e.g., capital cities to players)"""
        # Link capital cities to players
        for player in self.game.players:
            for city in self.game.cities:
                if city.is_capital and city.player_id == player.id:
                    player.capital_city_id = city.id
                    break
                    
        # Link governors to cities if we have character data
        if hasattr(self.game, 'characters'):
            for city in self.game.cities:
                if city.governor_id:
                    for char in self.game.characters:
                        if char.id == city.governor_id:
                            char.city_id = city.id
                            break


class PlayerExtractor:
    """Extract player-specific data"""
    
    @staticmethod
    def extract_player_comparison(game: Game) -> Dict[str, Any]:
        """Extract data for player comparison"""
        comparison = {
            'players': [],
            'turn': game.current_turn,
            'game_mode': game.game_mode
        }
        
        for player in game.players:
            player_data = {
                'name': player.name,
                'nation': player.nation,
                'is_human': player.is_human,
                'cities': player.num_cities,
                'units': player.num_units,
                'resources': player.get_resource_summary(),
                'power_score': player.get_power_score(),
                'tech_researching': player.tech_researching,
                'legitimacy': player.legitimacy
            }
            comparison['players'].append(player_data)
            
        # Sort by power score
        comparison['players'].sort(key=lambda x: x['power_score'], reverse=True)
        
        return comparison


class CityExtractor:
    """Extract city-specific data"""
    
    @staticmethod
    def extract_city_rankings(game: Game) -> List[Dict[str, Any]]:
        """Extract and rank all cities"""
        rankings = []
        
        for city in game.cities:
            city_rank = city.get_summary()
            
            # Add player name
            player = game.get_player_by_id(city.player_id)
            city_rank['player'] = player.name if player else 'Unknown'
            
            rankings.append(city_rank)
            
        # Sort by city score
        rankings.sort(key=lambda x: x['city_score'], reverse=True)
        
        # Add rank numbers
        for i, city_rank in enumerate(rankings, 1):
            city_rank['rank'] = i
            
        return rankings


class MilitaryExtractor:
    """Extract military-specific data"""
    
    @staticmethod
    def extract_military_summary(game: Game) -> Dict[str, Any]:
        """Extract military summary for all players"""
        summary = {'players': {}}
        
        for player in game.players:
            player_units = game.get_units_by_player(player.id)
            
            military_data = {
                'total_units': len(player_units),
                'military_units': 0,
                'workers': 0,
                'settlers': 0,
                'scouts': 0,
                'naval': 0,
                'damaged_units': 0,
                'veteran_units': 0,
                'total_strength': 0,
                'unit_breakdown': {}
            }
            
            for unit in player_units:
                if unit.is_military:
                    military_data['military_units'] += 1
                    military_data['total_strength'] += unit.get_combat_effectiveness()
                elif unit.is_worker:
                    military_data['workers'] += 1
                elif unit.is_settler:
                    military_data['settlers'] += 1
                elif unit.is_scout:
                    military_data['scouts'] += 1
                    
                if unit.is_naval:
                    military_data['naval'] += 1
                    
                if unit.is_damaged:
                    military_data['damaged_units'] += 1
                    
                if unit.is_veteran:
                    military_data['veteran_units'] += 1
                    
                # Track unit types
                unit_type = unit.unit_type
                if unit_type not in military_data['unit_breakdown']:
                    military_data['unit_breakdown'][unit_type] = 0
                military_data['unit_breakdown'][unit_type] += 1
                
            summary['players'][player.name] = military_data
            
        return summary