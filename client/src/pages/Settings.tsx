import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Building2, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function Settings() {
  const { data: profile, isLoading } = trpc.company.get.useQuery();
  const utils = trpc.useUtils();
  const saveMutation = trpc.company.save.useMutation({
    onSuccess: () => {
      toast.success("Company profile saved");
      utils.company.get.invalidate();
    },
    onError: () => toast.error("Failed to save profile"),
  });

  const [form, setForm] = useState({
    companyName: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    taxNumber: "",
  });

  useEffect(() => {
    if (profile) {
      setForm({
        companyName: profile.companyName || "",
        address: profile.address || "",
        phone: profile.phone || "",
        email: profile.email || "",
        website: profile.website || "",
        taxNumber: profile.taxNumber || "",
      });
    }
  }, [profile]);

  const handleSave = () => {
    if (!form.companyName.trim()) {
      toast.error("Company name is required");
      return;
    }
    saveMutation.mutate(form);
  };

  return (
    <AppLayout
      title="Settings"
      actions={
        <Button
          size="sm"
          onClick={handleSave}
          disabled={saveMutation.isPending}
          className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 h-8"
        >
          <Save className="w-3.5 h-3.5" />
          {saveMutation.isPending ? "Saving..." : "Save"}
        </Button>
      }
    >
      <div className="p-4 md:p-6 max-w-2xl space-y-6">
        {/* Company Profile */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
              <Building2 className="w-4.5 h-4.5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Company Profile</h2>
              <p className="text-xs text-muted-foreground">Used on quotation PDFs and reports</p>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <Label className="text-sm text-foreground">Company Name *</Label>
                <Input
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="Your Company Name"
                  className="bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm text-foreground">Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className="bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm text-foreground">Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="info@company.com"
                  className="bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm text-foreground">Website</Label>
                <Input
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://yourcompany.com"
                  className="bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm text-foreground">Tax / VAT Number</Label>
                <Input
                  value={form.taxNumber}
                  onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
                  placeholder="Tax registration number"
                  className="bg-muted/50 border-border"
                />
              </div>
              <div className="md:col-span-2 space-y-1.5">
                <Label className="text-sm text-foreground">Address</Label>
                <Textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="123 Main Street, City, State, ZIP"
                  className="bg-muted/50 border-border resize-none h-20 text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Currency note */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="font-semibold text-foreground mb-1">Default Currency</h2>
          <p className="text-sm text-muted-foreground mb-4">Currency is set per quotation. Default is USD.</p>
          <div className="flex gap-2 flex-wrap">
            {["USD", "EUR", "GBP", "AED", "SGD", "MYR"].map((c) => (
              <span key={c} className="px-3 py-1 rounded-lg bg-muted/50 border border-border text-xs text-muted-foreground">
                {c}
              </span>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
