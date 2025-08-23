/**
 * City Founding Timeline Component
 * 
 * Displays side-by-side comparison of city founding times between players,
 * similar to the existing tech timeline functionality.
 */

class CityFoundingTimeline {
    constructor() {
        this.container = null;
    }

    /**
     * Create and display the city founding timeline
     * @param {Object} data - Parsed save file data
     * @param {string} containerId - ID of the container element
     */
    createTimeline(data, containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error(`Container ${containerId} not found`);
            return;
        }

        const humanPlayers = data.players.filter(p => p.isHuman);
        
        if (humanPlayers.length === 0) {
            this.container.innerHTML = '<p>No human players found</p>';
            return;
        }

        // Get city founding history from the data
        const cityFoundingHistory = this.extractCityFoundingHistory(data);
        
        if (cityFoundingHistory.length === 0) {
            this.container.innerHTML = '<p>No city founding events found</p>';
            return;
        }

        // Create timeline HTML
        const timelineHTML = this.createTimelineHTML(humanPlayers, cityFoundingHistory, data);
        this.container.innerHTML = timelineHTML;

        // Add event listeners for interactivity
        this.addEventListeners(data);
    }

    /**
     * Extract city founding history from parsed data
     * @param {Object} data - Parsed save file data
     * @returns {Array} Array of city founding events
     */
    extractCityFoundingHistory(data) {
        const cityFoundings = [];
        
        // Debug logging to understand data structure
        console.log('City founding debug - full data keys:', Object.keys(data));
        console.log('City founding debug - data structure:', {
            hasHistory: !!data.history,
            hasHistoryCities: !!(data.history && data.history.cities),
            historyCitiesLength: data.history?.cities?.length || 0,
            hasEvents: !!data.events,
            hasPermanentEvents: !!(data.events && data.events.permanent),
            permanentEventsLength: data.events?.permanent?.length || 0,
            cityFoundedEventsCount: data.events?.permanent?.filter(e => e.type === 'CITY_FOUNDED').length || 0,
            hasCities: !!data.cities,
            citiesLength: data.cities?.length || 0,
            hasTechHistory: !!data.techHistory,
            techHistoryLength: data.techHistory?.length || 0,
            hasEventLog: !!data.eventLog,
            eventLogLength: data.eventLog?.length || 0
        });
        
        // Also check event log for city founding events
        if (data.eventLog && Array.isArray(data.eventLog)) {
            console.log('Found eventLog with', data.eventLog.length, 'total events');
            const cityEvents = data.eventLog.filter(e => 
                e.text && (
                    e.text.includes('founded') || 
                    e.text.includes('city') || 
                    e.text.includes('captured') ||
                    e.text.includes('razed')
                )
            );
            console.log('City-related events in eventLog:', cityEvents.slice(0, 10)); // Show first 10
        }
        
        // Primary source: Use the cities data directly (most reliable)
        if (data.cities && Array.isArray(data.cities)) {
            console.log('Found cities data with', data.cities.length, 'cities');
            console.log('Sample city:', data.cities[0]);
            console.log('Sample city family info:', data.cities[0]?.family);
            
            const citiesAsFoundings = data.cities
                .filter(city => city.founded !== undefined && city.playerId !== undefined)
                .map(city => ({
                    tileId: city.tileId || city.id || 'unknown',
                    turn: city.founded,
                    player: city.playerId,
                    name: this.cleanCityName(city.name) || 'Unknown City',
                    text: `${this.cleanCityName(city.name) || 'City'} founded`,
                    isCapital: city.isCapital || false,
                    family: city.family || null,
                    familyType: this.getFamilyType(city.family)
                }));
            
            console.log('Converted cities to foundings:', citiesAsFoundings.length);
            console.log('Cities by player:', citiesAsFoundings.reduce((acc, city) => {
                if (!acc[city.player]) acc[city.player] = [];
                acc[city.player].push(city.name);
                return acc;
            }, {}));
            cityFoundings.push(...citiesAsFoundings);
        }
        
        // Secondary source: Extract from event log (for cities that were founded but later captured/destroyed)
        if (data.eventLog && Array.isArray(data.eventLog)) {
            console.log('Searching eventLog for additional city founding events...');
            
            // Search for various city-related events
            const cityEvents = data.eventLog.filter(e => 
                e.text && e.player >= 0 && (
                    e.text.toLowerCase().includes('founded') ||
                    e.text.toLowerCase().includes('establish') ||
                    e.text.toLowerCase().includes('captured') ||
                    e.text.toLowerCase().includes('razed') ||
                    e.text.toLowerCase().includes('city') ||
                    e.type === 'CITY_FOUNDED' ||
                    e.type === 'CITY_CAPTURED' ||
                    e.type === 'CITY_RAZED'
                )
            );
            
            console.log('Found city-related events in eventLog:', cityEvents);
            
            // Look for founding events
            const foundingEvents = cityEvents.filter(e => 
                e.text && (
                    e.text.toLowerCase().includes('founded') ||
                    e.text.toLowerCase().includes('establish') ||
                    e.type === 'CITY_FOUNDED'
                )
            );
            
            console.log('Potential founding events:', foundingEvents);
            
            foundingEvents.forEach(event => {
                const cityName = this.extractCityNameFromEvent(event.text);
                console.log(`Trying to extract city from: "${event.text}" -> "${cityName}"`);
                
                if (cityName && event.turn && event.player !== undefined) {
                    // Check if this city is already in our list (from existing cities data)
                    const alreadyExists = cityFoundings.some(c => 
                        c.name === cityName || 
                        c.name.toLowerCase() === cityName.toLowerCase()
                    );
                    
                    if (!alreadyExists) {
                        // Check if city was later captured/destroyed
                        const captureEvents = cityEvents.filter(e => 
                            e.text && e.turn > event.turn && (
                                e.text.toLowerCase().includes('captured') ||
                                e.text.toLowerCase().includes('razed') ||
                                e.text.toLowerCase().includes(cityName.toLowerCase())
                            )
                        );
                        
                        const wasCaptured = captureEvents.length > 0;
                        
                        cityFoundings.push({
                            tileId: 'unknown',
                            turn: event.turn,
                            player: event.player,
                            name: cityName,
                            text: wasCaptured ? `${cityName} founded (captured/destroyed later)` : `${cityName} founded`,
                            isCapital: false,
                            family: null,
                            familyType: 'Unknown',
                            wasCaptured: wasCaptured
                        });
                        console.log(`Added ${wasCaptured ? 'captured' : 'founded'} city: ${cityName} (Player ${event.player}, Turn ${event.turn})`);
                    }
                }
            });
        }

        // Remove duplicates and sort by turn
        const uniqueFoundings = cityFoundings
            .filter((city, index, arr) => 
                arr.findIndex(c => c.tileId === city.tileId && c.player === city.player) === index
            )
            .sort((a, b) => a.turn - b.turn);

        console.log('Final unique city foundings:', uniqueFoundings);
        return uniqueFoundings;
    }

    /**
     * Extract city name from event text
     * @param {string} text - Event text from the log
     * @returns {string} City name or empty string
     */
    extractCityNameFromText(text) {
        if (!text) return '';
        
        // Look for city name in various text formats
        const patterns = [
            />([^<]+)<\/link>/,  // <link>CityName</link>
            /city of ([^\.]+)/i, // "city of CityName"
            /founded ([^\.]+)/i,  // "founded CityName"
            /([A-Z][a-zA-Z\s]+) is founded/i // "CityName is founded"
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                return match[1].trim();
            }
        }

        return '';
    }

    /**
     * Extract city name from event log text (more aggressive parsing)
     * @param {string} text - Event text from the event log
     * @returns {string} City name or empty string
     */
    extractCityNameFromEvent(text) {
        if (!text) return '';
        
        console.log('Parsing city name from event:', text);
        
        // Try the standard patterns first
        let cityName = this.extractCityNameFromText(text);
        if (cityName) {
            return this.cleanCityName(cityName);
        }
        
        // More aggressive patterns for event log
        const patterns = [
            /founded\s+([A-Z_]+)/i,  // "founded CITY_NAME"
            /([A-Z_]+)\s+founded/i,  // "CITY_NAME founded"
            /city\s+([A-Z_]+)/i,     // "city CITY_NAME"
            /([A-Z][A-Z_]+)\s+was\s+founded/i // "CITY_NAME was founded"
        ];

        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const rawName = match[1].trim();
                console.log('Found potential city name:', rawName);
                return this.cleanCityName(rawName);
            }
        }

        return '';
    }

    /**
     * Clean city name from game format
     * @param {string} name - Raw city name from game
     * @returns {string} Cleaned city name
     */
    cleanCityName(name) {
        if (!name) return '';
        
        // Remove CITYNAME_ prefix if present and convert to proper case
        let cleaned = name.replace(/^CITYNAME_/, '');
        
        // Convert from all caps to proper case (first letter upper, rest lower)
        return cleaned.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
    }

    /**
     * Get family type from family ID
     * @param {string} familyId - Family ID from game data
     * @returns {string} Family type description
     */
    getFamilyType(familyId) {
        if (!familyId) return '';
        
        // Family type mapping from actual game files (family.xml + familyClass.xml)
        const familyTypes = {
            // Assyria families
            'FAMILY_SARGONID': 'Champions',
            'FAMILY_TUDIYA': 'Hunters',
            'FAMILY_ADASI': 'Patrons',
            'FAMILY_ERISHUM': 'Clerics',
            
            // Babylonia families
            'FAMILY_KASSITE': 'Hunters',
            'FAMILY_CHALDEAN': 'Artisans',
            'FAMILY_ISIN': 'Traders',
            'FAMILY_AMORITE': 'Sages',
            
            // Carthage families
            'FAMILY_BARCID': 'Riders',
            'FAMILY_MAGONID': 'Artisans',
            'FAMILY_HANNONID': 'Traders',
            'FAMILY_DIDONIAN': 'Statesmen',
            
            // Egypt families
            'FAMILY_RAMESSIDE': 'Riders',
            'FAMILY_SAITE': 'Landowners',
            'FAMILY_AMARNA': 'Clerics',
            'FAMILY_THUTMOSID': 'Sages',
            
            // Greece families
            'FAMILY_ARGEAD': 'Champions',
            'FAMILY_CYPSELID': 'Artisans',
            'FAMILY_SELEUCID': 'Patrons',
            'FAMILY_ALCMAEONID': 'Sages',
            
            // Persia families
            'FAMILY_SASANID': 'Clerics',
            'FAMILY_MIHRANID': 'Hunters',
            'FAMILY_ARSACID': 'Riders',
            'FAMILY_ACHAEMENID': 'Statesmen',
            
            // Rome families
            'FAMILY_FABIUS': 'Champions',
            'FAMILY_CLAUDIUS': 'Landowners',
            'FAMILY_VALERIUS': 'Patrons',
            'FAMILY_JULIUS': 'Statesmen',
            
            // Hittite families
            'FAMILY_KUSSARAN': 'Riders',
            'FAMILY_NENASSAN': 'Landowners',
            'FAMILY_ZALPUWAN': 'Patrons',
            'FAMILY_HATTUSAN': 'Traders',
            
            // Kush families
            'FAMILY_YAM': 'Hunters',
            'FAMILY_IRTJET': 'Artisans',
            'FAMILY_WAWAT': 'Traders',
            'FAMILY_SETJU': 'Landowners',
            
            // Aksum families
            'FAMILY_AKSUM_AGAW': 'Champions',
            'FAMILY_AKSUM_AGAZI': 'Traders',
            'FAMILY_AKSUM_TIGRAYAN': 'Clerics',
            'FAMILY_AKSUM_BARYA': 'Patrons'
        };
        
        return familyTypes[familyId] || 'Unknown';
    }

    /**
     * Create the HTML structure for the timeline
     * @param {Array} players - Human players
     * @param {Array} cityFoundings - City founding events
     * @param {Object} data - Full parsed data
     * @returns {string} HTML string
     */
    createTimelineHTML(players, cityFoundings, data) {
        if (players.length === 2) {
            // Side-by-side comparison for 2 players (like laws)
            return this.createTwoPlayerTable(players, cityFoundings, data);
        } else {
            // Multi-column table for 3+ players
            return this.createSinglePlayerTable(players, cityFoundings, data);
        }
    }

    /**
     * Create side-by-side table for 2 players (like laws timeline)
     */
    createTwoPlayerTable(players, cityFoundings, data) {
        const [p0, p1] = players;
        const p0Color = this.getPlayerColor(p0, data);
        const p1Color = this.getPlayerColor(p1, data);
        const p0Cities = cityFoundings.filter(c => c.player === p0.id);
        const p1Cities = cityFoundings.filter(c => c.player === p1.id);
        
        // Get all turns where cities were founded (including neutral/barbarian cities that might have been founded by players)
        const allTurns = [...new Set(cityFoundings.map(c => c.turn))].sort((a, b) => a - b);
        
        let html = `
            <p style="font-size: 0.9em; color: #c9b59b; margin-bottom: 15px; font-style: italic;">
                🏙️ City founding for both players side-by-side
            </p>
            <table class="tech-table" style="table-layout: fixed !important; width: auto !important;">
                <thead>
                    <tr>
                        <th style="width: 80px; background: rgba(128, 128, 128, 0.3);">Turn</th>
                        <th style="width: 300px; color: ${p0Color}; background: rgba(${this.hexToRgb(p0Color)}, 0.15);">${p0.name}</th>
                        <th style="width: 300px; color: ${p1Color}; background: rgba(${this.hexToRgb(p1Color)}, 0.15);">${p1.name}</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        allTurns.forEach(turn => {
            const p0CitiesThisTurn = p0Cities.filter(c => c.turn === turn);
            const p1CitiesThisTurn = p1Cities.filter(c => c.turn === turn);
            const neutralCitiesThisTurn = cityFoundings.filter(c => c.turn === turn && c.player !== p0.id && c.player !== p1.id);
            
            if (p0CitiesThisTurn.length > 0 || p1CitiesThisTurn.length > 0 || neutralCitiesThisTurn.length > 0) {
                html += '<tr>';
                html += `<td style="text-align: center; font-weight: bold;">${turn}</td>`;
                
                // Player 0 cities
                html += `<td style="background: rgba(${this.hexToRgb(p0Color)}, 0.1);">`;
                p0CitiesThisTurn.forEach(city => {
                    const capitalIcon = city.isCapital ? ' 👑' : '';
                    const familyInfo = city.familyType && city.familyType !== 'Unknown' ? `(${city.familyType}) ` : '';
                    const capturedIcon = city.wasCaptured ? ' 💀' : '';
                    html += `<div style="margin: 2px 0; ${city.wasCaptured ? 'opacity: 0.7; text-decoration: line-through;' : ''}">${familyInfo}${city.name}${capitalIcon}${capturedIcon}</div>`;
                });
                
                // Add neutral cities to player 0 column if it's empty
                if (p0CitiesThisTurn.length === 0 && neutralCitiesThisTurn.length > 0) {
                    neutralCitiesThisTurn.forEach(city => {
                        const familyInfo = city.familyType && city.familyType !== 'Unknown' ? `(${city.familyType}) ` : '';
                        html += `<div style="margin: 2px 0; opacity: 0.8; font-style: italic; color: #888;">${familyInfo}${city.name} ⚪ (Neutral)</div>`;
                    });
                } else if (p0CitiesThisTurn.length === 0) {
                    html += '<span class="tech-empty">—</span>';
                }
                html += '</td>';
                
                // Player 1 cities
                html += `<td style="background: rgba(${this.hexToRgb(p1Color)}, 0.1);">`;
                p1CitiesThisTurn.forEach(city => {
                    const capitalIcon = city.isCapital ? ' 👑' : '';
                    const familyInfo = city.familyType && city.familyType !== 'Unknown' ? `(${city.familyType}) ` : '';
                    const capturedIcon = city.wasCaptured ? ' 💀' : '';
                    html += `<div style="margin: 2px 0; ${city.wasCaptured ? 'opacity: 0.7; text-decoration: line-through;' : ''}">${familyInfo}${city.name}${capitalIcon}${capturedIcon}</div>`;
                });
                
                // Add neutral cities to player 1 column if player 0 column was not empty and player 1 is empty
                if (p1CitiesThisTurn.length === 0 && neutralCitiesThisTurn.length > 0 && p0CitiesThisTurn.length > 0) {
                    neutralCitiesThisTurn.forEach(city => {
                        const familyInfo = city.familyType && city.familyType !== 'Unknown' ? `(${city.familyType}) ` : '';
                        html += `<div style="margin: 2px 0; opacity: 0.8; font-style: italic; color: #888;">${familyInfo}${city.name} ⚪ (Neutral)</div>`;
                    });
                } else if (p1CitiesThisTurn.length === 0) {
                    html += '<span class="tech-empty">—</span>';
                }
                html += '</td>';
                
                html += '</tr>';
            }
        });
        
        html += `
                </tbody>
            </table>
        `;
        
        return html;
    }

    /**
     * Create single-column table for multiple players
     */
    createSinglePlayerTable(players, cityFoundings, data) {
        // Get all turns where cities were founded
        const allTurns = [...new Set(cityFoundings.map(c => c.turn))].sort((a, b) => a - b);
        
        let html = `
            <p style="font-size: 0.9em; color: #c9b59b; margin-bottom: 15px; font-style: italic;">
                🏙️ City founding timeline for all players
            </p>
            <table class="tech-table" style="table-layout: fixed !important; width: auto !important;">
                <thead>
                    <tr>
                        <th style="width: 80px; background: rgba(128, 128, 128, 0.3);">Turn</th>
        `;
        
        // Add player columns
        players.forEach(player => {
            const playerColor = this.getPlayerColor(player, data);
            html += `<th style="width: 300px; color: ${playerColor}; background: rgba(${this.hexToRgb(playerColor)}, 0.15);">${player.name}</th>`;
        });
        
        html += `
                    </tr>
                </thead>
                <tbody>
        `;
        
        // Add rows for each turn
        allTurns.forEach(turn => {
            const hasFoundingThisTurn = players.some(player => 
                cityFoundings.some(c => c.turn === turn && c.player === player.id)
            ) || cityFoundings.some(c => c.turn === turn && !players.find(p => p.id === c.player)); // Include neutral cities
            
            if (hasFoundingThisTurn) {
                html += '<tr>';
                html += `<td style="text-align: center; font-weight: bold;">${turn}</td>`;
                
                // Add cities for each player this turn
                players.forEach(player => {
                    const playerCitiesThisTurn = cityFoundings.filter(c => c.turn === turn && c.player === player.id);
                    const playerColor = this.getPlayerColor(player, data);
                    html += `<td style="background: rgba(${this.hexToRgb(playerColor)}, 0.1);">`;
                    if (playerCitiesThisTurn.length > 0) {
                        playerCitiesThisTurn.forEach(city => {
                            const capitalIcon = city.isCapital ? ' 👑' : '';
                            const familyInfo = city.familyType && city.familyType !== 'Unknown' ? `(${city.familyType}) ` : '';
                            const capturedIcon = city.wasCaptured ? ' 💀' : '';
                            html += `<div style="margin: 2px 0; ${city.wasCaptured ? 'opacity: 0.7; text-decoration: line-through;' : ''}">${familyInfo}${city.name}${capitalIcon}${capturedIcon}</div>`;
                        });
                    } else {
                        html += '<span class="tech-empty">—</span>';
                    }
                    html += '</td>';
                });
                
                // Add neutral cities in a separate column or note if there are any this turn
                const neutralCitiesThisTurn = cityFoundings.filter(c => c.turn === turn && !players.find(p => p.id === c.player));
                if (neutralCitiesThisTurn.length > 0) {
                    // Find the first empty player column and add neutral cities there
                    // For now, just log them - in a future update we could add a dedicated neutral column
                    console.log(`Neutral cities founded on turn ${turn}:`, neutralCitiesThisTurn.map(c => c.name));
                }
                
                html += '</tr>';
            }
        });
        
        html += `
                </tbody>
            </table>
        `;
        
        return html;
    }

    /**
     * Get player color for styling
     * @param {Object} player - Player object
     * @param {Object} data - Full game data
     * @returns {string} CSS color value
     */
    getPlayerColor(player, data) {
        // Use nation colors if available
        const nationColors = {
            'AKSUM': '#F8A3B4',
            'ASSYRIA': '#fadc3b',
            'BABYLONIA': '#82C83E',
            'CARTHAGE': '#f6efe1',
            'EGYPT': '#bc6304',
            'GREECE': '#2360bc',
            'HITTITE': '#80e3e8',
            'KUSH': '#FFFFB6',
            'PERSIA': '#c04e4a',
            'ROME': '#880d56'
        };
        
        return nationColors[player.nation] || '#888888';
    }

    /**
     * Convert hex color to RGB values for transparency
     * @param {string} hex - Hex color string
     * @returns {string} RGB values (e.g., "255, 255, 255")
     */
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (!result) return '128, 128, 128'; // Default gray
        
        const r = parseInt(result[1], 16);
        const g = parseInt(result[2], 16);
        const b = parseInt(result[3], 16);
        
        return `${r}, ${g}, ${b}`;
    }

    /**
     * Add event listeners for interactivity
     * @param {Object} data - Game data for tooltips
     */
    addEventListeners(data) {
        // For table-style display, add hover effects to table cells if needed
        const tableCells = this.container.querySelectorAll('td');
        
        tableCells.forEach(cell => {
            if (cell.textContent.trim() !== '—' && cell.textContent.trim() !== '') {
                cell.addEventListener('mouseenter', (e) => {
                    // Add subtle hover effect
                    e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                });
                
                cell.addEventListener('mouseleave', (e) => {
                    e.target.style.backgroundColor = '';
                });
            }
        });
    }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
    window.CityFoundingTimeline = CityFoundingTimeline;
}