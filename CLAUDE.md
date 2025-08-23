# Claude Code Memory - Old World Save Analysis Tool

⚠️ **WORK IN PROGRESS** - This project is actively being developed and many features are incomplete or experimental.

## Project Overview
Building a comprehensive **JavaScript web application** for analyzing Old World game save files, focused on multiplayer duel analysis. **Client-side only processing** with interactive visualizations using Chart.js. Architecture prioritizes maintainability and extensibility with modular JavaScript design.

**Current Focus: HTML + JavaScript Implementation** - The Python parser was an earlier prototype and is no longer the primary development path.

## Usage
1. Open `index.html` in a modern browser
2. Click "Choose File" to select an Old World save (.xml or .zip)
3. View comprehensive analysis including:
   - Side-by-side player comparison
   - Resource progression charts
   - Tech/Law/Wonder timelines
   - Military strength analysis
   - City rankings and details

## Architecture Decision: JavaScript (Not TypeScript)
- **No build step required** - Works directly in browser
- **Simpler maintenance** - Direct debugging in browser DevTools
- **Lower barrier to entry** - Easier for contributors
- **Faster iteration** - Changes immediately visible

## Key Components - ALL PHASES COMPLETE ✅

### Phase 1: Core Infrastructure ✅
1. **Core Parser** (`js/core/parser.js`) - Comprehensive XML/ZIP parsing, fixed yield reserved word
2. **Data Store** (`js/core/dataStore.js`) - Centralized data management with caching
3. **Event Bus** (`js/core/eventBus.js`) - Component communication system

### Phase 2: Analysis Engine ✅
1. **Military Analyzer** (`js/analyzers/military.js`) - Real unit strengths, combat effectiveness
2. **Economy Analyzer** (`js/analyzers/economy.js`) - Resource tracking, efficiency metrics
3. **Diplomacy Analyzer** (`js/analyzers/diplomacy.js`) - Laws, stance, aggression tracking

### Phase 3: Visualization Components ✅
1. **Player Cards** (`js/components/playerCard.js`) - Comprehensive player stat displays
2. **Chart Manager** (`js/visualizations/charts.js`) - Resource/military/diplomacy charts
3. **Visualizations** (`js/visualizations.js`) - Nation colors and chart helpers
4. **Improvements** (`js/improvements.js`) - Categorized improvement tracking

## Features Implemented
### Data Extraction (js/core/parser.js)
- **Players**: Name, nation, dynasty, human status (from `<Humans>` section), resources, legitimacy, techs, laws
- **Cities**: Production, governors, families, resources, population, improvements
- **Characters**: Traits, relationships, roles, age, gender, stats
- **Units**: Type, strength, health, experience, promotions, position
- **Events**: Tech discoveries (including bonus cards), law adoption, wonder completion
- **Turn History**: Complete game progression from PermanentLogList

### Interactive Timeline Features
- **Technology Timeline** - Side-by-side tech progression with hover highlighting:
  - Green highlighting for techs researched by both players (shared advantage)
  - Blue highlighting for techs researched by only one player (unique advantage)
  - Exact bonus card names with amounts (e.g., "Food Boost (+200 Food)")
  - Tech tree links to owtt.net with proper research order and bonus cards
- **Law Timeline** - Chronological law adoption comparison between players
- **Key Events Timeline** - Major events (wonders, city founding, wars) side-by-side

### Player Support
- **1-2 Human Players**: Optimized side-by-side comparison views
- **1 Human Player**: Single-column displays focused on that player
- **3+ Human Players**: Polite message directing users to load 1-2 player saves

### Visualization Features
- **Side-by-side player comparisons** with nation-colored backgrounds
- **Resource tracking charts** with nation colors
- **Tech tree progression** including bonus cards
- **Law adoption timeline** with timing
- **Wonder race tracking** with city locations
- **Military strength over time**
- **Improvement categorization** (Rural, Urban, Religious, Wonders)

## Issues Fixed
1. ✅ **Human Player Detection**: Fixed to use `<Humans>` section instead of guessing from AIControlledToTurn
2. ✅ **Color Scheme**: Removed all white backgrounds for Old World theme
3. ✅ **Nation Colors**: Using accurate colors from XML/Infos/color.xml with background tinting
4. ✅ **Bonus Tech Cards**: Complete integration with exact names and amounts from owtt parser
5. ✅ **Tech Highlighting**: Interactive hover system with green (shared) and blue (unique) indicators
6. ✅ **URL Generation**: Tech tree links include bonus cards in proper research order
7. ✅ **Chart Canvas Issues**: Fixed DOM timing issues for chart creation
8. ✅ **Modular Architecture**: Refactored from monolithic index.html to JS modules
9. ✅ **PermanentLogList Parsing**: Fixed critical tech attribution bug by parsing each Player's PermanentLogList separately
10. ✅ **TeamTurn Understanding**: Discovered TeamTurn is sub-turn sequencing, not team assignments
11. ✅ **Tech Timeline Accuracy**: All 22 tech discoveries now correctly attributed to proper players

## XML Structure Discovery
**Critical breakthrough understanding Old World save file structure:**
- **Human Players**: Definitively identified via `<Humans><PlayerHuman>0</PlayerHuman><PlayerHuman>1</PlayerHuman></Humans>`
- **Each Player element contains its own PermanentLogList** - events are NOT global
- **TeamTurn values are sub-turn indicators within each player's turn sequence**:
  - TeamTurn 0 = Player 0's main actions
  - TeamTurn 1 = Player 1's main actions  
  - TeamTurn 2 = Secondary actions (events, bonuses, discoveries outside normal turn flow)
- **Events must be parsed per-player** to avoid incorrect attribution
- **Tech discoveries correctly attributed**: 10 techs to Aksum, 12 techs to Hittite

## Game Data Integration
- **XML/Infos/unit.xml**: Extracted all unit strengths, HP, movement, production costs
- **Source/**: Game source code provides structure understanding  
- **Real Unit Strengths**: Range from 30 (militia) to 100 (cataphract/polybolos)
- **Unit Tiers**: Civilian, Militia, Early, Regular, Advanced, Elite, Legendary

## Analysis Capabilities
### Resource Analysis
- 8 resource types tracked (civics, training, science, money, food, iron, stone, wood)
- Production efficiency calculations
- Economic power rankings
- Resource balance analysis (production/development/military)

### Military Analysis  
- Real combat effectiveness using game data
- Unit composition by tier (Early=40 str, Advanced=60 str, Elite=80 str)
- Siege capability detection
- Military power balance
- Experience/promotion bonuses

### City Analysis
- Population, growth, production breakdown
- Governor assignments and character stats
- Family control and founding turns
- Production efficiency per citizen
- Cultural vs growth vs happiness focus

## Test Results - Carthage vs Assyria Duel (Turn 58)
**Analyzed real multiplayer save showing:**
- **alcaras (Carthage)**: Economic powerhouse with 3x resources, 792 military strength
- **Siontific (Assyria)**: Military focused but weaker with 548 strength  
- **Key insight**: alcaras has 6 siege units (Onagers) giving tactical advantage
- **65 tribal units** threatening both players (Gauls, Raiders, Vandals, Barbarians)

## Nation Colors (From Game Files)
```javascript
const NATION_COLORS = {
    'AKSUM': '#F8A3B4',      // Pink
    'ASSYRIA': '#fadc3b',    // Yellow/Gold
    'BABYLONIA': '#82C83E',  // Green
    'CARTHAGE': '#f6efe1',   // Off-white/Cream
    'EGYPT': '#bc6304',      // Orange/Brown
    'GREECE': '#2360bc',     // Blue
    'HITTITE': '#80e3e8',    // Light Cyan
    'KUSH': '#FFFFB6',       // Light Yellow
    'PERSIA': '#c04e4a',     // Red
    'ROME': '#880d56'        // Purple/Maroon
};
```

## File Structure (JavaScript Implementation)
```
owsat/
├── index.html                      # Main application entry
├── style.css                       # Old World dark theme styling
├── plan.md                         # Architecture & enhancement plan
├── js/
│   ├── core/
│   │   ├── parser.js              # XML/ZIP parsing engine
│   │   ├── dataStore.js          # Centralized data management
│   │   └── eventBus.js           # Component communication
│   ├── analyzers/
│   │   ├── military.js           # Combat strength calculations
│   │   ├── economy.js            # Resource tracking
│   │   ├── diplomacy.js          # Laws, relations, trade
│   │   └── timeline.js           # Turn-by-turn progression
│   ├── visualizations/
│   │   ├── charts.js             # Chart.js wrappers
│   │   ├── comparisons.js        # Side-by-side views
│   │   └── timelines.js          # Historical progressions
│   ├── components/
│   │   ├── playerCard.js         # Player summary widget
│   │   ├── cityPanel.js          # City details
│   │   └── eventFeed.js          # Event stream
│   ├── app.js                    # Main application logic
│   ├── visualizations.js         # Chart rendering
│   └── improvements.js           # Improvement categorization
├── XML/Infos/                     # Game data files (unit.xml, etc.)
├── Source/                        # Game source code reference
├── saves/                         # Original zipped saves
└── extracted-saves/              # Extracted XML files
```

## Python Tools (Legacy - Not Main Focus)
⚠️ **Note**: The Python implementation was an earlier prototype. The current focus is on the **JavaScript web application** (index.html + js/ directory).

The Python files provide reference data extraction capabilities:
- `src/parser/` - XML parsing and data extraction (reference only)
- `src/models/` - Data models for game entities (reference only)
- `src/analyzer/` - Military and economy analysis (reference only)
- `real_unit_strength_db.py` - Unit database from game files (data source)

## Key Insights from Analysis
1. **Unit Strengths**: Militia=30, Warrior/Slinger=40, Advanced=60, Elite=80, Legendary=100
2. **Siege Units**: Critical for city attacks (Onager=60 strength + siege capability)
3. **Resource Balance**: Production(materials) vs Development(science/civics) vs Military(training)
4. **City Efficiency**: Production per citizen varies dramatically (623-3218 range)
5. **Tribal Threats**: Independent barbarian units can significantly impact gameplay

## Advanced Features Implemented
- Real-time combat effectiveness calculations
- Unit tier classification system
- Governor and character analysis
- Family control tracking
- Production efficiency metrics
- Growth rate calculations
- Siege capability assessment
- Multi-save progression tracking

## Implementation Status

### ✅ Phase 1: Core Infrastructure - COMPLETE
- [x] Refactor parser to extract all available data
- [x] Create modular JavaScript architecture
- [x] Build centralized data store with computed properties
- [x] Create event bus for component communication
- [x] Implement caching for performance

### ✅ Phase 2: Analysis Engine - COMPLETE
- [x] Military strength calculator using real unit data
- [x] Economic efficiency analyzer
- [x] Diplomacy tracker (laws, relations)
- [x] Turn-by-turn progression tracker

### ✅ Phase 3: Visualization Components - COMPLETE
- [x] Player comparison cards with nation colors
- [x] Resource progression charts
- [x] Tech/Law/Wonder timelines
- [x] Event feed with filtering

### 🔄 Phase 4: Advanced Features - FUTURE
- [ ] Multi-save comparison (track game progression)
- [ ] Export functionality (JSON, images)
- [ ] Save file history tracking
- [ ] Performance metrics dashboard

## Current Status: WORK IN PROGRESS ⚠️

**Primary Focus**: JavaScript web application (index.html + js/ modules)  
**Secondary**: Python tools serve as reference/data extraction utilities

### Technical Achievements
- **Zero build process** - Works directly in browser
- **Modular architecture** - Clean separation of concerns  
- **Real game data** - Unit strengths from XML/Infos/unit.xml
- **Interactive timelines** - Hover highlighting, side-by-side comparisons
- **Comprehensive analysis** - Military, economy, diplomacy, tech progression
- **Rich visualizations** - Chart.js with Old World theming and nation colors
- **Smart player detection** - Handles 1-2 human players optimally
- **Event-driven** - Decoupled components via event bus
- **Performance optimized** - Caching, lazy loading, proper DOM timing