import { usePWA } from "@/hooks/usePWA";
import { Button } from "@/components/ui/button";
import { X, Download } from "lucide-react";
import { useState, useEffect } from "react";

export default function PWAInstallPrompt() {
  const { canInstall, install, isOnline } = usePWA();
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Show prompt after 3 seconds on first visit
    const timer = setTimeout(() => {
      if (canInstall && !sessionStorage.getItem("pwa-prompt-dismissed")) {
        setShow(true);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [canInstall]);

  if (!canInstall || !show) {
    return null;
  }

  const handleInstall = async () => {
    await install();
    setShow(false);
    sessionStorage.setItem("pwa-prompt-dismissed", "true");
  };

  const handleDismiss = () => {
    setShow(false);
    sessionStorage.setItem("pwa-prompt-dismissed", "true");
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm z-50 animate-in slide-in-from-bottom-4 duration-300">
      <div className="bg-card border border-primary/40 rounded-xl p-4 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
            <Download className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm">Install CCTV Pro</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Add to your home screen for quick access and offline support
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex gap-2 mt-3">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 border-border text-xs h-8"
            onClick={handleDismiss}
          >
            Not Now
          </Button>
          <Button
            size="sm"
            className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 text-xs h-8"
            onClick={handleInstall}
          >
            Install
          </Button>
        </div>
      </div>
    </div>
  );
}
