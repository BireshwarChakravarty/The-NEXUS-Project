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

const pad = (n: number) => String(n).padStart(2, "0");

/** Architectural placeholder when a listing has no photo: brand-tinted, with the building's initials. */
function Placeholder({ name }: { name: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <div
      className="relative h-full min-h-[240px] overflow-hidden"
      style={{
        background:
          "linear-gradient(160deg, color-mix(in srgb, var(--brand) 22%, #0b0b1c) 0%, #08081a 70%), #08081a",
      }}
      aria-hidden
    >
      <div
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage: "linear-gradient(180deg, transparent, #000 60%)",
        }}
      />
      <div className="absolute right-[12%] bottom-0 flex items-end gap-2">
        {[62, 88, 74].map((h, i) => (
          <div
            key={i}
            className="w-10 rounded-t-sm border border-b-0 border-white/15 bg-white/[0.04] md:w-14"
            style={{
              height: `${h * 2}px`,
              backgroundImage: "linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px)",
              backgroundSize: "100% 14px",
            }}
          />
        ))}
      </div>
      <span className="h-display absolute top-6 left-6 text-[5rem] leading-none text-white/[0.14]">{letters}</span>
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
  const prepared = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date());

  return (
    <div style={style} className="atmosphere min-h-screen bg-bg">
      <div className="h-1" style={{ background: brand.primaryColor }} />
      <header className="site-header">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 md:px-10">
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoUrl} alt={brand.name} className="h-8 w-auto" />
          ) : (
            <span className="font-serif text-2xl">{brand.name}</span>
          )}
          <span className="font-mono text-[10.5px] tracking-[0.16em] text-faint uppercase">Market survey · {prepared}</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 md:px-10">
        <section className="rise py-20 md:py-28">
          <p className="eyebrow mb-6">Prepared for · {survey.deal.name}</p>
          <h1 className="h-display max-w-4xl text-[3.2rem] leading-[0.98] md:text-[5.4rem]">{survey.title}</h1>
          {survey.intro ? <p className="lede mt-8 max-w-2xl whitespace-pre-wrap">{survey.intro}</p> : null}
          <div className="mt-12 grid max-w-3xl grid-cols-2 border-t border-line pt-6 text-sm md:grid-cols-3">
            <div>
              <p className="text-faint">Options</p>
              <p className="h-num mt-1 text-4xl">{pad(survey.items.length)}</p>
            </div>
            <div>
              <p className="text-faint">Prepared by</p>
              <p className="mt-2 font-serif text-xl">{brand.name}</p>
            </div>
            <div className="col-span-2 mt-6 md:col-span-1 md:mt-0">
              <p className="text-faint">How to respond</p>
              <p className="mt-2 leading-relaxed text-muted">
                Mark each option and add a note. Your broker sees it right away.
              </p>
            </div>
          </div>
          {survey.items.length > 1 ? (
            <nav aria-label="Options" className="mt-14 flex flex-wrap gap-2">
              {survey.items.map((item, idx) => (
                <a
                  key={item.id}
                  href={`#option-${idx + 1}`}
                  className="rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-white/25 hover:text-text"
                >
                  <span className="mr-2 font-mono text-[11px] text-faint">{pad(idx + 1)}</span>
                  {item.property.name}
                </a>
              ))}
            </nav>
          ) : null}
        </section>

        <ol className="space-y-10 pb-24 md:space-y-14">
          {survey.items.map((item, idx) => {
            const p = item.property;
            const mapHref =
              p.lat != null && p.lng != null
                ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.address} ${p.city ?? ""}`)}`;
            const specs: [string, string][] = [
              ["Available", p.availableRsf != null ? `${num(p.availableRsf)} RSF` : "TBC"],
              ["Asking rent", p.askingRentPsf != null ? `${money(p.askingRentPsf)} /RSF/yr` : "TBC"],
              ["Lease type", p.leaseType ?? "TBC"],
              ["Class / built", `${p.buildingClass ?? "—"}${p.yearBuilt ? ` · ${p.yearBuilt}` : ""}`],
            ];
            if (p.opexPsf != null) specs.push(["Operating expenses", `${money(p.opexPsf)} /RSF/yr`]);
            if (p.parkingRatio) specs.push(["Parking", p.parkingRatio]);
            if (p.floors) specs.push(["Floors", p.floors]);
            return (
              <li key={item.id} id={`option-${idx + 1}`} className="reveal card overflow-hidden">
                <div className="grid lg:grid-cols-[1.55fr_1fr]">
                  <article>
                    <div className="grid md:grid-cols-[0.9fr_1.1fr]">
                      <div className="border-b border-line md:border-r md:border-b-0">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.name} className="h-full min-h-[240px] w-full object-cover" />
                        ) : (
                          <Placeholder name={p.name} />
                        )}
                      </div>
                      <div className="p-7 md:p-9">
                        <p className="font-mono text-[11px] tracking-[0.16em] uppercase" style={{ color: "var(--brand)" }}>
                          Option {pad(idx + 1)}
                        </p>
                        <h2 className="h-display mt-3 text-[2.4rem] md:text-[2.9rem]">{p.name}</h2>
                        <p className="mt-1 text-muted">{[p.address, p.city, p.submarket].filter(Boolean).join(" · ")}</p>
                        <a className="link mt-4 inline-block text-sm" href={mapHref} target="_blank" rel="noopener noreferrer">
                          View on map
                        </a>
                      </div>
                    </div>
                    <div className="border-t border-line p-7 md:p-9">
                      {p.aiHeadline ? (
                        <p className="border-l-2 pl-5 font-serif text-[1.45rem] leading-snug italic" style={{ borderColor: "var(--brand)" }}>
                          {p.aiHeadline}
                        </p>
                      ) : null}
                      {p.aiCommentary ? <p className="mt-4 max-w-2xl leading-relaxed text-muted">{p.aiCommentary}</p> : null}
                      <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
                        {specs.map(([k, v]) => (
                          <div key={k} className="border-t border-line pt-3">
                            <dt className="text-xs text-faint">{k}</dt>
                            <dd className="mt-1">{v}</dd>
                          </div>
                        ))}
                      </dl>
                      {p.aiHighlights?.length ? (
                        <ul className="mt-7 flex flex-wrap gap-2">
                          {p.aiHighlights.map((h, i) => (
                            <li key={i} className="badge px-3 py-1 text-[0.75rem]">
                              {h}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {p.amenities ? (
                        <p className="mt-6 text-sm text-muted">
                          <span className="text-faint">Amenities · </span>
                          {p.amenities}
                        </p>
                      ) : null}
                      {item.brokerNote ? (
                        <div className="mt-7 rounded-2xl border border-line bg-white/[0.025] p-5">
                          <p className="font-mono text-[10.5px] tracking-[0.14em] text-faint uppercase">Broker&apos;s note</p>
                          <p className="mt-2 leading-relaxed">{item.brokerNote}</p>
                        </div>
                      ) : null}
                    </div>
                  </article>
                  <div
                    className="border-t border-line p-7 md:p-9 lg:border-t-0 lg:border-l"
                    style={{ background: "color-mix(in srgb, var(--brand) 4%, rgba(255,255,255,.01))" }}
                  >
                    <div className="lg:sticky lg:top-28">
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

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-xs text-faint md:px-10">
          <p className="font-serif text-lg text-muted">{brand.name}</p>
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
