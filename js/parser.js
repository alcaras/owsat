// XML Parser for Old World save files

function parseXML(xmlString) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
    
    const data = {
        game: {},
        players: [],
        cities: [],
        techHistory: [],
        lawHistory: [],
        wonderHistory: [],
        eventLog: [],
        improvements: {},
        turnData: {} // For tracking data over time
    };
    
    // Parse game info
    const gameNode = xmlDoc.querySelector('Game');
    if (gameNode) {
        data.game.turn = gameNode.querySelector('Turn')?.textContent || '0';
        data.game.mode = gameNode.querySelector('zMode')?.textContent || 'Unknown';
        data.game.mapSize = gameNode.querySelector('MapSize')?.textContent || 'Unknown';
        data.game.name = gameNode.querySelector('zName')?.textContent || 'Unknown Game';
    }
    
    // Parse permanent log for tech history and events
    const logNodes = xmlDoc.querySelectorAll('PermanentLogList > LogData');
    logNodes.forEach(log => {
        const type = log.querySelector('Type')?.textContent;
        const turn = parseInt(log.querySelector('Turn')?.textContent || '0');
        const teamTurn = parseInt(log.querySelector('TeamTurn')?.textContent || '0');
        const data1 = log.querySelector('Data1')?.textContent;
        const text = log.querySelector('Text')?.textContent;
        
        if (type === 'TECH_DISCOVERED' && data1) {
            // Include both regular techs and bonus cards (e.g., TECH_STONECUTTING_BONUS_STONE)
            data.techHistory.push({
                tech: data1,
                turn: turn,
                player: teamTurn, // TeamTurn indicates which player
                isBonus: data1.includes('_BONUS_') // Flag bonus cards
            });
        }
        
        // Parse law adoption events
        if (type === 'LAW_ADOPTED' && data1) {
            data.lawHistory.push({
                law: data1,
                turn: turn,
                player: teamTurn,
                text: cleanEventText(text)
            });
        }
        
        // Parse wonder completion events
        if (type === 'WONDER_COMPLETED' && data1) {
            data.wonderHistory.push({
                wonder: data1,
                turn: turn,
                player: teamTurn,
                text: cleanEventText(text),
                city: extractCityFromText(text) // Extract city name from event text
            });
        }
        
        // Collect all events for event log
        if (text) {
            data.eventLog.push({
                type: type,
                turn: turn,
                player: teamTurn,
                text: cleanEventText(text),
                data: data1
            });
        }
    });
    
    // Parse players with improved detection
    const playerNodes = xmlDoc.querySelectorAll('Root > Player');
    const humanNodes = xmlDoc.querySelectorAll('Humans > *');
    
    // Check game mode and AI control
    const isMultiplayer = data.game.mode === 'MODE_NETWORK' || 
                         data.game.mode === 'MODE_MULTIPLAYER' ||
                         data.game.name.includes('VS') || 
                         data.game.name.toLowerCase().includes('vs');
    
    playerNodes.forEach((player, index) => {
        if (index > 1) return; // Only process first 2 players
        
        // Check AI control - AIControlledToTurn is an attribute
        const aiControlledAttr = player.getAttribute('AIControlledToTurn');
        let isHuman = false;
        
        if (aiControlledAttr !== null) {
            const aiTurn = parseInt(aiControlledAttr);
            // 0 means never AI controlled = human
            // 2147483647 (max int) means always AI controlled = AI
            isHuman = (aiTurn === 0);
        } else if (isMultiplayer && index < 2) {
            isHuman = true; // Both players human in multiplayer
        } else if (humanNodes[index]) {
            isHuman = humanNodes[index].textContent === '1';
        }
        
        // Get player name and nation from player attributes
        let playerName = player.getAttribute('Name') || `Player ${index + 1}`;
        let nationName = player.getAttribute('Nation') || '';
        
        // Clean up nation name (remove NATION_ prefix)
        if (nationName.startsWith('NATION_')) {
            nationName = nationName.replace('NATION_', '');
        }
        
        const playerData = {
            id: index,
            isHuman: isHuman,
            name: playerName,
            nation: nationName,
            techs: [],
            techsWithTurns: [], // Techs with turn info from log
            currentTech: player.querySelector('TechResearching')?.textContent || null,
            resources: {},
            legitimacy: parseInt(player.querySelector('Legitimacy')?.textContent || '0'),
            cities: 0,
            units: 0,
            improvements: {},
            laws: []
        };
        
        // Get completed techs from TechCount (including bonus cards)
        const techCount = player.querySelector('TechCount');
        if (techCount) {
            Array.from(techCount.children).forEach(tech => {
                if (tech.textContent === '1') {
                    playerData.techs.push(tech.tagName);
                }
            });
        }
        
        // Get bonus cards from BonusCount
        const bonusCount = player.querySelector('BonusCount');
        if (bonusCount) {
            Array.from(bonusCount.children).forEach(bonus => {
                if (bonus.textContent === '1') {
                    playerData.techs.push(bonus.tagName); // Add bonus cards to tech list
                }
            });
        }
        
        // Get laws from LawCount
        const lawCount = player.querySelector('LawCount');
        if (lawCount) {
            Array.from(lawCount.children).forEach(law => {
                if (law.textContent === '1') {
                    playerData.laws.push(law.tagName);
                }
            });
        }
        
        // Match techs with turn data from log
        playerData.techsWithTurns = data.techHistory
            .filter(th => th.player === index)
            .sort((a, b) => a.turn - b.turn);
        
        // Get resources
        const yields = player.querySelector('YieldStockpile');
        if (yields) {
            Array.from(yields.children).forEach(yield => {
                const name = yield.tagName.replace('YIELD_', '');
                playerData.resources[name] = parseInt(yield.textContent || '0');
            });
        }
        
        data.players.push(playerData);
    });
    
    // Parse cities
    const cityNodes = xmlDoc.querySelectorAll('Root > City');
    const cityToPlayer = {};
    
    cityNodes.forEach((city, index) => {
        const firstPlayer = city.querySelector('FirstPlayer')?.textContent;
        if (firstPlayer) {
            const playerId = parseInt(firstPlayer);
            cityToPlayer[index] = playerId;
            
            if (playerId < 2) {
                data.players[playerId].cities++;
            }
        }
    });
    
    // Parse improvements from tiles
    const tileNodes = xmlDoc.querySelectorAll('Root > Tile');
    
    tileNodes.forEach(tile => {
        const improvement = tile.querySelector('Improvement')?.textContent;
        const cityTerritory = tile.querySelector('CityTerritory')?.textContent;
        
        if (improvement && cityTerritory && 
            !improvement.includes('RUINS') && 
            !improvement.includes('SETTLEMENT') && 
            !improvement.includes('ANCIENT')) {
            
            const cityId = parseInt(cityTerritory);
            if (cityToPlayer[cityId] !== undefined) {
                const playerId = cityToPlayer[cityId];
                if (playerId < 2) {
                    if (!data.players[playerId].improvements[improvement]) {
                        data.players[playerId].improvements[improvement] = 0;
                    }
                    data.players[playerId].improvements[improvement]++;
                }
            }
        }
    });
    
    return data;
}

function cleanEventText(text) {
    // Remove HTML-like tags from event text
    return text.replace(/<[^>]*>/g, '')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/link\([^)]*\)/g, '');
}

function extractCityFromText(text) {
    // Extract city name from wonder completion text
    // Example: "The Pyramids have been completed in Memphis"
    const match = text.match(/in\s+([^<]+)$/);
    return match ? match[1].trim() : '';
}