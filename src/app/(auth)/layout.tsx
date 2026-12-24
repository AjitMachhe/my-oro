import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="p-6">
        <Link href="/" className="text-2xl font-bold text-indigo-600">
          My Oro
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="p-6 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} My Oro — Trading involves risk
      </footer>
    </div>
  );
}