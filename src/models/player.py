"""
Player model for Old World save data
"""

from dataclasses import dataclass, field
from typing import Dict, List, Any, Optional


@dataclass
class Player:
    """Represents a player in the game"""
    
    # Basic info
    id: str
    name: str
    nation: str
    dynasty: str
    team: Optional[str] = None
    
    # Player status
    is_human: bool = False
    is_dead: bool = False
    is_surrendered: bool = False
    last_turn: int = 0
    
    # Resources and yields
    yields: Dict[str, int] = field(default_factory=dict)
    legitimacy: int = 0
    
    # Technology
    tech_researching: Optional[str] = None
    tech_progress: Dict[str, int] = field(default_factory=dict)
    tech_count: int = 0
    
    # Religion and culture
    state_religion: Optional[str] = None
    family_supremacy: Optional[str] = None
    
    # Succession
    succession_gender: Optional[str] = None
    succession_order: Optional[str] = None
    
    # Leaders
    founder_id: Optional[str] = None
    current_leader_id: Optional[str] = None
    heir_id: Optional[str] = None
    
    # Cities and territory
    capital_city_id: Optional[str] = None
    num_cities: int = 0
    
    # Military
    num_units: int = 0
    
    # Victory progress
    victory_points: int = 0
    
    # Raw data for additional fields
    raw_data: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def from_parser_data(cls, parser_data: Dict[str, Any], is_human: bool = False) -> 'Player':
        """Create a Player instance from parser data"""
        return cls(
            id=parser_data.get('id', ''),
            name=parser_data.get('name', 'Unknown'),
            nation=parser_data.get('nation', ''),
            dynasty=parser_data.get('dynasty', ''),
            team=parser_data.get('team'),
            is_human=is_human,
            last_turn=int(parser_data.get('lastdoturn', 0)),
            yields=parser_data.get('yields', {}),
            legitimacy=int(parser_data.get('legitimacy', 0)),
            tech_researching=parser_data.get('techresearching'),
            tech_progress=parser_data.get('tech_progress', {}),
            state_religion=parser_data.get('statereligion'),
            succession_gender=parser_data.get('successiongender'),
            raw_data=parser_data
        )
    
    @property
    def total_yields(self) -> int:
        """Calculate total of all yields"""
        return sum(self.yields.values())
    
    @property
    def civics(self) -> int:
        """Get civics yield"""
        return self.yields.get('YIELD_CIVICS', 0)
    
    @property
    def training(self) -> int:
        """Get training yield"""
        return self.yields.get('YIELD_TRAINING', 0)
    
    @property
    def science(self) -> int:
        """Get science yield"""
        return self.yields.get('YIELD_SCIENCE', 0)
    
    @property
    def money(self) -> int:
        """Get money yield"""
        return self.yields.get('YIELD_MONEY', 0)
    
    @property
    def food(self) -> int:
        """Get food yield"""
        return self.yields.get('YIELD_FOOD', 0)
    
    @property
    def iron(self) -> int:
        """Get iron yield"""
        return self.yields.get('YIELD_IRON', 0)
    
    @property
    def stone(self) -> int:
        """Get stone yield"""
        return self.yields.get('YIELD_STONE', 0)
    
    @property
    def wood(self) -> int:
        """Get wood yield"""
        return self.yields.get('YIELD_WOOD', 0)
    
    @property
    def orders(self) -> int:
        """Get orders yield"""
        return self.yields.get('YIELD_ORDERS', 0)
    
    def get_tech_completion_percentage(self) -> float:
        """Calculate overall tech research completion percentage"""
        if not self.tech_progress:
            return 0.0
        
        # This is simplified - would need actual tech costs from game data
        total_progress = sum(self.tech_progress.values())
        total_techs = len(self.tech_progress)
        
        if total_techs == 0:
            return 0.0
            
        # Assuming average tech cost of 1000 (would need actual values)
        estimated_total_cost = total_techs * 1000
        return (total_progress / estimated_total_cost) * 100 if estimated_total_cost > 0 else 0.0
    
    def get_resource_summary(self) -> Dict[str, int]:
        """Get a summary of key resources"""
        return {
            'civics': self.civics,
            'training': self.training,
            'science': self.science,
            'money': self.money,
            'food': self.food,
            'iron': self.iron,
            'stone': self.stone,
            'wood': self.wood,
            'orders': self.orders,
            'legitimacy': self.legitimacy
        }
    
    def get_power_score(self) -> int:
        """Calculate a rough power score for the player"""
        # Simple power calculation - would need refinement
        score = 0
        score += self.num_cities * 1000
        score += self.num_units * 100
        score += self.science
        score += self.training
        score += self.legitimacy * 10
        score += self.victory_points * 50
        return score
    
    def __str__(self) -> str:
        status = "Human" if self.is_human else "AI"
        return f"Player({self.name}, {self.nation}, {status}, Cities: {self.num_cities})"