/**
 * Economic analyzer for Old World save data
 * Tracks resource production, efficiency, and economic balance
 */

class EconomyAnalyzer {
    constructor() {
        // Resource categories
        this.resourceCategories = {
            development: ['civics', 'science'],
            military: ['training'],
            materials: ['food', 'iron', 'stone', 'wood'],
            trade: ['money']
        };
        
        // Resource colors for charts
        this.resourceColors = {
            civics: '#4B0082',      // Indigo
            science: '#0080FF',     // Blue
            training: '#DC143C',    // Crimson
            money: '#FFD700',       // Gold
            food: '#228B22',        // Forest Green
            iron: '#708090',        // Slate Gray
            stone: '#8B7D6B',       // Brown
            wood: '#8B4513',        // Saddle Brown
            orders: '#FF6347',      // Tomato
            legitimacy: '#9370DB'   // Medium Purple
        };
    }
    
    /**
     * Analyze economy for all players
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
     * Analyze economy for a specific player
     */
    analyzePlayer(player) {
        const metrics = {
            // Current resources
            currentResources: this.getCurrentResources(player),
            
            // Resource totals by category
            totalDevelopment: 0,
            totalMilitary: 0,
            totalMaterials: 0,
            totalTrade: 0,
            grandTotal: 0,
            
            // Production metrics
            productionPerCity: 0,
            productionPerCitizen: 0,
            
            // Economic balance
            economicBalance: {
                developmentRatio: 0,
                militaryRatio: 0,
                materialsRatio: 0,
                tradeRatio: 0
            },
            
            // Growth metrics
            populationGrowthPotential: 0,
            infrastructureInvestment: 0,
            
            // Efficiency scores
            efficiencyScore: 0,
            economicPower: 0
        };
        
        // Calculate category totals
        Object.entries(this.resourceCategories).forEach(([category, resources]) => {
            let categoryTotal = 0;
            resources.forEach(resource => {
                categoryTotal += metrics.currentResources[resource] || 0;
            });
            
            switch(category) {
                case 'development':
                    metrics.totalDevelopment = categoryTotal;
                    break;
                case 'military':
                    metrics.totalMilitary = categoryTotal;
                    break;
                case 'materials':
                    metrics.totalMaterials = categoryTotal;
                    break;
                case 'trade':
                    metrics.totalTrade = categoryTotal;
                    break;
            }
        });
        
        // Calculate grand total
        metrics.grandTotal = metrics.totalDevelopment + metrics.totalMilitary + 
                           metrics.totalMaterials + metrics.totalTrade;
        
        // Calculate production metrics
        if (player.metrics) {
            if (player.metrics.cityCount > 0) {
                metrics.productionPerCity = Math.round(metrics.grandTotal / player.metrics.cityCount);
            }
            
            if (player.metrics.totalPopulation > 0) {
                metrics.productionPerCitizen = Math.round(metrics.grandTotal / player.metrics.totalPopulation);
            }
        }
        
        // Calculate economic balance
        if (metrics.grandTotal > 0) {
            metrics.economicBalance.developmentRatio = (metrics.totalDevelopment / metrics.grandTotal * 100).toFixed(1);
            metrics.economicBalance.militaryRatio = (metrics.totalMilitary / metrics.grandTotal * 100).toFixed(1);
            metrics.economicBalance.materialsRatio = (metrics.totalMaterials / metrics.grandTotal * 100).toFixed(1);
            metrics.economicBalance.tradeRatio = (metrics.totalTrade / metrics.grandTotal * 100).toFixed(1);
        }
        
        // Calculate growth potential
        metrics.populationGrowthPotential = this.calculateGrowthPotential(metrics.currentResources);
        
        // Calculate infrastructure investment (based on improvements)
        metrics.infrastructureInvestment = this.calculateInfrastructure(player);
        
        // Calculate efficiency score (0-100)
        metrics.efficiencyScore = this.calculateEfficiencyScore(metrics, player);
        
        // Calculate economic power (composite score)
        metrics.economicPower = this.calculateEconomicPower(metrics, player);
        
        return metrics;
    }
    
    /**
     * Get current resources for a player
     */
    getCurrentResources(player) {
        const resources = {};
        
        // Get from player resources
        if (player.resources) {
            Object.entries(player.resources).forEach(([key, value]) => {
                // Clean up resource names
                const resourceName = key.toLowerCase()
                    .replace('yield_', '')
                    .replace('resource_', '');
                resources[resourceName] = value || 0;
            });
        }
        
        // Add special resources
        resources.legitimacy = player.legitimacy || 0;
        resources.orders = player.orders || 0;
        
        return resources;
    }
    
    /**
     * Calculate population growth potential
     */
    calculateGrowthPotential(resources) {
        // Growth potential based on food and happiness resources
        const foodScore = Math.min(resources.food / 100, 1) * 50;
        const civicsScore = Math.min(resources.civics / 100, 1) * 30;
        const moneyScore = Math.min(resources.money / 100, 1) * 20;
        
        return Math.round(foodScore + civicsScore + moneyScore);
    }
    
    /**
     * Calculate infrastructure investment
     */
    calculateInfrastructure(player) {
        // Count improvements as infrastructure investment
        let improvementCount = 0;
        
        if (player.improvements) {
            Object.values(player.improvements).forEach(count => {
                improvementCount += count;
            });
        }
        
        return improvementCount;
    }
    
    /**
     * Calculate efficiency score
     */
    calculateEfficiencyScore(metrics, player) {
        let score = 0;
        
        // Production per citizen (40% weight)
        if (metrics.productionPerCitizen > 100) score += 40;
        else if (metrics.productionPerCitizen > 50) score += 30;
        else if (metrics.productionPerCitizen > 25) score += 20;
        else if (metrics.productionPerCitizen > 10) score += 10;
        
        // Economic balance (30% weight)
        // Ideal: 40% development, 20% military, 30% materials, 10% trade
        const devDiff = Math.abs(parseFloat(metrics.economicBalance.developmentRatio) - 40);
        const milDiff = Math.abs(parseFloat(metrics.economicBalance.militaryRatio) - 20);
        const matDiff = Math.abs(parseFloat(metrics.economicBalance.materialsRatio) - 30);
        
        const balanceScore = Math.max(0, 30 - (devDiff + milDiff + matDiff) / 3);
        score += balanceScore;
        
        // Growth potential (20% weight)
        score += metrics.populationGrowthPotential * 0.2;
        
        // Infrastructure (10% weight)
        if (metrics.infrastructureInvestment > 50) score += 10;
        else if (metrics.infrastructureInvestment > 30) score += 7;
        else if (metrics.infrastructureInvestment > 15) score += 5;
        else if (metrics.infrastructureInvestment > 5) score += 2;
        
        return Math.round(Math.min(score, 100));
    }
    
    /**
     * Calculate economic power
     */
    calculateEconomicPower(metrics, player) {
        // Composite score based on multiple factors
        const resourcePower = metrics.grandTotal;
        const efficiencyBonus = metrics.efficiencyScore * 10;
        const cityBonus = (player.metrics?.cityCount || 0) * 100;
        const wonderBonus = (player.metrics?.wondersBuilt || 0) * 200;
        
        return Math.round(resourcePower + efficiencyBonus + cityBonus + wonderBonus);
    }
    
    /**
     * Compare economies between players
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
                resourceRatio: p2Analysis.grandTotal > 0 ? 
                    (p1Analysis.grandTotal / p2Analysis.grandTotal).toFixed(2) : 'N/A',
                efficiencyGap: p1Analysis.efficiencyScore - p2Analysis.efficiencyScore,
                economicLeader: p1Analysis.economicPower > p2Analysis.economicPower ? 
                    players[0].name : players[1].name,
                developmentLeader: p1Analysis.totalDevelopment > p2Analysis.totalDevelopment ? 
                    players[0].name : players[1].name,
                productionLeader: p1Analysis.productionPerCitizen > p2Analysis.productionPerCitizen ? 
                    players[0].name : players[1].name
            }
        };
    }
    
    /**
     * Get resource trends over time
     */
    getResourceTrends(playerId, resourceType) {
        // Get historical data from dataStore
        const history = dataStore.getResourceHistory(playerId, resourceType);
        
        if (history.length < 2) {
            return {
                trend: 'stable',
                growth: 0,
                averagePerTurn: 0
            };
        }
        
        // Calculate trend
        const firstValue = history[0].value;
        const lastValue = history[history.length - 1].value;
        const turns = history[history.length - 1].turn - history[0].turn;
        
        const growth = lastValue - firstValue;
        const averagePerTurn = turns > 0 ? growth / turns : 0;
        
        let trend = 'stable';
        if (averagePerTurn > 5) trend = 'growing';
        else if (averagePerTurn > 1) trend = 'increasing';
        else if (averagePerTurn < -5) trend = 'declining';
        else if (averagePerTurn < -1) trend = 'decreasing';
        
        return {
            trend,
            growth,
            averagePerTurn: averagePerTurn.toFixed(1),
            turnsSinceStart: turns
        };
    }
    
    /**
     * Generate economic insights
     */
    generateInsights() {
        const comparison = this.comparePlayers();
        if (!comparison) return [];
        
        const insights = [];
        
        // Resource advantage
        const ratio = parseFloat(comparison.comparison.resourceRatio);
        if (ratio > 1.5) {
            insights.push(`${comparison.player1.name} has ${ratio}x more total resources - strong economic advantage`);
        } else if (ratio < 0.67) {
            insights.push(`${comparison.player2.name} has ${(1/ratio).toFixed(1)}x more total resources - strong economic advantage`);
        }
        
        // Efficiency comparison
        if (Math.abs(comparison.comparison.efficiencyGap) > 20) {
            const leader = comparison.comparison.efficiencyGap > 0 ? 
                comparison.player1.name : comparison.player2.name;
            insights.push(`${leader} has significantly better economic efficiency`);
        }
        
        // Development focus
        if (comparison.player1.economicBalance.developmentRatio > 50) {
            insights.push(`${comparison.player1.name} is heavily focused on development (${comparison.player1.economicBalance.developmentRatio}%)`);
        }
        if (comparison.player2.economicBalance.developmentRatio > 50) {
            insights.push(`${comparison.player2.name} is heavily focused on development (${comparison.player2.economicBalance.developmentRatio}%)`);
        }
        
        // Military economy
        if (comparison.player1.economicBalance.militaryRatio > 30) {
            insights.push(`${comparison.player1.name} has a military-focused economy (${comparison.player1.economicBalance.militaryRatio}% on training)`);
        }
        if (comparison.player2.economicBalance.militaryRatio > 30) {
            insights.push(`${comparison.player2.name} has a military-focused economy (${comparison.player2.economicBalance.militaryRatio}% on training)`);
        }
        
        // Growth potential
        if (comparison.player1.populationGrowthPotential > comparison.player2.populationGrowthPotential + 20) {
            insights.push(`${comparison.player1.name} has better growth potential for expansion`);
        } else if (comparison.player2.populationGrowthPotential > comparison.player1.populationGrowthPotential + 20) {
            insights.push(`${comparison.player2.name} has better growth potential for expansion`);
        }
        
        return insights;
    }
    
    /**
     * Generate economic recommendations
     */
    generateRecommendations() {
        const comparison = this.comparePlayers();
        if (!comparison) return [];
        
        const recommendations = [];
        
        // Check for imbalanced economies
        if (comparison.player1.economicBalance.developmentRatio < 30) {
            recommendations.push(`${comparison.player1.name} should invest more in science and civics for long-term growth`);
        }
        if (comparison.player2.economicBalance.developmentRatio < 30) {
            recommendations.push(`${comparison.player2.name} should invest more in science and civics for long-term growth`);
        }
        
        // Check for low efficiency
        if (comparison.player1.efficiencyScore < 50) {
            recommendations.push(`${comparison.player1.name} needs to improve production efficiency - build more improvements`);
        }
        if (comparison.player2.efficiencyScore < 50) {
            recommendations.push(`${comparison.player2.name} needs to improve production efficiency - build more improvements`);
        }
        
        // Check for resource stockpiling
        if (comparison.player1.currentResources.money > 1000) {
            recommendations.push(`${comparison.player1.name} has excess money - consider buying resources or rushing production`);
        }
        if (comparison.player2.currentResources.money > 1000) {
            recommendations.push(`${comparison.player2.name} has excess money - consider buying resources or rushing production`);
        }
        
        // Check for material shortages
        if (comparison.player1.totalMaterials < 100) {
            recommendations.push(`${comparison.player1.name} is low on materials - build farms, mines, quarries, and lumber mills`);
        }
        if (comparison.player2.totalMaterials < 100) {
            recommendations.push(`${comparison.player2.name} is low on materials - build farms, mines, quarries, and lumber mills`);
        }
        
        return recommendations;
    }
}

// Create singleton instance
const economyAnalyzer = new EconomyAnalyzer();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = economyAnalyzer;
}