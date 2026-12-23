import { Link } from "react-router-dom";

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <main>
      <header>
        <h1>Carbon Tracker</h1>
        <p>Household Carbon Footprint &amp; Savings Tracker</p>
      </header>

      <section>
        <h2>{title}</h2>
        <p>{description}</p>
      </section>

      <nav aria-label="Navigation">
        <Link to="/">Ana sayfa</Link>
      </nav>
    </main>
  );
}
