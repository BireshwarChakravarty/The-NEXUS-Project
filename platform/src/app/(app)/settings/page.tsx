import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { listUsers } from "@/lib/dal/accounts";
import { recentAiRuns } from "@/lib/dal/audit";
import { addUserAction, brandingAction } from "@/app/actions/settings";
import { hasRole } from "@/lib/auth/roles";
import { ActionForm, Field, SubmitButton } from "@/components/forms";
import { PageHeader, Section } from "@/components/ui";
import { AI_MODEL, aiConfigured, aiFakeMode } from "@/lib/ai/client";
import { relative } from "@/lib/format";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const isAdmin = hasRole(user.role, "admin");
  const [team, runs] = await Promise.all([listUsers(user), recentAiRuns(user)]);
  const org = user.org;

  return (
    <>
      <PageHeader eyebrow={org.name} title="Settings" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="White-label branding">
          <p className="mb-4 text-sm text-muted">
            Clients see this brand on shared surveys. NEXUS is never shown to them.
          </p>
          {isAdmin ? (
            <ActionForm action={brandingAction} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Brand name shown to clients" name="brandName" required defaultValue={org.brandName} />
              </div>
              <label className="block">
                <span className="label">Primary colour</span>
                <input className="input h-10 p-1" type="color" name="primaryColor" defaultValue={org.primaryColor} />
              </label>
              <label className="block">
                <span className="label">Accent colour</span>
                <input className="input h-10 p-1" type="color" name="accentColor" defaultValue={org.accentColor} />
              </label>
              <div className="sm:col-span-2">
                <Field label="Logo URL (https)" name="logoUrl" defaultValue={org.logoUrl} placeholder="https://…/logo.svg" />
              </div>
              <div className="sm:col-span-2">
                <Field label="Client reply-to email" name="replyToEmail" type="email" defaultValue={org.replyToEmail} />
              </div>
              <div className="sm:col-span-2">
                <SubmitButton>Save branding</SubmitButton>
              </div>
            </ActionForm>
          ) : (
            <p className="text-sm text-muted">Only admins can change branding.</p>
          )}
        </Section>

        <Section title="Team">
          <ul className="mb-5 divide-y divide-line">
            {team.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="font-medium">{m.name}</span>
                  <span className="block truncate text-xs text-muted">{m.email}</span>
                </span>
                <span className="badge capitalize">{m.role}</span>
              </li>
            ))}
          </ul>
          {isAdmin ? (
            <ActionForm action={addUserAction} resetOnSuccess className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" name="name" required />
              <Field label="Email" name="email" type="email" required />
              <label className="block">
                <span className="label">Role</span>
                <select className="select" name="role" defaultValue="broker">
                  <option value="broker">Broker: full deal access</option>
                  <option value="viewer">Viewer: read-only</option>
                  <option value="admin">Admin: plus branding & team</option>
                </select>
              </label>
              <Field label="Temporary password" name="password" type="password" required hint="Min. 10 characters" />
              <div className="sm:col-span-2">
                <SubmitButton>Add teammate</SubmitButton>
              </div>
            </ActionForm>
          ) : null}
        </Section>

        <Section title="AI">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted">Status</dt>
              <dd>
                {aiFakeMode() ? (
                  <span className="badge badge-amber">Test mode</span>
                ) : aiConfigured() ? (
                  <span className="badge badge-green">Connected</span>
                ) : (
                  <span className="badge badge-coral">No API key</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Model</dt>
              <dd className="font-mono text-xs">{AI_MODEL}</dd>
            </div>
          </dl>
          <h3 className="label mt-5">Recent AI runs (audit log)</h3>
          {runs.length ? (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Status</th>
                    <th className="num">Tokens in/out</th>
                    <th className="num">Time</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id}>
                      <td className="font-mono text-xs">{r.service}</td>
                      <td>
                        <span className={r.status === "ok" ? "badge badge-green" : "badge badge-coral"} title={r.error ?? undefined}>
                          {r.status}
                        </span>
                      </td>
                      <td className="num text-xs">
                        {r.inputTokens ?? "—"} / {r.outputTokens ?? "—"}
                      </td>
                      <td className="num text-xs">{r.durationMs != null ? `${(r.durationMs / 1000).toFixed(1)}s` : "—"}</td>
                      <td className="text-xs text-faint">{relative(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted">No AI runs yet.</p>
          )}
        </Section>
      </div>
    </>
  );
}
