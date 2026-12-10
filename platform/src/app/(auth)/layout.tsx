import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <Link href="/" className="h-display mb-8 text-3xl">
        NEX<span className="text-lime">·</span>US
      </Link>
      <div className="card p-6">{children}</div>
    </main>
  );
}
