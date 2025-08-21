"""
HTML Report Generator for Old World Save Analysis
Generates comprehensive HTML reports with charts and tables
"""

from typing import Dict, Any, List
import json
from datetime import datetime
import plotly.graph_objs as go
import plotly.offline as pyo

from ..models import Game
from ..analyzer.economy import EconomyAnalyzer
from ..analyzer.military import MilitaryAnalyzer


class HTMLReportGenerator:
    """Generate HTML reports for save analysis"""
    
    def __init__(self, game: Game, economy_analyzer: EconomyAnalyzer, 
                 military_analyzer: MilitaryAnalyzer):
        """
        Initialize report generator
        
        Args:
            game: Game object with all data
            economy_analyzer: Economy analyzer instance
            military_analyzer: Military analyzer instance
        """
        self.game = game
        self.economy = economy_analyzer
        self.military = military_analyzer
        
    def generate(self) -> str:
        """Generate complete HTML report"""
        # Generate individual sections
        header = self._generate_header()
        overview = self._generate_overview()
        economy_section = self._generate_economy_section()
        military_section = self._generate_military_section()
        charts = self._generate_charts()
        footer = self._generate_footer()
        
        # Combine all sections
        html = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Old World Save Analysis - {self.game.game_name}</title>
    {self._get_styles()}
    <script src="https://cdn.plot.ly/plotly-latest.min.js"></script>
</head>
<body>
    <div class="container">
        {header}
        {overview}
        {economy_section}
        {military_section}
        {charts}
        {footer}
    </div>
</body>
</html>
        """
        
        return html
        
    def _get_styles(self) -> str:
        """Get CSS styles for the report"""
        return """
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            overflow: hidden;
        }
        
        header {
            background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }
        
        h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
        }
        
        h2 {
            color: #2c3e50;
            margin: 30px 0 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #3498db;
        }
        
        h3 {
            color: #34495e;
            margin: 20px 0 10px;
        }
        
        .section {
            padding: 30px 40px;
        }
        
        .overview {
            background: #ecf0f1;
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin: 20px 0;
        }
        
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            text-align: center;
        }
        
        .stat-value {
            font-size: 2em;
            font-weight: bold;
            color: #3498db;
        }
        
        .stat-label {
            color: #7f8c8d;
            font-size: 0.9em;
            margin-top: 5px;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            background: white;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
        }
        
        th {
            background: #3498db;
            color: white;
            padding: 12px;
            text-align: left;
            font-weight: 600;
        }
        
        td {
            padding: 10px 12px;
            border-bottom: 1px solid #ecf0f1;
        }
        
        tr:hover {
            background: #f8f9fa;
        }
        
        .rank-1 { background: #ffd700; }
        .rank-2 { background: #c0c0c0; }
        .rank-3 { background: #cd7f32; }
        
        .chart-container {
            margin: 30px 0;
            padding: 20px;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
        }
        
        .badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.85em;
            font-weight: 600;
        }
        
        .badge-success { background: #2ecc71; color: white; }
        .badge-warning { background: #f39c12; color: white; }
        .badge-danger { background: #e74c3c; color: white; }
        .badge-info { background: #3498db; color: white; }
        
        footer {
            background: #2c3e50;
            color: white;
            text-align: center;
            padding: 20px;
            font-size: 0.9em;
        }
    </style>
        """
        
    def _generate_header(self) -> str:
        """Generate report header"""
        return f"""
        <header>
            <h1>Old World Save Analysis Report</h1>
            <p>{self.game.game_name} - Turn {self.game.current_turn}</p>
            <p>Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
        </header>
        """
        
    def _generate_overview(self) -> str:
        """Generate game overview section"""
        stats = self.game.get_summary_stats()
        
        return f"""
        <div class="section overview">
            <h2>Game Overview</h2>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">{stats['turn']}</div>
                    <div class="stat-label">Current Turn</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{stats['year']}</div>
                    <div class="stat-label">Year</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{stats['num_players']}</div>
                    <div class="stat-label">Players</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{stats['num_cities']}</div>
                    <div class="stat-label">Cities</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{stats['num_units']}</div>
                    <div class="stat-label">Units</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{stats['map_size']}</div>
                    <div class="stat-label">Map Size</div>
                </div>
            </div>
            
            <h3>Game Settings</h3>
            <table>
                <tr><td><strong>Game Mode:</strong></td><td>{self.game.game_mode}</td></tr>
                <tr><td><strong>Difficulty:</strong></td><td>{self.game.opponent_level}</td></tr>
                <tr><td><strong>Turn Style:</strong></td><td>{self.game.turn_style}</td></tr>
                <tr><td><strong>Victory Conditions:</strong></td><td>{', '.join(self.game.victory_conditions)}</td></tr>
            </table>
        </div>
        """
        
    def _generate_economy_section(self) -> str:
        """Generate economy analysis section"""
        rankings = self.economy.get_economic_rankings()
        summary = self.economy.generate_summary()
        
        # Create rankings table
        rankings_html = self._create_rankings_table(
            rankings[:10], 
            ['rank', 'player', 'economic_score', 'total_resources', 
             'resource_efficiency', 'city_efficiency']
        )
        
        # Resource distribution
        resource_dist = summary['resource_analysis']['resource_distribution']
        
        return f"""
        <div class="section">
            <h2>Economic Analysis</h2>
            
            <h3>Economic Rankings</h3>
            {rankings_html}
            
            <h3>Economic Highlights</h3>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">{summary['total_economy_size']:,}</div>
                    <div class="stat-label">Total Economy Size</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{summary['average_city_size']}</div>
                    <div class="stat-label">Average City Size</div>
                </div>
            </div>
            
            {self._generate_resource_charts(resource_dist)}
        </div>
        """
        
    def _generate_military_section(self) -> str:
        """Generate military analysis section"""
        rankings = self.military.get_military_rankings()
        summary = self.military.generate_summary()
        
        # Create rankings table
        rankings_html = self._create_rankings_table(
            rankings[:10],
            ['rank', 'player', 'military_score', 'military_units', 
             'strength', 'readiness']
        )
        
        return f"""
        <div class="section">
            <h2>Military Analysis</h2>
            
            <h3>Military Rankings</h3>
            {rankings_html}
            
            <h3>Military Statistics</h3>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">{summary['total_military_units']}</div>
                    <div class="stat-label">Total Military Units</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{summary['average_unit_level']:.1f}</div>
                    <div class="stat-label">Average Unit Level</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">{summary['global_readiness']:.0f}%</div>
                    <div class="stat-label">Global Readiness</div>
                </div>
            </div>
            
            {self._generate_military_charts(summary)}
        </div>
        """
        
    def _generate_charts(self) -> str:
        """Generate interactive charts"""
        return f"""
        <div class="section">
            <h2>Visualizations</h2>
            
            <div class="chart-container">
                <div id="resourceChart"></div>
            </div>
            
            <div class="chart-container">
                <div id="powerChart"></div>
            </div>
            
            <script>
                {self._generate_chart_scripts()}
            </script>
        </div>
        """
        
    def _generate_chart_scripts(self) -> str:
        """Generate Plotly chart scripts"""
        # Prepare data for charts
        player_names = [p.name for p in self.game.players]
        
        # Resource chart data
        civics = [p.civics for p in self.game.players]
        science = [p.science for p in self.game.players]
        training = [p.training for p in self.game.players]
        money = [p.money for p in self.game.players]
        
        # Power chart data
        economy_rankings = self.economy.get_economic_rankings()
        military_rankings = self.military.get_military_rankings()
        
        return f"""
        // Resource Comparison Chart
        var resourceData = [
            {{
                x: {json.dumps(player_names)},
                y: {json.dumps(civics)},
                name: 'Civics',
                type: 'bar'
            }},
            {{
                x: {json.dumps(player_names)},
                y: {json.dumps(science)},
                name: 'Science',
                type: 'bar'
            }},
            {{
                x: {json.dumps(player_names)},
                y: {json.dumps(training)},
                name: 'Training',
                type: 'bar'
            }},
            {{
                x: {json.dumps(player_names)},
                y: {json.dumps(money)},
                name: 'Money',
                type: 'bar'
            }}
        ];
        
        var resourceLayout = {{
            title: 'Resource Comparison',
            barmode: 'group',
            xaxis: {{title: 'Players'}},
            yaxis: {{title: 'Amount'}},
            height: 400
        }};
        
        Plotly.newPlot('resourceChart', resourceData, resourceLayout);
        
        // Power Balance Chart
        var powerData = [
            {{
                x: {json.dumps([r['player'] for r in economy_rankings[:5]])},
                y: {json.dumps([r['economic_score'] for r in economy_rankings[:5]])},
                name: 'Economic Power',
                type: 'bar',
                marker: {{color: '#3498db'}}
            }},
            {{
                x: {json.dumps([r['player'] for r in military_rankings[:5]])},
                y: {json.dumps([r['military_score'] for r in military_rankings[:5]])},
                name: 'Military Power',
                type: 'bar',
                marker: {{color: '#e74c3c'}}
            }}
        ];
        
        var powerLayout = {{
            title: 'Power Balance',
            barmode: 'group',
            xaxis: {{title: 'Players'}},
            yaxis: {{title: 'Score'}},
            height: 400
        }};
        
        Plotly.newPlot('powerChart', powerData, powerLayout);
        """
        
    def _generate_resource_charts(self, resource_dist: Dict[str, float]) -> str:
        """Generate resource distribution chart"""
        if not resource_dist:
            return ""
            
        return f"""
        <div class="chart-container">
            <h4>Resource Distribution</h4>
            <div id="resourceDistChart"></div>
            <script>
                var data = [{{
                    values: {list(resource_dist.values())},
                    labels: {list(resource_dist.keys())},
                    type: 'pie'
                }}];
                
                var layout = {{
                    height: 400,
                    width: 500
                }};
                
                Plotly.newPlot('resourceDistChart', data, layout);
            </script>
        </div>
        """
        
    def _generate_military_charts(self, summary: Dict[str, Any]) -> str:
        """Generate military analysis charts"""
        balance = summary['balance']
        
        return f"""
        <div class="chart-container">
            <h4>Military Strength Distribution</h4>
            <div id="militaryStrengthChart"></div>
            <script>
                var data = [{{
                    values: {list(balance['strength_distribution'].values())},
                    labels: {list(balance['strength_distribution'].keys())},
                    type: 'pie',
                    hole: .4
                }}];
                
                var layout = {{
                    title: 'Military Strength Distribution',
                    height: 400,
                    width: 500
                }};
                
                Plotly.newPlot('militaryStrengthChart', data, layout);
            </script>
        </div>
        """
        
    def _create_rankings_table(self, data: List[Dict], columns: List[str]) -> str:
        """Create HTML table from rankings data"""
        if not data:
            return "<p>No data available</p>"
            
        # Create header
        header = "<tr>"
        for col in columns:
            col_name = col.replace('_', ' ').title()
            header += f"<th>{col_name}</th>"
        header += "</tr>"
        
        # Create rows
        rows = ""
        for item in data:
            rank_class = f"rank-{item.get('rank', 0)}" if item.get('rank', 0) <= 3 else ""
            rows += f"<tr class='{rank_class}'>"
            
            for col in columns:
                value = item.get(col, '')
                
                # Format numbers
                if isinstance(value, (int, float)):
                    if col in ['economic_score', 'military_score', 'total_resources']:
                        value = f"{value:,}"
                    elif col in ['strength', 'readiness', 'resource_efficiency', 'city_efficiency']:
                        value = f"{value:.1f}"
                        
                rows += f"<td>{value}</td>"
            rows += "</tr>"
            
        return f"<table>{header}{rows}</table>"
        
    def _generate_footer(self) -> str:
        """Generate report footer"""
        return """
        <footer>
            <p>Old World Save Analysis Tool v1.0.0</p>
            <p>Report generated automatically from save file data</p>
        </footer>
        """