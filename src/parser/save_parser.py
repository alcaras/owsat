"""
Old World Save File Parser
Handles loading and parsing of Old World XML save files
"""

import os
import zipfile
from pathlib import Path
from typing import Dict, Any, Optional, List
from lxml import etree
import logging

logger = logging.getLogger(__name__)


class SaveParser:
    """Main parser for Old World save files"""
    
    def __init__(self, file_path: str):
        """
        Initialize the parser with a save file path
        
        Args:
            file_path: Path to save file (.xml or .zip)
        """
        self.file_path = Path(file_path)
        self.root = None
        self.xml_tree = None
        self._game_metadata = {}
        
    def load(self) -> None:
        """Load the save file, handling both XML and ZIP formats"""
        if not self.file_path.exists():
            raise FileNotFoundError(f"Save file not found: {self.file_path}")
            
        if self.file_path.suffix.lower() == '.zip':
            self._load_from_zip()
        elif self.file_path.suffix.lower() == '.xml':
            self._load_from_xml()
        else:
            raise ValueError(f"Unsupported file format: {self.file_path.suffix}")
            
        # Extract basic metadata after loading
        self._extract_metadata()
        
    def _load_from_zip(self) -> None:
        """Extract and load XML from a zipped save file"""
        with zipfile.ZipFile(self.file_path, 'r') as zf:
            # Find the XML file in the archive
            xml_files = [f for f in zf.namelist() if f.endswith('.xml')]
            if not xml_files:
                raise ValueError(f"No XML file found in {self.file_path}")
            
            # Load the first XML file found
            with zf.open(xml_files[0]) as xml_file:
                self.xml_tree = etree.parse(xml_file)
                self.root = self.xml_tree.getroot()
                
    def _load_from_xml(self) -> None:
        """Load XML directly from file"""
        self.xml_tree = etree.parse(str(self.file_path))
        self.root = self.xml_tree.getroot()
        
    def _extract_metadata(self) -> None:
        """Extract game metadata from root attributes"""
        if self.root is None:
            return
            
        # Extract all root attributes as metadata
        self._game_metadata = dict(self.root.attrib)
        
        # Extract game options
        game_options = self.root.find('.//GameOptions')
        if game_options is not None:
            self._game_metadata['game_options'] = [
                elem.tag for elem in game_options
            ]
            
        # Extract victory conditions
        victory_enabled = self.root.find('.//VictoryEnabled')
        if victory_enabled is not None:
            self._game_metadata['victory_conditions'] = [
                elem.tag for elem in victory_enabled
            ]
            
    @property
    def metadata(self) -> Dict[str, Any]:
        """Get game metadata"""
        return self._game_metadata
        
    @property
    def game_name(self) -> str:
        """Get the game name"""
        return self._game_metadata.get('GameName', 'Unknown')
        
    @property
    def turn(self) -> int:
        """Get the current turn number"""
        turn_elem = self.root.find('.//Turn')
        if turn_elem is not None and turn_elem.text:
            return int(turn_elem.text)
        return 0
        
    @property
    def game_mode(self) -> str:
        """Get the game mode (HOTSEAT, PLAY_BY_CLOUD, etc.)"""
        return self._game_metadata.get('GameMode', 'Unknown')
        
    @property
    def map_size(self) -> str:
        """Get the map size"""
        return self._game_metadata.get('MapSize', 'Unknown')
        
    def get_players(self) -> List[etree.Element]:
        """Get all player elements from the save"""
        return self.root.findall('.//Player')
        
    def get_cities(self) -> List[etree.Element]:
        """Get all city elements from the save"""
        return self.root.findall('.//City')
        
    def get_units(self) -> List[etree.Element]:
        """Get all unit elements from the save"""
        return self.root.findall('.//Unit')
        
    def get_characters(self) -> List[etree.Element]:
        """Get all character elements from the save"""
        return self.root.findall('.//Character')
        
    def get_tiles(self) -> List[etree.Element]:
        """Get all tile elements from the save"""
        return self.root.findall('.//Tile')
        
    def get_element_by_xpath(self, xpath: str) -> Optional[etree.Element]:
        """Get element by XPath expression"""
        result = self.root.xpath(xpath)
        return result[0] if result else None
        
    def get_elements_by_xpath(self, xpath: str) -> List[etree.Element]:
        """Get multiple elements by XPath expression"""
        return self.root.xpath(xpath)
        
    def extract_yields(self, player_elem: etree.Element) -> Dict[str, int]:
        """Extract yield stockpiles from a player element"""
        yields = {}
        stockpile = player_elem.find('.//YieldStockpile')
        if stockpile is not None:
            for yield_elem in stockpile:
                yield_type = yield_elem.tag
                try:
                    yields[yield_type] = int(yield_elem.text)
                except (ValueError, TypeError):
                    yields[yield_type] = 0
        return yields
        
    def extract_player_data(self, player_elem: etree.Element) -> Dict[str, Any]:
        """Extract comprehensive data from a player element"""
        player_data = {
            'id': player_elem.get('ID'),
            'name': player_elem.get('Name', 'Unknown'),
            'nation': player_elem.get('Nation'),
            'dynasty': player_elem.get('Dynasty'),
            'team': player_elem.get('Team'),
        }
        
        # Extract yields
        player_data['yields'] = self.extract_yields(player_elem)
        
        # Extract other important fields
        fields_to_extract = [
            'LastDoTurn', 'Legitimacy', 'TechResearching', 
            'StateReligion', 'SuccessionGender'
        ]
        
        for field in fields_to_extract:
            elem = player_elem.find(f'.//{field}')
            if elem is not None and elem.text:
                player_data[field.lower()] = elem.text
                
        # Extract tech progress
        tech_progress = player_elem.find('.//TechProgress')
        if tech_progress is not None:
            player_data['tech_progress'] = {}
            for tech_elem in tech_progress:
                tech_name = tech_elem.tag
                try:
                    progress = int(tech_elem.text)
                    player_data['tech_progress'][tech_name] = progress
                except (ValueError, TypeError):
                    pass
                    
        return player_data
        
    def extract_city_data(self, city_elem: etree.Element) -> Dict[str, Any]:
        """Extract comprehensive data from a city element"""
        city_data = {
            'id': city_elem.get('ID'),
            'tile_id': city_elem.get('TileID'),
            'player': city_elem.get('Player'),
            'family': city_elem.get('Family'),
            'founded': city_elem.get('Founded'),
        }
        
        # Extract name
        name_elem = city_elem.find('.//NameType')
        if name_elem is not None:
            city_data['name'] = name_elem.text
            
        # Extract important numeric fields
        numeric_fields = [
            'Citizens', 'GrowthCount', 'GovernorID', 'Culture'
        ]
        
        for field in numeric_fields:
            elem = city_elem.find(f'.//{field}')
            if elem is not None and elem.text:
                try:
                    city_data[field.lower()] = int(elem.text)
                except (ValueError, TypeError):
                    city_data[field.lower()] = 0
                    
        # Check if capital
        if city_elem.find('.//Capital') is not None:
            city_data['is_capital'] = True
        else:
            city_data['is_capital'] = False
            
        # Extract yield progress
        yield_progress = city_elem.find('.//YieldProgress')
        if yield_progress is not None:
            city_data['yield_progress'] = {}
            for yield_elem in yield_progress:
                yield_type = yield_elem.tag
                try:
                    city_data['yield_progress'][yield_type] = int(yield_elem.text)
                except (ValueError, TypeError):
                    city_data['yield_progress'][yield_type] = 0
                    
        return city_data
        
    def extract_unit_data(self, unit_elem: etree.Element) -> Dict[str, Any]:
        """Extract comprehensive data from a unit element"""
        unit_data = {
            'id': unit_elem.get('ID'),
            'type': unit_elem.get('Type'),
            'player': unit_elem.get('Player'),
            'tribe': unit_elem.get('Tribe'),
        }
        
        # Extract tile position
        tile_elem = unit_elem.find('.//Tile')
        if tile_elem is not None and tile_elem.text:
            unit_data['tile_id'] = tile_elem.text
            
        # Extract other fields
        fields = [
            'CreateTurn', 'TurnsSinceLastMove', 'Facing', 
            'Gender', 'OriginalPlayer', 'Level', 'XP'
        ]
        
        for field in fields:
            elem = unit_elem.find(f'.//{field}')
            if elem is not None and elem.text:
                unit_data[field.lower()] = elem.text
                
        return unit_data
        
    def get_summary(self) -> Dict[str, Any]:
        """Get a summary of the save file contents"""
        if self.root is None:
            self.load()
            
        summary = {
            'metadata': self.metadata,
            'turn': self.turn,
            'game_mode': self.game_mode,
            'map_size': self.map_size,
            'num_players': len(self.get_players()),
            'num_cities': len(self.get_cities()),
            'num_units': len(self.get_units()),
            'num_characters': len(self.get_characters()),
            'num_tiles': len(self.get_tiles()),
        }
        
        return summary