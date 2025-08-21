/**
 * Player card component for displaying comprehensive player stats
 * Shows resources, military, economy, and diplomacy in a compact view
 */

class PlayerCard {
    constructor(playerId, container) {
        this.playerId = playerId;
        this.container = container;
        this.player = null;
        this.militaryData = null;
        this.economyData = null;
        this.diplomacyData = null;
    }
    
    /**
     * Initialize and render the player card
     */
    init() {
        // Get player data
        this.player = dataStore.getPlayerById(this.playerId);
        if (!this.player) return;
        
        // Get analysis data
        this.militaryData = militaryAnalyzer.analyzePlayer(this.player);
        this.economyData = economyAnalyzer.analyzePlayer(this.player);
        this.diplomacyData = diplomacyAnalyzer.analyzePlayer(this.player);
        
        // Render the card
        this.render();
        
        // Subscribe to updates
        eventBus.on(Events.DATA_UPDATED, () => this.update());
    }
    
    /**
     * Render the player card
     */
    render() {
        const nationColor = NATION_COLORS[this.player.nation] || '#888';
        
        const html = `
            <div class="player-card-enhanced" style="border-color: ${nationColor}">
                ${this.renderHeader()}
                ${this.renderBasicStats()}
                ${this.renderResourceBars()}
                ${this.renderMilitarySection()}
                ${this.renderEconomySection()}
                ${this.renderDiplomacySection()}
                ${this.renderActions()}
            </div>
        `;
        
        this.container.innerHTML = html;
    }
    
    /**
     * Render card header
     */
    renderHeader() {
        const nationColor = NATION_COLORS[this.player.nation] || '#888';
        
        return `
            <div class="player-card-header" style="background: linear-gradient(135deg, ${nationColor}22, ${nationColor}11)">
                <h3 style="color: ${nationColor}">
                    ${this.player.name}
                    <span class="nation-badge">${this.player.nation}</span>
                    <span class="player-type-badge ${this.player.isHuman ? 'human' : 'ai'}">
                        ${this.player.isHuman ? '👤 Human' : '🤖 AI'}
                    </span>
                </h3>
                <div class="dynasty-info">${this.player.dynasty || 'No Dynasty'}</div>
            </div>
        `;
    }
    
    /**
     * Render basic statistics
     */
    renderBasicStats() {
        const metrics = this.player.metrics || {};
        
        return `
            <div class="basic-stats">
                <div class="stat-row">
                    <span class="stat-label">Cities:</span>
                    <span class="stat-value">${metrics.cityCount || 0}</span>
                    <span class="stat-label">Population:</span>
                    <span class="stat-value">${metrics.totalPopulation || 0}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Legitimacy:</span>
                    <span class="stat-value">${this.player.legitimacy || 0}</span>
                    <span class="stat-label">Orders:</span>
                    <span class="stat-value">${this.player.orders || 0}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Technologies:</span>
                    <span class="stat-value">${metrics.techsDiscovered || 0}</span>
                    <span class="stat-label">Bonus Cards:</span>
                    <span class="stat-value">${metrics.bonusCardsEarned || 0}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Laws:</span>
                    <span class="stat-value">${metrics.lawsAdopted || 0}</span>
                    <span class="stat-label">Wonders:</span>
                    <span class="stat-value">${metrics.wondersBuilt || 0}</span>
                </div>
            </div>
        `;
    }
    
    /**
     * Render resource bars
     */
    renderResourceBars() {
        const resources = this.economyData.currentResources;
        const maxValue = Math.max(...Object.values(resources), 100);
        
        const resourceBars = ['civics', 'training', 'science', 'money', 'food', 'iron', 'stone', 'wood']
            .map(resource => {
                const value = resources[resource] || 0;
                const percentage = (value / maxValue) * 100;
                const color = economyAnalyzer.resourceColors[resource] || '#888';
                
                return `
                    <div class="resource-bar-container">
                        <div class="resource-label">${resource}</div>
                        <div class="resource-bar">
                            <div class="resource-fill" style="width: ${percentage}%; background: ${color}"></div>
                            <span class="resource-value">${value}</span>
                        </div>
                    </div>
                `;
            }).join('');
        
        return `
            <div class="resource-bars">
                <h4>Resources</h4>
                ${resourceBars}
            </div>
        `;
    }
    
    /**
     * Render military section
     */
    renderMilitarySection() {
        const m = this.militaryData;
        
        // Determine military status
        let militaryStatus = 'Weak';
        let statusColor = '#ff4444';
        if (m.totalStrength > 1000) {
            militaryStatus = 'Dominant';
            statusColor = '#44ff44';
        } else if (m.totalStrength > 500) {
            militaryStatus = 'Strong';
            statusColor = '#88ff88';
        } else if (m.totalStrength > 250) {
            militaryStatus = 'Moderate';
            statusColor = '#ffff44';
        }
        
        return `
            <div class="military-section">
                <h4>⚔️ Military</h4>
                <div class="military-stats">
                    <div class="military-power">
                        <span class="power-label">Total Strength:</span>
                        <span class="power-value" style="color: ${statusColor}">${Math.round(m.totalStrength)}</span>
                        <span class="power-status">(${militaryStatus})</span>
                    </div>
                    <div class="military-grid">
                        <div class="mil-stat">
                            <span class="mil-icon">🗡️</span>
                            <span class="mil-value">${m.militaryUnits}</span>
                            <span class="mil-label">Units</span>
                        </div>
                        <div class="mil-stat">
                            <span class="mil-icon">🏹</span>
                            <span class="mil-value">${m.siegeCapability}</span>
                            <span class="mil-label">Siege</span>
                        </div>
                        <div class="mil-stat">
                            <span class="mil-icon">⚓</span>
                            <span class="mil-value">${Math.round(m.navalPower)}</span>
                            <span class="mil-label">Naval</span>
                        </div>
                        <div class="mil-stat">
                            <span class="mil-icon">🎖️</span>
                            <span class="mil-value">${m.veteranCount}</span>
                            <span class="mil-label">Veterans</span>
                        </div>
                    </div>
                    <div class="readiness-bar">
                        <span class="readiness-label">Readiness:</span>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${m.readinessScore}%; background: ${this.getReadinessColor(m.readinessScore)}"></div>
                        </div>
                        <span class="readiness-value">${m.readinessScore}%</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * Render economy section
     */
    renderEconomySection() {
        const e = this.economyData;
        
        return `
            <div class="economy-section">
                <h4>💰 Economy</h4>
                <div class="economy-stats">
                    <div class="economy-power">
                        <span class="power-label">Economic Power:</span>
                        <span class="power-value">${e.economicPower}</span>
                        <span class="efficiency-badge" style="background: ${this.getEfficiencyColor(e.efficiencyScore)}">
                            ${e.efficiencyScore}% Efficient
                        </span>
                    </div>
                    <div class="economy-breakdown">
                        <div class="econ-stat">
                            <span class="econ-label">Development:</span>
                            <span class="econ-value">${e.economicBalance.developmentRatio}%</span>
                        </div>
                        <div class="econ-stat">
                            <span class="econ-label">Military:</span>
                            <span class="econ-value">${e.economicBalance.militaryRatio}%</span>
                        </div>
                        <div class="econ-stat">
                            <span class="econ-label">Materials:</span>
                            <span class="econ-value">${e.economicBalance.materialsRatio}%</span>
                        </div>
                        <div class="econ-stat">
                            <span class="econ-label">Trade:</span>
                            <span class="econ-value">${e.economicBalance.tradeRatio}%</span>
                        </div>
                    </div>
                    <div class="production-metrics">
                        <span class="metric">📊 ${e.productionPerCitizen}/citizen</span>
                        <span class="metric">🏛️ ${e.productionPerCity}/city</span>
                        <span class="metric">🌱 Growth: ${e.populationGrowthPotential}%</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * Render diplomacy section
     */
    renderDiplomacySection() {
        const d = this.diplomacyData;
        
        const stanceIcon = {
            'militaristic': '⚔️',
            'cultural': '🎭',
            'economic': '💰',
            'expansionist': '🗺️',
            'balanced': '⚖️',
            'undeveloped': '❓'
        }[d.diplomaticStance] || '❓';
        
        return `
            <div class="diplomacy-section">
                <h4>⚖️ Diplomacy</h4>
                <div class="diplomacy-stats">
                    <div class="diplomatic-stance">
                        <span class="stance-icon">${stanceIcon}</span>
                        <span class="stance-label">${this.formatStance(d.diplomaticStance)}</span>
                        <span class="diplo-power">Power: ${d.diplomaticPower}</span>
                    </div>
                    <div class="focus-meters">
                        <div class="focus-meter">
                            <span class="focus-label">Aggression:</span>
                            <div class="meter-bar">
                                <div class="meter-fill" style="width: ${d.aggressionLevel}%; background: ${this.getAggressionColor(d.aggressionLevel)}"></div>
                            </div>
                            <span class="focus-value">${d.aggressionLevel}%</span>
                        </div>
                        <div class="focus-meter">
                            <span class="focus-label">Cultural:</span>
                            <div class="meter-bar">
                                <div class="meter-fill" style="width: ${d.culturalFocus}%; background: #9370DB"></div>
                            </div>
                            <span class="focus-value">${d.culturalFocus}%</span>
                        </div>
                        <div class="focus-meter">
                            <span class="focus-label">Economic:</span>
                            <div class="meter-bar">
                                <div class="meter-fill" style="width: ${d.economicFocus}%; background: #FFD700"></div>
                            </div>
                            <span class="focus-value">${d.economicFocus}%</span>
                        </div>
                    </div>
                    <div class="law-summary">
                        <span class="law-count">${d.totalLaws} Laws</span>
                        <span class="law-available">${d.availableLaws.length} Available</span>
                        <span class="law-efficiency">${d.lawEfficiency}% Efficiency</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * Render action buttons
     */
    renderActions() {
        return `
            <div class="player-card-actions">
                <button class="action-btn" onclick="playerCard.showDetails('${this.playerId}')">
                    📊 Details
                </button>
                <button class="action-btn" onclick="playerCard.showTechTree('${this.playerId}')">
                    🌳 Tech Tree
                </button>
                <button class="action-btn" onclick="playerCard.showTimeline('${this.playerId}')">
                    📈 Timeline
                </button>
            </div>
        `;
    }
    
    /**
     * Get color for readiness score
     */
    getReadinessColor(score) {
        if (score >= 80) return '#00ff00';
        if (score >= 60) return '#88ff00';
        if (score >= 40) return '#ffff00';
        if (score >= 20) return '#ff8800';
        return '#ff0000';
    }
    
    /**
     * Get color for efficiency score
     */
    getEfficiencyColor(score) {
        if (score >= 80) return '#00cc00';
        if (score >= 60) return '#88cc00';
        if (score >= 40) return '#cccc00';
        if (score >= 20) return '#cc8800';
        return '#cc0000';
    }
    
    /**
     * Get color for aggression level
     */
    getAggressionColor(level) {
        if (level >= 70) return '#ff0000';
        if (level >= 50) return '#ff4444';
        if (level >= 30) return '#ff8888';
        return '#ffcccc';
    }
    
    /**
     * Format diplomatic stance
     */
    formatStance(stance) {
        return stance.charAt(0).toUpperCase() + stance.slice(1);
    }
    
    /**
     * Update the card with new data
     */
    update() {
        this.player = dataStore.getPlayerById(this.playerId);
        if (!this.player) return;
        
        this.militaryData = militaryAnalyzer.analyzePlayer(this.player);
        this.economyData = economyAnalyzer.analyzePlayer(this.player);
        this.diplomacyData = diplomacyAnalyzer.analyzePlayer(this.player);
        
        this.render();
    }
    
    /**
     * Show detailed player information
     */
    showDetails(playerId) {
        eventBus.emit(Events.PLAYER_SELECTED, playerId);
    }
    
    /**
     * Show tech tree for player
     */
    showTechTree(playerId) {
        const player = dataStore.getPlayerById(playerId);
        if (player) {
            window.open(generateTechTreeLink(player), '_blank');
        }
    }
    
    /**
     * Show timeline for player
     */
    showTimeline(playerId) {
        eventBus.emit(Events.TIMELINE_FILTER, { playerId });
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PlayerCard;
}