# Old World Save Analysis Tool

A comprehensive Python tool for analyzing Old World game save files. Extract detailed statistics, compare players, analyze economies and military strength, and generate beautiful HTML reports from your game saves.

## Features

- **Save File Parsing**: Load and parse both zipped and XML save files
- **Comprehensive Analysis**: 
  - Economic analysis (resources, production, city efficiency)
  - Military analysis (unit strength, composition, readiness)
  - Player comparisons and rankings
  - City rankings and production analysis
- **Multiple Output Formats**: JSON, text, and interactive HTML reports
- **Command Line Interface**: Easy-to-use CLI with multiple commands
- **Support for All Game Modes**: Single player, multiplayer, Play by Cloud

## Installation

### Prerequisites

- Python 3.8 or higher
- Git (for cloning the repository)

### Setup

1. Clone or download this repository:
```bash
git clone https://github.com/yourusername/owsat.git
cd owsat
```

2. Create a virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

## Usage

### Basic Commands

#### View Save Summary
Quick overview of a save file:
```bash
python main.py summary path/to/save.xml
# or for zipped saves:
python main.py summary path/to/save.zip
```

#### Analyze Save File
Comprehensive analysis with multiple output formats:
```bash
# Text output (console)
python main.py analyze saves/game.xml

# JSON output
python main.py analyze saves/game.xml --format json -o analysis.json

# HTML report
python main.py analyze saves/game.xml --format html -o report.html
```

#### Generate HTML Report
Create a detailed interactive HTML report:
```bash
python main.py report saves/game.xml -o my_game_report.html
```

#### Compare Multiple Saves
Compare multiple save files to track progression:
```bash
python main.py compare saves/turn10.xml saves/turn20.xml saves/turn30.xml
```

### Example Output

#### Summary Command
```
SAVE FILE SUMMARY
==================================================
Game: Game2091148258
Turn: 27
Mode: HOTSEAT
Map Size: MAPSIZE_TINY

Entities:
  Players: 21
  Cities: 10
  Units: 45
  Characters: 53
  Tiles: 2013
```

#### Analysis Command
```
GAME ANALYSIS RESULTS
============================================================
Game: MyGame
Turn: 75 | Mode: PLAY_BY_CLOUD | Map: MAPSIZE_MEDIUM

ECONOMIC RANKINGS
----------------------------------------
1. Player1: Score 125,432 (Resources: 98,234)
2. Player2: Score 89,123 (Resources: 72,456)

MILITARY RANKINGS
----------------------------------------
1. Player2: Score 15,234 (Units: 45, Strength: 892)
2. Player1: Score 12,456 (Units: 38, Strength: 756)
```

## Project Structure

```
owsat/
│
├── main.py                 # CLI entry point
├── requirements.txt        # Python dependencies
├── README.md              # This file
│
├── src/
│   ├── parser/            # Save file parsing
│   │   ├── save_parser.py # Core XML parser
│   │   └── extractors.py  # Data extraction logic
│   │
│   ├── models/            # Data models
│   │   ├── game.py       # Game state model
│   │   ├── player.py     # Player model
│   │   ├── city.py       # City model
│   │   ├── unit.py       # Unit model
│   │   └── character.py  # Character model
│   │
│   ├── analyzer/          # Analysis modules
│   │   ├── economy.py    # Economic analysis
│   │   └── military.py   # Military analysis
│   │
│   └── visualizer/        # Visualization
│       └── reports.py     # HTML report generator
│
├── saves/                 # Your save files (zipped)
├── extracted-saves/       # Extracted XML files
└── output/               # Generated reports

```

## Analyzed Data

The tool extracts and analyzes:

### Game Information
- Game settings and configuration
- Map size and type
- Victory conditions
- Turn information

### Player Data
- Resources (civics, training, science, money, food, iron, stone, wood)
- Technology progress
- Legitimacy and succession
- Cities and territories
- Victory points

### City Analysis
- Population and growth
- Production efficiency
- Culture and happiness
- Buildings and improvements
- Resource generation

### Military Analysis
- Unit composition and types
- Combat strength and readiness
- Veteran and elite units
- Military balance between players
- Unit positioning

### Economic Analysis
- Resource production and consumption
- City efficiency rankings
- Economic power scores
- Resource distribution
- Trade networks

## HTML Reports

The HTML reports include:
- Interactive charts using Plotly
- Sortable data tables
- Player comparisons
- Resource visualizations
- Military strength distributions
- City rankings
- Economic metrics

## Extending the Tool

The modular architecture makes it easy to add new features:

1. **Add new analyzers**: Create new modules in `src/analyzer/`
2. **Extend data models**: Add fields to models in `src/models/`
3. **Custom extractors**: Extend `src/parser/extractors.py`
4. **New visualizations**: Modify `src/visualizer/reports.py`

## Troubleshooting

### Common Issues

1. **Module not found errors**: Make sure you've activated the virtual environment
2. **XML parsing errors**: Ensure save files are not corrupted
3. **Memory issues with large saves**: The tool handles saves up to 10MB efficiently

### Debug Mode

For detailed logging, set the logging level in `main.py`:
```python
logging.basicConfig(level=logging.DEBUG)
```

## Game Compatibility

Tested with Old World version 1.0.79004
- Supports all DLC content
- Works with modded games
- Handles incomplete/in-progress games

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

MIT License - feel free to use and modify as needed.

## Acknowledgments

- Built for the Old World community
- Uses game data structures from Old World by Mohawk Games
- Special thanks to the modding community for documentation

## Contact

For questions or suggestions, please open an issue on GitHub.

---

**Note**: This tool is unofficial and not affiliated with Mohawk Games or the Old World development team.