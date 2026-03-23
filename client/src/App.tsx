import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import PWAInstallPrompt from "./components/PWAInstallPrompt";
import { usePWA } from "./hooks/usePWA";
import Dashboard from "./pages/Dashboard";
import ProjectEditor from "./pages/ProjectEditor";
import Catalog from "./pages/Catalog";
import Quotation from "./pages/Quotation";
import Settings from "./pages/Settings";
import Landing from "./pages/Landing";

function OfflineIndicator() {
  const { isOnline } = usePWA();
  if (isOnline) return null;
  return (
    <div className="fixed top-0 left-0 right-0 bg-amber-500/20 border-b border-amber-500/40 px-4 py-2 text-center text-xs text-amber-400 z-50">
      You are offline. Some features may be limited.
    </div>
  );
}

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/?"} component={Landing} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/project/:id"} component={ProjectEditor} />
      <Route path={"/catalog"} component={Catalog} />
      <Route path={"/quotation/:id"} component={Quotation} />
      <Route path={"/settings"} component={Settings} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <OfflineIndicator />
          <Toaster />
          <Router />
          <PWAInstallPrompt />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
