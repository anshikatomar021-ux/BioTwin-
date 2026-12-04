// charts-config.js - Chart.js setup for Health Scores

window.initCharts = function() {
    const ctx = document.getElementById('health-chart');
    if(!ctx) return;

    // Define colors to match theme
    const clrCyan = '#00ffff';
    const clrGreen = '#00ff88';
    const clrBlue = '#0044ff';
    const clrPurple = '#b000ff';
    const clrWhite = '#ffffff';
    const clrBg = 'rgba(255, 255, 255, 0.1)';

    Chart.defaults.color = 'rgba(255, 255, 255, 0.6)';
    Chart.defaults.font.family = "'Inter', sans-serif";

    new Chart(ctx, {
        type: 'radar',
        data: {
            labels: ['Heart', 'Brain', 'Lungs', 'Liver', 'Kidneys', 'Sleep', 'Nutrition', 'Fitness', 'Stress', 'Hydration'],
            datasets: [{
                label: 'Current Health Status',
                data: [85, 92, 78, 95, 88, 70, 80, 82, 60, 65], // 0-100 values
                backgroundColor: 'rgba(0, 255, 255, 0.2)',
                borderColor: clrCyan,
                pointBackgroundColor: clrGreen,
                pointBorderColor: clrWhite,
                pointHoverBackgroundColor: clrWhite,
                pointHoverBorderColor: clrCyan,
                borderWidth: 2,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    angleLines: {
                        color: clrBg
                    },
                    grid: {
                        color: clrBg
                    },
                    pointLabels: {
                        font: {
                            size: 11,
                            family: "'Rajdhani', sans-serif"
                        },
                        color: clrWhite
                    },
                    ticks: {
                        display: false,
                        min: 0,
                        max: 100
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeOutQuart'
            }
        }
    });
};
