"use client";

import { createContext, useContext, type ReactNode } from "react";

export type CurrentUser = { name?: string | null; email: string };

const UserContext = createContext<CurrentUser | null>(null);

// The signed-in user, read once on the server in the authenticated layout and handed down. Menus and footers read
// it from here instead of asking the auth API again from the browser, so the name is there on first paint and
// cannot go missing when that request is slow or fails.
export function UserProvider({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

export function useCurrentUser(): CurrentUser | null {
  return useContext(UserContext);
}
