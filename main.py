#!/usr/bin/env python3
"""
Old World Save Analysis Tool - Main CLI Interface
"""

import click
import json
import sys
from pathlib import Path
from typing import Optional
import logging

from src.parser.extractors import GameExtractor
from src.analyzer.economy import EconomyAnalyzer
from src.analyzer.military import MilitaryAnalyzer
from src.visualizer.reports import HTMLReportGenerator

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@click.group()
@click.version_option(version='1.0.0', prog_name='Old World Save Analyzer')
def cli():
    """Old World Save Analysis Tool - Analyze your Old World game saves"""
    pass


@cli.command()
@click.argument('save_file', type=click.Path(exists=True))
@click.option('--output', '-o', type=click.Path(), help='Output file path')
@click.option('--format', '-f', type=click.Choice(['json', 'text', 'html']), 
              default='text', help='Output format')
def analyze(save_file: str, output: Optional[str], format: str):
    """Analyze a single save file and display comprehensive statistics"""
    click.echo(f"Analyzing save file: {save_file}")
    
    try:
        # Extract game data
        extractor = GameExtractor(save_file)
        game = extractor.extract()
        
        # Perform analyses
        economy_analyzer = EconomyAnalyzer(game)
        military_analyzer = MilitaryAnalyzer(game)
        
        economy_summary = economy_analyzer.generate_summary()
        military_summary = military_analyzer.generate_summary()
        
        # Prepare output
        analysis_results = {
            'game_info': {
                'name': game.game_name,
                'turn': game.current_turn,
                'mode': game.game_mode,
                'map_size': game.map_size,
                'num_players': len(game.players),
                'num_cities': len(game.cities),
                'num_units': len(game.units)
            },
            'economy': economy_summary,
            'military': military_summary
        }
        
        # Output results
        if format == 'json':
            output_json(analysis_results, output)
        elif format == 'html':
            output_html(game, analysis_results, output)
        else:
            output_text(analysis_results)
            
        click.echo(click.style("Analysis complete!", fg='green'))
        
    except Exception as e:
        click.echo(click.style(f"Error analyzing save: {e}", fg='red'))
        logger.exception("Analysis failed")
        sys.exit(1)


@cli.command()
@click.argument('save_file', type=click.Path(exists=True))
def summary(save_file: str):
    """Display a quick summary of the save file"""
    click.echo(f"Loading save file: {save_file}")
    
    try:
        from src.parser.save_parser import SaveParser
        
        parser = SaveParser(save_file)
        parser.load()
        summary_data = parser.get_summary()
        
        click.echo("\n" + "="*50)
        click.echo(click.style("SAVE FILE SUMMARY", fg='cyan', bold=True))
        click.echo("="*50)
        
        click.echo(f"\nGame: {summary_data['metadata'].get('GameName', 'Unknown')}")
        click.echo(f"Turn: {summary_data['turn']}")
        click.echo(f"Mode: {summary_data['game_mode']}")
        click.echo(f"Map Size: {summary_data['map_size']}")
        click.echo(f"\nEntities:")
        click.echo(f"  Players: {summary_data['num_players']}")
        click.echo(f"  Cities: {summary_data['num_cities']}")
        click.echo(f"  Units: {summary_data['num_units']}")
        click.echo(f"  Characters: {summary_data['num_characters']}")
        click.echo(f"  Tiles: {summary_data['num_tiles']}")
        
    except Exception as e:
        click.echo(click.style(f"Error loading save: {e}", fg='red'))
        sys.exit(1)


@cli.command()
@click.argument('save_files', nargs=-1, type=click.Path(exists=True), required=True)
@click.option('--output', '-o', type=click.Path(), help='Output file path')
def compare(save_files: tuple, output: Optional[str]):
    """Compare multiple save files"""
    if len(save_files) < 2:
        click.echo(click.style("Please provide at least 2 save files to compare", fg='red'))
        sys.exit(1)
        
    click.echo(f"Comparing {len(save_files)} save files...")
    
    comparisons = []
    
    for save_file in save_files:
        try:
            click.echo(f"  Analyzing {save_file}...")
            
            extractor = GameExtractor(save_file)
            game = extractor.extract()
            
            economy_analyzer = EconomyAnalyzer(game)
            military_analyzer = MilitaryAnalyzer(game)
            
            comparison_data = {
                'file': Path(save_file).name,
                'game_name': game.game_name,
                'turn': game.current_turn,
                'players': len(game.players),
                'economy_rankings': economy_analyzer.get_economic_rankings(),
                'military_rankings': military_analyzer.get_military_rankings()
            }
            
            comparisons.append(comparison_data)
            
        except Exception as e:
            click.echo(click.style(f"  Error analyzing {save_file}: {e}", fg='yellow'))
            
    # Display comparison
    display_comparison(comparisons)
    
    # Save to file if requested
    if output:
        with open(output, 'w') as f:
            json.dump(comparisons, f, indent=2)
        click.echo(f"\nComparison saved to: {output}")


@cli.command()
@click.argument('save_file', type=click.Path(exists=True))
@click.option('--output', '-o', type=click.Path(), default='report.html',
              help='Output HTML file path')
def report(save_file: str, output: str):
    """Generate a detailed HTML report for a save file"""
    click.echo(f"Generating report for: {save_file}")
    
    try:
        # Extract game data
        extractor = GameExtractor(save_file)
        game = extractor.extract()
        
        # Perform analyses
        economy_analyzer = EconomyAnalyzer(game)
        military_analyzer = MilitaryAnalyzer(game)
        
        # Generate HTML report
        report_gen = HTMLReportGenerator(game, economy_analyzer, military_analyzer)
        html_content = report_gen.generate()
        
        # Save report
        output_path = Path(output)
        output_path.write_text(html_content)
        
        click.echo(click.style(f"Report generated: {output_path.absolute()}", fg='green'))
        
    except Exception as e:
        click.echo(click.style(f"Error generating report: {e}", fg='red'))
        logger.exception("Report generation failed")
        sys.exit(1)


def output_json(data: dict, output_path: Optional[str]):
    """Output analysis results as JSON"""
    json_str = json.dumps(data, indent=2, default=str)
    
    if output_path:
        Path(output_path).write_text(json_str)
        click.echo(f"Results saved to: {output_path}")
    else:
        click.echo(json_str)


def output_html(game, data: dict, output_path: Optional[str]):
    """Output analysis results as HTML"""
    from src.analyzer.economy import EconomyAnalyzer
    from src.analyzer.military import MilitaryAnalyzer
    from src.visualizer.reports import HTMLReportGenerator
    
    economy_analyzer = EconomyAnalyzer(game)
    military_analyzer = MilitaryAnalyzer(game)
    
    report_gen = HTMLReportGenerator(game, economy_analyzer, military_analyzer)
    html_content = report_gen.generate()
    
    if output_path:
        Path(output_path).write_text(html_content)
        click.echo(f"HTML report saved to: {output_path}")
    else:
        # For console output, just show summary
        click.echo("HTML report generated. Use -o option to save to file.")


def output_text(data: dict):
    """Output analysis results as formatted text"""
    click.echo("\n" + "="*60)
    click.echo(click.style("GAME ANALYSIS RESULTS", fg='cyan', bold=True))
    click.echo("="*60)
    
    # Game info
    info = data['game_info']
    click.echo(f"\nGame: {info['name']}")
    click.echo(f"Turn: {info['turn']} | Mode: {info['mode']} | Map: {info['map_size']}")
    click.echo(f"Players: {info['num_players']} | Cities: {info['num_cities']} | Units: {info['num_units']}")
    
    # Economic rankings
    click.echo("\n" + click.style("ECONOMIC RANKINGS", fg='yellow', bold=True))
    click.echo("-"*40)
    
    for rank in data['economy']['rankings'][:5]:
        click.echo(f"{rank['rank']}. {rank['player']}: Score {rank['economic_score']:,} "
                  f"(Resources: {rank['total_resources']:,})")
    
    # Military rankings
    click.echo("\n" + click.style("MILITARY RANKINGS", fg='red', bold=True))
    click.echo("-"*40)
    
    for rank in data['military']['rankings'][:5]:
        click.echo(f"{rank['rank']}. {rank['player']}: Score {rank['military_score']:,} "
                  f"(Units: {rank['military_units']}, Strength: {rank['strength']:.0f})")
    
    # Resource distribution
    click.echo("\n" + click.style("RESOURCE BALANCE", fg='green', bold=True))
    click.echo("-"*40)
    
    balance = data['economy']['resource_analysis']['resource_balance']
    if balance:
        click.echo(f"Production: {balance['production']:.1f}%")
        click.echo(f"Development: {balance['development']:.1f}%")
        click.echo(f"Military: {balance['military']:.1f}%")
    
    # Military balance
    click.echo("\n" + click.style("MILITARY BALANCE", fg='magenta', bold=True))
    click.echo("-"*40)
    
    threat = data['military']['balance']['threat_assessment']
    for player, assessment in list(threat.items())[:5]:
        click.echo(f"{player}: {assessment['level']} (Ratio: {assessment['ratio']})")


def display_comparison(comparisons: list):
    """Display comparison results"""
    click.echo("\n" + "="*70)
    click.echo(click.style("SAVE FILE COMPARISON", fg='cyan', bold=True))
    click.echo("="*70)
    
    # Display basic info
    click.echo("\n" + click.style("Game Information:", fg='yellow'))
    for comp in comparisons:
        click.echo(f"  {comp['file']}: Turn {comp['turn']}, {comp['players']} players")
    
    # Display economic leaders
    click.echo("\n" + click.style("Economic Leaders:", fg='green'))
    for comp in comparisons:
        if comp['economy_rankings']:
            leader = comp['economy_rankings'][0]
            click.echo(f"  {comp['file']}: {leader['player']} (Score: {leader['economic_score']:,})")
    
    # Display military leaders
    click.echo("\n" + click.style("Military Leaders:", fg='red'))
    for comp in comparisons:
        if comp['military_rankings']:
            leader = comp['military_rankings'][0]
            click.echo(f"  {comp['file']}: {leader['player']} (Score: {leader['military_score']:,})")


if __name__ == '__main__':
    cli()