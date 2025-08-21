// Improvement comparison functions

function createImprovementComparison(p0, p1) {
    // Define improvement categories
    const ruralImprovements = ['FARM', 'MINE', 'QUARRY', 'LUMBERMILL', 'PASTURE', 'CAMP', 'GROVE', 'NETS', 'FORT', 'WATERMILL', 'WINDMILL'];
    const urbanImprovements = ['HARBOR', 'GRANARY', 'HAMLET', 'VILLAGE', 'TOWN', 'BARRACKS', 'RANGE', 'GARRISON', 
                               'THEATER', 'BATHS', 'MARKET', 'LIBRARY', 'COURTHOUSE', 'ESTATES', 'SLUMS'];
    const religiousImprovements = ['SHRINE', 'MONASTERY', 'TEMPLE', 'CATHEDRAL', 'HOLY_SITE', 'ALTAR'];
    const wonders = ['PYRAMIDS', 'GREAT_ZIGGURAT', 'ORACLE', 'HANGING_GARDENS', 'NECROPOLIS', 'ISHTAR_GATE', 
                   'LIGHTHOUSE', 'APADANA', 'MAUSOLEUM', 'ACROPOLIS', 'COLOSSUS', 'MUSAEUM', 'CIRCUS_MAXIMUS', 
                   'PANTHEON', 'HAGIA_SOPHIA', 'VIA_RECTA_SOUK', 'JERWAN_AQUEDUCT', 'YAZILIKAYA', 'ROYAL_LIBRARY',
                   'JEBEL_BARKAL', 'AL_KHAZNEH', 'COTHON', 'HELIOPOLIS', 'COLOSSEUM', 'KUSHITE_PYRAMIDS', 'AKSUM_STELE'];
    
    const categorizeImprovement = (imp) => {
        const impName = imp.replace('IMPROVEMENT_', '');
        if (wonders.some(w => impName.includes(w))) return 'Wonder';
        if (religiousImprovements.some(r => impName.includes(r))) return 'Religious';
        if (ruralImprovements.some(r => impName.includes(r))) return 'Rural';
        if (urbanImprovements.some(u => impName.includes(u))) return 'Urban';
        return 'Other';
    };
    
    const allImps = new Set([
        ...Object.keys(p0.improvements || {}),
        ...Object.keys(p1.improvements || {})
    ]);
    
    if (allImps.size === 0) {
        return '<p>No improvements found</p>';
    }
    
    // Group improvements by category
    const categorized = {};
    allImps.forEach(imp => {
        const category = categorizeImprovement(imp);
        if (!categorized[category]) categorized[category] = [];
        categorized[category].push(imp);
    });
    
    let html = '<table>';
    html += '<thead><tr><th>Improvement Type</th>';
    html += `<th>${p0.name}</th>`;
    html += `<th>${p1.name}</th>`;
    html += '</tr></thead>';
    html += '<tbody>';
    
    // Display by category
    const categoryOrder = ['Rural', 'Urban', 'Religious', 'Wonder', 'Other'];
    categoryOrder.forEach(category => {
        if (!categorized[category]) return;
        
        // Category header
        html += `<tr style="background: rgba(212, 175, 55, 0.15); font-weight: bold;">
            <td colspan="3">${category} Improvements</td>
        </tr>`;
        
        // Category items
        categorized[category].sort().forEach(imp => {
            const count0 = (p0.improvements && p0.improvements[imp]) || 0;
            const count1 = (p1.improvements && p1.improvements[imp]) || 0;
            if (count0 > 0 || count1 > 0) {
                html += `<tr>
                    <td style="padding-left: 20px;">${formatImprovementName(imp)}</td>
                    <td>${count0 || '-'}</td>
                    <td>${count1 || '-'}</td>
                </tr>`;
            }
        });
    });
    
    const total0 = Object.values(p0.improvements || {}).reduce((a, b) => a + b, 0);
    const total1 = Object.values(p1.improvements || {}).reduce((a, b) => a + b, 0);
    
    html += `<tr style="font-weight: bold; background: rgba(61, 47, 39, 0.5);">
        <td>TOTAL</td>
        <td>${total0}</td>
        <td>${total1}</td>
    </tr>`;
    
    html += '</tbody></table>';
    return html;
}