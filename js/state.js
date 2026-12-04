// state.js - Centralized State Management

const defaultState = {
    onboardingComplete: false,
    basic: {
        name: "User",
        age: 28,
        gender: "male",
        height: 175, // cm
        weight: 82, // kg
        bloodGroup: "O+",
        occupation: ""
    },
    lifestyle: {
        smoking: false,
        alcohol: "occasionally",
        exercise: 2, // days per week
        steps: 3200,
        water: 1.5, // liters
        sleep: 5.5, // hours
        stress: 7, // 1-10
        screenTime: 8 // hours
    },
    medical: {
        conditions: [],
        allergies: "",
        medications: ""
    },
    nutrition: {
        diet: "mixed",
        sugar: "high",
        protein: "medium",
        fastFood: 3 // times per week
    },
    reports: [],
    timeline: []
};

class StateManager {
    constructor() {
        this.state = this.loadState();
        this.listeners = [];
    }

    loadState() {
        const stored = localStorage.getItem('biotwin_state');
        if (stored) {
            try {
                return { ...defaultState, ...JSON.parse(stored) };
            } catch (e) {
                return { ...defaultState };
            }
        }
        return { ...defaultState };
    }

    saveState() {
        localStorage.setItem('biotwin_state', JSON.stringify(this.state));
        this.notifyListeners();
    }

    updateState(category, key, value) {
        if (category) {
            this.state[category][key] = value;
        } else {
            this.state[key] = value;
        }
        this.saveState();
    }

    addTimelineEvent(title, description, isHealthy = true) {
        const event = {
            id: Date.now(),
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            title,
            description,
            isHealthy
        };
        this.state.timeline.unshift(event); // Add to beginning
        this.saveState();
    }

    resetState() {
        this.state = { ...defaultState, timeline: [] };
        this.saveState();
    }

    subscribe(listener) {
        this.listeners.push(listener);
    }

    notifyListeners() {
        this.listeners.forEach(listener => listener(this.state));
    }
}

window.appState = new StateManager();
