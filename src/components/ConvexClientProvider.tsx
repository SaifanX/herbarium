"use client";

import { createContext, ReactNode, useContext, useMemo } from "react";
import { ConvexReactClient } from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { api } from "../../convex/_generated/api";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

const ConvexConfiguredContext = createContext<boolean>(false);

export function useConvexConfigured(): boolean {
  return useContext(ConvexConfiguredContext);
}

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
      <ConvexConfiguredContext.Provider value={false}>
        {children}
      </ConvexConfiguredContext.Provider>
    );
  }

  return (
    <ConvexConfiguredContext.Provider value={true}>
      <ConvexAuthProvider
        client={client}
        api={{
          refreshSession: api.auth.refreshSession,
          signOut: api.auth.signOut,
          isAuthenticated: api.auth.isAuthenticated,
        }}
      >
        {children}
      </ConvexAuthProvider>
    </ConvexConfiguredContext.Provider>
  );
}
