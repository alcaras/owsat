/**
 * Centralized data store for Old World save analysis
 * Manages all game data with computed properties and caching
 */

class DataStore {
    constructor() {
        this.reset();
        this.listeners = new Map();
        this.cache = new Map();
    }

    reset() {
        // Core game data
        this.gameData = null;
        this.players = [];
        this.cities = [];
        this.characters = [];
        this.tiles = [];
        this.units = [];
        
        // Historical data
        this.techHistory = [];
        this.lawHistory = [];
        this.wonderHistory = [];
        this.eventHistory = [];
        this.yieldHistory = [];
        
        // Clear cache
        if (this.cache) {
            this.cache.clear();
        }
    }

    /**
     * Load data from parser
     */
    loadFromParser(parserData) {
        this.reset();
        
        // Store raw data
        this.gameData = parserData.game || parserData.gameData || {};
        this.players = parserData.players || [];
        this.cities = parserData.cities || [];
        this.characters = parserData.characters || [];
        this.tiles = parserData.tiles || [];
        this.units = parserData.units || [];
        
        // Store historical data
        if (parserData.history) {
            this.techHistory = parserData.history.tech || [];
            this.lawHistory = parserData.history.laws || [];
            this.wonderHistory = parserData.history.wonders || [];
            this.eventHistory = parserData.events?.permanent || [];
        } else {
            this.techHistory = parserData.techHistory || [];
            this.lawHistory = parserData.lawHistory || [];
            this.wonderHistory = parserData.wonderHistory || [];
            this.eventHistory = parserData.eventHistory || [];
        }
        // Convert turnData format to yieldHistory format for charts
        this.yieldHistory = this._convertTurnDataToYieldHistory(parserData.turnData || parserData.yieldHistory || []);
        
        // Compute derived data
        this._computeDerivedData();
        
        // Notify listeners
        this._notify('dataLoaded', this.getSummary());
    }

    /**
     * Compute derived data and relationships
     */
    _computeDerivedData() {
        // Link cities to players
        this.cities.forEach(city => {
            const player = this.getPlayerById(city.player);
            if (player) {
                if (!player.cities) player.cities = [];
                player.cities.push(city.id);
            }
        });
        
        // Link units to players
        this.units.forEach(unit => {
            const player = this.getPlayerById(unit.player);
            if (player) {
                if (!player.units) player.units = [];
                player.units.push(unit.id);
            }
        });
        
        // Link characters to players and cities
        this.characters.forEach(char => {
            const player = this.getPlayerById(char.player);
            if (player) {
                if (!player.characters) player.characters = [];
                player.characters.push(char.id);
            }
            
            // Link governors to cities
            if (char.job === 'GOVERNOR') {
                const city = this.cities.find(c => c.governor === char.id);
                if (city) {
                    char.governorOf = city.id;
                }
            }
        });
        
        // Compute player metrics
        this.players.forEach(player => {
            player.metrics = this._computePlayerMetrics(player);
        });
    }

    /**
     * Compute metrics for a player
     */
    _computePlayerMetrics(player) {
        const cacheKey = `playerMetrics_${player.id}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }
        
        const metrics = {
            // City metrics
            cityCount: player.cities ? player.cities.length : 0,
            totalPopulation: 0,
            averageCultureLevel: 0,
            
            // Military metrics
            unitCount: player.units ? player.units.length : 0,
            militaryUnits: 0,
            totalMilitaryStrength: 0,
            siegeUnits: 0,
            navalUnits: 0,
            
            // Resource metrics
            totalYields: {},
            productionEfficiency: 0,
            
            // Progress metrics
            techsDiscovered: 0,
            bonusCardsEarned: 0,
            lawsAdopted: 0,
            wondersBuilt: 0
        };
        
        // Calculate city metrics
        if (player.cities) {
            player.cities.forEach(cityId => {
                const city = this.getCityById(cityId);
                if (city) {
                    metrics.totalPopulation += city.population || 0;
                    metrics.averageCultureLevel += city.cultureLevel || 0;
                }
            });
            
            if (metrics.cityCount > 0) {
                metrics.averageCultureLevel /= metrics.cityCount;
            }
        }
        
        // Calculate military metrics
        if (player.units) {
            player.units.forEach(unitId => {
                const unit = this.getUnitById(unitId);
                if (unit) {
                    if (unit.unitCategory === 'MILITARY') {
                        metrics.militaryUnits++;
                        metrics.totalMilitaryStrength += unit.strength || 0;
                        
                        if (unit.traits && unit.traits.includes('SIEGE')) {
                            metrics.siegeUnits++;
                        }
                        if (unit.traits && unit.traits.includes('NAVAL')) {
                            metrics.navalUnits++;
                        }
                    }
                }
            });
        }
        
        // Calculate resource totals
        const resources = player.resources || {};
        metrics.totalYields = {
            civics: resources.civics || 0,
            training: resources.training || 0,
            science: resources.science || 0,
            money: resources.money || 0,
            food: resources.food || 0,
            iron: resources.iron || 0,
            stone: resources.stone || 0,
            wood: resources.wood || 0
        };
        
        // Calculate production efficiency
        if (metrics.totalPopulation > 0) {
            const totalProduction = Object.values(metrics.totalYields)
                .reduce((sum, val) => sum + val, 0);
            metrics.productionEfficiency = totalProduction / metrics.totalPopulation;
        }
        
        // Count discoveries and achievements
        metrics.techsDiscovered = this.techHistory
            .filter(t => t.player === player.id && !t.isBonus).length;
        metrics.bonusCardsEarned = this.techHistory
            .filter(t => t.player === player.id && t.isBonus).length;
        metrics.lawsAdopted = this.lawHistory
            .filter(l => l.player === player.id).length;
        metrics.wondersBuilt = this.wonderHistory
            .filter(w => w.player === player.id).length;
        
        // Cache the result
        this.cache.set(cacheKey, metrics);
        
        return metrics;
    }

    /**
     * Get player by ID
     */
    getPlayerById(playerId) {
        return this.players.find(p => p.id === playerId);
    }

    /**
     * Get city by ID
     */
    getCityById(cityId) {
        return this.cities.find(c => c.id === cityId);
    }

    /**
     * Get unit by ID
     */
    getUnitById(unitId) {
        return this.units.find(u => u.id === unitId);
    }

    /**
     * Get character by ID
     */
    getCharacterById(charId) {
        return this.characters.find(c => c.id === charId);
    }

    /**
     * Get human players
     */
    getHumanPlayers() {
        return this.players.filter(p => p.isHuman);
    }

    /**
     * Get AI players
     */
    getAIPlayers() {
        return this.players.filter(p => !p.isHuman);
    }

    /**
     * Get player comparison data
     */
    getPlayerComparison() {
        const humanPlayers = this.getHumanPlayers();
        
        return humanPlayers.map(player => ({
            id: player.id,
            name: player.name,
            nation: player.nation,
            dynasty: player.dynasty,
            isHuman: player.isHuman,
            metrics: player.metrics,
            resources: player.resources,
            legitimacy: player.legitimacy,
            currentTech: player.techResearching,
            currentCivic: player.civicResearching
        }));
    }

    /**
     * Get resource history for charting
     */
    getResourceHistory(playerId, resourceType) {
        const cacheKey = `resourceHistory_${playerId}_${resourceType}`;
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }
        
        // Ensure yieldHistory is an array before filtering
        const yieldData = Array.isArray(this.yieldHistory) ? this.yieldHistory : [];
        const history = yieldData
            .filter(y => y && y.player === playerId && y[resourceType] !== undefined)
            .map(y => ({
                turn: y.turn,
                value: y[resourceType]
            }))
            .sort((a, b) => a.turn - b.turn);
        
        this.cache.set(cacheKey, history);
        return history;
    }

    /**
     * Get tech progression
     */
    getTechProgression(playerId) {
        return this.techHistory
            .filter(t => t.player === playerId)
            .sort((a, b) => a.turn - b.turn);
    }

    /**
     * Get law progression
     */
    getLawProgression(playerId) {
        return this.lawHistory
            .filter(l => l.player === playerId)
            .sort((a, b) => a.turn - b.turn);
    }

    /**
     * Get wonder timeline
     */
    getWonderTimeline() {
        return this.wonderHistory
            .map(w => {
                const player = this.getPlayerById(w.player);
                const city = this.getCityById(w.cityId);
                return {
                    ...w,
                    playerName: player ? player.name : 'Unknown',
                    cityName: city ? city.name : 'Unknown'
                };
            })
            .sort((a, b) => a.turn - b.turn);
    }

    /**
     * Get military balance
     */
    getMilitaryBalance() {
        const balance = {};
        
        this.players.forEach(player => {
            balance[player.id] = {
                name: player.name,
                nation: player.nation,
                militaryStrength: player.metrics.totalMilitaryStrength,
                militaryUnits: player.metrics.militaryUnits,
                siegeUnits: player.metrics.siegeUnits,
                navalUnits: player.metrics.navalUnits
            };
        });
        
        return balance;
    }

    /**
     * Get city rankings
     */
    getCityRankings() {
        return this.cities
            .map(city => {
                const player = this.getPlayerById(city.player);
                const governor = city.governor ? this.getCharacterById(city.governor) : null;
                
                return {
                    id: city.id,
                    name: city.name,
                    player: player ? player.name : 'Unknown',
                    nation: player ? player.nation : 'Unknown',
                    population: city.population || 0,
                    cultureLevel: city.cultureLevel || 0,
                    production: city.production || {},
                    governor: governor ? governor.name : 'None',
                    family: city.family || 'None',
                    isCapital: city.isCapital || false,
                    foundedTurn: city.foundedTurn || 0
                };
            })
            .sort((a, b) => {
                // Sort by population, then culture level
                if (b.population !== a.population) {
                    return b.population - a.population;
                }
                return b.cultureLevel - a.cultureLevel;
            });
    }

    /**
     * Convert turnData format {resource: {turn: value}} to yieldHistory format [{turn, player, resource}]
     */
    _convertTurnDataToYieldHistory(turnData) {
        if (Array.isArray(turnData)) {
            return turnData; // Already in correct format
        }
        
        const yieldHistory = [];
        
        if (turnData && typeof turnData === 'object') {
            // Get all resources and turns
            const resources = Object.keys(turnData);
            const allTurns = new Set();
            
            // Collect all turns from all resources
            resources.forEach(resource => {
                if (turnData[resource] && typeof turnData[resource] === 'object') {
                    Object.keys(turnData[resource]).forEach(turn => {
                        allTurns.add(parseInt(turn));
                    });
                }
            });
            
            // Create entries for each turn/resource combination
            // Note: We don't have per-player turn data, so we'll create entries for player 0
            // This is a limitation of the current data format
            Array.from(allTurns).sort((a, b) => a - b).forEach(turn => {
                const entry = { turn, player: 0 };
                
                resources.forEach(resource => {
                    const value = turnData[resource] && turnData[resource][turn] ? turnData[resource][turn] : 0;
                    entry[resource] = value;
                });
                
                yieldHistory.push(entry);
            });
        }
        
        return yieldHistory;
    }

    /**
     * Get summary statistics
     */
    getSummary() {
        return {
            gameTurn: this.gameData?.turn || 0,
            numPlayers: this.players.length,
            numHumans: this.getHumanPlayers().length,
            numCities: this.cities.length,
            numUnits: this.units.length,
            numCharacters: this.characters.length,
            totalEvents: this.eventHistory.length
        };
    }

    /**
     * Subscribe to data changes
     */
    subscribe(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    /**
     * Notify listeners of changes
     */
    _notify(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                callback(data);
            });
        }
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
    }
}

// Create singleton instance
const dataStore = new DataStore();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = dataStore;
}