"""
Military analyzer for Old World save data
Analyzes military strength, unit composition, and combat readiness
"""

from typing import Dict, List, Any, Optional
import pandas as pd
from dataclasses import dataclass
from collections import defaultdict

from ..models import Game, Player, Unit


@dataclass
class MilitaryMetrics:
    """Container for military analysis metrics"""
    player_name: str
    total_units: int
    military_units: int
    military_strength: float
    unit_composition: Dict[str, int]
    readiness_score: float
    veteran_ratio: float
    damaged_ratio: float
    military_score: int
    

class MilitaryAnalyzer:
    """Analyze military aspects of the game"""
    
    def __init__(self, game: Game):
        """
        Initialize analyzer with game data
        
        Args:
            game: Game object containing all game data
        """
        self.game = game
        
    def analyze_all_players(self) -> Dict[str, MilitaryMetrics]:
        """Analyze military for all players"""
        results = {}
        
        for player in self.game.players:
            metrics = self.analyze_player(player)
            results[player.name] = metrics
            
        return results
        
    def analyze_player(self, player: Player) -> MilitaryMetrics:
        """Analyze military for a specific player"""
        # Get player's units
        player_units = self.game.get_units_by_player(player.id)
        
        # Separate military units
        military_units = [u for u in player_units if u.is_military]
        
        # Calculate total military strength
        total_strength = sum(u.get_combat_effectiveness() for u in military_units)
        
        # Get unit composition
        unit_composition = self._get_unit_composition(player_units)
        
        # Calculate readiness score
        readiness_score = self._calculate_readiness(military_units)
        
        # Calculate veteran ratio
        veteran_ratio = self._calculate_veteran_ratio(military_units)
        
        # Calculate damaged ratio
        damaged_ratio = self._calculate_damaged_ratio(military_units)
        
        # Calculate military score
        military_score = self._calculate_military_score(
            player, military_units, total_strength
        )
        
        return MilitaryMetrics(
            player_name=player.name,
            total_units=len(player_units),
            military_units=len(military_units),
            military_strength=round(total_strength, 2),
            unit_composition=unit_composition,
            readiness_score=round(readiness_score, 2),
            veteran_ratio=round(veteran_ratio, 2),
            damaged_ratio=round(damaged_ratio, 2),
            military_score=military_score
        )
        
    def _get_unit_composition(self, units: List[Unit]) -> Dict[str, int]:
        """Get breakdown of unit types"""
        composition = defaultdict(int)
        
        for unit in units:
            composition[unit.unit_category] += 1
            
        return dict(composition)
        
    def _calculate_readiness(self, military_units: List[Unit]) -> float:
        """Calculate military readiness score (0-100)"""
        if not military_units:
            return 0.0
            
        readiness = 0.0
        
        for unit in military_units:
            # Health component (40% weight)
            health_score = unit.health_percentage * 0.4
            
            # Experience component (30% weight)
            exp_score = min(unit.level / 5.0, 1.0) * 30
            
            # Movement readiness (30% weight)
            move_score = 30 if unit.turns_since_move == 0 else 15
            
            unit_readiness = health_score + exp_score + move_score
            readiness += unit_readiness
            
        return readiness / len(military_units)
        
    def _calculate_veteran_ratio(self, military_units: List[Unit]) -> float:
        """Calculate ratio of veteran units"""
        if not military_units:
            return 0.0
            
        veteran_count = sum(1 for u in military_units if u.is_veteran)
        return (veteran_count / len(military_units)) * 100
        
    def _calculate_damaged_ratio(self, military_units: List[Unit]) -> float:
        """Calculate ratio of damaged units"""
        if not military_units:
            return 0.0
            
        damaged_count = sum(1 for u in military_units if u.is_damaged)
        return (damaged_count / len(military_units)) * 100
        
    def _calculate_military_score(self, player: Player, military_units: List[Unit],
                                 total_strength: float) -> int:
        """Calculate overall military score"""
        score = 0
        
        # Unit count component
        score += len(military_units) * 50
        
        # Strength component
        score += int(total_strength)
        
        # Training resource component
        score += player.training // 10
        
        # Veteran bonus
        veteran_count = sum(1 for u in military_units if u.is_veteran)
        score += veteran_count * 100
        
        # Elite bonus
        elite_count = sum(1 for u in military_units if u.is_elite)
        score += elite_count * 200
        
        return score
        
    def get_unit_comparison(self) -> pd.DataFrame:
        """Get unit comparison table for all players"""
        data = []
        
        for player in self.game.players:
            units = self.game.get_units_by_player(player.id)
            
            row = {
                'Player': player.name,
                'Nation': player.nation,
                'Total Units': len(units),
                'Military': sum(1 for u in units if u.is_military),
                'Workers': sum(1 for u in units if u.is_worker),
                'Settlers': sum(1 for u in units if u.is_settler),
                'Scouts': sum(1 for u in units if u.is_scout),
                'Naval': sum(1 for u in units if u.is_naval),
                'Damaged': sum(1 for u in units if u.is_damaged),
                'Veterans': sum(1 for u in units if u.is_veteran)
            }
            data.append(row)
            
        df = pd.DataFrame(data)
        df = df.sort_values('Military', ascending=False)
        return df
        
    def analyze_unit_distribution(self) -> Dict[str, Any]:
        """Analyze unit type distribution across all players"""
        distribution = {
            'by_type': defaultdict(int),
            'by_player': {},
            'most_common': None,
            'total_units': 0
        }
        
        # Count units by type
        for unit in self.game.units:
            distribution['by_type'][unit.unit_type] += 1
            distribution['total_units'] += 1
            
        # Convert defaultdict to regular dict and sort
        distribution['by_type'] = dict(distribution['by_type'])
        sorted_types = sorted(distribution['by_type'].items(), 
                            key=lambda x: x[1], reverse=True)
        
        if sorted_types:
            distribution['most_common'] = {
                'type': sorted_types[0][0],
                'count': sorted_types[0][1]
            }
            
        # Distribution by player
        for player in self.game.players:
            units = self.game.get_units_by_player(player.id)
            type_counts = defaultdict(int)
            
            for unit in units:
                type_counts[unit.unit_type] += 1
                
            distribution['by_player'][player.name] = dict(type_counts)
            
        return distribution
        
    def analyze_military_balance(self) -> Dict[str, Any]:
        """Analyze military balance between players"""
        balance = {
            'power_rankings': [],
            'strength_distribution': {},
            'threat_assessment': {},
            'military_gap': 0
        }
        
        # Calculate power for each player
        powers = []
        for player in self.game.players:
            metrics = self.analyze_player(player)
            powers.append({
                'player': player.name,
                'military_score': metrics.military_score,
                'strength': metrics.military_strength,
                'units': metrics.military_units
            })
            
        # Sort by military score
        powers.sort(key=lambda x: x['military_score'], reverse=True)
        balance['power_rankings'] = powers
        
        # Calculate strength distribution
        total_strength = sum(p['strength'] for p in powers)
        if total_strength > 0:
            for power in powers:
                percentage = (power['strength'] / total_strength) * 100
                balance['strength_distribution'][power['player']] = round(percentage, 2)
                
        # Calculate military gap (difference between strongest and weakest)
        if len(powers) >= 2:
            balance['military_gap'] = powers[0]['military_score'] - powers[-1]['military_score']
            
        # Threat assessment (compare each player to the average)
        avg_score = sum(p['military_score'] for p in powers) / len(powers) if powers else 0
        
        for power in powers:
            ratio = (power['military_score'] / avg_score) if avg_score > 0 else 0
            
            if ratio >= 1.5:
                threat_level = "Dominant"
            elif ratio >= 1.2:
                threat_level = "Strong"
            elif ratio >= 0.8:
                threat_level = "Average"
            elif ratio >= 0.5:
                threat_level = "Weak"
            else:
                threat_level = "Minimal"
                
            balance['threat_assessment'][power['player']] = {
                'level': threat_level,
                'ratio': round(ratio, 2)
            }
            
        return balance
        
    def get_military_rankings(self) -> List[Dict[str, Any]]:
        """Get player rankings by military metrics"""
        rankings = []
        
        all_metrics = self.analyze_all_players()
        
        for player_name, metrics in all_metrics.items():
            rankings.append({
                'player': player_name,
                'military_score': metrics.military_score,
                'total_units': metrics.total_units,
                'military_units': metrics.military_units,
                'strength': metrics.military_strength,
                'readiness': metrics.readiness_score,
                'veteran_ratio': metrics.veteran_ratio,
                'damaged_ratio': metrics.damaged_ratio
            })
            
        # Sort by military score
        rankings.sort(key=lambda x: x['military_score'], reverse=True)
        
        # Add rank
        for i, ranking in enumerate(rankings, 1):
            ranking['rank'] = i
            
        return rankings
        
    def identify_military_leaders(self) -> List[Dict[str, Any]]:
        """Identify top military units (generals, elite units)"""
        leaders = []
        
        for unit in self.game.units:
            if unit.is_military and (unit.is_elite or unit.level >= 4):
                player = self.game.get_player_by_id(unit.player_id)
                
                leaders.append({
                    'unit_type': unit.unit_type,
                    'player': player.name if player else 'Unknown',
                    'level': unit.level,
                    'xp': unit.xp,
                    'health': f"{unit.health_percentage:.0f}%",
                    'effectiveness': round(unit.get_combat_effectiveness(), 1),
                    'promotions': len(unit.promotions)
                })
                
        # Sort by effectiveness
        leaders.sort(key=lambda x: x['effectiveness'], reverse=True)
        
        return leaders[:20]  # Top 20 units
        
    def generate_summary(self) -> Dict[str, Any]:
        """Generate military analysis summary"""
        summary = {
            'rankings': self.get_military_rankings(),
            'balance': self.analyze_military_balance(),
            'distribution': self.analyze_unit_distribution(),
            'elite_units': self.identify_military_leaders(),
            'total_military_units': sum(1 for u in self.game.units if u.is_military),
            'total_civilian_units': sum(1 for u in self.game.units if not u.is_military),
            'average_unit_level': 0,
            'global_readiness': 0
        }
        
        # Calculate average unit level
        military_units = [u for u in self.game.units if u.is_military]
        if military_units:
            avg_level = sum(u.level for u in military_units) / len(military_units)
            summary['average_unit_level'] = round(avg_level, 2)
            
            # Calculate global readiness
            total_readiness = sum(self._calculate_readiness([u]) for u in military_units)
            summary['global_readiness'] = round(total_readiness / len(military_units), 2)
            
        return summary