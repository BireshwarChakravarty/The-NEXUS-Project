import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicSurvey } from "@/lib/dal/surveys";
import { money, num, readableOn } from "@/lib/format";
import { Feedback } from "./feedback";

export async function generateMetadata({ params }: PageProps<"/s/[token]">): Promise<Metadata> {
  const found = await getPublicSurvey((await params).token);
  return {
    title: found ? `${found.survey.title} · ${found.brand.name}` : "Survey",
    robots: { index: false, follow: false },
  };
}

/** Placeholder when a listing has no photo: a quiet, brand-tinted skyline. */
function Placeholder({ name }: { name: string }) {
  return (
    <div
      className="relative h-full min-h-[220px] overflow-hidden"
      style={{ background: "linear-gradient(180deg, color-mix(in srgb, var(--brand) 6%, #fff), color-mix(in srgb, var(--brand) 14%, #fff))" }}
      role="img"
      aria-label={`${name} (no photo)`}
    >
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-2.5">
        {[96, 150, 122, 70].map((h, i) => (
          <div
            key={i}
            className="w-11 rounded-t-[3px] md:w-12"
            style={{
              height: `${h}px`,
              background: `color-mix(in srgb, var(--brand) ${18 + i * 6}%, #fff)`,
              backgroundImage: "linear-gradient(rgba(255,255,255,.55) 1px, transparent 1px)",
              backgroundSize: "100% 12px",
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Client-facing market survey. White-labelled: only the brokerage's brand is
 * shown, never the platform's. Access is by unguessable token; the broker can
 * unpublish or reset the link at any time.
 */
export default async function PublicSurveyPage({ params }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const found = await getPublicSurvey(token);
  if (!found) notFound();
  const { survey, brand } = found;
  const style = {
    "--brand": brand.primaryColor,
    "--brand-ink": readableOn(brand.primaryColor),
  } as React.CSSProperties;
  const prepared = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date());

  return (
    <div style={style} className="min-h-screen bg-[#fafafa]">
      <header className="site-header">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 md:px-8">
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt={brand.name} className="h-7 w-auto" />
          ) : (
            <span className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
              <span className="size-5 rounded-[5px]" style={{ background: "var(--brand)" }} />
              {brand.name}
            </span>
          )}
          <span className="text-sm text-muted">Market survey</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 md:px-8">
        <section className="py-12 md:py-16">
          <p className="text-sm font-medium" style={{ color: "var(--brand)" }}>
            Prepared for {survey.deal.name}
          </p>
          <h1 className="h-display mt-2 text-[2.25rem] md:text-[3rem]">{survey.title}</h1>
          {survey.intro ? <p className="lede mt-4 max-w-2xl whitespace-pre-wrap">{survey.intro}</p> : null}
          <div className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-sm">
            <p>
              <span className="text-muted">Options </span>
              <span className="font-medium">{survey.items.length}</span>
            </p>
            <p>
              <span className="text-muted">Prepared by </span>
              <span className="font-medium">{brand.name}</span>
            </p>
            <p>
              <span className="text-muted">Date </span>
              <span className="font-medium">{prepared}</span>
            </p>
          </div>
          <p className="alert mt-8 max-w-2xl border-line bg-white text-muted">
            Mark each option <span className="font-medium text-text">Shortlist</span>,{" "}
            <span className="font-medium text-text">Maybe</span> or <span className="font-medium text-text">Pass</span> and add
            any comments. Your broker sees your response right away.
          </p>
        </section>

        <ol className="space-y-6 pb-20">
          {survey.items.map((item, idx) => {
            const p = item.property;
            const mapHref =
              p.lat != null && p.lng != null
                ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.address} ${p.city ?? ""}`)}`;
            const specs: [string, string][] = [
              ["Available", p.availableRsf != null ? `${num(p.availableRsf)} RSF` : "TBC"],
              ["Asking rent", p.askingRentPsf != null ? `${money(p.askingRentPsf)}/RSF/yr` : "TBC"],
              ["Lease type", p.leaseType ?? "TBC"],
              ["Class / built", `${p.buildingClass ?? "—"}${p.yearBuilt ? ` · ${p.yearBuilt}` : ""}`],
            ];
            if (p.opexPsf != null) specs.push(["Operating expenses", `${money(p.opexPsf)}/RSF/yr`]);
            if (p.parkingRatio) specs.push(["Parking", p.parkingRatio]);
            if (p.floors) specs.push(["Floors", p.floors]);
            return (
              <li key={item.id} id={`option-${idx + 1}`} className="card overflow-hidden">
                <div className="grid lg:grid-cols-[1.6fr_1fr]">
                  <article>
                    <div className="grid sm:grid-cols-[0.85fr_1.15fr]">
                      <div className="border-b border-line sm:border-r sm:border-b-0">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.name} className="h-full min-h-[220px] w-full object-cover" />
                        ) : (
                          <Placeholder name={p.name} />
                        )}
                      </div>
                      <div className="p-6">
                        <p className="text-[13px] font-medium" style={{ color: "var(--brand)" }}>
                          Option {idx + 1} of {survey.items.length}
                        </p>
                        <h2 className="mt-1 text-[1.6rem] font-semibold tracking-tight">{p.name}</h2>
                        <p className="mt-0.5 text-[0.95rem] text-muted">
                          {[p.address, p.city, p.submarket].filter(Boolean).join(" · ")}
                        </p>
                        <a className="link mt-3 inline-block text-sm" href={mapHref} target="_blank" rel="noopener noreferrer">
                          View on map
                        </a>
                      </div>
                    </div>
                    <div className="border-t border-line p-6">
                      {p.aiHeadline ? <p className="text-[1.05rem] font-semibold tracking-tight">{p.aiHeadline}</p> : null}
                      {p.aiCommentary ? <p className="mt-1.5 max-w-2xl leading-relaxed text-muted">{p.aiCommentary}</p> : null}
                      <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {specs.map(([k, v]) => (
                          <div key={k} className="rounded-lg bg-surface px-3 py-2.5">
                            <dt className="text-xs text-muted">{k}</dt>
                            <dd className="mt-0.5 text-sm font-medium">{v}</dd>
                          </div>
                        ))}
                      </dl>
                      {p.aiHighlights?.length ? (
                        <ul className="mt-5 flex flex-wrap gap-1.5">
                          {p.aiHighlights.map((h, i) => (
                            <li key={i} className="badge">
                              {h}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {p.amenities ? (
                        <p className="mt-4 text-sm text-muted">
                          <span className="font-medium text-text">Amenities: </span>
                          {p.amenities}
                        </p>
                      ) : null}
                      {item.brokerNote ? (
                        <div className="mt-5 rounded-lg border-l-2 bg-surface px-4 py-3" style={{ borderColor: "var(--brand)" }}>
                          <p className="text-xs font-medium text-muted">Note from your broker</p>
                          <p className="mt-1 text-sm leading-relaxed">{item.brokerNote}</p>
                        </div>
                      ) : null}
                    </div>
                  </article>
                  <div className="border-t border-line bg-[#fbfbfc] p-6 lg:border-t-0 lg:border-l">
                    <div className="lg:sticky lg:top-24">
                      <Feedback
                        token={token}
                        itemId={item.id}
                        name={p.name}
                        status={item.clientStatus}
                        comment={item.clientComment ?? ""}
                      />
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-xs text-faint md:px-8">
          <p className="text-sm font-medium text-text">{brand.name}</p>
          <p>
            {brand.replyToEmail ? (
              <>
                <a className="link" href={`mailto:${brand.replyToEmail}`}>
                  {brand.replyToEmail}
                </a>{" "}
                ·{" "}
              </>
            ) : null}
            Information deemed reliable but not guaranteed.
          </p>
        </div>
      </footer>
    </div>
  );
}
