// Visualization functions for Old World save analysis

// Nation colors from game files (XML/Infos/color.xml)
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

function getNationColor(nation, index) {
    // Return nation-specific color or default based on player index
    if (nation) {
        // Remove NATION_ prefix if present
        const nationKey = nation.replace('NATION_', '');
        if (NATION_COLORS[nationKey]) {
            return NATION_COLORS[nationKey];
        }
    }
    return index === 0 ? '#FF6B6B' : '#4ECDC4';
}

function createResourceChart(p0, p1) {
    // Create primary resources chart
    createPrimaryResourceChart(p0, p1);
    
    // Create income resources chart
    createIncomeResourceChart(p0, p1);
}

function createPrimaryResourceChart(p0, p1) {
    const ctx = document.getElementById('primaryResourceChart').getContext('2d');
    
    // Primary resources (removed orders)
    const primaryResources = ['money', 'food', 'iron', 'stone', 'wood'];
    
    // Only include resources that exist for either player
    const labels = primaryResources.filter(resource => 
        (p0.resources && p0.resources[resource] !== undefined) || 
        (p1 && p1.resources && p1.resources[resource] !== undefined)
    );
    const data0 = labels.map(r => (p0.resources[r] || 0) / 10);
    
    const color0 = getNationColor(p0.nation, 0);
    
    const datasets = [
        {
            label: p0.name,
            data: data0,
            backgroundColor: color0 + '80', // Add transparency
            borderColor: color0,
            borderWidth: 1
        }
    ];
    
    // Add second player data if available
    if (p1) {
        const data1 = labels.map(r => (p1.resources[r] || 0) / 10);
        const color1 = getNationColor(p1.nation, 1);
        
        datasets.push({
            label: p1.name,
            data: data1,
            backgroundColor: color1 + '80', // Add transparency
            borderColor: color1,
            borderWidth: 1
        });
    }
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.map(l => l.charAt(0).toUpperCase() + l.slice(1).toLowerCase()),
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(1);
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(1)}`;
                        }
                    }
                }
            }
        }
    });
}

function createIncomeResourceChart(p0, p1) {
    const ctx = document.getElementById('incomeResourceChart').getContext('2d');
    
    // Income resources
    const incomeResources = ['science', 'civics', 'training', 'luxuries'];
    
    // Only include resources that exist for either player
    const labels = incomeResources.filter(resource => 
        (p0.resources && p0.resources[resource] !== undefined) || 
        (p1 && p1.resources && p1.resources[resource] !== undefined)
    );
    const data0 = labels.map(r => (p0.resources[r] || 0) / 10);
    
    const color0 = getNationColor(p0.nation, 0);
    
    const datasets = [
        {
            label: p0.name,
            data: data0,
            backgroundColor: color0 + '80',
            borderColor: color0,
            borderWidth: 1
        }
    ];
    
    // Add second player data if available
    if (p1) {
        const data1 = labels.map(r => (p1.resources[r] || 0) / 10);
        const color1 = getNationColor(p1.nation, 1);
        
        datasets.push({
            label: p1.name,
            data: data1,
            backgroundColor: color1 + '80',
            borderColor: color1,
            borderWidth: 1
        });
    }
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.map(l => l.charAt(0).toUpperCase() + l.slice(1).toLowerCase()),
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(1);
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(1)}`;
                        }
                    }
                }
            }
        }
    });
}

function createResourceProgressionCharts(data) {
    const container = document.getElementById('resourceProgressionCharts');
    const humanPlayers = data.players.filter(p => p.isHuman);
    
    if (humanPlayers.length < 2) return;
    
    // Check if we have yield history data
    if (!dataStore.yieldHistory || dataStore.yieldHistory.length === 0) {
        container.innerHTML = '<p>No resource progression data available in this save file.</p>';
        return;
    }
    
    // Define all resources to track
    const resources = ['money', 'food', 'iron', 'stone', 'wood', 'orders', 'science', 'civics', 'training', 'luxuries'];
    
    // Create grid layout for charts
    container.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 20px;">
            ${resources.map(resource => `
                <div class="chart-container" style="height: 300px;">
                    <h4>${resource.charAt(0).toUpperCase() + resource.slice(1)}</h4>
                    <canvas id="${resource}ProgressionChart"></canvas>
                </div>
            `).join('')}
        </div>
    `;
    
    // Create individual charts for each resource
    resources.forEach(resource => {
        createResourceProgressionChart(resource, humanPlayers, data);
    });
}

function createResourceProgressionChart(resourceType, players, data) {
    const canvas = document.getElementById(`${resourceType}ProgressionChart`);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Get resource history data from dataStore
    const datasets = players.map((player, index) => {
        const history = dataStore.getResourceHistory(player.id, resourceType);
        const color = getNationColor(player.nation, index);
        
        return {
            label: player.name,
            data: history.map(h => ({ x: h.turn, y: h.value / 10 })), // Convert from tenths
            borderColor: color,
            backgroundColor: color + '33',
            borderWidth: 2,
            tension: 0.1,
            pointRadius: 2,
            pointHoverRadius: 4,
            fill: false
        };
    });
    
    new Chart(ctx, {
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
                legend: {
                    labels: {
                        color: '#d4af37',
                        font: { size: 11 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(26, 21, 17, 0.9)',
                    titleColor: '#d4af37',
                    bodyColor: '#c9b59b',
                    borderColor: '#d4af37',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(1)}`;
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
                        color: '#c9b59b',
                        font: { size: 10 }
                    },
                    grid: {
                        color: 'rgba(212, 175, 55, 0.1)'
                    },
                    ticks: {
                        color: '#c9b59b',
                        font: { size: 9 }
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: resourceType.charAt(0).toUpperCase() + resourceType.slice(1),
                        color: '#c9b59b',
                        font: { size: 10 }
                    },
                    grid: {
                        color: 'rgba(212, 175, 55, 0.1)'
                    },
                    ticks: {
                        color: '#c9b59b',
                        font: { size: 9 },
                        callback: function(value) {
                            return value.toFixed(1);
                        }
                    }
                }
            }
        }
    });
}

function createLawComparison(data) {
    const p0 = data.players[0];
    const p1 = data.players[1];
    
    // Get all laws from both players
    const allLaws = new Set([...p0.laws, ...p1.laws]);
    
    // Match with historical data for timing
    const lawTimings = {};
    data.lawHistory.forEach(lh => {
        if (!lawTimings[lh.law]) lawTimings[lh.law] = {};
        lawTimings[lh.law][lh.player] = lh.turn;
    });
    
    let html = '<table>';
    html += '<thead><tr>';
    html += '<th>Law</th>';
    html += `<th>${p0.name}</th>`;
    html += `<th>${p1.name}</th>`;
    html += '</tr></thead>';
    html += '<tbody>';
    
    // Sort laws by category (we can enhance this with actual categories from game files later)
    Array.from(allLaws).sort().forEach(law => {
        const has0 = p0.laws.includes(law);
        const has1 = p1.laws.includes(law);
        const turn0 = lawTimings[law]?.[0];
        const turn1 = lawTimings[law]?.[1];
        
        html += '<tr>';
        html += `<td>${formatLawName(law)}</td>`;
        html += `<td>${has0 ? (turn0 ? `Turn ${turn0}` : '✓') : '-'}</td>`;
        html += `<td>${has1 ? (turn1 ? `Turn ${turn1}` : '✓') : '-'}</td>`;
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    return html;
}

function createWonderComparison(data) {
    const wonderEvents = data.wonderHistory;
    
    if (wonderEvents.length === 0) {
        return '<p>No wonders completed yet</p>';
    }
    
    let html = '<div class="wonder-timeline">';
    
    // Sort by turn
    wonderEvents.sort((a, b) => a.turn - b.turn);
    
    wonderEvents.forEach(wonder => {
        const player = data.players[wonder.player];
        if (!player) return;
        
        const color = getNationColor(player.nation, wonder.player);
        
        html += `
            <div class="wonder-item" style="border-left: 4px solid ${color};">
                <div class="wonder-header">
                    <span class="wonder-name">${formatWonderName(wonder.wonder)}</span>
                    <span class="wonder-turn">Turn ${wonder.turn}</span>
                </div>
                <div class="wonder-details">
                    <span class="wonder-player" style="color: ${color};">${player.name}</span>
                    ${wonder.city ? `<span class="wonder-city">in ${wonder.city}</span>` : ''}
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    return html;
}

function formatLawName(law) {
    if (!law) return 'None';
    return law.replace('LAW_', '')
              .replace(/_/g, ' ')
              .toLowerCase()
              .replace(/\b\w/g, l => l.toUpperCase());
}

function formatWonderName(wonder) {
    if (!wonder) return 'Unknown';
    return wonder.replace('WONDER_', '')
                 .replace('IMPROVEMENT_', '')
                 .replace(/_/g, ' ')
                 .toLowerCase()
                 .replace(/\b\w/g, l => l.toUpperCase());
}

function formatTechName(tech) {
    if (!tech) return 'None';
    
    // Use OWTT bonus cards data for rich display names
    if (tech.includes('_BONUS')) {
        // Check if we have our new bonus cards module
        if (typeof BonusCards !== 'undefined' && BonusCards.getBonusCardName) {
            const richName = BonusCards.getBonusCardName(tech);
            if (richName && richName !== tech) {
                return richName;
            }
        }
        
        // Fallback to legacy bonus card mappings
        if (typeof BONUS_CARD_NAMES !== 'undefined' && BONUS_CARD_NAMES[tech]) {
            return BONUS_CARD_NAMES[tech];
        }
        
        // Handle regular bonus cards like owtt format (final fallback)
        if (tech.includes('_BONUS_')) {
            const baseTech = tech.split('_BONUS_')[0].replace('TECH_', '');
            const bonusType = tech.split('_BONUS_')[1];
            
            const formattedBase = baseTech.replace(/_/g, ' ')
                .toLowerCase()
                .replace(/\b\w/g, l => l.toUpperCase());
            
            const formattedBonus = bonusType.replace(/_/g, ' ')
                .toLowerCase()
                .replace(/\b\w/g, l => l.toUpperCase());
                
            return `${formattedBase} Bonus ${formattedBonus}`;
        }
    }
    
    // Regular tech formatting
    return tech.replace('TECH_', '')
              .replace(/_/g, ' ')
              .toLowerCase()
              .replace(/\b\w/g, l => l.toUpperCase());
}

function formatImprovementName(imp) {
    return imp.replace('IMPROVEMENT_', '').replace(/_/g, ' ')
             .toLowerCase()
             .replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Create resource progression charts over time
 * @param {Object} data - Game data with yieldHistory
 * @param {Object} p0 - Player 0
 * @param {Object} p1 - Player 1
 */
function createResourceProgressionCharts(data, p0, p1) {
    // Create individual charts for each resource
    const resources = ['money', 'food', 'civics', 'training', 'science', 'iron', 'stone', 'wood'];
    
    resources.forEach(resource => {
        const canvasId = `${resource}ProgressionChart`;
        const resourceName = resource.charAt(0).toUpperCase() + resource.slice(1);
        createProgressionChart(canvasId, data, p0, p1, [resource], resourceName);
    });
}

/**
 * Create a single progression chart
 * @param {string} canvasId - Canvas element ID
 * @param {Object} data - Game data
 * @param {Object} p0 - Player 0
 * @param {Object} p1 - Player 1
 * @param {Array} resources - Resource names to chart
 * @param {string} title - Chart title
 */
function createProgressionChart(canvasId, data, p0, p1, resources, title) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        console.warn(`Canvas ${canvasId} not found for progression chart`);
        return;
    }
    
    const ctx = canvas.getContext('2d');
    
    // Get nation colors
    const p0Color = getNationColor(p0.nation, 0);
    const p1Color = getNationColor(p1.nation, 1);
    
    // Extract turn data for both players
    const yieldData = data.yieldHistory || [];
    const turns = [...new Set(yieldData.map(y => y.turn))].sort((a, b) => a - b);
    
    const datasets = [];
    
    // Since we're doing one chart per resource, just use the first (and only) resource
    const resource = resources[0];
    
    // Player 0 data
    const p0Data = turns.map(turn => {
        const turnData = yieldData.find(y => y.turn === turn && y.player === p0.id);
        return turnData ? (turnData[resource] || 0) : 0;
    });
    
    datasets.push({
        label: p0.name,
        data: p0Data,
        borderColor: p0Color,
        backgroundColor: p0Color + '20',
        tension: 0.1,
        pointRadius: 4,
        borderWidth: 3
    });
    
    // Player 1 data (if exists)
    if (p1) {
        const p1Data = turns.map(turn => {
            const turnData = yieldData.find(y => y.turn === turn && y.player === p1.id);
            return turnData ? (turnData[resource] || 0) : 0;
        });
        
        datasets.push({
            label: p1.name,
            data: p1Data,
            borderColor: p1Color,
            backgroundColor: p1Color + '20',
            tension: 0.1,
            pointRadius: 4,
            borderWidth: 3
        });
    }
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: turns,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: title,
                    color: '#c9b59b'
                },
                legend: {
                    labels: {
                        color: '#c9b59b',
                        usePointStyle: true
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Turn',
                        color: '#c9b59b'
                    },
                    ticks: {
                        color: '#c9b59b'
                    },
                    grid: {
                        color: 'rgba(201, 181, 155, 0.1)'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Resource Amount',
                        color: '#c9b59b'
                    },
                    ticks: {
                        color: '#c9b59b'
                    },
                    grid: {
                        color: 'rgba(201, 181, 155, 0.1)'
                    },
                    beginAtZero: true
                }
            }
        }
    });
}