import Link from "next/link";

import { FixtureBrowser } from "@/components/fixture-browser";
import { getFixtures, getMeta, getPerformance, getResults } from "@/lib/data";
import { dateKey, int, num, pct } from "@/lib/format";
import { L, T } from "@/lib/i18n";
import type { Fixture, ListFixture, ListTeam, Result, Team, WindowStats } from "@/lib/types";

const WEEK_MS = 7 * 864e5;
/** Results stay on the list this long, with their final score. */
const RECENT_MS = 2 * 864e5;

/** Only what the list draws: this is sent to the browser. */
const team = (t: Team): ListTeam => ({ name: t.name, logo: t.logo, form: t.form });
const listed = (f: Fixture | Result): ListFixture => ({
  id: f.id,
  kickoff: f.kickoff,
  status: "score" in f ? "finished" : f.status,
  score: "score" in f ? f.score : undefined,
  competition: f.competition,
  probs: f.probs,
  xg: f.xg,
  pick: f.pick,
  market: f.market,
  home: team(f.home),
  away: team(f.away),
});

export default function HomePage() {
  const perf = getPerformance();
  const meta = getMeta();
  const exported = Date.parse(meta.generatedAt);
  const upcoming = getFixtures().filter((f) => Date.parse(f.kickoff) <= exported + WEEK_MS);
  const pending = new Set(upcoming.map((f) => f.id));
  const recent = getResults().filter((r) => Date.parse(r.kickoff) >= exported - RECENT_MS && !pending.has(r.id));
  const fixtures = [...recent, ...upcoming].map(listed).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const leagues = meta.competitions.filter((c) => c.kind === "league").length;
  const cups = meta.competitions.filter((c) => c.kind === "cup" && c.country !== "Europe").length;

  return (
    <>
      <section className="grid grid-cols-1 gap-6 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] md:items-end md:gap-16 md:py-10">
        <div>
          <h1 className="display text-4xl text-balance sm:text-6xl">
            <T en="Who wins this week, and how sure is the model?" pt="Quem ganha esta semana, e com que certeza?" />
          </h1>
          <p className="mt-4 hidden max-w-xl text-pretty text-ink-2 sm:block">
            <T
              en={`Probabilities, expected goals and likely scores for ${leagues} leagues, ${cups} domestic cups and the UEFA competitions. Every forecast is kept and scored.`}
              pt={`Probabilidades, golos esperados e resultados prováveis para ${leagues} ligas, ${cups} taças nacionais e as competições da UEFA. Cada previsão fica guardada e é avaliada.`}
            />
          </p>
        </div>
        <Scoreboard month={perf.windows["30d"]} />
      </section>

      {fixtures.length === 0 ? (
        <p className="border-t border-line py-12 text-center text-ink-2">
          <T en="No fixtures in the next seven days." pt="Sem jogos nos próximos sete dias." />
        </p>
      ) : (
        <FixtureBrowser fixtures={fixtures} exportedDay={dateKey(meta.generatedAt)} />
      )}
    </>
  );
}

/**
 * The model against the bookmakers, on the same matches only: comparing accuracies over
 * different sets of matches would flatter whichever had the easier ones.
 */
function Scoreboard({ month }: { month: WindowStats }) {
  const m = month.market;
  if (!m || m.accuracy === null || m.modelAccuracy === null) return null;
  const rows = [
    { en: "Model", pt: "Modelo", value: m.modelAccuracy, bar: "bg-rule" },
    { en: "Bookmakers' favourite", pt: "Favorito das casas", value: m.accuracy, bar: "bg-draw" },
  ];
  return (
    <div className="block-rule !pt-3">
      <p className="text-xs text-ink-2">
        <T
          en={`Correct picks on the same ${int(m.n)} matches, last 30 days`}
          pt={`Acertos nos mesmos ${int(m.n, "pt")} jogos, últimos 30 dias`}
        />
      </p>
      <dl className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.en} className="grid grid-cols-[minmax(0,1fr)_5rem] items-end gap-3">
            <div>
              <dt className="text-sm">
                <T en={r.en} pt={r.pt} />
              </dt>
              <div className="mt-1 h-2">
                <div className={`grow-x h-full ${r.bar}`} style={{ width: `${r.value * 100}%` }} />
              </div>
            </div>
            <dd className="figure text-right text-3xl">
              <L f={(l) => pct(r.value, 1, l)} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs text-ink-3">
        <span className="tnum">
          <T
            en={`All ${int(month.n)} forecasts: ${pct(month.accuracy, 1)} · goal error ${num(month.goalMae, 2)}`}
            pt={`As ${int(month.n, "pt")} previsões: ${pct(month.accuracy, 1, "pt")} · erro de golos ${num(month.goalMae, 2, "pt")}`}
          />
        </span>
        <Link href="/performance/" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
          <T en="Full track record" pt="Ver histórico completo" />
        </Link>
      </p>
    </div>
  );
}
