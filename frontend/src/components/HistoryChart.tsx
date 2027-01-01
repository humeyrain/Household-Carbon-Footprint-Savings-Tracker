import { Chart, CategoryScale, LinearScale, BarElement, Tooltip } from "chart.js";
import { Bar } from "react-chartjs-2";

Chart.register(CategoryScale, LinearScale, BarElement, Tooltip);

type Props = {
  months: string[];
  title: string;
  readings: { quantity: string | null; label: string }[];
};

export default function HistoryChart({ months, title, readings }: Props) {
  const values = readings.map((r) => (r.quantity === null ? null : Number(r.quantity)));
  return (
    <div style={{ position: "relative", height: 240, minWidth: months.length * 110 }}>
      <Bar
        key={JSON.stringify([title, months, readings])}
        aria-label={title}
        data={{
          labels: months,
          datasets: [
            {
              label: title,
              data: values,
              backgroundColor: "#543466",
              maxBarThickness: 52,
            },
          ],
        }}
        options={{
          animation: false,
          maintainAspectRatio: false,
          locale: "tr-TR",
          layout: { padding: { top: 20 } },
          scales: { y: { beginAtZero: true } },
        }}
        plugins={[
          {
            id: "readingLabels",
            afterDatasetsDraw(chart) {
              const {
                ctx,
                scales: { x, y },
              } = chart;
              ctx.save();
              ctx.textAlign = "center";
              ctx.font = "13px sans-serif";
              ctx.fillStyle = ctx.strokeStyle = "#382341";
              readings.forEach((r, i) => {
                const left = x.getPixelForTick(i);
                const top = y.getPixelForValue(values[i] ?? 0);
                ctx.fillText(r.label, left, top - 7, 100);
                if (!values[i]) {
                  ctx.setLineDash(values[i] === null ? [4, 4] : []);
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.moveTo(left - 23, top);
                  ctx.lineTo(left + 23, top);
                  ctx.stroke();
                }
              });
              ctx.restore();
            },
          },
        ]}
      />
    </div>
  );
}
