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
        
        // Show which save file was loaded
        const uploadArea = document.getElementById('uploadArea');
        uploadArea.innerHTML = `
            <div style="background: rgba(76, 175, 80, 0.1); padding: 15px; border-radius: 8px; text-align: center;">
                <p style="margin: 5px 0;"><strong>✅ Loaded save:</strong> ${file.name}</p>
                <p style="font-size: 0.9em; opacity: 0.8; margin: 5px 0;">Uploaded: ${new Date().toLocaleString()}</p>
            </div>
            <input type="file" id="fileInput" accept=".zip,.xml" style="display: none;">
            <button class="btn" onclick="document.getElementById('fileInput').click()">📁 Upload New Save</button>
        `;
        
        // Re-add event listener to the new file input
        const newFileInput = document.getElementById('fileInput');
        newFileInput.addEventListener('change', (e) => {
            handleFile(e.target.files[0]);
        });
        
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
    
    // Aggregate improvements for each player
    const playersWithImprovements = dataStore.players.map(player => {
        const playerCities = dataStore.cities.filter(city => city.playerId === player.id);
        const improvements = {};
        
        playerCities.forEach(city => {
            if (city.improvements && Array.isArray(city.improvements)) {
                city.improvements.forEach(imp => {
                    improvements[imp] = (improvements[imp] || 0) + 1;
                });
            }
        });
        
        return {
            ...player,
            improvements: improvements
        };
    });

    // Create compatibility object for old displayResults code
    const data = {
        game: dataStore.gameData,
        players: playersWithImprovements,
        cities: dataStore.cities,  // Add cities data
        characters: dataStore.characters,
        tiles: dataStore.tiles,
        units: dataStore.units,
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
        
        // City Founding Timeline
        html += `
            <div class="card">
                <h2>🏙️ City Founding Timeline</h2>
                <div id="city-founding-timeline"></div>
            </div>
        `;
        
        // Key Events
        html += `
            <div class="card">
                <h2>📜 Key Events</h2>
                ${createEventLog(data)}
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
            ${createDetailedResourceComparison(data, players)}
        </div>
    `;
    
    // Resource Progression Over Time Charts (only for 2 players with turn data)
    if (data.players.filter(p => p.isHuman).length === 2 && data.yieldHistory && data.yieldHistory.length > 0) {
        html += `
            <div class="card">
                <h2>📈 Resource Progression Over Time</h2>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-bottom: 20px;">
                    <div class="chart-container">
                        <h3>💰 Money</h3>
                        <canvas id="moneyProgressionChart"></canvas>
                    </div>
                    <div class="chart-container">
                        <h3>🍖 Food</h3>
                        <canvas id="foodProgressionChart"></canvas>
                    </div>
                    <div class="chart-container">
                        <h3>⚖️ Civics</h3>
                        <canvas id="civicsProgressionChart"></canvas>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-bottom: 20px;">
                    <div class="chart-container">
                        <h3>⚔️ Training</h3>
                        <canvas id="trainingProgressionChart"></canvas>
                    </div>
                    <div class="chart-container">
                        <h3>🔬 Science</h3>
                        <canvas id="scienceProgressionChart"></canvas>
                    </div>
                    <div class="chart-container">
                        <h3>⚙️ Iron</h3>
                        <canvas id="ironProgressionChart"></canvas>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div class="chart-container">
                        <h3>🗿 Stone</h3>
                        <canvas id="stoneProgressionChart"></canvas>
                    </div>
                    <div class="chart-container">
                        <h3>🪵 Wood</h3>
                        <canvas id="woodProgressionChart"></canvas>
                    </div>
                </div>
            </div>
        `;
    }
    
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
                // Also create progression charts if turn data is available
                if (data.yieldHistory && data.yieldHistory.length > 0) {
                    createResourceProgressionCharts(data, humanPlayers[0], humanPlayers[1]);
                }
            } else if (humanPlayers.length === 1) {
                // For single player, create chart with just that player
                createResourceChart(humanPlayers[0], null);
            }
            
            // Initialize city founding timeline
            if (typeof CityFoundingTimeline !== 'undefined') {
                const cityTimeline = new CityFoundingTimeline();
                cityTimeline.createTimeline(data, 'city-founding-timeline');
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
    // Uses new OWTT format: single 'o=' parameter with negative numbers for bonus cards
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
    
    // Get dynamic bonus card index mapping from our bonus cards module
    let bonusCardIndexMap = {};
    if (typeof BonusCards !== 'undefined' && BonusCards.createBonusCardIndexMap) {
        bonusCardIndexMap = BonusCards.createBonusCardIndexMap();
        console.log('Using dynamic bonus card mapping:', Object.keys(bonusCardIndexMap).length, 'cards');
    } else {
        console.log('BonusCards module not available, using fallback mapping');
        // Comprehensive fallback mapping matching OWTT order and indices
        bonusCardIndexMap = {
            // General bonus cards (first 20 indices)
            'TECH_STONECUTTING_BONUS_STONE': -1,
            'TECH_ADMINISTRATION_BONUS_WORKER': -2,  
            'TECH_HUSBANDRY_BONUS_FOOD': -3,
            'TECH_DRAMA_BONUS_SETTLER': -4,
            'TECH_ARISTOCRACY_BONUS_BORDERS': -5,
            'TECH_NAVIGATION_BONUS_BIREME': -6,
            'TECH_PHALANX_BONUS_ORDERS': -7,
            'TECH_SPOKED_WHEEL_BONUS_CHARIOT': -8,  // Free Chariot 
            'TECH_FORESTRY_BONUS_SCIENTIST': -9,
            'TECH_STEEL_BONUS_TRAINING': -10,
            'TECH_SOVEREIGNTY_BONUS_CIVICS': -11,    // Sovereignty Civics
            'TECH_SOVEREIGNITY_BONUS_CIVICS': -11,   // Alternative spelling
            'TECH_COINAGE_BONUS_MONEY': -12,
            'TECH_CITIZENSHIP_BONUS_MINISTER': -13,
            'TECH_PORTCULLIS_BONUS_MACEMAN': -14,
            'TECH_COMPOSITE_BOW_BONUS_ARCHER': -15,
            'TECH_MACHINERY_BONUS_ONAGER': -16,
            'TECH_SCHOLARSHIP_BONUS_SCIENTIST': -17,
            'TECH_STIRRUPS_BONUS_HORSEMAN': -18,
            'TECH_STIRRUPS_BONUS_HORSE_ARCHER': -19,
            
            // Nation-specific bonus cards (next indices)
            'TECH_BATTERING_RAM_BONUS': -21,           // Assyria
            'TECH_AKKADIAN_ARCHER_BONUS': -22,         // Babylonia  
            'TECH_AFRICAN_ELEPHANT_BONUS': -23,        // Carthage
            'TECH_LIGHT_CHARIOT_BONUS': -24,           // Egypt
            'TECH_HOPLITE_BONUS': -25,                 // Greece
            'TECH_PALTON_CAVALRY_BONUS': -26,          // Persia
            'TECH_HASTATUS_BONUS': -27,                // Rome
            'TECH_HITTITE_CHARIOT_1_BONUS': -28,       // Hittite
            'TECH_MEDJAY_ARCHER_BONUS': -29,           // Kush
            'TECH_DMT_WARRIOR_BONUS': -30,             // Aksum
            
            // Additional bonus cards that were unmapped
            'TECH_HYDRAULICS_BONUS_BALLISTA': -31,
            'TECH_BODKIN_ARROW_BONUS_LONGBOWMAN': -32,
            'TECH_WINDLASS_BONUS_CROSSBOWMAN': -33,
            'TECH_MACHINERY_BONUS_ONAGER': -34,
            'TECH_STIRRUPS_BONUS_HORSE_ARCHER': -35
        };
    }
    
    const urlParts = [];
    
    // Add nation if we can identify it
    if (player.nation && nationIndexMap[player.nation] !== undefined) {
        urlParts.push(`n=${nationIndexMap[player.nation]}`);
    }
    
    // Get all tech history (both regular techs and bonus cards) sorted by turn
    const allTechHistory = data.techHistory ? 
        data.techHistory.filter(th => th.player === player.id)
        : [];
    
    // Sort by turn to get research order
    allTechHistory.sort((a, b) => a.turn - b.turn);
    
    // Convert all techs and bonus cards to indices (bonus cards become negative)
    const allIndices = [];
    const unmappedBonusCards = [];
    
    allTechHistory.forEach(th => {
        if (th.isBonus) {
            if (bonusCardIndexMap[th.tech] !== undefined) {
                // Bonus card - use negative index
                allIndices.push(bonusCardIndexMap[th.tech]);
                console.log(`Mapped bonus card: ${th.tech} -> ${bonusCardIndexMap[th.tech]}`);
            } else {
                unmappedBonusCards.push(th.tech);
                console.warn(`Unmapped bonus card: ${th.tech}`);
            }
        } else if (!th.isBonus && techIndexMap[th.tech] !== undefined) {
            // Regular tech - use positive index
            allIndices.push(techIndexMap[th.tech]);
        }
    });
    
    // Debug output
    console.log(`Tech tree link for ${player.name}:`);
    console.log(`  - ${allIndices.length} total techs/bonuses mapped`);
    console.log(`  - ${unmappedBonusCards.length} unmapped bonus cards:`, unmappedBonusCards);
    console.log(`  - Final indices:`, allIndices);
    
    // Add the single 'o=' parameter with all indices
    if (allIndices.length > 0) {
        urlParts.push(`o=${allIndices.join(',')}`);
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
    
    // Create table with turn-by-turn progression (optimally sized columns with nation colors)
    let html = '<table class="tech-table" style="table-layout: auto !important; width: auto !important; max-width: 1000px;">';
    html += '<thead><tr>';
    html += '<th style="width: 80px; background: rgba(128, 128, 128, 0.3);">Turn</th>';
    
    displayPlayers.forEach((player, index) => {
        if (player) {
            const color = getNationColor(player.nation, index);
            const rgbColor = hexToRgb(color);
            // Auto-sized columns with faded nation color background like laws
            html += `<th style="min-width: 250px; color: ${color}; background: rgba(${rgbColor}, 0.15) !important; padding: 12px; text-align: center; font-weight: bold;">${player.name}</th>`;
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
        displayPlayers.forEach((player, index) => {
            if (player) {
                const playerTechs = group[player.id];
                const playerColor = getNationColor(player.nation, index);
                const rgbColor = hexToRgb(playerColor);
                if (playerTechs && playerTechs.length > 0) {
                    const techIds = playerTechs.map(item => item.tech).join(',');
                    html += `<td data-techs="${techIds}" data-player="${player.id}" data-turn="${turn}" style="background: rgba(${rgbColor}, 0.1);">`;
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
                            // Single line formatting for bonus cards with icon and effect
                            if (isUnitBonus) {
                                html += `<span class="bonus-card tech-hover" data-tech="${item.tech}" style="white-space: nowrap; display: inline-block; margin-bottom: 2px;">⚔️ ${techName}</span><br>`;
                            } else {
                                html += `<span class="bonus-card tech-hover" data-tech="${item.tech}" style="white-space: nowrap; display: inline-block; margin-bottom: 2px;">💎 ${techName}</span><br>`;
                            }
                        } else if (item.type === 'current') {
                            html += `<em class="tech-hover" data-tech="${item.tech}" style="margin-bottom: 2px; display: inline-block;">${techName}</em><br>`;
                        } else {
                            html += `<span class="tech-hover" data-tech="${item.tech}" style="margin-bottom: 2px; display: inline-block;">${techName}</span><br>`;
                        }
                    });
                    html += '</td>';
                } else {
                    const playerColor = getNationColor(player.nation, index);
                    const rgbColor = hexToRgb(playerColor);
                    html += `<td class="tech-empty" style="background: rgba(${rgbColor}, 0.1);">-</td>`;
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

function createDetailedResourceComparison(data, players) {
    const humanPlayers = players.filter(p => p.isHuman);
    
    if (humanPlayers.length === 0) {
        return '<p>No human players detected</p>';
    }
    
    if (humanPlayers.length > 2) {
        return '<p>⚠️ Detailed resource comparison supports 1-2 human players only.</p>';
    }
    
    let html = '<h3 style="margin: 20px 0 15px 0;">📊 Detailed Resource Analysis</h3>';
    
    if (humanPlayers.length === 1) {
        // Single player table
        const player = humanPlayers[0];
        const playerColor = getNationColor(player.nation, 0);
        
        // Calculate totals for science (sum of all tech discoveries)
        const scienceFromTechs = data.techHistory ? 
            data.techHistory.filter(t => t.player === player.id).length * 50 : 0; // Rough estimate
        
        html += `
            <table class="tech-table" style="margin: 10px 0;">
                <thead>
                    <tr>
                        <th style="background: rgba(128, 128, 128, 0.3);">Resource</th>
                        <th style="color: ${playerColor}; background: rgba(${hexToRgb(playerColor)}, 0.15);">${player.name}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td>Civics</td><td>${player.resources?.civics || 0} (+${player.resources?.civicsIncome || 0}/turn)</td></tr>
                    <tr><td>Training</td><td>${player.resources?.training || 0} (+${player.resources?.trainingIncome || 0}/turn)</td></tr>
                    <tr><td>Orders</td><td>+${player.resources?.ordersIncome || 0}/turn</td></tr>
                    <tr><td>Science</td><td>+${player.resources?.scienceIncome || 0}/turn (Total: ${scienceFromTechs})</td></tr>
                    <tr><td>Money</td><td>${player.resources?.money || 0} (+${player.resources?.moneyIncome || 0}/turn)</td></tr>
                    <tr><td>Food</td><td>${player.resources?.food || 0} (+${player.resources?.foodIncome || 0}/turn)</td></tr>
                </tbody>
            </table>
        `;
    } else {
        // Two player comparison
        const [p0, p1] = humanPlayers;
        const p0Color = getNationColor(p0.nation, 0);
        const p1Color = getNationColor(p1.nation, 1);
        
        // Calculate totals for science (sum of all tech discoveries)
        const p0ScienceFromTechs = data.techHistory ? 
            data.techHistory.filter(t => t.player === p0.id).length * 50 : 0; // Rough estimate
        const p1ScienceFromTechs = data.techHistory ? 
            data.techHistory.filter(t => t.player === p1.id).length * 50 : 0; // Rough estimate
        
        html += `
            <table class="tech-table" style="margin: 10px 0;">
                <thead>
                    <tr>
                        <th style="background: rgba(128, 128, 128, 0.3);">Resource</th>
                        <th style="color: ${p0Color}; background: rgba(${hexToRgb(p0Color)}, 0.15);">${p0.name}</th>
                        <th style="color: ${p1Color}; background: rgba(${hexToRgb(p1Color)}, 0.15);">${p1.name}</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Civics</td>
                        <td style="background: rgba(${hexToRgb(p0Color)}, 0.1);">${p0.resources?.civics || 0} (+${p0.resources?.civicsIncome || 0}/turn)</td>
                        <td style="background: rgba(${hexToRgb(p1Color)}, 0.1);">${p1.resources?.civics || 0} (+${p1.resources?.civicsIncome || 0}/turn)</td>
                    </tr>
                    <tr>
                        <td>Training</td>
                        <td style="background: rgba(${hexToRgb(p0Color)}, 0.1);">${p0.resources?.training || 0} (+${p0.resources?.trainingIncome || 0}/turn)</td>
                        <td style="background: rgba(${hexToRgb(p1Color)}, 0.1);">${p1.resources?.training || 0} (+${p1.resources?.trainingIncome || 0}/turn)</td>
                    </tr>
                    <tr>
                        <td>Orders</td>
                        <td style="background: rgba(${hexToRgb(p0Color)}, 0.1);">+${p0.resources?.ordersIncome || 0}/turn</td>
                        <td style="background: rgba(${hexToRgb(p1Color)}, 0.1);">+${p1.resources?.ordersIncome || 0}/turn</td>
                    </tr>
                    <tr>
                        <td>Science</td>
                        <td style="background: rgba(${hexToRgb(p0Color)}, 0.1);">+${p0.resources?.scienceIncome || 0}/turn (Total: ${p0ScienceFromTechs})</td>
                        <td style="background: rgba(${hexToRgb(p1Color)}, 0.1);">+${p1.resources?.scienceIncome || 0}/turn (Total: ${p1ScienceFromTechs})</td>
                    </tr>
                    <tr style="background: rgba(61, 47, 39, 0.3);">
                        <td><strong>Money</strong></td>
                        <td style="background: rgba(${hexToRgb(p0Color)}, 0.15);"><strong>${p0.resources?.money || 0} (+${p0.resources?.moneyIncome || 0}/turn)</strong></td>
                        <td style="background: rgba(${hexToRgb(p1Color)}, 0.15);"><strong>${p1.resources?.money || 0} (+${p1.resources?.moneyIncome || 0}/turn)</strong></td>
                    </tr>
                    <tr style="background: rgba(61, 47, 39, 0.3);">
                        <td><strong>Food</strong></td>
                        <td style="background: rgba(${hexToRgb(p0Color)}, 0.15);"><strong>${p0.resources?.food || 0} (+${p0.resources?.foodIncome || 0}/turn)</strong></td>
                        <td style="background: rgba(${hexToRgb(p1Color)}, 0.15);"><strong>${p1.resources?.food || 0} (+${p1.resources?.foodIncome || 0}/turn)</strong></td>
                    </tr>
                </tbody>
            </table>
        `;
    }
    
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
        if (data.eventLog) {
            data.eventLog.filter(e => 
                (e.player === player.id || e.player === undefined) &&
                (e.type === 'CITY_FOUNDED' || e.type === 'WAR_DECLARED' || e.type === 'PEACE_MADE' || e.type === 'GOAL_COMPLETED' || 
                 e.text && (e.text.toLowerCase().includes('war') || e.text.toLowerCase().includes('peace') || e.text.toLowerCase().includes('goal')))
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
    if (data.eventLog) {
        data.eventLog.forEach(event => {
            if (event.type === 'CITY_FOUNDED' || event.type === 'WAR_DECLARED' || event.type === 'PEACE_MADE' || event.type === 'GOAL_COMPLETED' ||
                (event.text && (event.text.toLowerCase().includes('war') || event.text.toLowerCase().includes('peace') || event.text.toLowerCase().includes('goal')))) {
                allEvents.push({
                    turn: event.turn,
                    player: event.player !== undefined ? event.player : 0,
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