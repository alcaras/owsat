# Old World Save Analysis Tool

⚠️ **WORK IN PROGRESS** - This project is actively being developed and many features are incomplete or experimental.

A comprehensive **JavaScript web application** for analyzing Old World game save files. Extract detailed statistics, compare players, analyze economies and military strength with interactive visualizations - all running **client-side in your browser**.

## Features

- **Browser-Based**: No installation required - works directly in modern web browsers
- **Client-Side Processing**: All analysis happens in your browser, no data uploaded
- **Save File Support**: Load and parse both zipped (.zip) and XML save files
- **Interactive Visualizations**: 
  - Side-by-side player comparisons with nation colors
  - Resource progression charts using Chart.js
  - Technology and law timelines
  - Military strength analysis
- **Multiplayer Focus**: Optimized for 1-2 player duel analysis
- **Real Game Data**: Uses actual unit strengths and game mechanics

## Usage

### Quick Start

1. **Open the app**: Visit https://alcaras.github.io/owsat/ or open `index.html` in a modern browser
2. **Load a save**: Click "Choose File" and select your Old World save file (.xml or .zip)
3. **View analysis**: Explore player comparisons, resource charts, and timeline visualizations

### Local Development

1. Clone this repository:
```bash
git clone https://github.com/alcaras/owsat.git
cd owsat
```

2. Open `index.html` in your browser - no build step required!

### What You'll See

- **Player Overview Cards**: Comprehensive stats for each human player with nation-themed colors
- **Resource Charts**: Track progression of all 8 resource types over time
- **Technology Timeline**: See tech discoveries with bonus cards, hover for shared/unique highlighting
- **Military Analysis**: Real unit strengths, combat effectiveness, siege capabilities
- **City Rankings**: Production efficiency, growth rates, governor assignments

## Project Structure

**Primary Focus: JavaScript Web Application**
```
owsat/
├── index.html                      # 🎯 Main web application
├── style.css                       # Old World themed styling
├── js/
│   ├── core/
│   │   ├── parser.js              # XML/ZIP parsing engine
│   │   ├── dataStore.js          # Centralized data management
│   │   └── eventBus.js           # Component communication
│   ├── analyzers/
│   │   ├── military.js           # Combat calculations
│   │   ├── economy.js            # Resource analysis
│   │   └── diplomacy.js          # Laws & relations
│   ├── visualizations/
│   │   └── charts.js             # Chart.js wrappers
│   └── components/
│       └── playerCard.js         # Player widgets
└── CLAUDE.md                      # Development notes
```

**Legacy Python Tools (Reference Only)**
```
├── src/parser/                    # XML parsing (reference)
├── src/models/                    # Data models (reference) 
├── src/analyzer/                  # Analysis logic (reference)
└── *.py files                     # Python utilities (reference)
```

## Technical Details

### Architecture Highlights
- **Zero Build Process**: Works directly in modern browsers
- **Client-Side Only**: No server required, all processing in JavaScript
- **Modular Design**: Clean separation between parsing, analysis, and visualization
- **Event-Driven**: Decoupled components communicate via event bus
- **Performance Optimized**: Caching, lazy loading, efficient DOM updates

### Data Extraction
- **Players**: Resources, techs, laws, legitimacy, dynasty info
- **Cities**: Production efficiency, governors, families, improvements
- **Units**: Real combat strengths from game data, experience, promotions
- **Timeline**: Tech discoveries, law adoption, wonders, city founding
- **Military**: Combat effectiveness, siege capabilities, unit tiers

### Browser Compatibility
- Tested on Chrome, Firefox, Safari, Edge
- Requires modern JavaScript (ES6+)
- Local file reading support required

## Development Status

⚠️ **Active Development**: Many features are experimental or incomplete
- Core parsing and visualization: Functional
- Advanced features: In progress
- UI/UX polish: Ongoing
- Cross-browser testing: Ongoing

## Contributing

This project is actively evolving. Feel free to:
- Report issues or bugs
- Suggest features or improvements  
- Submit pull requests
- Share save files for testing

## Game Compatibility

- Tested with Old World version 1.0.79004+
- Supports all DLC content and expansions
- Works with modded games (may require adjustments)
- Handles in-progress and completed games

## License

MIT License - free to use, modify, and distribute.

## Acknowledgments

- Built for the Old World community
- Game data structures from Old World by Mohawk Games
- Special thanks to the modding community for documentation
- Inspired by community requests for better save analysis

---

**🎮 This tool is unofficial and not affiliated with Mohawk Games or Old World.**