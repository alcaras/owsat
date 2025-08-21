# Old World Save Analysis Tool - Architecture & Enhancement Plan

## 📊 Available Data in Save Files

After comprehensive analysis of the save file structure, we've identified the following data sources:

### Core Game Data
- **Players (2)**: Name, nation, dynasty, AI status, resources, legitimacy, techs, laws
- **Cities (15)**: Production, governors, families, resources, population, improvements
- **Characters (89)**: Traits, relationships, roles, age, gender, stats
- **Tiles (3,392)**: Terrain, improvements, units, resources, ownership
- **PermanentLogList**: Complete game history with turn-by-turn events
- **ChatLogList**: Player communications during the game
- **YieldPriceHistory**: Turn-by-turn resource pricing and production data

### Event Types Available
- `TECH_DISCOVERED` - Including bonus cards (e.g., TECH_STONECUTTING_BONUS_STONE)
- `LAW_ADOPTED` - With adoption timing
- `WONDER_COMPLETED` - With city location
- `CITY_FOUNDED` - With tile location
- `WAR_DECLARED` / `PEACE_MADE` - Diplomatic events
- `GOAL_STARTED` / `GOAL_COMPLETED` - Ambitions and objectives
- `CHARACTER` events - Births, deaths, trait gains
- `TRIBE` interactions - Raids, diplomacy, mercenaries
- Military battles and engagements

## 🏗️ Architecture Decision: JavaScript with Modular Design

### Why JavaScript over TypeScript

1. **No build step required** - Works directly in browser, easier deployment
2. **Simpler maintenance** - No compilation, direct debugging in browser DevTools
3. **Lower barrier to entry** - Easier for contributors and modifications
4. **Sufficient for scope** - Type safety not critical for this data visualization tool
5. **Faster iteration** - Changes immediately visible without compilation

### Module Structure

```
owsat/
├── js/
│   ├── core/
│   │   ├── parser.js         # XML parsing engine (✅ COMPLETED)
│   │   ├── dataStore.js      # Centralized data management
│   │   └── eventBus.js       # Component communication
│   │
│   ├── analyzers/
│   │   ├── military.js       # Combat strength, unit analysis
│   │   ├── economy.js        # Resource tracking, efficiency
│   │   ├── diplomacy.js      # Laws, relations, trade
│   │   └── timeline.js       # Turn-by-turn progression
│   │
│   ├── visualizations/
│   │   ├── charts.js         # Chart.js wrappers
│   │   ├── comparisons.js    # Side-by-side views
│   │   └── timelines.js      # Historical progressions
│   │
│   └── components/
│       ├── playerCard.js     # Player summary widget
│       ├── cityPanel.js      # City details
│       └── eventFeed.js      # Event stream
│
├── style/
│   ├── base.css             # Core Old World theme
│   ├── components.css       # Reusable components
│   └── charts.css          # Visualization styles
│
└── index.html               # Main application
```

## 📈 Data Visualization Strategy

### 1. Multiplayer Duel Focus
- Side-by-side player comparisons as primary view
- Synchronized timelines showing parallel progression
- Head-to-head metrics with visual indicators
- Nation-specific colors from game files

### 2. Key Visualizations

#### Resource Tracking (Line Charts)
- Legitimacy over time
- Orders/turn capacity
- Science/Culture/Training production
- Material resources (Food, Iron, Wood, Stone)
- Military strength progression

#### Comparative Analysis (Bar/Radar Charts)
- Tech tree progression comparison
- Law adoption timelines
- Wonder construction race
- City development metrics
- Unit composition breakdown

#### Timeline Views
- Turn-by-turn event feed with filtering
- Tech/Law/Wonder adoption timeline
- Military engagement history
- Character dynasty trees

### 3. Interactive Features
- Hover for detailed tooltips
- Click to drill down into specifics
- Filter by time range/event type
- Export charts as images
- Multi-save comparison

## 🔧 Implementation Phases

### Phase 1: Core Infrastructure ⚡ (IN PROGRESS)
- [x] Refactor parser to extract all available data
- [ ] Build centralized data store with computed properties
- [ ] Create event bus for component communication
- [ ] Implement caching for performance

### Phase 2: Analysis Engine
- [ ] Military strength calculator using real unit data
- [ ] Economic efficiency analyzer
- [ ] Diplomacy tracker (laws, relations)
- [ ] Turn-by-turn progression tracker

### Phase 3: Visualization Components
- [ ] Player comparison cards with nation colors
- [ ] Resource progression charts
- [ ] Tech/Law/Wonder timelines
- [ ] Event feed with filtering

### Phase 4: Advanced Features
- [ ] Multi-save comparison (track game progression)
- [ ] Export functionality (JSON, images)
- [ ] Save file history tracking
- [ ] Performance metrics dashboard

## 🎨 UI/UX Enhancements

### Theme Consistency
- Use actual nation colors from game files (XML/Infos/color.xml)
- Dark brown/gold Old World aesthetic throughout
- No white backgrounds - all dark themed
- Consistent border patterns for player differentiation

### Nation Colors (from game files)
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

### Responsive Design
- Mobile-friendly layouts
- Collapsible sections for complex data
- Progressive disclosure of information
- Touch-friendly interactions

## 🚀 Immediate Actions

1. **Extract missing turn-by-turn data** from YieldPriceHistory
2. **Parse character relationships** for dynasty visualization
3. **Implement real unit strength calculations** from game XML
4. **Add production chain analysis** from city/tile data
5. **Create victory condition tracker** from game objectives

## 📊 New Data Insights to Surface

### Economic Analysis
- **Production Efficiency**: Output per citizen per city
- **Resource Balance**: Production vs Development vs Military spending
- **Trade Networks**: Resource flow between cities
- **Growth Rates**: City expansion patterns

### Military Intelligence
- **Unit Readiness**: Health, experience, positioning
- **Combat Effectiveness**: Real strength using game formulas
- **Siege Capability**: Specialized unit availability
- **Threat Assessment**: Tribal unit concentrations

### Diplomatic Insights
- **Tech Velocity**: Discoveries per 10 turns
- **Law Synergies**: Complementary law combinations
- **Wonder Race**: Competitive advantage tracking
- **Alliance Networks**: Relationship mapping

### Character Impact
- **Governor Effectiveness**: City output with different governors
- **Dynasty Strength**: Family power dynamics
- **Trait Distribution**: Character optimization
- **Succession Planning**: Heir quality assessment

## 🔄 Data Flow Architecture

```
Save File (XML/ZIP)
    ↓
Parser (parser.js)
    ↓
Data Store (dataStore.js)
    ↓                    ↘
Analyzers              Event Bus
    ↓                    ↙
Computed Metrics
    ↓
Visualizations
    ↓
Interactive UI
```

## 🎯 Success Metrics

- **Performance**: Parse and display results in <3 seconds
- **Accuracy**: 100% match with in-game values
- **Completeness**: Extract all available data types
- **Usability**: Intuitive navigation without documentation
- **Maintainability**: New features addable in <1 hour

## 🛠️ Technical Considerations

### Browser Compatibility
- Target modern browsers (Chrome, Firefox, Safari, Edge)
- ES6+ JavaScript features
- CSS Grid and Flexbox for layouts
- Canvas/SVG for visualizations

### Performance Optimization
- Lazy loading for large datasets
- Virtual scrolling for long lists
- Web Workers for heavy calculations
- IndexedDB for save file caching

### Data Security
- All processing client-side
- No server uploads required
- Local storage for preferences
- Export-only data flow

## 📝 Next Steps

1. Complete Phase 1 infrastructure
2. Build core analyzers (military, economy)
3. Create initial visualizations
4. User testing with real save files
5. Iterate based on feedback

This architecture provides a solid foundation for comprehensive Old World save analysis while maintaining simplicity and extensibility.