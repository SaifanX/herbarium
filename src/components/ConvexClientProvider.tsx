"use client";

import { ReactNode, useMemo } from "react";
import { ConvexProvider, ConvexReactClient } from "convex/react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

declare global {
  // eslint-disable-next-line no-var
  var __herbariumConvexClient: ConvexReactClient | undefined;
}

function getConvexClient(url: string): ConvexReactClient {
  if (typeof window === "undefined") {
    return new ConvexReactClient(url);
  }
  if (!globalThis.__herbariumConvexClient) {
    globalThis.__herbariumConvexClient = new ConvexReactClient(url);
  }
  return globalThis.__herbariumConvexClient;
}

export default function ConvexClientProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => {
    if (!convexUrl) return null;
    return getConvexClient(convexUrl);
  }, []);

  if (!client) {
    return (
      <div className="min-h-screen bg-[#020205] text-zinc-200 flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur-xl">
          <h2 className="text-xl font-medium text-white mb-2">Convex Not Configured</h2>
          <p className="text-sm text-white/65">
            Missing <code className="text-white">NEXT_PUBLIC_CONVEX_URL</code> environment variable. Run{" "}
            <code className="text-white">npx convex dev</code> to connect your Convex deployment.
          </p>
        </div>
      </div>
    );
  }

  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
