// src/hooks/useConsentState.ts
// Latest consent state for the logged-in user (spec section 4:
// GET /api/v1/consents/current), plus the one-time re-record of consents
// given before login so they exist under this account.
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCurrentConsents,
  syncPreLoginConsents,
  toConsentMap,
  type ConsentState,
} from "@/lib/consent";
import { useAuthContext } from "@/contexts/AuthContext";

export function useConsentState() {
  const { isAuthenticated } = useAuthContext();
  const queryClient = useQueryClient();
  const syncedRef = useRef(false);
  const [synced, setSynced] = useState(false);

  const query = useQuery({
    queryKey: ["consents"],
    queryFn: getCurrentConsents,
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const states = query.data ?? [];
  const consentMap = toConsentMap(states);

  useEffect(() => {
    if (!isAuthenticated || syncedRef.current || !query.data) return;
    syncedRef.current = true;
    syncPreLoginConsents(query.data)
      .then(async (changed) => {
        // Wait for the account-linked C1 row to be fetched before the login
        // notice decides whether this is an existing user.
        if (changed) await queryClient.invalidateQueries({ queryKey: ["consents"] });
        setSynced(true);
      })
      .catch(() => setSynced(true));
  }, [isAuthenticated, query.data, queryClient]);

  const hasConsent = (code: string): boolean =>
    consentMap[code]?.action === "GRANTED";

  return {
    states,
    consentMap,
    hasConsent,
    isLoading: query.isLoading,
    /** true once the post-login sync attempt has finished (or failed) */
    synced,
    refetch: query.refetch,
  };
}

/** Convenience: does this user have a server-side grant for `code`? */
export function useHasConsent(code: string): boolean {
  const { hasConsent } = useConsentState();
  return hasConsent(code);
}

export type { ConsentState };
