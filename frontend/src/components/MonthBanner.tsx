import { formatDecimal } from "../utils/reportFormat";

const names = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

export function MonthBanner({ month, total }: { month: string; total: string | null }) {
  const [year, number] = month.split("-");
  return (
    <div className="carbon-banner">
      <p>
        {names[Number(number) - 1]} {year}
        <strong>{total ? formatDecimal(total) + " kg CO₂e" : "Kayıtlarını tamamla"}</strong>
        <span>
          {total ? "Hanenin bu ayki tahmini karbon ayak izi" : "Aylık ayak izini görmek için"}
        </span>
      </p>
    </div>
  );
}
