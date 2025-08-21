/**
 * Chart visualization components using Chart.js
 * Provides resource, military, and timeline charts
 */

class ChartManager {
    constructor() {
        this.charts = new Map();
        this.chartColors = {
            ...economyAnalyzer.resourceColors,
            ...NATION_COLORS
        };
    }
    
    /**
     * Initialize all charts
     */
    initializeCharts() {
        // Clean up existing charts
        this.destroyAllCharts();
        
        const players = dataStore.getHumanPlayers();
        if (players.length < 2) return;
        
        // Create resource progression charts
        this.createResourceProgressionCharts();
        
        // Create military comparison chart
        this.createMilitaryComparisonChart();
        
        // Create economic balance chart
        this.createEconomicBalanceChart();
        
        // Create diplomatic timeline
        this.createDiplomaticTimeline();
    }
    
    /**
     * Create resource progression charts
     */
    createResourceProgressionCharts() {
        const resources = ['legitimacy', 'orders', 'civics', 'science', 'training', 'money', 'food'];
        
        resources.forEach(resource => {
            const canvasId = `${resource}Chart`;
            const canvas = document.getElementById(canvasId);
            if (!canvas) return;
            
            this.createLineChart(canvas, resource);
        });
        
        // Create combined materials chart
        const materialsCanvas = document.getElementById('materialsChart');
        if (materialsCanvas) {
            this.createMaterialsChart(materialsCanvas);
        }
    }
    
    /**
     * Create line chart for a resource
     */
    createLineChart(canvas, resourceType) {
        const ctx = canvas.getContext('2d');
        const players = dataStore.getHumanPlayers();
        
        const datasets = players.map(player => {
            const history = dataStore.getResourceHistory(player.id, resourceType);
            const color = this.chartColors[player.nation] || '#888';
            
            return {
                label: player.name,
                data: history.map(h => ({ x: h.turn, y: h.value })),
                borderColor: color,
                backgroundColor: color + '33',
                borderWidth: 2,
                tension: 0.1,
                pointRadius: 3,
                pointHoverRadius: 5
            };
        });
        
        const chart = new Chart(ctx, {
            type: 'line',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    title: {
                        display: true,
                        text: this.formatResourceName(resourceType),
                        color: '#d4af37',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        labels: {
                            color: '#d4af37'
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(26, 21, 17, 0.9)',
                        titleColor: '#d4af37',
                        bodyColor: '#c9b59b',
                        borderColor: '#d4af37',
                        borderWidth: 1
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        title: {
                            display: true,
                            text: 'Turn',
                            color: '#c9b59b'
                        },
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: this.formatResourceName(resourceType),
                            color: '#c9b59b'
                        },
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    }
                }
            }
        });
        
        this.charts.set(resourceType, chart);
    }
    
    /**
     * Create combined materials chart
     */
    createMaterialsChart(canvas) {
        const ctx = canvas.getContext('2d');
        const players = dataStore.getHumanPlayers();
        
        const datasets = [];
        const materials = ['wood', 'stone', 'iron'];
        const materialColors = {
            wood: '#8B4513',
            stone: '#808080',
            iron: '#434343'
        };
        
        players.forEach((player, playerIndex) => {
            materials.forEach(material => {
                const history = dataStore.getResourceHistory(player.id, material);
                
                datasets.push({
                    label: `${player.name} - ${material}`,
                    data: history.map(h => ({ x: h.turn, y: h.value })),
                    borderColor: materialColors[material],
                    backgroundColor: materialColors[material] + '33',
                    borderDash: playerIndex === 0 ? [] : [5, 5],
                    borderWidth: 2,
                    tension: 0.1,
                    pointRadius: 2
                });
            });
        });
        
        const chart = new Chart(ctx, {
            type: 'line',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Materials (Wood, Stone, Iron)',
                        color: '#d4af37',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        labels: {
                            color: '#d4af37',
                            font: {
                                size: 10
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        title: {
                            display: true,
                            text: 'Turn',
                            color: '#c9b59b'
                        },
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Amount',
                            color: '#c9b59b'
                        },
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    }
                }
            }
        });
        
        this.charts.set('materials', chart);
    }
    
    /**
     * Create military comparison chart
     */
    createMilitaryComparisonChart() {
        const canvas = document.getElementById('militaryChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const comparison = militaryAnalyzer.comparePlayers();
        if (!comparison) return;
        
        const players = [comparison.player1, comparison.player2];
        
        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Total Strength', 'Military Units', 'Siege Units', 'Naval Power', 'Veterans'],
                datasets: players.map((player, index) => ({
                    label: player.name,
                    data: [
                        player.totalStrength,
                        player.militaryUnits * 10, // Scale for visibility
                        player.siegeCapability * 50,
                        player.navalPower,
                        player.veteranCount * 20
                    ],
                    backgroundColor: this.chartColors[player.nation] || (index === 0 ? '#ff6b6b' : '#4ecdc4'),
                    borderColor: this.chartColors[player.nation] || (index === 0 ? '#ff6b6b' : '#4ecdc4'),
                    borderWidth: 1
                }))
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Military Comparison',
                        color: '#d4af37',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        labels: {
                            color: '#d4af37'
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    }
                }
            }
        });
        
        this.charts.set('military', chart);
    }
    
    /**
     * Create economic balance chart
     */
    createEconomicBalanceChart() {
        const canvas = document.getElementById('economyChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const comparison = economyAnalyzer.comparePlayers();
        if (!comparison) return;
        
        const players = [comparison.player1, comparison.player2];
        
        const chart = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Development', 'Military', 'Materials', 'Trade', 'Efficiency', 'Growth'],
                datasets: players.map((player, index) => ({
                    label: player.name,
                    data: [
                        parseFloat(player.economicBalance.developmentRatio),
                        parseFloat(player.economicBalance.militaryRatio),
                        parseFloat(player.economicBalance.materialsRatio),
                        parseFloat(player.economicBalance.tradeRatio),
                        player.efficiencyScore,
                        player.populationGrowthPotential
                    ],
                    borderColor: this.chartColors[player.nation] || (index === 0 ? '#ff6b6b' : '#4ecdc4'),
                    backgroundColor: (this.chartColors[player.nation] || (index === 0 ? '#ff6b6b' : '#4ecdc4')) + '33',
                    borderWidth: 2,
                    pointRadius: 4
                }))
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Economic Balance',
                        color: '#d4af37',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        labels: {
                            color: '#d4af37'
                        }
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100,
                        angleLines: {
                            color: 'rgba(212, 175, 55, 0.2)'
                        },
                        grid: {
                            color: 'rgba(212, 175, 55, 0.2)'
                        },
                        pointLabels: {
                            color: '#d4af37'
                        },
                        ticks: {
                            color: '#c9b59b',
                            backdropColor: 'rgba(26, 21, 17, 0.8)'
                        }
                    }
                }
            }
        });
        
        this.charts.set('economy', chart);
    }
    
    /**
     * Create diplomatic timeline
     */
    createDiplomaticTimeline() {
        const canvas = document.getElementById('diplomacyChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const timeline = diplomacyAnalyzer.getLawTimeline();
        
        // Group by player
        const players = dataStore.getHumanPlayers();
        const datasets = players.map(player => {
            const playerLaws = timeline.filter(l => l.playerId === player.id);
            const color = this.chartColors[player.nation] || '#888';
            
            return {
                label: player.name,
                data: playerLaws.map((law, index) => ({
                    x: law.turn,
                    y: index + 1
                })),
                borderColor: color,
                backgroundColor: color,
                showLine: false,
                pointRadius: 6,
                pointHoverRadius: 8
            };
        });
        
        const chart = new Chart(ctx, {
            type: 'scatter',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Law Adoption Timeline',
                        color: '#d4af37',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        labels: {
                            color: '#d4af37'
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const laws = timeline.filter(l => 
                                    l.playerId === context.datasetIndex && 
                                    l.turn === context.parsed.x
                                );
                                if (laws.length > 0) {
                                    return `${context.dataset.label}: ${laws[0].law}`;
                                }
                                return context.dataset.label;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        title: {
                            display: true,
                            text: 'Turn',
                            color: '#c9b59b'
                        },
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Laws Adopted',
                            color: '#c9b59b'
                        },
                        grid: {
                            color: 'rgba(212, 175, 55, 0.1)'
                        },
                        ticks: {
                            color: '#c9b59b'
                        }
                    }
                }
            }
        });
        
        this.charts.set('diplomacy', chart);
    }
    
    /**
     * Format resource name for display
     */
    formatResourceName(resource) {
        return resource.charAt(0).toUpperCase() + resource.slice(1);
    }
    
    /**
     * Update all charts with new data
     */
    updateAllCharts() {
        this.initializeCharts();
    }
    
    /**
     * Destroy all charts
     */
    destroyAllCharts() {
        this.charts.forEach(chart => {
            chart.destroy();
        });
        this.charts.clear();
    }
    
    /**
     * Export chart as image
     */
    exportChart(chartId) {
        const chart = this.charts.get(chartId);
        if (!chart) return;
        
        const url = chart.toBase64Image();
        const link = document.createElement('a');
        link.download = `${chartId}-chart.png`;
        link.href = url;
        link.click();
    }
}

// Create singleton instance
const chartManager = new ChartManager();

// Subscribe to events
if (typeof eventBus !== 'undefined') {
    eventBus.on(Events.DATA_LOADED, () => chartManager.initializeCharts());
    eventBus.on(Events.CHART_UPDATE, () => chartManager.updateAllCharts());
    eventBus.on(Events.CHART_EXPORT, (chartId) => chartManager.exportChart(chartId));
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = chartManager;
}