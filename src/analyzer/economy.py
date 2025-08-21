"""
Economy analyzer for Old World save data
Analyzes economic aspects of the game including resources, production, and growth
"""

from typing import Dict, List, Any, Optional
import pandas as pd
from dataclasses import dataclass

from ..models import Game, Player, City


@dataclass
class EconomicMetrics:
    """Container for economic analysis metrics"""
    player_name: str
    total_resources: int
    resource_efficiency: float
    city_efficiency: float
    growth_rate: float
    economic_score: int
    resource_breakdown: Dict[str, int]
    city_production: Dict[str, float]
    
    
class EconomyAnalyzer:
    """Analyze economic aspects of the game"""
    
    def __init__(self, game: Game):
        """
        Initialize analyzer with game data
        
        Args:
            game: Game object containing all game data
        """
        self.game = game
        
    def analyze_all_players(self) -> Dict[str, EconomicMetrics]:
        """Analyze economy for all players"""
        results = {}
        
        for player in self.game.players:
            metrics = self.analyze_player(player)
            results[player.name] = metrics
            
        return results
        
    def analyze_player(self, player: Player) -> EconomicMetrics:
        """Analyze economy for a specific player"""
        # Get player's cities
        player_cities = self.game.get_cities_by_player(player.id)
        
        # Calculate total resources
        total_resources = player.total_yields
        
        # Calculate resource efficiency (resources per city)
        resource_efficiency = (total_resources / len(player_cities)) if player_cities else 0
        
        # Calculate city efficiency
        city_efficiency = self._calculate_city_efficiency(player_cities)
        
        # Calculate growth rate
        growth_rate = self._calculate_growth_rate(player_cities)
        
        # Calculate economic score
        economic_score = self._calculate_economic_score(
            player, player_cities, total_resources
        )
        
        # Get city production breakdown
        city_production = self._get_city_production_breakdown(player_cities)
        
        return EconomicMetrics(
            player_name=player.name,
            total_resources=total_resources,
            resource_efficiency=round(resource_efficiency, 2),
            city_efficiency=round(city_efficiency, 2),
            growth_rate=round(growth_rate, 2),
            economic_score=economic_score,
            resource_breakdown=player.get_resource_summary(),
            city_production=city_production
        )
        
    def _calculate_city_efficiency(self, cities: List[City]) -> float:
        """Calculate average city efficiency"""
        if not cities:
            return 0.0
            
        total_efficiency = sum(city.get_production_efficiency() for city in cities)
        return total_efficiency / len(cities)
        
    def _calculate_growth_rate(self, cities: List[City]) -> float:
        """Calculate average growth rate across cities"""
        if not cities:
            return 0.0
            
        growth_rates = []
        for city in cities:
            rate = city.get_growth_rate()
            if rate != float('inf'):
                growth_rates.append(rate)
                
        return sum(growth_rates) / len(growth_rates) if growth_rates else 0.0
        
    def _calculate_economic_score(self, player: Player, cities: List[City], 
                                 total_resources: int) -> int:
        """Calculate overall economic score"""
        score = 0
        
        # Resource component
        score += total_resources
        
        # City component
        score += len(cities) * 500
        score += sum(city.citizens * 50 for city in cities)
        
        # Science and culture bonus
        score += player.science * 2
        score += sum(city.culture * 3 for city in cities)
        
        # Trade and money bonus
        score += player.money // 10
        
        return score
        
    def _get_city_production_breakdown(self, cities: List[City]) -> Dict[str, float]:
        """Get production breakdown by city"""
        breakdown = {}
        
        for city in cities:
            total_production = sum(city.yield_progress.values())
            breakdown[city.name] = round(total_production, 2)
            
        return breakdown
        
    def get_resource_comparison(self) -> pd.DataFrame:
        """Get resource comparison table for all players"""
        data = []
        
        for player in self.game.players:
            row = {
                'Player': player.name,
                'Nation': player.nation,
                'Cities': player.num_cities,
                'Civics': player.civics,
                'Training': player.training,
                'Science': player.science,
                'Money': player.money,
                'Food': player.food,
                'Iron': player.iron,
                'Stone': player.stone,
                'Wood': player.wood,
                'Total': player.total_yields
            }
            data.append(row)
            
        df = pd.DataFrame(data)
        df = df.sort_values('Total', ascending=False)
        return df
        
    def get_city_rankings(self) -> pd.DataFrame:
        """Get city rankings by economic output"""
        data = []
        
        for city in self.game.cities:
            player = self.game.get_player_by_id(city.player_id)
            
            row = {
                'City': city.name,
                'Player': player.name if player else 'Unknown',
                'Population': city.citizens,
                'Culture': city.culture,
                'Growth': city.growth_progress,
                'Production': sum(city.yield_progress.values()),
                'Efficiency': round(city.get_production_efficiency(), 2),
                'Score': city.get_city_score()
            }
            data.append(row)
            
        df = pd.DataFrame(data)
        df = df.sort_values('Score', ascending=False)
        df['Rank'] = range(1, len(df) + 1)
        return df
        
    def analyze_resource_trends(self) -> Dict[str, Any]:
        """Analyze resource distribution and trends"""
        analysis = {
            'total_resources': {},
            'resource_distribution': {},
            'top_producers': {},
            'resource_balance': {}
        }
        
        # Calculate total resources by type
        for resource in ['civics', 'training', 'science', 'money', 
                        'food', 'iron', 'stone', 'wood']:
            total = sum(getattr(player, resource) for player in self.game.players)
            analysis['total_resources'][resource] = total
            
            # Find top producer for each resource
            top_player = max(self.game.players, 
                           key=lambda p: getattr(p, resource))
            analysis['top_producers'][resource] = {
                'player': top_player.name,
                'amount': getattr(top_player, resource)
            }
            
        # Calculate resource distribution percentages
        total_all = sum(analysis['total_resources'].values())
        if total_all > 0:
            for resource, amount in analysis['total_resources'].items():
                percentage = (amount / total_all) * 100
                analysis['resource_distribution'][resource] = round(percentage, 2)
                
        # Analyze resource balance (production vs military)
        production_resources = (analysis['total_resources']['food'] + 
                              analysis['total_resources']['wood'] + 
                              analysis['total_resources']['stone'] + 
                              analysis['total_resources']['iron'])
        
        development_resources = (analysis['total_resources']['science'] + 
                               analysis['total_resources']['civics'])
        
        military_resources = analysis['total_resources']['training']
        
        total_balance = production_resources + development_resources + military_resources
        
        if total_balance > 0:
            analysis['resource_balance'] = {
                'production': round((production_resources / total_balance) * 100, 2),
                'development': round((development_resources / total_balance) * 100, 2),
                'military': round((military_resources / total_balance) * 100, 2)
            }
            
        return analysis
        
    def get_economic_rankings(self) -> List[Dict[str, Any]]:
        """Get player rankings by economic metrics"""
        rankings = []
        
        all_metrics = self.analyze_all_players()
        
        for player_name, metrics in all_metrics.items():
            rankings.append({
                'player': player_name,
                'economic_score': metrics.economic_score,
                'total_resources': metrics.total_resources,
                'resource_efficiency': metrics.resource_efficiency,
                'city_efficiency': metrics.city_efficiency,
                'growth_rate': metrics.growth_rate
            })
            
        # Sort by economic score
        rankings.sort(key=lambda x: x['economic_score'], reverse=True)
        
        # Add rank
        for i, ranking in enumerate(rankings, 1):
            ranking['rank'] = i
            
        return rankings
        
    def generate_summary(self) -> Dict[str, Any]:
        """Generate economic analysis summary"""
        summary = {
            'rankings': self.get_economic_rankings(),
            'resource_analysis': self.analyze_resource_trends(),
            'total_economy_size': sum(p.total_yields for p in self.game.players),
            'average_city_size': 0,
            'largest_city': None,
            'most_productive_city': None
        }
        
        # Calculate average city size
        if self.game.cities:
            total_pop = sum(city.citizens for city in self.game.cities)
            summary['average_city_size'] = round(total_pop / len(self.game.cities), 2)
            
            # Find largest city
            largest = max(self.game.cities, key=lambda c: c.citizens)
            player = self.game.get_player_by_id(largest.player_id)
            summary['largest_city'] = {
                'name': largest.name,
                'player': player.name if player else 'Unknown',
                'population': largest.citizens
            }
            
            # Find most productive city
            most_productive = max(self.game.cities, 
                                key=lambda c: sum(c.yield_progress.values()))
            player = self.game.get_player_by_id(most_productive.player_id)
            summary['most_productive_city'] = {
                'name': most_productive.name,
                'player': player.name if player else 'Unknown',
                'production': sum(most_productive.yield_progress.values())
            }
            
        return summary