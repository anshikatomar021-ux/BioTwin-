import { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

/**
 * Multi-axis Health Radar Chart built with Chart.js in the botanical forest/sage palette.
 */
export default function HealthRadarChart({ profile, metrics }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const sugarScoreMap = { low: 90, medium: 70, high: 45 };
  const nutritionIndex = sugarScoreMap[profile?.nutrition?.sugar] ?? 65;

  const bmi = metrics.bmi || 22;
  let bmiBalance = 95;
  if (bmi < 18.5 || bmi > 25) bmiBalance = 70;
  if (bmi > 30) bmiBalance = 50;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(canvas, {
      type: 'radar',
      data: {
        labels: [
          'Sleep',
          'Hydration',
          'Activity',
          'Stress Calm',
          'BMI Balance',
          'Sugar Self-Rating (Est.)',
        ],
        datasets: [
          {
            label: 'Illustrative Phase 1 Heuristic (0-100)',
            data: [
              metrics.sleepScore,
              metrics.hydrationScore,
              metrics.activityScore,
              metrics.stressScore,
              bmiBalance,
              nutritionIndex,
            ],
            backgroundColor: 'rgba(200, 221, 183, 0.42)',
            borderColor: '#263B30',
            borderWidth: 2,
            pointBackgroundColor: '#263B30',
            pointBorderColor: '#F4F3EB',
            pointBorderWidth: 1.5,
            pointHoverBackgroundColor: '#010201',
            pointHoverBorderColor: '#C8DDB7',
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            min: 0,
            max: 100,
            angleLines: {
              color: 'rgba(38, 59, 48, 0.14)',
            },
            grid: {
              color: 'rgba(38, 59, 48, 0.14)',
            },
            pointLabels: {
              color: '#263B30',
              font: {
                family: "'JetBrains Mono', monospace",
                size: 11,
              },
            },
            ticks: {
              display: false,
              stepSize: 25,
            },
          },
        },
        plugins: {
          legend: {
            display: false,
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [
    metrics.sleepScore,
    metrics.hydrationScore,
    metrics.activityScore,
    metrics.stressScore,
    bmiBalance,
    nutritionIndex,
  ]);

  return (
    <section className="bio-surface flex h-full flex-col rounded-3xl p-6">
      <div className="mb-4 flex items-center justify-between border-b border-forest/12 pb-3.5">
        <div>
          <h3 className="text-lg font-semibold text-obsidian">Biometric Vector Profile</h3>
          <p className="font-mono text-[11px] text-moss">
            Illustrative Phase 1 heuristic vector [0..100] (non-clinical)
          </p>
        </div>
        <span className="rounded-full border border-forest/15 bg-sage/60 px-2.5 py-1 font-mono text-[10px] text-forest">
          ILLUSTRATIVE
        </span>
      </div>

      <div className="relative min-h-[260px] flex-1">
        <canvas ref={canvasRef} />
      </div>
    </section>
  );
}
