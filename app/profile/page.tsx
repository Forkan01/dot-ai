import { notFound } from "next/navigation";
import Link from "next/link";
import DotLocalProfile from "@/components/DotLocalProfile";
import { dotLocalGoogleAuthStatus } from "@/lib/dotLocalGoogleAuthGate";

/** Private local-test profile only; production and offline builds remain 404. */
export const dynamic="force-dynamic";

export default function DotProfilePage() {
  if(!dotLocalGoogleAuthStatus().ready)notFound();
  return (
    <main className="min-h-[100dvh] bg-[#07101e] px-4 py-16 text-white">
      <div className="mx-auto mb-8 flex max-w-lg justify-between">
        <Link href="/" className="text-sm font-semibold text-cyan-200 hover:text-white">● DOT AI</Link>
        <Link href="/explore" className="text-sm text-slate-300 hover:text-white">Explore →</Link>
      </div>
      <DotLocalProfile />
    </main>
  );
}
