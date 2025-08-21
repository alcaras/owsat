"""
Game model for Old World save data
"""

from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional
from datetime import datetime


@dataclass
class Game:
    """Represents the overall game state and metadata"""
    
    # Basic metadata
    game_id: str
    game_name: str
    save_date: str
    version: str
    
    # Game settings
    game_mode: str  # HOTSEAT, PLAY_BY_CLOUD, etc.
    turn_style: str
    turn_timer: str
    
    # Map configuration
    map_class: str
    map_size: str
    map_width: int
    map_aspect_ratio: str
    min_latitude: int
    max_latitude: int
    
    # Difficulty and balance
    opponent_level: str
    tribe_level: str
    development: str
    advantage: str
    mortality: str
    
    # Game state
    current_turn: int
    turn_scale: str
    team_turn: int = 0
    player_turn: int = 0
    
    # Victory conditions
    victory_conditions: List[str] = field(default_factory=list)
    victory_point_modifier: Optional[str] = None
    
    # Game options
    game_options: List[str] = field(default_factory=list)
    
    # DLC content
    dlc_enabled: List[str] = field(default_factory=list)
    
    # Players data (will be populated with Player objects)
    players: List[Any] = field(default_factory=list)
    
    # Cities data (will be populated with City objects)
    cities: List[Any] = field(default_factory=list)
    
    # Units data (will be populated with Unit objects) 
    units: List[Any] = field(default_factory=list)
    
    # Raw metadata dict for additional fields
    metadata: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def from_parser_data(cls, parser_data: Dict[str, Any]) -> 'Game':
        """Create a Game instance from parser metadata"""
        metadata = parser_data.get('metadata', {})
        
        return cls(
            game_id=metadata.get('GameId', ''),
            game_name=metadata.get('GameName', 'Unknown'),
            save_date=metadata.get('SaveDate', ''),
            version=metadata.get('Version', ''),
            game_mode=metadata.get('GameMode', 'Unknown'),
            turn_style=metadata.get('TurnStyle', ''),
            turn_timer=metadata.get('TurnTimer', ''),
            map_class=metadata.get('MapClass', ''),
            map_size=metadata.get('MapSize', ''),
            map_width=int(metadata.get('MapWidth', 0)),
            map_aspect_ratio=metadata.get('MapAspectRatio', ''),
            min_latitude=int(metadata.get('MinLatitude', 0)),
            max_latitude=int(metadata.get('MaxLatitude', 0)),
            opponent_level=metadata.get('OpponentLevel', ''),
            tribe_level=metadata.get('TribeLevel', ''),
            development=metadata.get('Development', ''),
            advantage=metadata.get('Advantage', ''),
            mortality=metadata.get('Mortality', ''),
            current_turn=parser_data.get('turn', 0),
            turn_scale=metadata.get('TurnScale', ''),
            victory_point_modifier=metadata.get('VictoryPointModifier'),
            victory_conditions=metadata.get('victory_conditions', []),
            game_options=metadata.get('game_options', []),
            metadata=metadata
        )
    
    @property
    def is_multiplayer(self) -> bool:
        """Check if this is a multiplayer game"""
        return self.game_mode in ['PLAY_BY_CLOUD', 'NETWORK', 'MULTIPLAYER']
    
    @property
    def is_singleplayer(self) -> bool:
        """Check if this is a single player game"""
        return self.game_mode in ['HOTSEAT', 'SINGLEPLAYER', 'SOLO']
    
    @property
    def year(self) -> int:
        """Calculate the game year based on turn and turn scale"""
        if self.turn_scale == 'TURNSCALE_YEAR':
            return self.current_turn
        elif self.turn_scale == 'TURNSCALE_SEASON':
            return self.current_turn // 4
        else:
            return self.current_turn
    
    @property
    def human_players(self) -> List[Any]:
        """Get list of human players"""
        return [p for p in self.players if p.is_human]
    
    @property
    def ai_players(self) -> List[Any]:
        """Get list of AI players"""
        return [p for p in self.players if not p.is_human]
    
    def get_player_by_id(self, player_id: str) -> Optional[Any]:
        """Get a player by their ID"""
        for player in self.players:
            if player.id == player_id:
                return player
        return None
    
    def get_cities_by_player(self, player_id: str) -> List[Any]:
        """Get all cities belonging to a specific player"""
        return [c for c in self.cities if c.player_id == player_id]
    
    def get_units_by_player(self, player_id: str) -> List[Any]:
        """Get all units belonging to a specific player"""
        return [u for u in self.units if u.player_id == player_id]
    
    def get_summary_stats(self) -> Dict[str, Any]:
        """Get summary statistics about the game"""
        return {
            'turn': self.current_turn,
            'year': self.year,
            'num_players': len(self.players),
            'num_human_players': len(self.human_players),
            'num_ai_players': len(self.ai_players),
            'num_cities': len(self.cities),
            'num_units': len(self.units),
            'map_size': self.map_size,
            'game_mode': self.game_mode,
            'is_multiplayer': self.is_multiplayer
        }
    
    def __str__(self) -> str:
        return f"Game({self.game_name}, Turn {self.current_turn}, {len(self.players)} players)"