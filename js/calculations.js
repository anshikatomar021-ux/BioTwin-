// calculations.js - Health metrics and AI insights generation

class HealthCalculator {
    constructor(state) {
        this.state = state;
    }

    getBMI() {
        const heightM = this.state.basic.height / 100;
        return (this.state.basic.weight / (heightM * heightM)).toFixed(1);
    }

    getSleepScore() {
        const sleep = parseFloat(this.state.lifestyle.sleep);
        if (sleep >= 7 && sleep <= 9) return 95;
        if (sleep >= 6 && sleep < 7) return 75;
        if (sleep < 6) return Math.max(30, sleep * 10);
        return 80; // Oversleeping
    }

    getHydrationScore() {
        const water = parseFloat(this.state.lifestyle.water);
        const goal = this.state.basic.weight * 0.033; // roughly 33ml per kg
        const ratio = water / goal;
        return Math.min(100, Math.round(ratio * 100));
    }

    getActivityScore() {
        const steps = parseInt(this.state.lifestyle.steps);
        const exercise = parseInt(this.state.lifestyle.exercise);
        let score = (steps / 10000) * 60 + (exercise / 5) * 40;
        return Math.min(100, Math.round(score));
    }

    getStressScore() {
        const stress = parseInt(this.state.lifestyle.stress);
        return 100 - (stress * 10);
    }

    getOverallHealth() {
        const bmi = parseFloat(this.getBMI());
        let bmiScore = 100;
        if (bmi < 18.5 || bmi > 25) bmiScore = 70;
        if (bmi > 30) bmiScore = 50;

        const scores = [
            this.getSleepScore(),
            this.getHydrationScore(),
            this.getActivityScore(),
            this.getStressScore(),
            bmiScore
        ];
        
        return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    }

    getBiologicalAge() {
        const actualAge = parseInt(this.state.basic.age);
        const healthScore = this.getOverallHealth();
        
        // Very basic mapping: 100 score = age - 5, 50 score = age + 10
        const difference = (75 - healthScore) / 5; 
        return Math.max(18, Math.round(actualAge + difference));
    }

    // AI Coach Persona Logic
    getInsights() {
        const insights = [];
        const sleep = this.state.lifestyle.sleep;
        const water = this.state.lifestyle.water;
        const bmi = parseFloat(this.getBMI());
        
        if (sleep < 6) insights.push({ type: 'warning', text: `You consistently sleep less than 6 hours. This drastically impacts recovery and brain health.`});
        else if (sleep >= 7) insights.push({ type: 'success', text: `Excellent sleep consistency. Your recovery metrics are optimal.`});

        if (bmi > 25) insights.push({ type: 'warning', text: `Your BMI indicates overweight status. A slight caloric deficit could improve heart health.`});
        else if (bmi < 18.5) insights.push({ type: 'warning', text: `Your BMI indicates underweight. Consider increasing protein and healthy caloric intake.`});

        if (this.getHydrationScore() < 70) insights.push({ type: 'warning', text: `Water intake is below recommended levels for your weight.`});
        else insights.push({ type: 'success', text: `Optimal hydration maintained.`});

        if (this.state.lifestyle.steps < 5000) insights.push({ type: 'warning', text: `Low daily activity. Walking is critical for cardiovascular baseline.`});
        
        return insights.slice(0, 5); // Return top 5
    }

    getRecommendations() {
        const recs = [];
        const sleep = this.state.lifestyle.sleep;
        const steps = this.state.lifestyle.steps;
        const water = parseFloat(this.state.lifestyle.water);
        const waterGoal = this.state.basic.weight * 0.033;

        if (sleep < 7) {
            recs.push({ priority: 'High', text: 'Prioritize sleeping before 11 PM to gain at least 1.5h more sleep.' });
        }
        if (steps < 8000) {
            const diff = 8000 - steps;
            recs.push({ priority: 'High', text: `Walk ${diff} more steps today to reach baseline activity.` });
        }
        if (water < waterGoal) {
            const diff = (waterGoal - water).toFixed(1);
            recs.push({ priority: 'Medium', text: `Drink another ${diff}L of water today.` });
        }
        if (this.state.nutrition.sugar === 'high') {
            recs.push({ priority: 'Medium', text: 'Reduce refined sugar intake to improve energy stability.' });
        }
        
        if (recs.length === 0) {
            recs.push({ priority: 'Low', text: 'Maintain your current excellent habits!' });
        }

        return recs;
    }

    getProjectedSimulation(simState) {
        // Create a temporary calculator with the simulated state
        const tempCalc = new HealthCalculator(simState);
        const currentHealthAge = this.getBiologicalAge();
        const futureHealthAge = tempCalc.getBiologicalAge();
        
        const currentHealthScore = this.getOverallHealth();
        const futureHealthScore = tempCalc.getOverallHealth();
        
        return {
            healthAgeChange: currentHealthAge - futureHealthAge,
            healthScoreChange: futureHealthScore - currentHealthScore,
            futureHealthAge: futureHealthAge,
            futureHealthScore: futureHealthScore
        };
    }
}

window.HealthCalculator = HealthCalculator;
