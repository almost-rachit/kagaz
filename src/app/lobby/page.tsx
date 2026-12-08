import { Suspense } from "react";
import { KagazLobbyWorkspace } from "@/components/KagazLobbyWorkspace";

export default function LobbyPage() {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="kagaz-graph-grid min-h-dvh w-full"
        />
      }
    >
      <KagazLobbyWorkspace />
    </Suspense>
  );
}
