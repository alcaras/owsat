"""
City model for Old World save data
"""

from dataclasses import dataclass, field
from typing import Dict, Optional, Any, List


@dataclass
class City:
    """Represents a city in the game"""
    
    # Basic info
    id: str
    name: str
    player_id: str
    tile_id: str
    
    # City properties
    family: Optional[str] = None
    founded_turn: int = 0
    is_capital: bool = False
    
    # Population and growth
    citizens: int = 0
    growth_count: int = 0
    
    # Culture and happiness
    culture: int = 0
    happiness: int = 0
    discontent: int = 0
    
    # Governor
    governor_id: Optional[str] = None
    
    # Production and yields
    yield_progress: Dict[str, int] = field(default_factory=dict)
    current_production: Optional[str] = None
    production_queue: List[str] = field(default_factory=list)
    
    # Buildings and improvements
    improvements: List[str] = field(default_factory=list)
    specialists: List[str] = field(default_factory=list)
    
    # Raw data for additional fields
    raw_data: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def from_parser_data(cls, parser_data: Dict[str, Any]) -> 'City':
        """Create a City instance from parser data"""
        return cls(
            id=parser_data.get('id', ''),
            name=parser_data.get('name', 'Unknown City'),
            player_id=parser_data.get('player', ''),
            tile_id=parser_data.get('tile_id', ''),
            family=parser_data.get('family'),
            founded_turn=int(parser_data.get('founded', 0)),
            is_capital=parser_data.get('is_capital', False),
            citizens=parser_data.get('citizens', 0),
            growth_count=parser_data.get('growthcount', 0),
            culture=parser_data.get('culture', 0),
            governor_id=parser_data.get('governorid'),
            yield_progress=parser_data.get('yield_progress', {}),
            raw_data=parser_data
        )
    
    @property
    def population(self) -> int:
        """Alias for citizens"""
        return self.citizens
    
    @property
    def growth_progress(self) -> int:
        """Get growth progress towards next citizen"""
        return self.yield_progress.get('YIELD_GROWTH', 0)
    
    @property
    def culture_progress(self) -> int:
        """Get culture progress"""
        return self.yield_progress.get('YIELD_CULTURE', 0)
    
    @property
    def training_progress(self) -> int:
        """Get training progress for units"""
        return self.yield_progress.get('YIELD_TRAINING', 0)
    
    @property
    def civics_progress(self) -> int:
        """Get civics progress"""
        return self.yield_progress.get('YIELD_CIVICS', 0)
    
    @property
    def happiness_level(self) -> str:
        """Determine happiness level"""
        net_happiness = self.happiness - self.discontent
        if net_happiness >= 20:
            return "Jubilant"
        elif net_happiness >= 10:
            return "Happy"
        elif net_happiness >= 0:
            return "Content"
        elif net_happiness >= -10:
            return "Discontent"
        else:
            return "Angry"
    
    def get_production_efficiency(self) -> float:
        """Calculate production efficiency score"""
        if self.citizens == 0:
            return 0.0
            
        # Calculate yields per citizen
        total_yields = sum(self.yield_progress.values())
        return total_yields / self.citizens if self.citizens > 0 else 0.0
    
    def get_growth_rate(self) -> float:
        """Calculate growth rate (turns to next citizen)"""
        growth_per_turn = self.growth_progress
        if growth_per_turn <= 0:
            return float('inf')
            
        # Assuming 100 growth needed per citizen (would need actual value)
        growth_needed = 100 - (self.growth_progress % 100)
        return growth_needed / growth_per_turn if growth_per_turn > 0 else float('inf')
    
    def get_city_score(self) -> int:
        """Calculate a city score for ranking"""
        score = 0
        score += self.citizens * 100
        score += self.culture * 10
        score += sum(self.yield_progress.values())
        score += 500 if self.is_capital else 0
        score += self.happiness - self.discontent
        return score
    
    def get_summary(self) -> Dict[str, Any]:
        """Get a summary of city statistics"""
        return {
            'name': self.name,
            'population': self.citizens,
            'family': self.family,
            'is_capital': self.is_capital,
            'happiness_level': self.happiness_level,
            'culture': self.culture,
            'growth_progress': self.growth_progress,
            'production_efficiency': round(self.get_production_efficiency(), 2),
            'city_score': self.get_city_score()
        }
    
    def __str__(self) -> str:
        capital_marker = " (Capital)" if self.is_capital else ""
        return f"City({self.name}{capital_marker}, Pop: {self.citizens}, Family: {self.family})"