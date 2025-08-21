"""
Unit model for Old World save data
"""

from dataclasses import dataclass, field
from typing import Dict, Optional, Any, List


@dataclass
class Unit:
    """Represents a unit in the game"""
    
    # Basic info
    id: str
    unit_type: str
    player_id: str
    
    # Position and movement
    tile_id: Optional[str] = None
    facing: Optional[str] = None
    turns_since_move: int = 0
    
    # Unit properties
    tribe: Optional[str] = None
    family: Optional[str] = None
    gender: Optional[str] = None
    
    # Creation and experience
    create_turn: int = 0
    level: int = 1
    xp: int = 0
    
    # Combat stats
    hp: int = 100
    max_hp: int = 100
    strength: int = 0
    
    # Promotions and traits
    promotions: List[str] = field(default_factory=list)
    traits: List[str] = field(default_factory=list)
    
    # Original owner (for captured units)
    original_player: Optional[str] = None
    
    # Raw data for additional fields
    raw_data: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def from_parser_data(cls, parser_data: Dict[str, Any]) -> 'Unit':
        """Create a Unit instance from parser data"""
        return cls(
            id=parser_data.get('id', ''),
            unit_type=parser_data.get('type', 'Unknown'),
            player_id=parser_data.get('player', ''),
            tile_id=parser_data.get('tile_id'),
            facing=parser_data.get('facing'),
            turns_since_move=int(parser_data.get('turnssincemove', 0)),
            tribe=parser_data.get('tribe'),
            gender=parser_data.get('gender'),
            create_turn=int(parser_data.get('createturn', 0)),
            level=int(parser_data.get('level', 1)),
            xp=int(parser_data.get('xp', 0)),
            original_player=parser_data.get('originalplayer'),
            raw_data=parser_data
        )
    
    @property
    def is_military(self) -> bool:
        """Check if this is a military unit using real game data"""
        if not self.unit_type:
            return False
            
        # Import here to avoid circular imports
        import sys
        import os
        sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
        
        try:
            from real_unit_strength_db import is_civilian_unit, get_real_unit_strength
            
            # If it's explicitly civilian, it's not military
            if is_civilian_unit(self.unit_type):
                return False
                
            # If it has combat strength, it's military
            return get_real_unit_strength(self.unit_type) > 0
        except ImportError:
            # Fallback to keyword detection
            civilian_keywords = ['WORKER', 'SETTLER', 'SCOUT', 'BUILDER', 'GREAT_PERSON', 'DISCIPLE']
            if any(keyword in self.unit_type.upper() for keyword in civilian_keywords):
                return False
                
            military_keywords = [
                'WARRIOR', 'ARCHER', 'SLINGER', 'CHARIOT', 'HORSEMAN', 'SPEARMAN', 'SWORDSMAN',
                'CATAPULT', 'SIEGE', 'CAVALRY', 'INFANTRY', 'RANGED', 'MELEE', 'LEGION', 'PHALANX',
                'MILITIA', 'ONAGER', 'AXEMAN', 'JAVELINEER', 'CLUBTHROWER', 'ELEPHANT', 'BALLISTA',
                'SKIRMISHER', 'MARAUDER', 'GAESATA', 'WARLORD', 'AMAZON', 'CHAMPION', 'BERSERKER',
                'BIREME', 'TRIREME', 'GALLEY', 'SHIP'
            ]
            return any(keyword in self.unit_type.upper() for keyword in military_keywords)
    
    @property
    def is_worker(self) -> bool:
        """Check if this is a worker unit"""
        if not self.unit_type:
            return False
        return 'WORKER' in self.unit_type.upper()
    
    @property
    def is_settler(self) -> bool:
        """Check if this is a settler unit"""
        if not self.unit_type:
            return False
        return 'SETTLER' in self.unit_type.upper()
    
    @property
    def is_scout(self) -> bool:
        """Check if this is a scout unit"""
        if not self.unit_type:
            return False
        return 'SCOUT' in self.unit_type.upper()
    
    @property
    def is_naval(self) -> bool:
        """Check if this is a naval unit"""
        if not self.unit_type:
            return False
        naval_keywords = ['SHIP', 'BOAT', 'GALLEY', 'TRIREME', 'BIREME', 'NAVAL']
        return any(keyword in self.unit_type.upper() for keyword in naval_keywords)
    
    @property
    def unit_category(self) -> str:
        """Get the general category of the unit"""
        if self.is_worker:
            return "Worker"
        elif self.is_settler:
            return "Settler"
        elif self.is_scout:
            return "Scout"
        elif self.is_naval:
            return "Naval"
        elif self.is_military:
            return "Military"
        else:
            return "Other"
    
    @property
    def health_percentage(self) -> float:
        """Get unit health as percentage"""
        if self.max_hp == 0:
            return 0.0
        return (self.hp / self.max_hp) * 100
    
    @property
    def is_damaged(self) -> bool:
        """Check if unit is damaged"""
        return self.hp < self.max_hp
    
    @property
    def is_veteran(self) -> bool:
        """Check if unit is veteran (level 3+)"""
        return self.level >= 3
    
    @property
    def is_elite(self) -> bool:
        """Check if unit is elite (level 5+)"""
        return self.level >= 5
    
    @property
    def age(self) -> int:
        """Calculate unit age in turns"""
        # This would need the current turn from the game object
        return 0
    
    def get_combat_effectiveness(self) -> float:
        """Calculate combat effectiveness score using real game data"""
        # Import here to avoid circular imports
        import sys
        import os
        sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
        
        try:
            from real_unit_strength_db import get_real_unit_strength
            base_score = get_real_unit_strength(self.unit_type)
        except ImportError:
            base_score = self.strength  # Fallback to XML strength if available
        
        # Level bonus (each level adds significant combat power - 20% per level)
        level_bonus = (self.level - 1) * (base_score * 0.2)
        
        # Health modifier (damaged units are less effective)
        health_modifier = self.health_percentage / 100
        
        # Promotion bonus (each promotion adds 10% to base strength)
        promotion_bonus = len(self.promotions) * (base_score * 0.1)
        
        return (base_score + level_bonus + promotion_bonus) * health_modifier
    
    def get_unit_value(self) -> int:
        """Calculate unit value for scoring"""
        value = 100  # Base value
        
        if self.is_military:
            value += self.strength * 2
            value += self.level * 20
            value += len(self.promotions) * 10
        elif self.is_worker:
            value = 150
        elif self.is_settler:
            value = 200
        elif self.is_scout:
            value = 50
            
        # Reduce value if damaged
        value = int(value * (self.health_percentage / 100))
        
        return value
    
    def get_summary(self) -> Dict[str, Any]:
        """Get a summary of unit statistics"""
        return {
            'type': self.unit_type,
            'category': self.unit_category,
            'level': self.level,
            'xp': self.xp,
            'health': f"{self.health_percentage:.0f}%",
            'is_veteran': self.is_veteran,
            'promotions': len(self.promotions),
            'turns_idle': self.turns_since_move,
            'combat_effectiveness': round(self.get_combat_effectiveness(), 1)
        }
    
    def __str__(self) -> str:
        return f"Unit({self.unit_type}, Lvl {self.level}, HP: {self.health_percentage:.0f}%)"