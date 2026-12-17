"use client";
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
