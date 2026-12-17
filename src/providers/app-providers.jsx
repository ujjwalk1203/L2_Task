/**
 * AppProviders Component
 * ----------------------
 * Wraps the entire React app with:
 * - `QueryClientProvider`: React Query for API data fetching and caching.
 * - `LanguageProvider`: English / Arabic language and RTL direction.
 * - `AuthProvider`: Automatic session verification and route redirects.
 */
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LanguageProvider } from "./language-provider";
import { AuthProvider } from "./auth-provider";
function AppProviders({ children }) {
  const [queryClient] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 3e4,
          retry: 1,
          refetchOnWindowFocus: false
        }
      }
    })
  );
  return <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>{children}</AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>;
}
export {
  AppProviders
};
