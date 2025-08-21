/**
 * Military analyzer for Old World save data
 * Calculates military strength, unit composition, and combat readiness
 */

class MilitaryAnalyzer {
    constructor() {
        // Unit strength database from game files (XML/Infos/unit.xml)
        this.unitStrengths = {
            // Civilian units
            'UNIT_WORKER': 0,
            'UNIT_SETTLER': 0,
            'UNIT_SCOUT': 10,
            'UNIT_CARAVAN': 0,
            'UNIT_DISCIPLE': 0,
            
            // Militia units (30 strength)
            'UNIT_MILITIA': 30,
            'UNIT_CONSCRIPT': 30,
            'UNIT_AXEMAN': 30,
            'UNIT_CHARIOT_ARCHER': 30,
            
            // Early units (40 strength)
            'UNIT_WARRIOR': 40,
            'UNIT_SLINGER': 40,
            'UNIT_ARCHER': 40,
            'UNIT_CHARIOT': 40,
            'UNIT_BIREME': 40,
            
            // Regular units (50 strength)
            'UNIT_SPEARMAN': 50,
            'UNIT_MACEMAN': 50,
            'UNIT_SWORDSMAN': 50,
            'UNIT_HORSEMAN': 50,
            'UNIT_TRIREME': 50,
            
            // Advanced units (60 strength)
            'UNIT_PIKEMAN': 60,
            'UNIT_HORSE_ARCHER': 60,
            'UNIT_CROSSBOWMAN': 60,
            'UNIT_LONGBOWMAN': 60,
            'UNIT_POLYBOLOS': 60,
            'UNIT_ONAGER': 60,
            'UNIT_MANGONEL': 60,
            'UNIT_DROMON': 60,
            
            // Elite units (70-80 strength)
            'UNIT_CATAPHRACT': 80,
            'UNIT_CAMEL_ARCHER': 70,
            'UNIT_CAMEL_RIDER': 70,
            'UNIT_WAR_ELEPHANT': 80,
            'UNIT_AFRICAN_ELEPHANT': 80,
            
            // Barbarian/Tribal units
            'UNIT_BARBARIAN_WARRIOR': 30,
            'UNIT_BARBARIAN_ARCHER': 30,
            'UNIT_BARBARIAN_RIDER': 40,
            'UNIT_BARBARIAN_RAIDER': 40,
            'UNIT_BARBARIAN_WARLORD': 50,
            'UNIT_BARBARIAN_MARAUDER': 50,
            'UNIT_GAUL_WARRIOR': 40,
            'UNIT_VANDAL_WARRIOR': 40,
            'UNIT_SCYTHIAN_WARRIOR': 40,
            'UNIT_NUMIDIAN_WARRIOR': 40
        };
        
        // Siege units that can attack cities
        this.siegeUnits = [
            'UNIT_ONAGER', 'UNIT_MANGONEL', 'UNIT_POLYBOLOS', 
            'UNIT_BATTERING_RAM', 'UNIT_SIEGE_TOWER', 'UNIT_BALLISTA'
        ];
        
        // Naval units
        this.navalUnits = [
            'UNIT_BIREME', 'UNIT_TRIREME', 'UNIT_DROMON', 
            'UNIT_GALLEY', 'UNIT_LONGSHIP'
        ];
    }
    
    /**
     * Analyze military for all players
     */
    analyzeAllPlayers() {
        const players = dataStore.getHumanPlayers();
        const analysis = {};
        
        players.forEach(player => {
            analysis[player.id] = this.analyzePlayer(player);
        });
        
        return analysis;
    }
    
    /**
     * Analyze military for a specific player
     */
    analyzePlayer(player) {
        const units = this.getPlayerUnits(player.id);
        
        const metrics = {
            totalUnits: units.length,
            militaryUnits: 0,
            civilianUnits: 0,
            totalStrength: 0,
            averageStrength: 0,
            siegeCapability: 0,
            navalPower: 0,
            unitComposition: {},
            strengthByCategory: {
                militia: 0,
                early: 0,
                regular: 0,
                advanced: 0,
                elite: 0
            },
            readinessScore: 0,
            veteranCount: 0,
            damagedCount: 0
        };
        
        units.forEach(unit => {
            const strength = this.getUnitStrength(unit);
            
            if (strength > 0) {
                metrics.militaryUnits++;
                metrics.totalStrength += strength;
                
                // Apply experience bonus (5% per level)
                if (unit.level) {
                    metrics.totalStrength += strength * unit.level * 0.05;
                }
                
                // Apply promotion bonus
                if (unit.promotions && unit.promotions.length > 0) {
                    metrics.totalStrength += strength * unit.promotions.length * 0.1;
                }
                
                // Track siege capability
                if (this.isSiegeUnit(unit)) {
                    metrics.siegeCapability++;
                }
                
                // Track naval power
                if (this.isNavalUnit(unit)) {
                    metrics.navalPower += strength;
                }
                
                // Categorize by strength tier
                if (strength <= 30) metrics.strengthByCategory.militia += strength;
                else if (strength <= 40) metrics.strengthByCategory.early += strength;
                else if (strength <= 50) metrics.strengthByCategory.regular += strength;
                else if (strength <= 60) metrics.strengthByCategory.advanced += strength;
                else metrics.strengthByCategory.elite += strength;
                
            } else {
                metrics.civilianUnits++;
            }
            
            // Track unit types
            const unitType = unit.unitType || unit.type || 'UNKNOWN';
            if (!metrics.unitComposition[unitType]) {
                metrics.unitComposition[unitType] = 0;
            }
            metrics.unitComposition[unitType]++;
            
            // Track veteran status (level 3+)
            if (unit.level >= 3) {
                metrics.veteranCount++;
            }
            
            // Track damaged status
            if (unit.hp && unit.maxHp && unit.hp < unit.maxHp) {
                metrics.damagedCount++;
            }
        });
        
        // Calculate averages
        if (metrics.militaryUnits > 0) {
            metrics.averageStrength = Math.round(metrics.totalStrength / metrics.militaryUnits);
            
            // Calculate readiness score (0-100)
            const healthScore = (metrics.militaryUnits - metrics.damagedCount) / metrics.militaryUnits * 40;
            const veteranScore = (metrics.veteranCount / metrics.militaryUnits) * 30;
            const siegeScore = metrics.siegeCapability > 0 ? 15 : 0;
            const balanceScore = this.calculateBalanceScore(metrics.strengthByCategory) * 15;
            
            metrics.readinessScore = Math.round(healthScore + veteranScore + siegeScore + balanceScore);
        }
        
        return metrics;
    }
    
    /**
     * Get units for a specific player
     */
    getPlayerUnits(playerId) {
        // Get units from data store
        const player = dataStore.getPlayerById(playerId);
        if (!player || !player.units) return [];
        
        return player.units.map(unitId => dataStore.getUnitById(unitId)).filter(u => u);
    }
    
    /**
     * Get strength for a unit type
     */
    getUnitStrength(unit) {
        const unitType = unit.unitType || unit.type || '';
        
        // Check exact match first
        if (this.unitStrengths[unitType]) {
            return this.unitStrengths[unitType];
        }
        
        // Try without UNIT_ prefix
        const typeWithoutPrefix = unitType.replace('UNIT_', '');
        for (const [key, value] of Object.entries(this.unitStrengths)) {
            if (key.includes(typeWithoutPrefix)) {
                return value;
            }
        }
        
        // Check if it's a known military unit by other properties
        if (unit.strength) {
            return unit.strength;
        }
        
        // Default to 0 for unknown units
        return 0;
    }
    
    /**
     * Check if unit is a siege unit
     */
    isSiegeUnit(unit) {
        const unitType = unit.unitType || unit.type || '';
        return this.siegeUnits.some(siege => unitType.includes(siege.replace('UNIT_', '')));
    }
    
    /**
     * Check if unit is naval
     */
    isNavalUnit(unit) {
        const unitType = unit.unitType || unit.type || '';
        return this.navalUnits.some(naval => unitType.includes(naval.replace('UNIT_', '')));
    }
    
    /**
     * Calculate balance score based on unit composition
     */
    calculateBalanceScore(strengthByCategory) {
        const total = Object.values(strengthByCategory).reduce((a, b) => a + b, 0);
        if (total === 0) return 0;
        
        // Ideal distribution: some militia, balanced early/regular/advanced, some elite
        const distribution = {
            militia: strengthByCategory.militia / total,
            early: strengthByCategory.early / total,
            regular: strengthByCategory.regular / total,
            advanced: strengthByCategory.advanced / total,
            elite: strengthByCategory.elite / total
        };
        
        // Score based on having a balanced mix
        let score = 0;
        if (distribution.advanced > 0.2) score += 0.4;
        if (distribution.elite > 0.1) score += 0.3;
        if (distribution.regular > 0.2) score += 0.2;
        if (distribution.early < 0.5) score += 0.1;
        
        return Math.min(score, 1);
    }
    
    /**
     * Compare military strength between players
     */
    comparePlayers() {
        const players = dataStore.getHumanPlayers();
        if (players.length < 2) return null;
        
        const p1Analysis = this.analyzePlayer(players[0]);
        const p2Analysis = this.analyzePlayer(players[1]);
        
        return {
            player1: {
                name: players[0].name,
                nation: players[0].nation,
                ...p1Analysis
            },
            player2: {
                name: players[1].name,
                nation: players[1].nation,
                ...p2Analysis
            },
            comparison: {
                strengthRatio: p2Analysis.totalStrength > 0 ? 
                    (p1Analysis.totalStrength / p2Analysis.totalStrength).toFixed(2) : 'N/A',
                militaryGap: Math.abs(p1Analysis.totalStrength - p2Analysis.totalStrength),
                siegeAdvantage: p1Analysis.siegeCapability > p2Analysis.siegeCapability ? 
                    players[0].name : p2Analysis.siegeCapability > p1Analysis.siegeCapability ? 
                    players[1].name : 'Even',
                navalDominance: p1Analysis.navalPower > p2Analysis.navalPower ? 
                    players[0].name : p2Analysis.navalPower > p1Analysis.navalPower ? 
                    players[1].name : 'Even',
                overallLeader: p1Analysis.totalStrength > p2Analysis.totalStrength ? 
                    players[0].name : players[1].name
            }
        };
    }
    
    /**
     * Get military timeline (strength over time)
     */
    getMilitaryTimeline() {
        // This would need turn-by-turn data from the parser
        // For now, return current snapshot
        const timeline = [];
        const currentTurn = dataStore.gameData?.turn || 0;
        const players = dataStore.getHumanPlayers();
        
        players.forEach(player => {
            const analysis = this.analyzePlayer(player);
            timeline.push({
                turn: currentTurn,
                playerId: player.id,
                playerName: player.name,
                strength: analysis.totalStrength,
                units: analysis.militaryUnits
            });
        });
        
        return timeline;
    }
    
    /**
     * Identify military threats and opportunities
     */
    assessThreats() {
        const comparison = this.comparePlayers();
        if (!comparison) return null;
        
        const threats = [];
        const opportunities = [];
        
        // Check strength imbalance
        const ratio = parseFloat(comparison.comparison.strengthRatio);
        if (ratio < 0.5) {
            threats.push(`${comparison.player2.name} has overwhelming military superiority (2x+ strength)`);
        } else if (ratio > 2.0) {
            opportunities.push(`${comparison.player1.name} has overwhelming military superiority (2x+ strength)`);
        }
        
        // Check siege capability
        if (comparison.player1.siegeCapability === 0 && comparison.player2.siegeCapability > 0) {
            threats.push(`${comparison.player1.name} lacks siege units - vulnerable to city attacks`);
        }
        if (comparison.player2.siegeCapability === 0 && comparison.player1.siegeCapability > 0) {
            opportunities.push(`${comparison.player2.name} lacks siege units - cities are safe from direct assault`);
        }
        
        // Check readiness
        if (comparison.player1.readinessScore < 50) {
            threats.push(`${comparison.player1.name}'s military readiness is low (${comparison.player1.readinessScore}/100)`);
        }
        if (comparison.player2.readinessScore < 50) {
            opportunities.push(`${comparison.player2.name}'s military readiness is low (${comparison.player2.readinessScore}/100)`);
        }
        
        return {
            threats,
            opportunities,
            recommendations: this.generateRecommendations(comparison)
        };
    }
    
    /**
     * Generate strategic recommendations
     */
    generateRecommendations(comparison) {
        const recommendations = [];
        
        // Based on strength difference
        if (comparison.comparison.militaryGap > 200) {
            const weaker = comparison.player1.totalStrength < comparison.player2.totalStrength ? 
                comparison.player1.name : comparison.player2.name;
            recommendations.push(`${weaker} should focus on building military units to close the gap`);
        }
        
        // Based on composition
        if (comparison.player1.strengthByCategory.advanced === 0) {
            recommendations.push(`${comparison.player1.name} needs advanced units for late-game effectiveness`);
        }
        if (comparison.player2.strengthByCategory.advanced === 0) {
            recommendations.push(`${comparison.player2.name} needs advanced units for late-game effectiveness`);
        }
        
        // Based on siege
        if (comparison.player1.siegeCapability === 0) {
            recommendations.push(`${comparison.player1.name} should build siege units to threaten cities`);
        }
        if (comparison.player2.siegeCapability === 0) {
            recommendations.push(`${comparison.player2.name} should build siege units to threaten cities`);
        }
        
        return recommendations;
    }
}

// Create singleton instance
const militaryAnalyzer = new MilitaryAnalyzer();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = militaryAnalyzer;
}