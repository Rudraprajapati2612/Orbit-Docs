import Link from "next/link";
export default function Missing() {
  return (
    <main id="main" className="sources">
      <div className="kicker">Orbit / 404</div>
      <h1>Page not found</h1>
      <Link href="/#chapters">Browse all chapters →</Link>
    </main>
  );
}
