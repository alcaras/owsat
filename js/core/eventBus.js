/**
 * Event Bus for component communication
 * Facilitates decoupled communication between modules
 */

class EventBus {
    constructor() {
        this.events = new Map();
        this.onceEvents = new Map();
        this.debug = false; // Set to true for debugging
    }

    /**
     * Subscribe to an event
     */
    on(event, callback, context = null) {
        if (!this.events.has(event)) {
            this.events.set(event, []);
        }
        
        this.events.get(event).push({
            callback,
            context
        });
        
        if (this.debug) {
            console.log(`[EventBus] Subscribed to: ${event}`);
        }
        
        return this; // For chaining
    }

    /**
     * Subscribe to an event once
     */
    once(event, callback, context = null) {
        if (!this.onceEvents.has(event)) {
            this.onceEvents.set(event, []);
        }
        
        this.onceEvents.get(event).push({
            callback,
            context
        });
        
        return this;
    }

    /**
     * Unsubscribe from an event
     */
    off(event, callback = null) {
        if (!callback) {
            // Remove all listeners for this event
            this.events.delete(event);
            this.onceEvents.delete(event);
        } else {
            // Remove specific listener
            if (this.events.has(event)) {
                const listeners = this.events.get(event);
                const index = listeners.findIndex(l => l.callback === callback);
                if (index > -1) {
                    listeners.splice(index, 1);
                }
            }
            
            if (this.onceEvents.has(event)) {
                const listeners = this.onceEvents.get(event);
                const index = listeners.findIndex(l => l.callback === callback);
                if (index > -1) {
                    listeners.splice(index, 1);
                }
            }
        }
        
        if (this.debug) {
            console.log(`[EventBus] Unsubscribed from: ${event}`);
        }
        
        return this;
    }

    /**
     * Emit an event
     */
    emit(event, ...args) {
        if (this.debug) {
            console.log(`[EventBus] Emitting: ${event}`, args);
        }
        
        // Handle regular listeners
        if (this.events.has(event)) {
            const listeners = this.events.get(event);
            listeners.forEach(listener => {
                try {
                    listener.callback.apply(listener.context, args);
                } catch (error) {
                    console.error(`[EventBus] Error in listener for ${event}:`, error);
                }
            });
        }
        
        // Handle once listeners
        if (this.onceEvents.has(event)) {
            const listeners = this.onceEvents.get(event);
            listeners.forEach(listener => {
                try {
                    listener.callback.apply(listener.context, args);
                } catch (error) {
                    console.error(`[EventBus] Error in once listener for ${event}:`, error);
                }
            });
            // Clear once listeners after execution
            this.onceEvents.delete(event);
        }
        
        return this;
    }

    /**
     * Clear all event listeners
     */
    clear() {
        this.events.clear();
        this.onceEvents.clear();
        
        if (this.debug) {
            console.log('[EventBus] All listeners cleared');
        }
    }

    /**
     * Get listener count for an event
     */
    listenerCount(event) {
        let count = 0;
        
        if (this.events.has(event)) {
            count += this.events.get(event).length;
        }
        
        if (this.onceEvents.has(event)) {
            count += this.onceEvents.get(event).length;
        }
        
        return count;
    }

    /**
     * Enable/disable debug mode
     */
    setDebug(enabled) {
        this.debug = enabled;
    }
}

// Application event types
const Events = {
    // File events
    FILE_SELECTED: 'file:selected',
    FILE_LOADED: 'file:loaded',
    FILE_ERROR: 'file:error',
    
    // Parse events
    PARSE_START: 'parse:start',
    PARSE_COMPLETE: 'parse:complete',
    PARSE_ERROR: 'parse:error',
    
    // Data events
    DATA_LOADED: 'data:loaded',
    DATA_UPDATED: 'data:updated',
    DATA_CLEARED: 'data:cleared',
    
    // View events
    VIEW_CHANGE: 'view:change',
    TAB_CHANGE: 'tab:change',
    FILTER_CHANGE: 'filter:change',
    
    // Chart events
    CHART_UPDATE: 'chart:update',
    CHART_RESIZE: 'chart:resize',
    CHART_EXPORT: 'chart:export',
    
    // Player events
    PLAYER_SELECTED: 'player:selected',
    PLAYER_COMPARE: 'player:compare',
    
    // City events
    CITY_SELECTED: 'city:selected',
    CITY_DETAILS: 'city:details',
    
    // Timeline events
    TIMELINE_FILTER: 'timeline:filter',
    TIMELINE_ZOOM: 'timeline:zoom',
    
    // UI events
    LOADING_START: 'ui:loading:start',
    LOADING_END: 'ui:loading:end',
    ERROR_SHOW: 'ui:error:show',
    SUCCESS_SHOW: 'ui:success:show',
    MODAL_OPEN: 'ui:modal:open',
    MODAL_CLOSE: 'ui:modal:close'
};

// Create singleton instance
const eventBus = new EventBus();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { eventBus, Events };
}