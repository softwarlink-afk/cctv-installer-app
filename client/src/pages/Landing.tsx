import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { Camera, Shield, FileText, LayoutGrid, Zap, ChevronRight, Star } from "lucide-react";
import { useLocation } from "wouter";

export default function Landing() {
  const { isAuthenticated, loading } = useAuth();
  const [, navigate] = useLocation();

  if (!loading && isAuthenticated) {
    navigate("/dashboard");
    return null;
  }

  const features = [
    {
      icon: LayoutGrid,
      title: "Interactive Floor Plan Editor",
      desc: "Upload building layouts or draw from scratch. Place cameras with precision on any floor plan.",
    },
    {
      icon: Camera,
      title: "Smart Camera Placement",
      desc: "Drag-and-drop dome, bullet, PTZ, fisheye cameras with real-time field-of-view visualization.",
    },
    {
      icon: Shield,
      title: "Coverage Visualization",
      desc: "See detection zones and coverage cones instantly. Identify blind spots before installation.",
    },
    {
      icon: FileText,
      title: "Professional Quotations",
      desc: "Auto-generate itemized quotes with equipment costs, labor, tax, and company branding.",
    },
    {
      icon: Zap,
      title: "Cable Length Calculator",
      desc: "Automatically calculate cable runs from camera positions to DVR/NVR location.",
    },
    {
      icon: Star,
      title: "Equipment Catalog",
      desc: "Searchable catalog of cameras, DVRs, cables, and accessories with live pricing.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Camera className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-semibold text-foreground text-lg tracking-tight">CCTV Pro</span>
        </div>
        <a href={getLoginUrl()}>
          <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium">
            Get Started
          </Button>
        </a>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 px-6 overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute top-1/3 left-1/4 w-[300px] h-[300px] bg-primary/8 rounded-full blur-2xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium mb-6">
            <Zap className="w-3.5 h-3.5" />
            Professional CCTV Installation Platform
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight">
            Design. Quote.{" "}
            <span className="text-gold-gradient">Install.</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            The all-in-one platform for CCTV installers. Create professional floor plan layouts,
            visualize camera coverage, and generate detailed quotations in minutes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href={getLoginUrl()}>
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold px-8 h-12 text-base gap-2">
                Start Free <ChevronRight className="w-4 h-4" />
              </Button>
            </a>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto">
            {[
              { value: "5+", label: "Camera Types" },
              { value: "25+", label: "Products" },
              { value: "PDF", label: "Export" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl font-bold text-primary">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              From floor plan to final invoice — streamline your entire CCTV installation workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="p-6 rounded-xl border border-border bg-card hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 group"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center mb-4 group-hover:bg-primary/25 transition-colors">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <div className="p-10 rounded-2xl border border-primary/20 bg-card relative overflow-hidden">
            <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
            <div className="relative">
              <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
              <p className="text-muted-foreground mb-8">
                Join professional CCTV installers who use CCTV Pro to win more projects.
              </p>
              <a href={getLoginUrl()}>
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold px-10 h-12">
                  Launch App
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6 text-center text-sm text-muted-foreground">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Camera className="w-4 h-4 text-primary" />
          <span className="font-medium text-foreground">CCTV Pro Installer</span>
        </div>
        <p>Professional CCTV installation design and quotation platform</p>
      </footer>
    </div>
  );
}
