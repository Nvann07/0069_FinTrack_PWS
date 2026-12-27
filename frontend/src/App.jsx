import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "./app/Session";
import { AppRoutes } from "./app/router";
import { LaunchLogo } from "./components/LaunchLogo";
const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, gcTime: 600000, staleTime: 60000 },
  },
});
export function App() {
  return (
    <BrowserRouter>
      <LaunchLogo />
      <QueryClientProvider client={client}>
        <SessionProvider>
          <AppRoutes />
        </SessionProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}
