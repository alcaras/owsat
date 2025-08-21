"""
Character model for Old World save data
"""

from dataclasses import dataclass, field
from typing import Dict, Optional, Any, List


@dataclass
class Character:
    """Represents a character (leader, governor, general, etc.) in the game"""
    
    # Basic info
    id: str
    first_name: str
    nickname: Optional[str] = None
    portrait: Optional[str] = None
    
    # Demographics
    gender: str = "GENDER_MALE"
    birth_turn: int = 0
    death_turn: Optional[int] = None
    age: int = 0
    
    # Affiliation
    player_id: Optional[str] = None
    family: Optional[str] = None
    tribe: Optional[str] = None
    
    # Position/Role
    job: Optional[str] = None  # Governor, General, etc.
    city_id: Optional[str] = None  # If governor
    unit_id: Optional[str] = None  # If general
    
    # Stats/Ratings
    ratings: Dict[str, int] = field(default_factory=dict)
    level: int = 1
    
    # Traits
    traits: Dict[str, int] = field(default_factory=dict)  # trait: turn_acquired
    
    # Relationships
    spouse_id: Optional[str] = None
    parent_ids: List[str] = field(default_factory=list)
    child_ids: List[str] = field(default_factory=list)
    
    # Opinion modifiers
    opinions: Dict[str, int] = field(default_factory=dict)
    
    # Raw data for additional fields
    raw_data: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def from_parser_data(cls, parser_data: Dict[str, Any]) -> 'Character':
        """Create a Character instance from parser data"""
        # Extract ratings
        ratings = {}
        rating_elem = parser_data.get('Rating', {})
        if isinstance(rating_elem, dict):
            ratings = rating_elem
            
        # Extract traits
        traits = {}
        trait_elem = parser_data.get('TraitTurn', {})
        if isinstance(trait_elem, dict):
            traits = trait_elem
            
        return cls(
            id=parser_data.get('ID', ''),
            first_name=parser_data.get('FirstName', 'Unknown'),
            nickname=parser_data.get('NicknameType'),
            portrait=parser_data.get('Portrait'),
            gender=parser_data.get('Gender', 'GENDER_MALE'),
            birth_turn=int(parser_data.get('BirthTurn', 0)),
            player_id=parser_data.get('Player'),
            family=parser_data.get('Family'),
            tribe=parser_data.get('Tribe'),
            level=int(parser_data.get('Level', 1)),
            ratings=ratings,
            traits=traits,
            raw_data=parser_data
        )
    
    @property
    def is_alive(self) -> bool:
        """Check if character is alive"""
        return self.death_turn is None
    
    @property
    def wisdom(self) -> int:
        """Get wisdom rating"""
        return self.ratings.get('RATING_WISDOM', 0)
    
    @property
    def charisma(self) -> int:
        """Get charisma rating"""
        return self.ratings.get('RATING_CHARISMA', 0)
    
    @property
    def courage(self) -> int:
        """Get courage rating"""
        return self.ratings.get('RATING_COURAGE', 0)
    
    @property
    def discipline(self) -> int:
        """Get discipline rating"""
        return self.ratings.get('RATING_DISCIPLINE', 0)
    
    @property
    def total_stats(self) -> int:
        """Get sum of all stats"""
        return sum(self.ratings.values())
    
    @property
    def is_leader(self) -> bool:
        """Check if character is a faction leader"""
        return 'LEADER' in str(self.job).upper() if self.job else False
    
    @property
    def is_governor(self) -> bool:
        """Check if character is a city governor"""
        return self.city_id is not None
    
    @property
    def is_general(self) -> bool:
        """Check if character is a military general"""
        return self.unit_id is not None
    
    @property
    def num_traits(self) -> int:
        """Get number of traits"""
        return len(self.traits)
    
    @property
    def archetype(self) -> Optional[str]:
        """Determine character archetype based on traits"""
        for trait in self.traits:
            if '_ARCHETYPE' in trait:
                return trait.replace('_ARCHETYPE', '').replace('TRAIT_', '')
        return None
    
    def get_stat_distribution(self) -> Dict[str, float]:
        """Get percentage distribution of stats"""
        total = self.total_stats
        if total == 0:
            return {
                'wisdom': 0.0,
                'charisma': 0.0,
                'courage': 0.0,
                'discipline': 0.0
            }
            
        return {
            'wisdom': (self.wisdom / total) * 100,
            'charisma': (self.charisma / total) * 100,
            'courage': (self.courage / total) * 100,
            'discipline': (self.discipline / total) * 100
        }
    
    def get_character_quality(self) -> str:
        """Determine character quality based on stats and traits"""
        total = self.total_stats
        num_positive_traits = sum(1 for t in self.traits if 'POSITIVE' not in t)
        
        if total >= 15 and num_positive_traits >= 3:
            return "Legendary"
        elif total >= 10 and num_positive_traits >= 2:
            return "Excellent"
        elif total >= 5:
            return "Good"
        elif total >= 0:
            return "Average"
        else:
            return "Poor"
    
    def get_best_role(self) -> str:
        """Suggest best role based on stats"""
        if self.courage >= max(self.wisdom, self.charisma, self.discipline):
            return "General"
        elif self.wisdom >= max(self.charisma, self.courage, self.discipline):
            return "Governor"
        elif self.charisma >= max(self.wisdom, self.courage, self.discipline):
            return "Ambassador"
        elif self.discipline >= max(self.wisdom, self.charisma, self.courage):
            return "Judge"
        else:
            return "Courtier"
    
    def get_summary(self) -> Dict[str, Any]:
        """Get a summary of character statistics"""
        return {
            'name': f"{self.first_name} {self.nickname or ''}".strip(),
            'gender': self.gender.replace('GENDER_', ''),
            'age': self.age,
            'is_alive': self.is_alive,
            'family': self.family,
            'role': self.job or self.get_best_role(),
            'level': self.level,
            'stats': {
                'wisdom': self.wisdom,
                'charisma': self.charisma,
                'courage': self.courage,
                'discipline': self.discipline,
                'total': self.total_stats
            },
            'archetype': self.archetype,
            'num_traits': self.num_traits,
            'quality': self.get_character_quality()
        }
    
    def __str__(self) -> str:
        role = self.job or "No Role"
        status = "Alive" if self.is_alive else "Dead"
        return f"Character({self.first_name}, {role}, {status}, Stats: {self.total_stats})"