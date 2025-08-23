/**
 * Bonus Cards Integration from OWTT
 * 
 * Integrates bonus card definitions from the Old World Tech Tree project
 * to provide rich display names and effects for bonus tech cards.
 */

// Import bonus card definitions from OWTT
// Note: This relies on the OWTT bonus-cards.js file being available
let OWSAT_BONUS_CARDS = {};

// Try to load bonus cards from OWTT with multiple fallback methods
try {
    // Method 1: Direct global BONUS_CARDS variable (from OWTT script tag)
    if (typeof window !== 'undefined' && typeof BONUS_CARDS !== 'undefined') {
        OWSAT_BONUS_CARDS = BONUS_CARDS;  // Use OWTT's BONUS_CARDS
        console.log('Loaded OWTT bonus cards via global BONUS_CARDS');
    }
    // Method 2: Window OWTT_BONUS_CARDS (set by our script)
    else if (typeof window !== 'undefined' && window.OWTT_BONUS_CARDS) {
        OWSAT_BONUS_CARDS = window.OWTT_BONUS_CARDS;
        console.log('Loaded OWTT bonus cards via window.OWTT_BONUS_CARDS');
    }
    // Method 3: Node.js environment
    else if (typeof require !== 'undefined') {
        const owttBonusCards = require('../../owtt/bonus-cards.js');
        OWSAT_BONUS_CARDS = owttBonusCards.BONUS_CARDS;
        console.log('Loaded OWTT bonus cards via require');
    }
} catch (error) {
    console.warn('Could not load OWTT bonus cards, will use fallback data:', error);
}

// Comprehensive fallback bonus card data (includes all major cards)
const FALLBACK_BONUS_CARDS = {
    // General Bonus Cards (available to all nations)
    "TECH_STONECUTTING_BONUS_STONE": {
        name: "Stone Boost",
        effect: "+200 Stone",
        cost: 40,
        parent: "TECH_STONECUTTING"
    },
    "TECH_ADMINISTRATION_BONUS_WORKER": {
        name: "Free Worker",
        effect: "+1 Worker",
        cost: 40,
        parent: "TECH_ADMINISTRATION"
    },
    "TECH_HUSBANDRY_BONUS_FOOD": {
        name: "Food Boost",
        effect: "+200 Food",
        cost: 60,
        parent: "TECH_HUSBANDRY"
    },
    "TECH_DRAMA_BONUS_SETTLER": {
        name: "Free Settler",
        effect: "+1 Settler",
        cost: 60,
        parent: "TECH_DRAMA"
    },
    "TECH_ARISTOCRACY_BONUS_BORDERS": {
        name: "Border Boost",
        effect: "Border Growth",
        cost: 60,
        parent: "TECH_ARISTOCRACY"
    },
    "TECH_NAVIGATION_BONUS_BIREME": {
        name: "Free Bireme",
        effect: "+1 Bireme",
        cost: 100,
        parent: "TECH_NAVIGATION"
    },
    "TECH_PHALANX_BONUS_ORDERS": {
        name: "Orders Boost",
        effect: "+20 Orders",
        cost: 100,
        parent: "TECH_PHALANX"
    },
    "TECH_SPOKED_WHEEL_BONUS_CHARIOT": {
        name: "Free Chariot",
        effect: "+1 Chariot",
        cost: 100,
        parent: "TECH_SPOKED_WHEEL"
    },
    "TECH_FORESTRY_BONUS_SCIENTIST": {
        name: "Free Scientist",
        effect: "Free Scientist",
        cost: 100,
        parent: "TECH_FORESTRY"
    },
    "TECH_STEEL_BONUS_TRAINING": {
        name: "Training Boost",
        effect: "+800 Training",
        cost: 100,
        parent: "TECH_STEEL"
    },
    "TECH_SOVEREIGNTY_BONUS_CIVICS": {
        name: "Civics Boost",
        effect: "+800 Civics",
        cost: 100,
        parent: "TECH_SOVEREIGNTY"
    },
    "TECH_SOVEREIGNITY_BONUS_CIVICS": {
        name: "Civics Boost",
        effect: "+800 Civics",
        cost: 100,
        parent: "TECH_SOVEREIGNTY"
    },
    "TECH_COINAGE_BONUS_MONEY": {
        name: "Money Boost",
        effect: "+4000 Money",
        cost: 200,
        parent: "TECH_COINAGE"
    },
    "TECH_CITIZENSHIP_BONUS_MINISTER": {
        name: "Free Minister",
        effect: "+1 Minister",
        cost: 200,
        parent: "TECH_CITIZENSHIP"
    },
    
    // Nation-Specific Bonus Cards
    "TECH_HITTITE_CHARIOT_1_BONUS": {
        name: "Free Hittite Chariot",
        effect: "+1 Hittite Chariot",
        cost: 100,
        parent: "TECH_SPOKED_WHEEL",
        nation: "NATION_HITTITE"
    },
    "TECH_LIGHT_CHARIOT_BONUS": {
        name: "Free Light Chariot",
        effect: "+1 Light Chariot",
        cost: 100,
        parent: "TECH_SPOKED_WHEEL",
        nation: "NATION_EGYPT"
    },
    "TECH_AFRICAN_ELEPHANT_BONUS": {
        name: "Free African Elephant",
        effect: "+1 African Elephant",
        cost: 100,
        parent: "TECH_STEEL",
        nation: "NATION_CARTHAGE"
    },
    "TECH_HOPLITE_BONUS": {
        name: "Free Hoplite",
        effect: "+1 Hoplite",
        cost: 100,
        parent: "TECH_PHALANX",
        nation: "NATION_GREECE"
    },
    "TECH_HASTATUS_BONUS": {
        name: "Free Hastatus",
        effect: "+1 Hastatus",
        cost: 100,
        parent: "TECH_STEEL",
        nation: "NATION_ROME"
    },
    "TECH_MEDJAY_ARCHER_BONUS": {
        name: "Free Medjay",
        effect: "+1 Medjay",
        cost: 100,
        parent: "TECH_FORESTRY",
        nation: "NATION_KUSH"
    },
    "TECH_DMT_WARRIOR_BONUS": {
        name: "Free Dmt Warrior",
        effect: "+1 Dmt Warrior",
        cost: 100,
        parent: "TECH_STEEL",
        nation: "NATION_AKSUM"
    }
};

// Use OWTT data if available, otherwise fallback to comprehensive set
if (Object.keys(OWSAT_BONUS_CARDS).length === 0) {
    console.log('Using fallback bonus cards data');
    OWSAT_BONUS_CARDS = FALLBACK_BONUS_CARDS;
} else {
    console.log('Using loaded OWTT bonus cards:', Object.keys(OWSAT_BONUS_CARDS).length, 'cards available');
}

/**
 * Get bonus card data by XML ID
 * @param {string} xmlId - The XML technology ID (e.g., "TECH_CITIZENSHIP_BONUS_MINISTER")
 * @returns {Object|null} Bonus card data or null if not found
 */
function getBonusCard(xmlId) {
    return OWSAT_BONUS_CARDS[xmlId] || null;
}

/**
 * Get human-readable name for a bonus card
 * @param {string} xmlId - The XML technology ID
 * @returns {string} Human readable name or fallback
 */
function getBonusCardName(xmlId) {
    const card = getBonusCard(xmlId);
    if (card) {
        return card.effect ? `${card.name} (${card.effect})` : card.name;
    }
    
    // Fallback: try to create readable name from XML ID
    return formatTechName(xmlId);
}

/**
 * Get all bonus cards for a specific nation
 * @param {string} nationId - The nation ID (e.g., "NATION_ROME")
 * @returns {Array} Array of bonus card objects for that nation
 */
function getBonusCardsByNation(nationId) {
    return Object.entries(OWSAT_BONUS_CARDS)
        .filter(([id, card]) => card.nation === nationId)
        .map(([id, card]) => ({ id, ...card }));
}

/**
 * Get all general bonus cards (not nation-specific)
 * @returns {Array} Array of general bonus card objects
 */
function getGeneralBonusCards() {
    return Object.entries(OWSAT_BONUS_CARDS)
        .filter(([id, card]) => !card.nation)
        .map(([id, card]) => ({ id, ...card }));
}

/**
 * Check if a tech ID represents a bonus card
 * @param {string} techId - The technology ID
 * @returns {boolean} True if this is a bonus card
 */
function isBonusCard(techId) {
    return techId && techId.includes('_BONUS');
}

/**
 * Format tech name for display (fallback for when bonus card data is not available)
 * @param {string} techId - Raw tech ID from XML
 * @returns {string} Formatted display name
 */
function formatTechName(techId) {
    if (!techId) return '';
    
    return techId
        .replace(/^TECH_/, '')
        .replace(/_BONUS.*$/, ' (Bonus)')
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Create tech tree URL mapping for bonus cards with negative indices
 * This is used for the new OWTT URL format that uses negative numbers for bonus cards
 * @returns {Object} Mapping of bonus card XML IDs to negative indices
 */
function createBonusCardIndexMap() {
    const activeBonusCards = Object.keys(OWSAT_BONUS_CARDS).length > 0 ? OWSAT_BONUS_CARDS : FALLBACK_BONUS_CARDS;
    const bonusCardIds = Object.keys(activeBonusCards);
    const indexMap = {};
    
    console.log('Creating bonus card index map from:', bonusCardIds.length, 'cards');
    console.log('Sample cards:', bonusCardIds.slice(0, 5));
    
    bonusCardIds.forEach((id, index) => {
        // Use negative indices starting from -1
        indexMap[id] = -(index + 1);
    });
    
    return indexMap;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BONUS_CARDS: OWSAT_BONUS_CARDS,
        getBonusCard,
        getBonusCardName,
        getBonusCardsByNation,
        getGeneralBonusCards,
        isBonusCard,
        formatTechName,
        createBonusCardIndexMap
    };
} else if (typeof window !== 'undefined') {
    // Browser environment
    window.BonusCards = {
        BONUS_CARDS: OWSAT_BONUS_CARDS,
        getBonusCard,
        getBonusCardName,
        getBonusCardsByNation,
        getGeneralBonusCards,
        isBonusCard,
        formatTechName,
        createBonusCardIndexMap
    };
}