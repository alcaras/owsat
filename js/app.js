// Main application logic for Old World Save Analysis Tool

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    
    // File upload handling
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const loading = document.getElementById('loading');
    const results = document.getElementById('results');
    
    // Check for cached XML data on page load
    checkForCachedData();
    
    uploadArea.addEventListener('click', () => fileInput.click());
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        handleFile(e.dataTransfer.files[0]);
    });
    
    fileInput.addEventListener('change', (e) => {
        handleFile(e.target.files[0]);
    });

    async function handleFile(file) {
    if (!file) return;
    
    loading.classList.add('active');
    uploadArea.style.display = 'none';
    
    try {
        // Create parser instance
        const parser = new SaveParser();
        
        // Read file content and cache it
        let xmlContent;
        if (file.name.endsWith('.xml')) {
            xmlContent = await file.text();
        } else if (file.name.endsWith('.zip')) {
            const zip = await JSZip.loadAsync(file);
            const xmlFile = Object.keys(zip.files).find(name => name.endsWith('.xml'));
            if (xmlFile) {
                xmlContent = await zip.files[xmlFile].async('text');
            } else {
                throw new Error('No XML file found in ZIP');
            }
        }
        
        // Cache XML content and filename
        localStorage.setItem('owsat_cached_xml', xmlContent);
        localStorage.setItem('owsat_cached_filename', file.name);
        localStorage.setItem('owsat_cached_timestamp', Date.now().toString());
        
        // Parse the cached XML
        await parseAndDisplay(xmlContent);
        
    } catch (error) {
        console.error('Error processing file:', error);
        results.innerHTML = `<div class="error">Error: ${error.message}</div>`;
        results.classList.add('active');
    } finally {
        loading.classList.remove('active');
    }
}

// Check for cached data on page load
function checkForCachedData() {
    const cachedXML = localStorage.getItem('owsat_cached_xml');
    const cachedFilename = localStorage.getItem('owsat_cached_filename');
    const cachedTimestamp = localStorage.getItem('owsat_cached_timestamp');
    
    if (cachedXML && cachedFilename) {
        const timestamp = new Date(parseInt(cachedTimestamp));
        console.log(`Found cached save file: ${cachedFilename} (${timestamp.toLocaleString()})`);
        
        // Show cache info only
        const uploadArea = document.getElementById('uploadArea');
        uploadArea.innerHTML = `
            <div style="background: rgba(212, 175, 55, 0.1); padding: 15px; border-radius: 8px; text-align: center;">
                <p style="margin: 5px 0;"><strong>📋 Using cached save:</strong> ${cachedFilename}</p>
                <p style="font-size: 0.9em; opacity: 0.8; margin: 5px 0;">Cached: ${timestamp.toLocaleString()}</p>
            </div>
            <input type="file" id="fileInput" accept=".zip,.xml" style="display: none;">
        `;
        
        // Re-attach event listener for the hidden file input
        const newFileInput = document.getElementById('fileInput');
        newFileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFile(e.target.files[0]);
            }
        });
        
        // Auto-load cached data
        loadCachedData();
    }
}

// Load cached XML data
async function loadCachedData() {
    const cachedXML = localStorage.getItem('owsat_cached_xml');
    if (cachedXML) {
        const loading = document.getElementById('loading');
        const results = document.getElementById('results');
        
        loading.classList.add('active');
        results.classList.remove('active');
        
        try {
            await parseAndDisplay(cachedXML);
        } catch (error) {
            console.error('Error loading cached data:', error);
            results.innerHTML = `<div class="error">Error loading cached data: ${error.message}</div>`;
            results.classList.add('active');
        } finally {
            loading.classList.remove('active');
        }
    }
}

// Clear cached data
function clearCache() {
    localStorage.removeItem('owsat_cached_xml');
    localStorage.removeItem('owsat_cached_filename');
    localStorage.removeItem('owsat_cached_timestamp');
    location.reload();
}

// Parse XML content and display results
async function parseAndDisplay(xmlContent) {
    const parser = new SaveParser();
    
    // Parse XML string directly
    const data = await parser.parseXMLString(xmlContent);
    
    // Load data into store
    dataStore.loadFromParser(data);
    
    // Display results using dataStore
    displayResults();
}

function displayResults() {
    let html = '';
    
    // Create compatibility object for old displayResults code
    const data = {
        game: dataStore.gameData,
        players: dataStore.players,
        techHistory: dataStore.techHistory,
        lawHistory: dataStore.lawHistory,
        wonderHistory: dataStore.wonderHistory,
        eventLog: dataStore.eventHistory,
        yieldHistory: dataStore.yieldHistory
    };
    
    // Get additional data from dataStore
    const summary = dataStore.getSummary();
    const players = dataStore.getHumanPlayers();
    
    // Game Overview
    const humanCount = data.players.filter(p => p.isHuman).length;
    html += `
        <div class="upload-new-section">
            <button class="btn" onclick="document.getElementById('fileInput').click()">📁 Upload New Save</button>
        </div>
        <div class="card">
            <h2>🎮 Game Overview</h2>
            <div class="stats-grid">
                <div class="stat-box">
                    <h3>${data.game.turn || 0}</h3>
                    <p>Current Turn</p>
                </div>
                <div class="stat-box">
                    <h3>${humanCount}</h3>
                    <p>Human Players</p>
                </div>
                <div class="stat-box">
                    <h3>${data.techHistory.length}</h3>
                    <p>Techs Discovered</p>
                </div>
                <div class="stat-box">
                    <h3>${data.game.mapSize?.replace('MAPSIZE_', '') || 'Unknown'}</h3>
                    <p>Map Size</p>
                </div>
            </div>
        </div>
    `;
    
    // Player Comparison
    console.log('Players for comparison:', players.length, players.map(p => ({ name: p.name, isHuman: p.isHuman })));
    if (players.length >= 2) {
        const p0 = players[0];
        const p1 = players[1];
        
        html += `
            <div class="card">
                <h2>👥 Player Comparison</h2>
                <div class="player-comparison">
                    <div class="player-card player-0" style="border-color: ${getNationColor(p0.nation, 0)};">
                        <h3 style="color: ${getNationColor(p0.nation, 0)};">
                            ${p0.name} 
                            ${p0.nation ? `<span class="nation-name">(${p0.nation})</span>` : ''}
                            <span class="player-name-badge ${p0.isHuman ? 'badge-human' : 'badge-ai'}">
                                ${p0.isHuman ? 'Human' : 'AI'}
                            </span>
                        </h3>
                        <p><strong>Cities:</strong> ${p0.cities}</p>
                        <p><strong>Legitimacy:</strong> ${p0.legitimacy}</p>
                        <p><strong>Technologies:</strong> ${p0.techs.filter(t => !t.includes('_BONUS_')).length}</p>
                        <p><strong>Bonus Cards:</strong> ${p0.techs.filter(t => t.includes('_BONUS_')).length}</p>
                        <p><strong>Laws:</strong> ${p0.laws.length}</p>
                        <p><strong>Researching:</strong> ${formatTechName(p0.currentTech)}</p>
                        <a href="${generateTechTreeLink(p0, data)}" target="_blank" class="tech-tree-link">
                            🌳 View Tech Tree
                        </a>
                    </div>
                    <div class="player-card player-1" style="border-color: ${getNationColor(p1.nation, 1)};">
                        <h3 style="color: ${getNationColor(p1.nation, 1)};">
                            ${p1.name}
                            ${p1.nation ? `<span class="nation-name">(${p1.nation})</span>` : ''}
                            <span class="player-name-badge ${p1.isHuman ? 'badge-human' : 'badge-ai'}">
                                ${p1.isHuman ? 'Human' : 'AI'}
                            </span>
                        </h3>
                        <p><strong>Cities:</strong> ${p1.cities}</p>
                        <p><strong>Legitimacy:</strong> ${p1.legitimacy}</p>
                        <p><strong>Technologies:</strong> ${p1.techs.filter(t => !t.includes('_BONUS_')).length}</p>
                        <p><strong>Bonus Cards:</strong> ${p1.techs.filter(t => t.includes('_BONUS_')).length}</p>
                        <p><strong>Laws:</strong> ${p1.laws.length}</p>
                        <p><strong>Researching:</strong> ${formatTechName(p1.currentTech)}</p>
                        <a href="${generateTechTreeLink(p1, data)}" target="_blank" class="tech-tree-link">
                            🌳 View Tech Tree
                        </a>
                    </div>
                </div>
            </div>
        `;
        
        // Wonder Comparison
        if (data.wonderHistory && data.wonderHistory.length > 0) {
            html += `
                <div class="card">
                    <h2>🏛️ Wonder Timeline</h2>
                    ${createWonderComparison(data)}
                </div>
            `;
        }
        
        // Law Comparison
        if (p0.laws.length > 0 || p1.laws.length > 0) {
            html += `
                <div class="card">
                    <h2>⚖️ Law Comparison</h2>
                    ${createLawComparison(data)}
                </div>
            `;
        }
        
        // Technology Timeline
        html += `
            <div class="card">
                <h2>🔬 Technology Timeline</h2>
                <p style="font-size: 0.9em; color: #c9b59b; margin-bottom: 15px; font-style: italic;">
                    💡 Hover over techs: <span style="color: #4CAF50; font-weight: bold;">Green</span> = researched by both players, <span style="color: #2196F3; font-weight: bold;">Blue</span> = researched by only one player
                </p>
                ${createTechTimeline(data)}
            </div>
        `;
        
        // Improvements Comparison
        html += `
            <div class="card">
                <h2>🔨 Improvements Comparison</h2>
                ${createImprovementComparison(p0, p1)}
            </div>
        `;
        
        
        // Resource Progression Charts
        html += `
            <div class="card">
                <h2>📈 Resource Progression Over Time</h2>
                <div id="resourceProgressionCharts"></div>
            </div>
        `;
        
        // Law Timeline (side-by-side comparison)
        html += `
            <div class="card">
                <h2>⚖️ Law Timeline</h2>
                ${createLawTimeline(data)}
            </div>
        `;
        
        // Key Events
        html += `
            <div class="card">
                <h2>📜 Key Events</h2>
                ${createEventLog(data)}
            </div>
        `;
        
        // Key Insights
        html += `
            <div class="card">
                <h2>💡 Key Insights</h2>
                ${generateInsights(data)}
            </div>
        `;
    }
    
    // Resources Chart (available for all player counts)
    html += `
        <div class="card">
            <h2>💰 Resource Comparison</h2>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                <div class="chart-container">
                    <h3>Primary Resources</h3>
                    <canvas id="primaryResourceChart"></canvas>
                </div>
                <div class="chart-container">
                    <h3>Income Resources</h3>
                    <canvas id="incomeResourceChart"></canvas>
                </div>
            </div>
        </div>
    `;
    
    results.innerHTML = html;
    results.classList.add('active');
    
    // Add hover functionality for tech highlighting
    setTimeout(() => {
        const techElements = document.querySelectorAll('.tech-hover[data-tech]');
        
        // Function to highlight techs
        function highlightTech(techName) {
            // Find all techs with this same tech ID
            const matchingTechs = Array.from(techElements).filter(el => 
                el.getAttribute('data-tech') === techName
            );
            
            // Check how many different players have this tech
            const playersWithTech = new Set();
            matchingTechs.forEach(element => {
                const cell = element.closest('td');
                if (cell && cell.hasAttribute('data-player')) {
                    playersWithTech.add(cell.getAttribute('data-player'));
                }
            });
            
            // Debug logging
            console.log(`Tech: ${techName}, Players with tech:`, Array.from(playersWithTech), `Count: ${playersWithTech.size}`);
            
            // Determine highlight color
            // Green if both players have it (shared), blue if only one player has it (unique)
            const isShared = playersWithTech.size > 1;
            const highlightClass = isShared ? 'tech-hover-shared' : 'tech-hover-unique';
            console.log(`Using class: ${highlightClass}`);
            
            // Apply highlighting to all matching techs
            matchingTechs.forEach(element => {
                element.classList.add(highlightClass);
            });
        }
        
        // Function to remove all highlights
        function removeHighlights() {
            techElements.forEach(element => {
                element.classList.remove('tech-hover-shared', 'tech-hover-unique');
            });
        }
        
        // Handle tech name hover only
        techElements.forEach(techElement => {
            techElement.addEventListener('mouseenter', function() {
                const currentTech = this.getAttribute('data-tech');
                highlightTech(currentTech);
            });
            
            techElement.addEventListener('mouseleave', function() {
                removeHighlights();
            });
        });
    }, 100);
    
    // Create charts after DOM update
    setTimeout(() => {
        // Verify elements exist before creating charts
        const primaryCanvas = document.getElementById('primaryResourceChart');
        const incomeCanvas = document.getElementById('incomeResourceChart');
        
        if (primaryCanvas && incomeCanvas) {
            const humanPlayers = data.players.filter(p => p.isHuman);
            
            if (humanPlayers.length > 2) {
                // For 3+ human players, show a message instead of broken charts
                primaryCanvas.parentElement.innerHTML = '<p>⚠️ Charts only support 1-2 human players. Please load a different save file.</p>';
                incomeCanvas.parentElement.innerHTML = '<p>⚠️ Charts only support 1-2 human players. Please load a different save file.</p>';
            } else if (humanPlayers.length === 2) {
                createResourceChart(humanPlayers[0], humanPlayers[1]);
            } else if (humanPlayers.length === 1) {
                // For single player, create chart with just that player
                createResourceChart(humanPlayers[0], null);
            }
            
            // Only create progression charts for 1-2 human players
            if (humanPlayers.length <= 2 && humanPlayers.length > 0) {
                createResourceProgressionCharts(data);
            }
        } else {
            console.error('Chart canvases not found in DOM:', {
                primaryCanvas: !!primaryCanvas,
                incomeCanvas: !!incomeCanvas
            });
        }
    }, 100);
}

function hexToRgb(hex) {
    // Convert hex color to RGB values for rgba() usage
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? 
        `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` :
        '128, 128, 128'; // fallback gray
}

function generateTechTreeLink(player, data) {
    // Generate link to alcaras.github.io/owtt/ with tech parameters
    const baseUrl = 'https://alcaras.github.io/owtt/';
    
    // Map of tech IDs to their indices in the OWTT tech tree
    const techIndexMap = {
        'TECH_IRONWORKING': 0, 'TECH_STONECUTTING': 1, 'TECH_TRAPPING': 2, 'TECH_DIVINATION': 3,
        'TECH_ADMINISTRATION': 4, 'TECH_LABOR_FORCE': 5, 'TECH_HUSBANDRY': 6, 'TECH_DRAMA': 7,
        'TECH_POLIS': 8, 'TECH_MILITARY_DRILL': 9, 'TECH_ARISTOCRACY': 10, 'TECH_RHETORIC': 11,
        'TECH_NAVIGATION': 12, 'TECH_PHALANX': 13, 'TECH_SPOKED_WHEEL': 14, 'TECH_FORESTRY': 15,
        'TECH_STEEL': 16, 'TECH_SOVEREIGNTY': 17, 'TECH_METAPHYSICS': 18, 'TECH_COINAGE': 19,
        'TECH_CITIZENSHIP': 20, 'TECH_PORTCULLIS': 21, 'TECH_LAND_CONSOLIDATION': 22,
        'TECH_COMPOSITE_BOW': 23, 'TECH_MONASTICISM': 24, 'TECH_MACHINERY': 25,
        'TECH_SCHOLARSHIP': 26, 'TECH_STIRRUPS': 27, 'TECH_ARCHITECTURE': 28, 'TECH_MANOR': 29,
        'TECH_BATTLELINE': 30, 'TECH_DOCTRINE': 31, 'TECH_HYDRAULICS': 32, 'TECH_CARTOGRAPHY': 33,
        'TECH_LATEEN_SAIL': 34, 'TECH_JURISPRUDENCE': 35, 'TECH_MARTIAL_CODE': 36,
        'TECH_VAULTING': 37, 'TECH_BODKIN_ARROW': 38, 'TECH_WINDLASS': 39, 'TECH_FISCAL_POLICY': 40,
        'TECH_BARDING': 41, 'TECH_INFANTRY_SQUARE': 42, 'TECH_COHORTS': 43, 'TECH_CHAIN_DRIVE': 44,
        'TECH_BALLISTICS': 45, 'TECH_ECONOMIC_REFORM': 46, 'TECH_MILITARY_PRESTIGE': 47,
        'TECH_INDUSTRIAL_PROGRESS': 48
    };
    
    // Map nation to index
    const nationIndexMap = {
        'AKSUM': 0, 'ASSYRIA': 1, 'BABYLONIA': 2, 'CARTHAGE': 3, 'EGYPT': 4,
        'GREECE': 5, 'HITTITE': 6, 'KUSH': 7, 'PERSIA': 8, 'ROME': 9
    };
    
    const urlParts = [];
    
    // Add nation if we can identify it
    if (player.nation && nationIndexMap[player.nation] !== undefined) {
        urlParts.push(`n=${nationIndexMap[player.nation]}`);
    }
    
    // Get techs in research order from the tech history data
    const playerTechHistory = data.techHistory ? 
        data.techHistory.filter(th => th.player === player.id && !th.isBonus) 
        : [];
    
    // Sort by turn to get research order
    playerTechHistory.sort((a, b) => a.turn - b.turn);
    
    // Extract tech IDs in research order and convert to indices
    const techIndices = playerTechHistory
        .map(th => techIndexMap[th.tech])
        .filter(index => index !== undefined);
    
    if (techIndices.length > 0) {
        urlParts.push(`t=${techIndices.join(',')}`);
    }
    
    // Add bonus cards in research order
    const bonusCardHistory = data.techHistory ? 
        data.techHistory.filter(th => th.player === player.id && th.isBonus) 
        : [];
    
    // Debug bonus cards for this player
    console.log(`Bonus cards for ${player.name}:`, bonusCardHistory);
    
    // Sort by turn to get research order
    bonusCardHistory.sort((a, b) => a.turn - b.turn);
    
    // Create bonus card index mapping (assuming owtt uses same order)
    const bonusCardIndexMap = {
        'TECH_STONECUTTING_BONUS_STONE': 0,
        'TECH_ADMINISTRATION_BONUS_WORKER': 1,
        'TECH_HUSBANDRY_BONUS_FOOD': 2,
        'TECH_DRAMA_BONUS_SETTLER': 3,
        'TECH_ARISTOCRACY_BONUS_BORDERS': 4,
        'TECH_NAVIGATION_BONUS_BIREME': 5,
        'TECH_PHALANX_BONUS_ORDERS': 6,
        'TECH_SPOKED_WHEEL_BONUS_CHARIOT': 7,
        'TECH_FORESTRY_BONUS_SCIENTIST': 8,
        'TECH_STEEL_BONUS_TRAINING': 9,
        'TECH_SOVEREIGNTY_BONUS_CIVICS': 10,
        'TECH_COINAGE_BONUS_MONEY': 11,
        'TECH_HITTITE_CHARIOT_1_BONUS': 12,
        'TECH_HITTITE_CHARIOT_2_BONUS': 13,
        'TECH_LIGHT_CHARIOT_BONUS': 14,
        'TECH_AFRICAN_ELEPHANT_BONUS': 15,
        'TECH_TURRETED_ELEPHANT_BONUS': 16,
        'TECH_MOUNTED_LANCER_BONUS': 17,
        'TECH_HOPLITE_BONUS': 18,
        'TECH_PHALANGITE_BONUS': 19,
        'TECH_HASTATUS_BONUS': 20,
        'TECH_LEGIONARY_BONUS': 21,
        'TECH_MEDJAY_ARCHER_BONUS': 22,
        'TECH_BEJA_ARCHER_BONUS': 23
    };
    
    // Convert bonus cards to indices
    const bonusIndices = bonusCardHistory
        .map(bh => bonusCardIndexMap[bh.tech])
        .filter(index => index !== undefined);
    
    if (bonusIndices.length > 0) {
        urlParts.push(`b=${bonusIndices.join(',')}`);
    }
    
    // Return the URL with parameters
    return urlParts.length > 0 
        ? `${baseUrl}?${urlParts.join('&')}`
        : baseUrl;
}

function createTechTimeline(data) {
    // Debug: log the tech history
    console.log('Tech History:', data.techHistory);
    console.log('Players:', data.players.map(p => ({ id: p.id, name: p.name, team: p.team, isHuman: p.isHuman })));
    
    // Get human players first
    const humanPlayers = data.players.filter(p => p.isHuman);
    const humanPlayerIds = new Set(humanPlayers.map(p => p.id));
    
    // Combine tech discoveries for human players only
    const timeline = [];
    
    data.techHistory.forEach(th => {
        // Only include techs from human players
        if (humanPlayerIds.has(th.player)) {
            const player = data.players.find(p => p.id === th.player);
            if (player) {
                timeline.push({
                    turn: th.turn,
                    player: player.name,
                    playerId: th.player,
                    nation: player.nation,
                    tech: th.tech,
                    isBonus: th.isBonus,
                    type: 'tech'
                });
            }
        }
    });
    
    // Add current research for human players only
    humanPlayers.forEach(player => {
        if (player.techResearching) {
            timeline.push({
                turn: 'Current',
                player: player.name,
                playerId: player.id,
                nation: player.nation,
                tech: player.techResearching,
                isBonus: false,
                type: 'current'
            });
        }
    });
    
    // Sort by turn (handle 'Current' specially)
    timeline.sort((a, b) => {
        if (a.turn === 'Current') return 1;
        if (b.turn === 'Current') return -1;
        return a.turn - b.turn;
    });
    
    // Get human players for the timeline
    const displayPlayers = data.players.filter(p => p.isHuman);
    console.log('Tech timeline - display players:', displayPlayers.length, displayPlayers.map(p => p.name));
    console.log('Tech timeline - timeline length:', timeline.length);
    
    if (displayPlayers.length === 0) {
        return '<p>No human players found for tech timeline</p>';
    }
    
    if (timeline.length === 0) {
        return '<p>No tech discoveries found in timeline</p>';
    }
    
    const player1 = displayPlayers[0];
    const player2 = displayPlayers[1];
    const player3 = displayPlayers[2];
    
    // Create table with turn-by-turn progression
    let html = '<table class="tech-table" style="table-layout: fixed !important; width: auto !important;">';
    html += '<thead><tr>';
    html += '<th style="width: 80px;">Turn</th>';
    
    displayPlayers.forEach((player, index) => {
        if (player) {
            const color = getNationColor(player.nation, index);
            // Much narrower columns for easier comparison - just wide enough for tech names
            html += `<th style="width: 200px !important; background-color: ${color} !important; background: ${color} !important; color: #000 !important; padding: 8px; text-align: center;">${player.name}</th>`;
        }
    });
    
    html += '</tr></thead>';
    html += '<tbody>';
    
    // Group by turn
    const turnGroups = {};
    timeline.forEach(item => {
        if (!turnGroups[item.turn]) {
            turnGroups[item.turn] = {};
        }
        if (!turnGroups[item.turn][item.playerId]) {
            turnGroups[item.turn][item.playerId] = [];
        }
        turnGroups[item.turn][item.playerId].push(item);
    });
    
    // Display each turn
    const sortedTurns = Object.keys(turnGroups).sort((a, b) => {
        if (a === 'Current') return 1;
        if (b === 'Current') return -1;
        return parseInt(a) - parseInt(b);
    });
    
    sortedTurns.forEach(turn => {
        const group = turnGroups[turn];
        html += '<tr>';
        html += `<td style="text-align: center; font-weight: bold;">${turn}</td>`;
        
        // Show techs for each player
        displayPlayers.forEach(player => {
            if (player) {
                const playerTechs = group[player.id];
                if (playerTechs && playerTechs.length > 0) {
                    const techIds = playerTechs.map(item => item.tech).join(',');
                    html += `<td data-techs="${techIds}" data-player="${player.id}" data-turn="${turn}">`;
                    playerTechs.forEach(item => {
                        const techName = formatTechName(item.tech);
                        const isUnitBonus = item.tech && (
                            item.tech.includes('CHARIOT') || 
                            item.tech.includes('ELEPHANT') || 
                            item.tech.includes('LANCER') || 
                            item.tech.includes('HOPLITE') || 
                            item.tech.includes('HASTATUS') || 
                            item.tech.includes('LEGIONARY') || 
                            item.tech.includes('MEDJAY') || 
                            item.tech.includes('BEJA') || 
                            item.tech.includes('BIREME')
                        );
                        
                        if (item.isBonus) {
                            // Split bonus card name and effect for better formatting
                            let cardName = techName;
                            let effect = '';
                            
                            // Check if techName contains parentheses with the effect
                            const match = techName.match(/^(.*?)\s*\(([^)]+)\)$/);
                            if (match) {
                                cardName = match[1].trim();
                                effect = match[2].trim();
                            }
                            
                            if (isUnitBonus) {
                                html += `<span class="bonus-card tech-hover" data-tech="${item.tech}">⚔️ ${cardName}<br><small>(${effect})</small></span><br>`;
                            } else {
                                html += `<span class="bonus-card tech-hover" data-tech="${item.tech}">💎 ${cardName}<br><small>(${effect})</small></span><br>`;
                            }
                        } else if (item.type === 'current') {
                            html += `<em class="tech-hover" data-tech="${item.tech}">${techName}</em><br>`;
                        } else {
                            html += `<span class="tech-hover" data-tech="${item.tech}">${techName}</span><br>`;
                        }
                    });
                    html += '</td>';
                } else {
                    html += '<td class="tech-empty">-</td>';
                }
            }
        });
        
        html += '</tr>';
    });
    
    // Add current research
    if (displayPlayers.length > 0) {
        html += '<tr style="background: rgba(61, 47, 39, 0.4);">';
        html += '<td style="text-align: center; font-weight: bold;">Current</td>';
        displayPlayers.forEach(player => {
            if (player) {
                html += `<td><em>${formatTechName(player.currentTech || player.techResearching)}</em></td>`;
            }
        });
        html += '</tr>';
    }
    
    html += '</tbody></table>';
    
    return html;
}

function createLawTimeline(data) {
    // Get human players for display
    const humanPlayers = data.players.filter(p => p.isHuman);
    
    if (humanPlayers.length === 0) {
        return '<p>No human players detected</p>';
    }
    
    if (humanPlayers.length > 2) {
        return '<p>⚠️ This tool supports 1-2 human players only. Please load a different save file with 1-2 human players for optimal analysis.</p>';
    }
    
    if (humanPlayers.length === 1) {
        // Single player display
        const player = humanPlayers[0];
        const playerLaws = (data.lawHistory || []).filter(law => law.player === player.id);
        
        if (playerLaws.length === 0) {
            return '<p>No laws adopted yet</p>';
        }
        
        playerLaws.sort((a, b) => a.turn - b.turn);
        const playerColor = getNationColor(player.nation, 0);
        
        let html = `
            <p style="font-size: 0.9em; color: #c9b59b; margin-bottom: 15px; font-style: italic;">
                ⚖️ Laws adopted by ${player.name}
            </p>
            <table class="tech-table" style="table-layout: fixed !important; width: auto !important;">
                <thead>
                    <tr>
                        <th style="width: 80px;">Turn</th>
                        <th style="color: ${playerColor}; background: rgba(${hexToRgb(playerColor)}, 0.15);">${player.name}</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        playerLaws.forEach(law => {
            html += `
                <tr>
                    <td style="text-align: center; font-weight: bold;">${law.turn}</td>
                    <td style="background: rgba(${hexToRgb(playerColor)}, 0.1);">⚖️ Adopted ${formatLawName(law.law)}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        return html;
    }
    
    // Side-by-side event display for 2+ human players
    const p0 = humanPlayers[0];
    const p1 = humanPlayers[1];
    
    // Get events for each player from different sources
    const allEvents = [];
    
    // Add law history events
    if (data.lawHistory) {
        data.lawHistory.forEach(law => {
            allEvents.push({
                turn: law.turn,
                player: law.player,
                type: 'LAW_ADOPTED',
                text: `Adopted ${formatLawName(law.law)}`,
                priority: 3
            });
        });
    }
    
    // Add wonder history events
    if (data.wonderHistory) {
        data.wonderHistory.forEach(wonder => {
            allEvents.push({
                turn: wonder.turn,
                player: wonder.player,
                type: 'WONDER_COMPLETED',
                text: `Built ${formatWonderName(wonder.wonder)}${wonder.city ? ` in ${wonder.city}` : ''}`,
                priority: 1
            });
        });
    }
    
    // Add any other event history if available
    if (data.eventHistory) {
        data.eventHistory.forEach(event => {
            if (event.type === 'CITY_FOUNDED' || event.type === 'WAR_DECLARED' || event.type === 'PEACE_MADE') {
                allEvents.push({
                    turn: event.turn,
                    player: event.player || 0, // Default to player 0 if no player specified
                    type: event.type,
                    text: event.text || event.type.replace(/_/g, ' ').toLowerCase(),
                    priority: 2
                });
            }
        });
    }
    
    // Sort events by turn, then by priority (wonders first, then city founding, then laws)
    allEvents.sort((a, b) => {
        if (a.turn !== b.turn) return a.turn - b.turn;
        return a.priority - b.priority;
    });
    
    // Group events by turn
    const eventsByTurn = {};
    allEvents.forEach(event => {
        if (!eventsByTurn[event.turn]) {
            eventsByTurn[event.turn] = [];
        }
        eventsByTurn[event.turn].push(event);
    });
    
    // Get unique turns sorted
    const turns = Object.keys(eventsByTurn).map(t => parseInt(t)).sort((a, b) => a - b);
    
    if (turns.length === 0) {
        return '<p>No major events recorded</p>';
    }
    
    // Create side-by-side table with colored columns
    const p0Color = getNationColor(p0.nation, 0);
    const p1Color = getNationColor(p1.nation, 1);
    
    let html = `
        <p style="font-size: 0.9em; color: #c9b59b; margin-bottom: 15px; font-style: italic;">
            ⚖️ Law adoptions for both players side-by-side
        </p>
        <table class="tech-table" style="table-layout: fixed !important; width: auto !important;">
            <thead>
                <tr>
                    <th style="width: 80px;">Turn</th>
                    <th style="width: 300px; color: ${p0Color}; background: rgba(${hexToRgb(p0Color)}, 0.15);">${p0.name}</th>
                    <th style="width: 300px; color: ${p1Color}; background: rgba(${hexToRgb(p1Color)}, 0.15);">${p1.name}</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    // Show only the most recent 15 turns with events
    const recentTurns = turns.slice(-15);
    
    recentTurns.forEach(turn => {
        const turnEvents = eventsByTurn[turn];
        const p0Events = turnEvents.filter(e => e.player === p0.id);
        const p1Events = turnEvents.filter(e => e.player === p1.id);
        
        html += '<tr>';
        html += `<td style="text-align: center; font-weight: bold;">${turn}</td>`;
        
        // Player 0 events
        html += `<td style="background: rgba(${hexToRgb(p0Color)}, 0.1);">`;
        if (p0Events.length > 0) {
            p0Events.forEach(event => {
                html += `<div style="margin: 2px 0;">⚖️ ${event.text}</div>`;
            });
        } else {
            html += '-';
        }
        html += '</td>';
        
        // Player 1 events
        html += `<td style="background: rgba(${hexToRgb(p1Color)}, 0.1);">`;
        if (p1Events.length > 0) {
            p1Events.forEach(event => {
                html += `<div style="margin: 2px 0;">⚖️ ${event.text}</div>`;
            });
        } else {
            html += '-';
        }
        html += '</td>';
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    return html;
}

function createEventLog(data) {
    // Get human players for display
    const humanPlayers = data.players.filter(p => p.isHuman);
    
    if (humanPlayers.length === 0) {
        return '<p>No human players detected</p>';
    }
    
    if (humanPlayers.length > 2) {
        return '<p>⚠️ This tool supports 1-2 human players only. Please load a different save file with 1-2 human players for optimal analysis.</p>';
    }
    
    if (humanPlayers.length === 1) {
        // Single player display
        const player = humanPlayers[0];
        const allEvents = [];
        
        // Add wonder history events
        if (data.wonderHistory) {
            data.wonderHistory.filter(w => w.player === player.id).forEach(wonder => {
                allEvents.push({
                    turn: wonder.turn,
                    type: 'WONDER_COMPLETED',
                    text: `Built ${formatWonderName(wonder.wonder)}${wonder.city ? ` in ${wonder.city}` : ''}`,
                    priority: 1
                });
            });
        }
        
        // Add other events if available
        if (data.eventHistory) {
            data.eventHistory.filter(e => 
                (e.player === player.id || e.player === undefined) &&
                (e.type === 'CITY_FOUNDED' || e.type === 'WAR_DECLARED' || e.type === 'PEACE_MADE' || e.type === 'GOAL_COMPLETED')
            ).forEach(event => {
                allEvents.push({
                    turn: event.turn,
                    type: event.type,
                    text: event.text || event.type.replace(/_/g, ' ').toLowerCase(),
                    priority: 2
                });
            });
        }
        
        if (allEvents.length === 0) {
            return '<p>No major events recorded</p>';
        }
        
        allEvents.sort((a, b) => {
            if (a.turn !== b.turn) return a.turn - b.turn;
            return a.priority - b.priority;
        });
        
        const playerColor = getNationColor(player.nation, 0);
        
        let html = `
            <p style="font-size: 0.9em; color: #c9b59b; margin-bottom: 15px; font-style: italic;">
                📜 Key events for ${player.name}
            </p>
            <table class="tech-table" style="table-layout: fixed !important; width: auto !important;">
                <thead>
                    <tr>
                        <th style="width: 80px;">Turn</th>
                        <th style="color: ${playerColor}; background: rgba(${hexToRgb(playerColor)}, 0.15);">${player.name}</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        // Show only the most recent 15 events
        const recentEvents = allEvents.slice(-15);
        
        recentEvents.forEach(event => {
            const icon = event.type === 'WONDER_COMPLETED' ? '🏛️' : 
                       event.type === 'CITY_FOUNDED' ? '🏙️' : 
                       event.type === 'WAR_DECLARED' ? '⚔️' :
                       event.type === 'PEACE_MADE' ? '🕊️' :
                       event.type === 'GOAL_COMPLETED' ? '🎯' : '📜';
            
            html += `
                <tr>
                    <td style="text-align: center; font-weight: bold;">${event.turn}</td>
                    <td style="background: rgba(${hexToRgb(playerColor)}, 0.1);">${icon} ${event.text}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        return html;
    }
    
    // Side-by-side event display for 2+ human players
    const p0 = humanPlayers[0];
    const p1 = humanPlayers[1];
    
    // Get events for each player from different sources (excluding laws)
    const allEvents = [];
    
    // Add wonder history events
    if (data.wonderHistory) {
        data.wonderHistory.forEach(wonder => {
            allEvents.push({
                turn: wonder.turn,
                player: wonder.player,
                type: 'WONDER_COMPLETED',
                text: `Built ${formatWonderName(wonder.wonder)}${wonder.city ? ` in ${wonder.city}` : ''}`,
                priority: 1
            });
        });
    }
    
    // Add any other event history if available (but skip laws since they have their own section)
    if (data.eventHistory) {
        data.eventHistory.forEach(event => {
            if (event.type === 'CITY_FOUNDED' || event.type === 'WAR_DECLARED' || event.type === 'PEACE_MADE' || event.type === 'GOAL_COMPLETED') {
                allEvents.push({
                    turn: event.turn,
                    player: event.player || 0,
                    type: event.type,
                    text: event.text || event.type.replace(/_/g, ' ').toLowerCase(),
                    priority: 2
                });
            }
        });
    }
    
    // Sort events by turn, then by priority
    allEvents.sort((a, b) => {
        if (a.turn !== b.turn) return a.turn - b.turn;
        return a.priority - b.priority;
    });
    
    // Group events by turn
    const eventsByTurn = {};
    allEvents.forEach(event => {
        if (!eventsByTurn[event.turn]) {
            eventsByTurn[event.turn] = [];
        }
        eventsByTurn[event.turn].push(event);
    });
    
    // Get unique turns sorted
    const turns = Object.keys(eventsByTurn).map(t => parseInt(t)).sort((a, b) => a - b);
    
    if (turns.length === 0) {
        return '<p>No major events recorded</p>';
    }
    
    // Create side-by-side table with colored columns
    const p0Color = getNationColor(p0.nation, 0);
    const p1Color = getNationColor(p1.nation, 1);
    
    let html = `
        <p style="font-size: 0.9em; color: #c9b59b; margin-bottom: 15px; font-style: italic;">
            📜 Key events for both players side-by-side
        </p>
        <table class="tech-table" style="table-layout: fixed !important; width: auto !important;">
            <thead>
                <tr>
                    <th style="width: 80px;">Turn</th>
                    <th style="width: 300px; color: ${p0Color}; background: rgba(${hexToRgb(p0Color)}, 0.15);">${p0.name}</th>
                    <th style="width: 300px; color: ${p1Color}; background: rgba(${hexToRgb(p1Color)}, 0.15);">${p1.name}</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    // Show only the most recent 15 turns with events
    const recentTurns = turns.slice(-15);
    
    recentTurns.forEach(turn => {
        const turnEvents = eventsByTurn[turn];
        const p0Events = turnEvents.filter(e => e.player === p0.id);
        const p1Events = turnEvents.filter(e => e.player === p1.id);
        
        html += '<tr>';
        html += `<td style="text-align: center; font-weight: bold;">${turn}</td>`;
        
        // Player 0 events
        html += `<td style="background: rgba(${hexToRgb(p0Color)}, 0.1);">`;
        if (p0Events.length > 0) {
            p0Events.forEach(event => {
                const icon = event.type === 'WONDER_COMPLETED' ? '🏛️' : 
                           event.type === 'CITY_FOUNDED' ? '🏙️' : 
                           event.type === 'WAR_DECLARED' ? '⚔️' :
                           event.type === 'PEACE_MADE' ? '🕊️' :
                           event.type === 'GOAL_COMPLETED' ? '🎯' : '📜';
                html += `<div style="margin: 2px 0;">${icon} ${event.text}</div>`;
            });
        } else {
            html += '-';
        }
        html += '</td>';
        
        // Player 1 events
        html += `<td style="background: rgba(${hexToRgb(p1Color)}, 0.1);">`;
        if (p1Events.length > 0) {
            p1Events.forEach(event => {
                const icon = event.type === 'WONDER_COMPLETED' ? '🏛️' : 
                           event.type === 'CITY_FOUNDED' ? '🏙️' : 
                           event.type === 'WAR_DECLARED' ? '⚔️' :
                           event.type === 'PEACE_MADE' ? '🕊️' :
                           event.type === 'GOAL_COMPLETED' ? '🎯' : '📜';
                html += `<div style="margin: 2px 0;">${icon} ${event.text}</div>`;
            });
        } else {
            html += '-';
        }
        html += '</td>';
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    return html;
}

function generateInsights(data) {
    const insights = [];
    
    if (data.players.length >= 2) {
        const p0 = data.players[0];
        const p1 = data.players[1];
        
        // Tech comparison
        const p0Techs = p0.techs.filter(t => !t.includes('_BONUS_')).length;
        const p1Techs = p1.techs.filter(t => !t.includes('_BONUS_')).length;
        
        if (p0Techs > p1Techs) {
            insights.push(`${p0.name} leads in technology with ${p0Techs} vs ${p1Techs} techs`);
        } else if (p1Techs > p0Techs) {
            insights.push(`${p1.name} leads in technology with ${p1Techs} vs ${p0Techs} techs`);
        }
        
        // Bonus card comparison
        const p0Bonus = p0.techs.filter(t => t.includes('_BONUS_')).length;
        const p1Bonus = p1.techs.filter(t => t.includes('_BONUS_')).length;
        
        if (p0Bonus > 0 || p1Bonus > 0) {
            insights.push(`Bonus cards: ${p0.name} has ${p0Bonus}, ${p1.name} has ${p1Bonus}`);
        }
        
        // Tech pace from timeline
        if (data.techHistory.length > 0) {
            const p0TechCount = data.techHistory.filter(th => th.player === 0 && !th.isBonus).length;
            const p1TechCount = data.techHistory.filter(th => th.player === 1 && !th.isBonus).length;
            const currentTurn = parseInt(data.game.turn);
            
            if (currentTurn > 0) {
                const p0Pace = (p0TechCount / currentTurn * 10).toFixed(1);
                const p1Pace = (p1TechCount / currentTurn * 10).toFixed(1);
                insights.push(`Tech pace: ${p0.name} discovers ${p0Pace} techs per 10 turns, ${p1.name} discovers ${p1Pace}`);
            }
        }
        
        // City comparison
        if (p0.cities > p1.cities) {
            insights.push(`${p0.name} has more cities: ${p0.cities} vs ${p1.cities}`);
        } else if (p1.cities > p0.cities) {
            insights.push(`${p1.name} has more cities: ${p1.cities} vs ${p0.cities}`);
        }
        
        // Wonder comparison
        if (data.wonderHistory && data.wonderHistory.length > 0) {
            const p0Wonders = data.wonderHistory.filter(w => w.player === 0).length;
            const p1Wonders = data.wonderHistory.filter(w => w.player === 1).length;
            if (p0Wonders > 0 || p1Wonders > 0) {
                insights.push(`Wonders built: ${p0.name} has ${p0Wonders}, ${p1.name} has ${p1Wonders}`);
            }
        }
        
        // Law comparison
        if (p0.laws.length > 0 || p1.laws.length > 0) {
            insights.push(`Laws enacted: ${p0.name} has ${p0.laws.length}, ${p1.name} has ${p1.laws.length}`);
        }
        
        // Improvement comparison
        const imp0 = Object.values(p0.improvements || {}).reduce((a, b) => a + b, 0);
        const imp1 = Object.values(p1.improvements || {}).reduce((a, b) => a + b, 0);
        
        if (imp0 > imp1 && imp0 > 0) {
            insights.push(`${p0.name} has more improvements: ${imp0} vs ${imp1} (${(imp0/imp1).toFixed(1)}x)`);
        } else if (imp1 > imp0 && imp1 > 0) {
            insights.push(`${p1.name} has more improvements: ${imp1} vs ${imp0} (${(imp1/imp0).toFixed(1)}x)`);
        }
        
        // Resource totals (convert from tenths)
        const res0 = Object.values(p0.resources).reduce((a, b) => a + b, 0) / 10;
        const res1 = Object.values(p1.resources).reduce((a, b) => a + b, 0) / 10;
        
        if (res0 > res1 && res1 > 0) {
            insights.push(`${p0.name} has ${Math.round(res0/res1 * 10) / 10}x more total resources (${res0.toFixed(1)} vs ${res1.toFixed(1)})`);
        } else if (res1 > res0 && res0 > 0) {
            insights.push(`${p1.name} has ${Math.round(res1/res0 * 10) / 10}x more total resources (${res1.toFixed(1)} vs ${res0.toFixed(1)})`);
        }
    }
    
    if (insights.length === 0) {
        insights.push('Upload a save file to see detailed analysis');
    }
    
    return insights.map(i => `
        <div class="insight-box">
            <p>• ${i}</p>
        </div>
    `).join('');
}

}); // End of DOMContentLoaded