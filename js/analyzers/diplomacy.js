/**
 * Diplomacy analyzer for Old World save data
 * Tracks laws, relationships, trade, and diplomatic progress
 */

class DiplomacyAnalyzer {
    constructor() {
        // Law categories and their effects
        this.lawCategories = {
            expansion: [
                'LAW_EXPLORATION', 'LAW_COLONIES', 'LAW_SETTLEMENT',
                'LAW_SERFDOM', 'LAW_FREEDOM', 'LAW_CENTRALIZATION'
            ],
            military: [
                'LAW_EPICS', 'LAW_MARTIAL_LAW', 'LAW_WARRIOR_CODE',
                'LAW_PROFESSIONAL_ARMY', 'LAW_VOLUNTEERS', 'LAW_CONSCRIPTION'
            ],
            economic: [
                'LAW_SLAVERY', 'LAW_FREEDOM', 'LAW_TRADE_LEAGUE',
                'LAW_GUILDS', 'LAW_COIN_DEBASEMENT', 'LAW_MONETARY_REFORM'
            ],
            cultural: [
                'LAW_MYTHOLOGY', 'LAW_DOCTRINE', 'LAW_ORTHODOXY',
                'LAW_DIVINE_RULE', 'LAW_HOLY_WAR', 'LAW_TOLERANCE'
            ],
            administrative: [
                'LAW_ADMINISTRATION', 'LAW_BUREAUCRACY', 'LAW_TYRANNY',
                'LAW_CONSTITUTION', 'LAW_LEGAL_CODE', 'LAW_REPUBLIC'
            ]
        };
        
        // Tech prerequisites for laws
        this.lawPrerequisites = {
            'LAW_EPICS': 'TECH_DRAMA',
            'LAW_EXPLORATION': 'TECH_NAVIGATION',
            'LAW_SLAVERY': 'TECH_LABOR_FORCE',
            'LAW_FREEDOM': 'TECH_CITIZENSHIP',
            'LAW_TRADE_LEAGUE': 'TECH_COINAGE',
            'LAW_GUILDS': 'TECH_MANOR',
            'LAW_PROFESSIONAL_ARMY': 'TECH_MARTIAL_CODE',
            'LAW_DIVINE_RULE': 'TECH_DIVINATION',
            'LAW_HOLY_WAR': 'TECH_DOCTRINE',
            'LAW_TOLERANCE': 'TECH_SCHOLARSHIP',
            'LAW_TYRANNY': 'TECH_SOVEREIGNTY',
            'LAW_CONSTITUTION': 'TECH_JURISPRUDENCE',
            'LAW_LEGAL_CODE': 'TECH_RHETORIC'
        };
    }
    
    /**
     * Analyze diplomacy for all players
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
     * Analyze diplomacy for a specific player
     */
    analyzePlayer(player) {
        const metrics = {
            // Laws
            totalLaws: 0,
            lawsByCategory: {
                expansion: [],
                military: [],
                economic: [],
                cultural: [],
                administrative: []
            },
            lawTimeline: [],
            
            // Diplomatic stance
            diplomaticStance: 'neutral',
            aggressionLevel: 0,
            culturalFocus: 0,
            economicFocus: 0,
            
            // Tech progress
            diplomaticTechs: [],
            availableLaws: [],
            
            // Relationships (if available)
            familyRelations: {},
            foreignRelations: {},
            
            // Comparative metrics
            lawEfficiency: 0,
            diplomaticPower: 0
        };
        
        // Get law history for this player
        metrics.lawTimeline = dataStore.getLawProgression(player.id);
        metrics.totalLaws = metrics.lawTimeline.length;
        
        // Categorize laws
        metrics.lawTimeline.forEach(lawEvent => {
            const law = lawEvent.law || lawEvent.data || '';
            
            Object.entries(this.lawCategories).forEach(([category, laws]) => {
                if (laws.some(l => law.includes(l))) {
                    metrics.lawsByCategory[category].push({
                        law: law,
                        turn: lawEvent.turn
                    });
                }
            });
        });
        
        // Calculate diplomatic stance
        metrics.diplomaticStance = this.calculateStance(metrics.lawsByCategory);
        
        // Calculate focus levels
        metrics.aggressionLevel = this.calculateAggressionLevel(metrics.lawsByCategory);
        metrics.culturalFocus = this.calculateCulturalFocus(metrics.lawsByCategory);
        metrics.economicFocus = this.calculateEconomicFocus(metrics.lawsByCategory);
        
        // Get available laws based on tech
        metrics.availableLaws = this.getAvailableLaws(player);
        
        // Calculate law efficiency (laws per turn)
        const currentTurn = dataStore.gameData?.turn || 1;
        metrics.lawEfficiency = (metrics.totalLaws / currentTurn * 100).toFixed(1);
        
        // Calculate diplomatic power
        metrics.diplomaticPower = this.calculateDiplomaticPower(metrics, player);
        
        return metrics;
    }
    
    /**
     * Calculate diplomatic stance based on laws
     */
    calculateStance(lawsByCategory) {
        const militaryCount = lawsByCategory.military.length;
        const culturalCount = lawsByCategory.cultural.length;
        const economicCount = lawsByCategory.economic.length;
        const expansionCount = lawsByCategory.expansion.length;
        
        // Determine primary focus
        const maxCount = Math.max(militaryCount, culturalCount, economicCount, expansionCount);
        
        if (maxCount === 0) return 'undeveloped';
        
        if (militaryCount === maxCount) return 'militaristic';
        if (culturalCount === maxCount) return 'cultural';
        if (economicCount === maxCount) return 'economic';
        if (expansionCount === maxCount) return 'expansionist';
        
        return 'balanced';
    }
    
    /**
     * Calculate aggression level (0-100)
     */
    calculateAggressionLevel(lawsByCategory) {
        let aggression = 0;
        
        // Military laws increase aggression
        aggression += lawsByCategory.military.length * 15;
        
        // Specific aggressive laws
        lawsByCategory.military.forEach(law => {
            if (law.law.includes('MARTIAL_LAW')) aggression += 10;
            if (law.law.includes('WARRIOR_CODE')) aggression += 10;
            if (law.law.includes('CONSCRIPTION')) aggression += 5;
        });
        
        // Expansion laws slightly increase aggression
        aggression += lawsByCategory.expansion.length * 5;
        
        // Cultural tolerance decreases aggression
        lawsByCategory.cultural.forEach(law => {
            if (law.law.includes('TOLERANCE')) aggression -= 10;
            if (law.law.includes('HOLY_WAR')) aggression += 15;
        });
        
        return Math.min(Math.max(aggression, 0), 100);
    }
    
    /**
     * Calculate cultural focus (0-100)
     */
    calculateCulturalFocus(lawsByCategory) {
        let cultural = 0;
        
        // Cultural laws
        cultural += lawsByCategory.cultural.length * 20;
        
        // Administrative laws that support culture
        lawsByCategory.administrative.forEach(law => {
            if (law.law.includes('CONSTITUTION')) cultural += 10;
            if (law.law.includes('REPUBLIC')) cultural += 10;
        });
        
        // Economic laws that support culture
        lawsByCategory.economic.forEach(law => {
            if (law.law.includes('GUILDS')) cultural += 5;
            if (law.law.includes('FREEDOM')) cultural += 10;
        });
        
        return Math.min(cultural, 100);
    }
    
    /**
     * Calculate economic focus (0-100)
     */
    calculateEconomicFocus(lawsByCategory) {
        let economic = 0;
        
        // Economic laws
        economic += lawsByCategory.economic.length * 20;
        
        // Expansion laws that support economy
        lawsByCategory.expansion.forEach(law => {
            if (law.law.includes('COLONIES')) economic += 5;
            if (law.law.includes('SETTLEMENT')) economic += 5;
        });
        
        // Administrative laws that support economy
        lawsByCategory.administrative.forEach(law => {
            if (law.law.includes('BUREAUCRACY')) economic += 10;
            if (law.law.includes('ADMINISTRATION')) economic += 5;
        });
        
        return Math.min(economic, 100);
    }
    
    /**
     * Get available laws based on tech
     */
    getAvailableLaws(player) {
        const available = [];
        const currentLaws = dataStore.getLawProgression(player.id).map(l => l.law);
        const playerTechs = dataStore.getTechProgression(player.id).map(t => t.tech);
        
        // Check each law prerequisite
        Object.entries(this.lawPrerequisites).forEach(([law, tech]) => {
            // Check if player has the tech and doesn't have the law yet
            if (playerTechs.includes(tech) && !currentLaws.includes(law)) {
                available.push({
                    law: law,
                    prerequisite: tech
                });
            }
        });
        
        return available;
    }
    
    /**
     * Calculate diplomatic power
     */
    calculateDiplomaticPower(metrics, player) {
        let power = 0;
        
        // Base power from laws
        power += metrics.totalLaws * 50;
        
        // Bonus for balanced approach
        if (metrics.diplomaticStance === 'balanced') {
            power += 100;
        }
        
        // Bonus for high cultural focus
        power += metrics.culturalFocus * 2;
        
        // Bonus for available but unadopted laws (flexibility)
        power += metrics.availableLaws.length * 25;
        
        // Bonus for early law adoption (efficiency)
        power += parseFloat(metrics.lawEfficiency) * 10;
        
        // Bonus for wonders (cultural prestige)
        if (player.metrics?.wondersBuilt) {
            power += player.metrics.wondersBuilt * 100;
        }
        
        return Math.round(power);
    }
    
    /**
     * Compare diplomacy between players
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
                lawGap: p1Analysis.totalLaws - p2Analysis.totalLaws,
                stanceComparison: this.compareStances(p1Analysis.diplomaticStance, p2Analysis.diplomaticStance),
                aggressionDiff: p1Analysis.aggressionLevel - p2Analysis.aggressionLevel,
                diplomaticLeader: p1Analysis.diplomaticPower > p2Analysis.diplomaticPower ? 
                    players[0].name : players[1].name,
                culturalLeader: p1Analysis.culturalFocus > p2Analysis.culturalFocus ? 
                    players[0].name : players[1].name
            }
        };
    }
    
    /**
     * Compare diplomatic stances
     */
    compareStances(stance1, stance2) {
        if (stance1 === stance2) {
            return `Both players have ${stance1} stance`;
        }
        
        const aggressive = ['militaristic', 'expansionist'];
        const peaceful = ['cultural', 'economic'];
        
        if (aggressive.includes(stance1) && peaceful.includes(stance2)) {
            return 'Conflicting stances - potential for conflict';
        }
        if (peaceful.includes(stance1) && aggressive.includes(stance2)) {
            return 'Conflicting stances - potential for conflict';
        }
        
        return `Different approaches: ${stance1} vs ${stance2}`;
    }
    
    /**
     * Get law adoption timeline
     */
    getLawTimeline() {
        const timeline = [];
        const players = dataStore.getHumanPlayers();
        
        players.forEach(player => {
            const laws = dataStore.getLawProgression(player.id);
            laws.forEach(law => {
                timeline.push({
                    turn: law.turn,
                    player: player.name,
                    playerId: player.id,
                    law: this.formatLawName(law.law),
                    category: this.getLawCategory(law.law)
                });
            });
        });
        
        return timeline.sort((a, b) => a.turn - b.turn);
    }
    
    /**
     * Get law category
     */
    getLawCategory(law) {
        for (const [category, laws] of Object.entries(this.lawCategories)) {
            if (laws.some(l => law.includes(l))) {
                return category;
            }
        }
        return 'other';
    }
    
    /**
     * Format law name for display
     */
    formatLawName(law) {
        if (!law) return 'Unknown';
        return law.replace('LAW_', '')
                  .replace(/_/g, ' ')
                  .toLowerCase()
                  .replace(/\b\w/g, l => l.toUpperCase());
    }
    
    /**
     * Generate diplomatic insights
     */
    generateInsights() {
        const comparison = this.comparePlayers();
        if (!comparison) return [];
        
        const insights = [];
        
        // Law adoption rate
        if (Math.abs(comparison.comparison.lawGap) > 2) {
            const leader = comparison.comparison.lawGap > 0 ? 
                comparison.player1.name : comparison.player2.name;
            insights.push(`${leader} has adopted ${Math.abs(comparison.comparison.lawGap)} more laws`);
        }
        
        // Stance analysis
        if (comparison.player1.diplomaticStance === 'militaristic' && 
            comparison.player2.diplomaticStance !== 'militaristic') {
            insights.push(`${comparison.player1.name} has aggressive military stance - prepare for war`);
        }
        if (comparison.player2.diplomaticStance === 'militaristic' && 
            comparison.player1.diplomaticStance !== 'militaristic') {
            insights.push(`${comparison.player2.name} has aggressive military stance - prepare for war`);
        }
        
        // Cultural comparison
        if (comparison.player1.culturalFocus > comparison.player2.culturalFocus + 30) {
            insights.push(`${comparison.player1.name} has strong cultural development advantage`);
        } else if (comparison.player2.culturalFocus > comparison.player1.culturalFocus + 30) {
            insights.push(`${comparison.player2.name} has strong cultural development advantage`);
        }
        
        // Aggression level
        if (comparison.comparison.aggressionDiff > 30) {
            insights.push(`${comparison.player1.name} is significantly more aggressive in policy`);
        } else if (comparison.comparison.aggressionDiff < -30) {
            insights.push(`${comparison.player2.name} is significantly more aggressive in policy`);
        }
        
        return insights;
    }
    
    /**
     * Generate diplomatic recommendations
     */
    generateRecommendations() {
        const comparison = this.comparePlayers();
        if (!comparison) return [];
        
        const recommendations = [];
        
        // Check for law adoption opportunities
        if (comparison.player1.availableLaws.length > 3) {
            recommendations.push(`${comparison.player1.name} has ${comparison.player1.availableLaws.length} laws available to adopt`);
        }
        if (comparison.player2.availableLaws.length > 3) {
            recommendations.push(`${comparison.player2.name} has ${comparison.player2.availableLaws.length} laws available to adopt`);
        }
        
        // Stance recommendations
        if (comparison.player1.diplomaticStance === 'undeveloped') {
            recommendations.push(`${comparison.player1.name} should adopt more laws to establish diplomatic identity`);
        }
        if (comparison.player2.diplomaticStance === 'undeveloped') {
            recommendations.push(`${comparison.player2.name} should adopt more laws to establish diplomatic identity`);
        }
        
        // Balance recommendations
        if (comparison.player1.aggressionLevel > 70) {
            recommendations.push(`${comparison.player1.name} may benefit from cultural or economic laws to balance aggression`);
        }
        if (comparison.player2.aggressionLevel > 70) {
            recommendations.push(`${comparison.player2.name} may benefit from cultural or economic laws to balance aggression`);
        }
        
        return recommendations;
    }
}

// Create singleton instance
const diplomacyAnalyzer = new DiplomacyAnalyzer();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = diplomacyAnalyzer;
}