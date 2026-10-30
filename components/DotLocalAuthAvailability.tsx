"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * R4B6C3: transmit ONLY the server-validated local availability boolean.
 * Never serialize OAuth client secrets, DB URLs, session cookies or tokens.
 * Default off preserves offline storybook/tests and production home pages.
 */
const DotLocalAuthAvailabilityContext = createContext(false);

export function DotLocalAuthAvailabilityProvider({
  enabled,
  children,
}:{
  readonly enabled:boolean;
  readonly children?:ReactNode;
}) {
  return (
    <DotLocalAuthAvailabilityContext.Provider value={enabled}>
      {children}
    </DotLocalAuthAvailabilityContext.Provider>
  );
}

export function useDotLocalAuthAvailability():boolean {
  return useContext(DotLocalAuthAvailabilityContext);
}
