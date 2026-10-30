import { notFound } from "next/navigation";
import DotGoogleSignInPanel from "@/components/DotGoogleSignInPanel";
import { dotLocalGoogleAuthStatus } from "@/lib/dotLocalGoogleAuthGate";

/** Experimental local login; not shown or routable on production host. */
export const dynamic = "force-dynamic";

export default function DotSignInPage() {
  if(!dotLocalGoogleAuthStatus().ready) notFound();
  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-neutral-50 px-4 py-16">
      <DotGoogleSignInPanel />
    </main>
  );
}
