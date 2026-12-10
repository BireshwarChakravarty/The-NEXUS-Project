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

/**
 * Client-facing market survey. White-labelled: only the brokerage's brand is
 * shown, never "NEXUS". Access is by unguessable token; the broker can unpublish
 * or reset the link at any time.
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

  return (
    <div style={style} className="min-h-screen bg-bg">
      <header className="border-b border-line" style={{ borderTop: `4px solid ${brand.primaryColor}` }}>
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4">
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt={brand.name} className="h-8 w-auto" />
          ) : (
            <span className="h-display text-2xl">{brand.name}</span>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">
        <p className="eyebrow mb-2">Market survey · {survey.deal.name}</p>
        <h1 className="h-display text-4xl">{survey.title}</h1>
        {survey.intro ? <p className="mt-3 max-w-2xl whitespace-pre-wrap text-muted">{survey.intro}</p> : null}
        <p className="mt-3 text-sm text-faint">
          Mark the options you like and leave comments. Your broker sees your feedback right away.
        </p>

        <ol className="mt-8 space-y-5">
          {survey.items.map((item, idx) => {
            const p = item.property;
            return (
              <li key={item.id} className="card overflow-hidden">
                <div className="grid gap-0 md:grid-cols-[1fr_320px]">
                  <div className="p-5">
                    <p className="text-xs text-faint">Option {idx + 1}</p>
                    <h2 className="h-display text-2xl">{p.name}</h2>
                    <p className="text-sm text-muted">{[p.address, p.city, p.submarket].filter(Boolean).join(" · ")}</p>
                    {p.aiHeadline ? <p className="mt-3 font-semibold">{p.aiHeadline}</p> : null}
                    {p.aiCommentary ? <p className="mt-1 text-sm text-muted">{p.aiCommentary}</p> : null}
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      <div>
                        <dt className="text-xs text-faint">Available</dt>
                        <dd>{p.availableRsf != null ? `${num(p.availableRsf)} RSF` : "TBC"}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-faint">Asking rent</dt>
                        <dd>{p.askingRentPsf != null ? `${money(p.askingRentPsf)}/RSF/yr` : "TBC"}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-faint">Lease type</dt>
                        <dd>{p.leaseType ?? "TBC"}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-faint">Class / built</dt>
                        <dd>
                          {p.buildingClass ?? "—"} {p.yearBuilt ? `· ${p.yearBuilt}` : ""}
                        </dd>
                      </div>
                    </dl>
                    {p.aiHighlights?.length ? (
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        {p.aiHighlights.map((h, i) => (
                          <li key={i} className="badge">
                            {h}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {p.amenities ? <p className="mt-3 text-sm text-muted">Amenities: {p.amenities}</p> : null}
                    {item.brokerNote ? (
                      <p className="mt-3 rounded-lg border border-line bg-surface p-3 text-sm">
                        <span className="font-semibold">Broker note: </span>
                        {item.brokerNote}
                      </p>
                    ) : null}
                    {p.lat != null && p.lng != null ? (
                      <a
                        className="link mt-3 inline-block text-sm"
                        href={`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View on map
                      </a>
                    ) : (
                      <a
                        className="link mt-3 inline-block text-sm"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.address} ${p.city ?? ""}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View on map
                      </a>
                    )}
                  </div>
                  <div className="border-t border-line bg-surface p-5 md:border-t-0 md:border-l">
                    <Feedback
                      token={token}
                      itemId={item.id}
                      name={p.name}
                      status={item.clientStatus}
                      comment={item.clientComment ?? ""}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <footer className="mt-10 border-t border-line pt-5 text-xs text-faint">
          Prepared by {brand.name}
          {brand.replyToEmail ? (
            <>
              {" "}
              ·{" "}
              <a className="link" href={`mailto:${brand.replyToEmail}`}>
                {brand.replyToEmail}
              </a>
            </>
          ) : null}
          . Information deemed reliable but not guaranteed.
        </footer>
      </main>
    </div>
  );
}
