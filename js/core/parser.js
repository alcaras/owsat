/**
 * Old World Save File Parser
 * Comprehensive XML parser that extracts all available game data
 */

class SaveParser {
    constructor() {
        this.data = null;
        this.xmlDoc = null;
    }

    /**
     * Parse XML string directly
     */
    async parseXMLString(xmlContent) {
        return this.parseXML(xmlContent);
    }

    /**
     * Parse save file content (XML or ZIP)
     */
    async parseFile(file) {
        let xmlContent;
        
        if (file.name.endsWith('.zip')) {
            // Handle ZIP file
            const zip = await JSZip.loadAsync(file);
            const xmlFile = Object.keys(zip.files).find(name => name.endsWith('.xml'));
            if (!xmlFile) {
                throw new Error('No XML file found in ZIP');
            }
            xmlContent = await zip.files[xmlFile].async('string');
        } else if (file.name.endsWith('.xml')) {
            // Handle XML file directly
            xmlContent = await file.text();
        } else {
            throw new Error('Unsupported file type');
        }
        
        return this.parseXML(xmlContent);
    }

    /**
     * Parse XML content and extract all game data
     */
    parseXML(xmlString) {
        const parser = new DOMParser();
        this.xmlDoc = parser.parseFromString(xmlString, 'text/xml');
        
        const tilesData = this.extractTiles();
        
        this.data = {
            metadata: this.extractMetadata(),
            game: this.extractGameInfo(),
            players: this.extractPlayers(),
            cities: this.extractCities(),
            characters: this.extractCharacters(),
            tiles: tilesData,
            units: this.extractUnits(tilesData),
            tribes: this.extractTribes(),
            events: {
                permanent: this.extractPermanentLog(),
                chat: this.extractChatLog()
            },
            history: {
                tech: [],
                laws: [],
                wonders: [],
                cities: [],
                wars: [],
                goals: []
            },
            turnData: this.extractTurnByTurnData()
        };
        
        // Process events to populate history
        this.processEventHistory();
        
        // Link relationships between entities
        this.linkEntities();
        
        return this.data;
    }

    /**
     * Extract game metadata from root attributes
     */
    extractMetadata() {
        const root = this.xmlDoc.documentElement;
        return {
            saveDate: root.getAttribute('SaveDate'),
            version: root.getAttribute('Version'),
            gameId: root.getAttribute('GameId'),
            gameName: root.getAttribute('GameName'),
            gameMode: root.getAttribute('GameMode'),
            mapClass: root.getAttribute('MapClass'),
            mapSize: root.getAttribute('MapSize'),
            mapWidth: parseInt(root.getAttribute('MapWidth')),
            turnStyle: root.getAttribute('TurnStyle'),
            turnScale: root.getAttribute('TurnScale'),
            difficulty: root.getAttribute('Difficulty'),
            seed: root.getAttribute('FirstSeed')
        };
    }

    /**
     * Extract core game information
     */
    extractGameInfo() {
        const gameNode = this.xmlDoc.querySelector('Game');
        if (!gameNode) return {};
        
        return {
            turn: parseInt(this.getNodeText(gameNode, 'Turn', '0')),
            playerTurn: parseInt(this.getNodeText(gameNode, 'PlayerTurn', '0')),
            teamTurn: parseInt(this.getNodeText(gameNode, 'TeamTurn', '0')),
            gameOver: this.nodeExists(gameNode, 'GameOver'),
            noFogOfWar: this.nodeExists(gameNode, 'NoFogOfWar'),
            // prices: this.extractYieldPrices(gameNode), // TODO: implement if needed
            mapSize: this.getNodeText(gameNode, 'MapSize'),
            mapClass: this.getNodeText(gameNode, 'MapClass')
        };
    }

    /**
     * Extract all player data
     */
    extractPlayers() {
        const players = [];
        const playerNodes = this.xmlDoc.querySelectorAll('Player[ID]');
        
        // First, get the list of human players from the <Humans> section
        const humanPlayerIds = new Set();
        const humanNodes = this.xmlDoc.querySelectorAll('Humans PlayerHuman');
        humanNodes.forEach(node => {
            const playerId = parseInt(node.textContent);
            humanPlayerIds.add(playerId);
        });
        
        console.log('Human player IDs from <Humans> section:', Array.from(humanPlayerIds));
        
        playerNodes.forEach((playerNode, index) => {
            const player = {
                id: parseInt(playerNode.getAttribute('ID')),
                name: playerNode.getAttribute('Name') || `Player ${index + 1}`,
                email: playerNode.getAttribute('Email'),
                onlineId: playerNode.getAttribute('OnlineID'),
                nation: this.cleanEnumValue(playerNode.getAttribute('Nation')),
                dynasty: this.cleanEnumValue(playerNode.getAttribute('Dynasty')),
                language: playerNode.getAttribute('Language'),
                
                // AI/Human status
                isHuman: humanPlayerIds.has(parseInt(playerNode.getAttribute('ID'))),
                aiControlledToTurn: parseInt(playerNode.getAttribute('AIControlledToTurn')),
                
                // Core stats
                legitimacy: parseInt(this.getNodeText(playerNode, 'Legitimacy', '0')),
                timeStockpile: parseInt(this.getNodeText(playerNode, 'TimeStockpile', '0')),
                ambitionDelay: parseInt(this.getNodeText(playerNode, 'AmbitionDelay', '0')),
                
                // Resources
                resources: this.extractPlayerResources(playerNode),
                
                // Technologies
                techs: this.extractPlayerTechs(playerNode),
                currentTech: this.getNodeText(playerNode, 'TechResearching'),
                
                // Laws
                laws: this.extractPlayerLaws(playerNode),
                activeLaw: this.getNodeText(playerNode, 'ActiveLaw'),
                
                // Religion & Culture
                stateReligion: this.getNodeText(playerNode, 'StateReligion'),
                culture: parseInt(this.getNodeText(playerNode, 'Culture', '0')),
                
                // Cities & Units
                capitalCityId: parseInt(this.getNodeText(playerNode, 'OriginalCapitalCityID', '-1')),
                founderId: parseInt(this.getNodeText(playerNode, 'FounderID', '-1')),
                cities: [], // Will be linked later
                units: [], // Will be linked later
                
                // Turn tracking
                lastDoTurn: parseInt(this.getNodeText(playerNode, 'LastDoTurn', '0')),
                startTurnCities: parseInt(this.getNodeText(playerNode, 'StartTurnCities', '0')),
                
                // Diplomacy
                memories: this.extractPlayerMemories(playerNode),
                
                // Goals & Ambitions
                goals: this.extractPlayerGoals(playerNode),
                
                // Victory conditions
                victoryData: this.extractPlayerVictory(playerNode)
            };
            
            players.push(player);
        });
        
        return players;
    }

    /**
     * Extract cities with all details
     */
    extractCities() {
        const cities = [];
        const cityNodes = this.xmlDoc.querySelectorAll('City[ID]');
        
        cityNodes.forEach(cityNode => {
            const city = {
                id: parseInt(cityNode.getAttribute('ID')),
                tileId: parseInt(cityNode.getAttribute('TileID')),
                playerId: parseInt(cityNode.getAttribute('Player')),
                family: this.cleanEnumValue(cityNode.getAttribute('Family')),
                founded: parseInt(cityNode.getAttribute('Founded')),
                
                name: this.getNodeText(cityNode, 'NameType'),
                governorId: parseInt(this.getNodeText(cityNode, 'GovernorID', '-1')),
                
                // Demographics
                population: parseInt(this.getNodeText(cityNode, 'Population', '0')),
                citizens: parseInt(this.getNodeText(cityNode, 'Citizens', '0')),
                specialists: this.extractCitySpecialists(cityNode),
                
                // Production
                yieldProgress: this.extractCityYields(cityNode),
                production: this.extractCityProduction(cityNode),
                queue: this.extractCityQueue(cityNode),
                
                // Development
                improvements: this.extractCityImprovements(cityNode),
                culture: parseInt(this.getNodeText(cityNode, 'Culture', '0')),
                happiness: parseInt(this.getNodeText(cityNode, 'Happiness', '0')),
                discontent: parseInt(this.getNodeText(cityNode, 'Discontent', '0')),
                
                // Status
                isCapital: this.nodeExists(cityNode, 'Capital'),
                hasWalls: this.nodeExists(cityNode, 'Walls'),
                connectedToCapital: this.nodeExists(cityNode, 'ConnectedToCapital'),
                
                // Ownership
                firstPlayer: parseInt(this.getNodeText(cityNode, 'FirstPlayer', '-1')),
                lastPlayer: parseInt(this.getNodeText(cityNode, 'LastPlayer', '-1'))
            };
            
            cities.push(city);
        });
        
        return cities;
    }

    /**
     * Extract character data
     */
    extractCharacters() {
        const characters = [];
        const charNodes = this.xmlDoc.querySelectorAll('Character[ID]');
        
        charNodes.forEach(charNode => {
            const character = {
                id: parseInt(charNode.getAttribute('ID')),
                playerId: parseInt(charNode.getAttribute('Player')),
                
                // Identity
                firstName: this.getNodeText(charNode, 'FirstName'),
                cognomen: this.getNodeText(charNode, 'Cognomen'),
                gender: this.getNodeText(charNode, 'Gender'),
                age: parseInt(this.getNodeText(charNode, 'Age', '0')),
                
                // Role
                role: this.getNodeText(charNode, 'Role'),
                job: this.getNodeText(charNode, 'Job'),
                title: this.getNodeText(charNode, 'Title'),
                
                // Family
                birthCityId: parseInt(this.getNodeText(charNode, 'BirthCityID', '-1')),
                birthFatherId: parseInt(this.getNodeText(charNode, 'BirthFatherID', '-1')),
                birthMotherId: parseInt(this.getNodeText(charNode, 'BirthMotherID', '-1')),
                spouseId: parseInt(this.getNodeText(charNode, 'SpouseID', '-1')),
                heirId: parseInt(this.getNodeText(charNode, 'HeirID', '-1')),
                
                // Stats
                traits: this.extractCharacterTraits(charNode),
                stats: this.extractCharacterStats(charNode),
                
                // Status
                isDead: this.nodeExists(charNode, 'Dead'),
                isLeader: this.nodeExists(charNode, 'Leader'),
                isGovernor: this.nodeExists(charNode, 'Governor'),
                isGeneral: this.nodeExists(charNode, 'General'),
                
                // Relationships
                memories: this.extractCharacterMemories(charNode),
                opinions: this.extractCharacterOpinions(charNode)
            };
            
            characters.push(character);
        });
        
        return characters;
    }

    /**
     * Extract tile data (limited to important tiles)
     */
    extractTiles() {
        const tiles = [];
        const tileNodes = this.xmlDoc.querySelectorAll('Tile[ID]');
        
        // Only extract tiles with improvements or units to reduce data size
        tileNodes.forEach(tileNode => {
            const improvement = this.getNodeText(tileNode, 'Improvement');
            const unitId = this.getNodeText(tileNode, 'UnitID');
            const cityTerritory = this.getNodeText(tileNode, 'CityTerritory');
            
            if (improvement || unitId || cityTerritory) {
                const tile = {
                    id: parseInt(tileNode.getAttribute('ID')),
                    x: parseInt(tileNode.getAttribute('X')),
                    y: parseInt(tileNode.getAttribute('Y')),
                    
                    terrain: this.getNodeText(tileNode, 'Terrain'),
                    height: this.getNodeText(tileNode, 'Height'),
                    vegetation: this.getNodeText(tileNode, 'Vegetation'),
                    resource: this.getNodeText(tileNode, 'Resource'),
                    improvement: improvement,
                    
                    cityTerritory: cityTerritory ? parseInt(cityTerritory) : null,
                    unitId: unitId ? parseInt(unitId) : null,
                    
                    owner: parseInt(this.getNodeText(tileNode, 'Owner', '-1')),
                    culture: parseInt(this.getNodeText(tileNode, 'Culture', '0'))
                };
                
                tiles.push(tile);
            }
        });
        
        return tiles;
    }

    /**
     * Extract unit data from tiles
     */
    extractUnits(tiles) {
        const units = [];
        const seenUnits = new Set();
        
        // Units are referenced in tiles and LastSeenUnits
        tiles.forEach(tile => {
            if (tile.unitId && !seenUnits.has(tile.unitId)) {
                seenUnits.add(tile.unitId);
                units.push({
                    id: tile.unitId,
                    tileId: tile.id,
                    // Additional unit data would need to be extracted from other sources
                });
            }
        });
        
        return units;
    }

    /**
     * Extract tribe data
     */
    extractTribes() {
        const tribes = [];
        const tribeNodes = this.xmlDoc.querySelectorAll('Tribe[ID]');
        
        tribeNodes.forEach(tribeNode => {
            const tribe = {
                id: parseInt(tribeNode.getAttribute('ID')),
                name: this.cleanEnumValue(tribeNode.getAttribute('Name')),
                
                // Diplomacy
                diplomacy: {},
                warScore: {},
                contact: []
            };
            
            // Extract tribe diplomacy with players
            const dipNodes = tribeNode.querySelectorAll('TribeDiplomacy > *');
            dipNodes.forEach(node => {
                const playerId = node.tagName.replace('Player', '');
                tribe.diplomacy[playerId] = node.textContent;
            });
            
            tribes.push(tribe);
        });
        
        return tribes;
    }

    /**
     * Extract permanent event log from each player's PermanentLogList
     */
    extractPermanentLog() {
        const events = [];
        
        // Parse each player's PermanentLogList separately
        const playerNodes = this.xmlDoc.querySelectorAll('Player[ID]');
        
        playerNodes.forEach(playerNode => {
            const playerId = parseInt(playerNode.getAttribute('ID'));
            const logNodes = playerNode.querySelectorAll('PermanentLogList > LogData');
            
            console.log(`Found ${logNodes.length} LogData entries for Player ${playerId}`);
            
            logNodes.forEach(logNode => {
                const event = {
                    type: this.getNodeText(logNode, 'Type'),
                    turn: parseInt(this.getNodeText(logNode, 'Turn', '0')),
                    teamTurn: parseInt(this.getNodeText(logNode, 'TeamTurn', '0')),
                    text: this.cleanEventText(this.getNodeText(logNode, 'Text')),
                    data1: this.getNodeText(logNode, 'Data1'),
                    data2: this.getNodeText(logNode, 'Data2'),
                    data3: this.getNodeText(logNode, 'Data3'),
                    player: playerId  // Store which player this event belongs to
                };
                
                events.push(event);
            });
        });
        
        console.log(`Total events from all players: ${events.length}`);
        return events;
    }

    /**
     * Extract chat log
     */
    extractChatLog() {
        const chats = [];
        const chatNodes = this.xmlDoc.querySelectorAll('ChatLogList > LogData');
        
        chatNodes.forEach(chatNode => {
            const chat = {
                turn: parseInt(this.getNodeText(chatNode, 'Turn', '0')),
                teamTurn: parseInt(this.getNodeText(chatNode, 'TeamTurn', '0')),
                text: this.cleanEventText(this.getNodeText(chatNode, 'Text'))
            };
            
            chats.push(chat);
        });
        
        return chats;
    }

    /**
     * Extract turn-by-turn data from YieldPriceHistory
     */
    extractTurnByTurnData() {
        const turnData = {};
        const historyNode = this.xmlDoc.querySelector('YieldPriceHistory');
        
        if (historyNode) {
            const yieldTypes = ['GROWTH', 'CIVICS', 'TRAINING', 'CULTURE', 'SCIENCE', 
                               'MONEY', 'MAINTENANCE', 'ORDERS', 'FOOD', 'IRON', 'STONE', 'WOOD'];
            
            yieldTypes.forEach(yieldType => {
                const yieldNode = historyNode.querySelector(`YIELD_${yieldType}`);
                if (yieldNode) {
                    turnData[yieldType.toLowerCase()] = {};
                    
                    // Extract turn data (T1, T2, T3, etc.)
                    Array.from(yieldNode.children).forEach(turnNode => {
                        const turn = parseInt(turnNode.tagName.replace('T', ''));
                        const value = parseInt(turnNode.textContent || '0');
                        turnData[yieldType.toLowerCase()][turn] = value;
                    });
                }
            });
        }
        
        return turnData;
    }

    /**
     * Process event history to categorize events
     */
    processEventHistory() {
        // Debug event distribution by player
        const techEvents = this.data.events.permanent.filter(e => e.type === 'TECH_DISCOVERED');
        console.log('TECH DISCOVERY EVENTS BY PLAYER:', techEvents.map(e => ({
            tech: e.data1,
            turn: e.turn,
            player: e.player,
            teamTurn: e.teamTurn
        })));
        console.log(`Total tech events: ${techEvents.length}`);
        
        this.data.events.permanent.forEach(event => {
            // Use the player ID directly from the event (now stored during extraction)
            const player = event.player;
            
            switch(event.type) {
                case 'TECH_DISCOVERED':
                    if (player === undefined) {
                        console.log(`Skipping TECH_DISCOVERED ${event.data1} from TeamTurn ${event.teamTurn} (no player mapping)`);
                    } else {
                        this.data.history.tech.push({
                            tech: event.data1,
                            turn: event.turn,
                            player: player,
                            isBonus: event.data1.includes('_BONUS')
                        });
                    }
                    break;
                    
                case 'LAW_ADOPTED':
                    this.data.history.laws.push({
                        law: event.data1,
                        turn: event.turn,
                        player: player,
                        text: event.text
                    });
                    break;
                    
                case 'WONDER_COMPLETED':
                    this.data.history.wonders.push({
                        wonder: event.data1,
                        turn: event.turn,
                        player: player,
                        city: this.extractCityFromText(event.text),
                        text: event.text
                    });
                    break;
                    
                case 'CITY_FOUNDED':
                    this.data.history.cities.push({
                        tileId: event.data1,
                        turn: event.turn,
                        player: player,
                        name: this.extractCityNameFromText(event.text)
                    });
                    break;
                    
                case 'WAR_DECLARED':
                case 'PEACE_MADE':
                    this.data.history.wars.push({
                        type: event.type,
                        turn: event.turn,
                        player: player,
                        target: event.data1,
                        text: event.text
                    });
                    break;
                    
                case 'GOAL_STARTED':
                case 'GOAL_COMPLETED':
                    this.data.history.goals.push({
                        type: event.type,
                        goal: event.data1,
                        turn: event.turn,
                        player: player,
                        text: event.text
                    });
                    break;
            }
        });
    }

    /**
     * Link entities together (cities to players, etc.)
     */
    linkEntities() {
        // Link cities to players
        this.data.cities.forEach(city => {
            const player = this.data.players.find(p => p.id === city.playerId);
            if (player) {
                player.cities.push(city.id);
            }
        });
        
        // Count units per player (simplified)
        const unitsByPlayer = {};
        this.data.tiles.forEach(tile => {
            if (tile.unitId && tile.owner >= 0) {
                unitsByPlayer[tile.owner] = (unitsByPlayer[tile.owner] || 0) + 1;
            }
        });
        
        this.data.players.forEach(player => {
            player.unitCount = unitsByPlayer[player.id] || 0;
        });
    }

    // Helper methods
    
    isPlayerHuman(playerNode) {
        const aiTurn = parseInt(playerNode.getAttribute('AIControlledToTurn') || '0');
        const playerId = playerNode.getAttribute('ID');
        const playerName = this.getNodeText(playerNode, 'Name');
        
        console.log(`Player ${playerId} (${playerName}): AIControlledToTurn=${aiTurn}, isHuman=${aiTurn === 0}`);
        
        return aiTurn === 0; // 0 means never AI controlled = human
    }
    
    getNodeText(parent, selector, defaultValue = '') {
        const node = parent.querySelector(selector);
        return node ? node.textContent : defaultValue;
    }
    
    nodeExists(parent, selector) {
        return parent.querySelector(selector) !== null;
    }
    
    cleanEnumValue(value) {
        if (!value) return '';
        return value.replace(/^(NATION_|DYNASTY_|TRIBE_|LAW_|TECH_|IMPROVEMENT_|YIELD_)/, '');
    }
    
    cleanEventText(text) {
        if (!text) return '';
        return text.replace(/<[^>]*>/g, '')
                  .replace(/&lt;/g, '<')
                  .replace(/&gt;/g, '>')
                  .replace(/link\([^)]*\)/g, '');
    }
    
    extractCityFromText(text) {
        const match = text.match(/in\s+([^<]+)$/);
        return match ? match[1].trim() : '';
    }
    
    extractCityNameFromText(text) {
        const match = text.match(/>\s*([^<]+)<\/link>/);
        return match ? match[1].trim() : '';
    }
    
    extractPlayerResources(playerNode) {
        const resources = {};
        const yieldsNode = playerNode.querySelector('YieldStockpile');
        
        if (yieldsNode) {
            Array.from(yieldsNode.children).forEach(yieldNode => {
                const name = yieldNode.tagName.replace('YIELD_', '').toLowerCase();
                resources[name] = parseInt(yieldNode.textContent || '0');
            });
        }
        
        return resources;
    }
    
    extractPlayerTechs(playerNode) {
        const techs = [];
        
        // Regular techs
        const techCount = playerNode.querySelector('TechCount');
        if (techCount) {
            Array.from(techCount.children).forEach(tech => {
                if (tech.textContent === '1') {
                    techs.push(tech.tagName);
                }
            });
        }
        
        // Bonus cards
        const bonusCount = playerNode.querySelector('BonusCount');
        if (bonusCount) {
            Array.from(bonusCount.children).forEach(bonus => {
                if (bonus.textContent === '1' && bonus.tagName.includes('TECH_')) {
                    techs.push(bonus.tagName);
                }
            });
        }
        
        return techs;
    }
    
    extractPlayerLaws(playerNode) {
        const laws = [];
        const lawCount = playerNode.querySelector('LawCount');
        
        if (lawCount) {
            Array.from(lawCount.children).forEach(law => {
                if (law.textContent === '1') {
                    laws.push(law.tagName);
                }
            });
        }
        
        return laws;
    }
    
    extractPlayerMemories(playerNode) {
        const memories = [];
        const memoryNodes = playerNode.querySelectorAll('MemoryList > Memory');
        
        memoryNodes.forEach(memNode => {
            memories.push({
                type: memNode.getAttribute('Type'),
                turn: parseInt(memNode.getAttribute('Turn') || '0'),
                target: memNode.getAttribute('Target')
            });
        });
        
        return memories;
    }
    
    extractPlayerGoals(playerNode) {
        const goals = [];
        const goalNodes = playerNode.querySelectorAll('GoalData');
        
        goalNodes.forEach(goalNode => {
            goals.push({
                type: goalNode.getAttribute('Type'),
                progress: parseInt(goalNode.getAttribute('Progress') || '0'),
                required: parseInt(goalNode.getAttribute('Required') || '0')
            });
        });
        
        return goals;
    }
    
    extractPlayerVictory(playerNode) {
        // Extract victory-related data
        return {};
    }
    
    extractCitySpecialists(cityNode) {
        const specialists = {};
        const specNode = cityNode.querySelector('Specialists');
        
        if (specNode) {
            Array.from(specNode.children).forEach(spec => {
                specialists[spec.tagName] = parseInt(spec.textContent || '0');
            });
        }
        
        return specialists;
    }
    
    extractCityYields(cityNode) {
        const yields = {};
        const yieldNode = cityNode.querySelector('YieldProgress');
        
        if (yieldNode) {
            Array.from(yieldNode.children).forEach(yieldItem => {
                const name = yieldItem.tagName.replace('YIELD_', '').toLowerCase();
                yields[name] = parseInt(yieldItem.textContent || '0');
            });
        }
        
        return yields;
    }
    
    extractCityProduction(cityNode) {
        return {
            current: this.getNodeText(cityNode, 'CurrentProduction'),
            progress: parseInt(this.getNodeText(cityNode, 'ProductionProgress', '0')),
            turns: parseInt(this.getNodeText(cityNode, 'ProductionTurns', '0'))
        };
    }
    
    extractCityQueue(cityNode) {
        const queue = [];
        const queueNodes = cityNode.querySelectorAll('Queue > *');
        
        queueNodes.forEach(item => {
            queue.push({
                type: item.tagName,
                value: item.textContent
            });
        });
        
        return queue;
    }
    
    extractCityImprovements(cityNode) {
        const improvements = [];
        const impNodes = cityNode.querySelectorAll('Improvements > *');
        
        impNodes.forEach(imp => {
            improvements.push(imp.tagName);
        });
        
        return improvements;
    }
    
    extractCharacterTraits(charNode) {
        const traits = [];
        const traitNodes = charNode.querySelectorAll('Traits > *');
        
        traitNodes.forEach(trait => {
            if (trait.textContent === '1') {
                traits.push(trait.tagName);
            }
        });
        
        return traits;
    }
    
    extractCharacterStats(charNode) {
        return {
            courage: parseInt(this.getNodeText(charNode, 'Courage', '0')),
            charisma: parseInt(this.getNodeText(charNode, 'Charisma', '0')),
            wisdom: parseInt(this.getNodeText(charNode, 'Wisdom', '0')),
            discipline: parseInt(this.getNodeText(charNode, 'Discipline', '0'))
        };
    }
    
    extractCharacterMemories(charNode) {
        // Similar to player memories
        return [];
    }
    
    extractCharacterOpinions(charNode) {
        // Extract character opinions
        return {};
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaveParser;
}