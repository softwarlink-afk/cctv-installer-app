import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  FileText,
  Plus,
  Trash2,
  Save,
  Download,
  ChevronLeft,
  Building2,
  User,
  Calendar,
  DollarSign,
  Package,
  Search,
  Printer,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import { toast } from "sonner";

interface LineItem {
  id: string;
  quotationId: number;
  equipmentId?: number;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  sortOrder: number;
}

function genItemId() {
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function Quotation() {
  const { id } = useParams<{ id: string }>();
  const quotationId = parseInt(id || "0");
  const [, navigate] = useLocation();

  const { data: quotation, isLoading } = trpc.quotations.get.useQuery({ id: quotationId });
  const { data: project } = trpc.projects.get.useQuery(
    { id: quotation?.projectId || 0 },
    { enabled: !!quotation?.projectId }
  );
  const { data: company } = trpc.company.get.useQuery();
  const { data: allEquipment = [] } = trpc.equipment.list.useQuery({});
  const utils = trpc.useUtils();

  const [items, setItems] = useState<LineItem[]>([]);
  const [laborCost, setLaborCost] = useState(0);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0);
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("Payment due within 30 days of invoice date.\nAll equipment carries manufacturer warranty.\nInstallation warranty: 1 year on workmanship.");
  const [currency, setCurrency] = useState("USD");
  const [status, setStatus] = useState<"draft" | "sent" | "accepted" | "rejected">("draft");
  const [isSaving, setIsSaving] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState("");

  const updateMutation = trpc.quotations.update.useMutation();
  const saveItemsMutation = trpc.quotations.saveItems.useMutation();
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (quotation) {
      setLaborCost(quotation.laborCost || 0);
      setDiscountPercent(quotation.discountPercent || 0);
      setTaxPercent(quotation.taxPercent || 0);
      setNotes(quotation.notes || "");
      setTerms(quotation.termsAndConditions || "Payment due within 30 days of invoice date.\nAll equipment carries manufacturer warranty.\nInstallation warranty: 1 year on workmanship.");
      setCurrency(quotation.currency || "USD");
      setStatus(quotation.status as any || "draft");
      if (quotation.items) {
        setItems(
          quotation.items.map((item, i) => ({
            id: genItemId(),
            quotationId: item.quotationId,
            equipmentId: item.equipmentId ?? undefined,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            sortOrder: item.sortOrder || i,
          }))
        );
      }
    }
  }, [quotation]);

  // Calculations
  const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0) + laborCost;
  const discountAmount = subtotal * (discountPercent / 100);
  const afterDiscount = subtotal - discountAmount;
  const taxAmount = afterDiscount * (taxPercent / 100);
  const total = afterDiscount + taxAmount;

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, ...patch };
        updated.totalPrice = updated.quantity * updated.unitPrice;
        return updated;
      })
    );
  };

  const addBlankItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: genItemId(),
        quotationId,
        description: "",
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
        sortOrder: prev.length,
      },
    ]);
  };

  const addFromCatalog = (eq: typeof allEquipment[0]) => {
    setItems((prev) => [
      ...prev,
      {
        id: genItemId(),
        quotationId,
        equipmentId: eq.id,
        description: `${eq.name}${eq.model ? ` (${eq.model})` : ""}`,
        quantity: 1,
        unitPrice: eq.unitPrice,
        totalPrice: eq.unitPrice,
        sortOrder: prev.length,
      },
    ]);
    setShowCatalog(false);
    setCatalogSearch("");
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateMutation.mutateAsync({
        id: quotationId,
        laborCost,
        discountPercent,
        taxPercent,
        subtotal,
        total,
        notes,
        termsAndConditions: terms,
        currency,
        status,
      });
      await saveItemsMutation.mutateAsync({
        quotationId,
        items: items.map((item, i) => ({
          quotationId,
          equipmentId: item.equipmentId,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          sortOrder: i,
        })),
      });
      utils.quotations.get.invalidate({ id: quotationId });
      toast.success("Quotation saved");
    } catch {
      toast.error("Failed to save quotation");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredEquipment = allEquipment.filter(
    (e) =>
      e.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (e.brand || "").toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (e.model || "").toLowerCase().includes(catalogSearch.toLowerCase())
  );

  const statusConfig = {
    draft: { label: "Draft", className: "bg-muted/60 text-muted-foreground border-muted" },
    sent: { label: "Sent", className: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
    accepted: { label: "Accepted", className: "bg-green-500/15 text-green-400 border-green-500/30" },
    rejected: { label: "Rejected", className: "bg-red-500/15 text-red-400 border-red-500/30" },
  };

  if (isLoading) {
    return (
      <AppLayout title="Loading...">
        <div className="flex items-center justify-center h-full">
          <div className="animate-pulse text-muted-foreground">Loading quotation...</div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title={`Quotation ${quotation?.quotationNumber || ""}`}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="border-border h-8 gap-1.5 text-xs hidden sm:flex"
            onClick={() => quotation && navigate(`/project/${quotation.projectId}`)}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Floor Plan
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-border h-8 gap-1.5 text-xs"
            onClick={handlePrint}
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print / PDF</span>
          </Button>
          <Button
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-8 gap-1.5 text-xs"
            onClick={handleSave}
            disabled={isSaving}
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      }
    >
      <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
        {/* Header info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Company */}
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">From</span>
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">{company?.companyName || "Your Company"}</p>
              {company?.address && <p className="text-xs text-muted-foreground">{company.address}</p>}
              {company?.phone && <p className="text-xs text-muted-foreground">{company.phone}</p>}
              {company?.email && <p className="text-xs text-muted-foreground">{company.email}</p>}
              {!company && (
                <p className="text-xs text-muted-foreground/60 italic">Set in Settings</p>
              )}
            </div>
          </div>

          {/* Client */}
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <User className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">To</span>
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">{project?.clientName || "Client Name"}</p>
              {project?.clientAddress && <p className="text-xs text-muted-foreground">{project.clientAddress}</p>}
              {project?.clientPhone && <p className="text-xs text-muted-foreground">{project.clientPhone}</p>}
              {project?.clientEmail && <p className="text-xs text-muted-foreground">{project.clientEmail}</p>}
              {!project?.clientName && (
                <p className="text-xs text-muted-foreground/60 italic">Set in project details</p>
              )}
            </div>
          </div>

          {/* Quotation meta */}
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Details</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Number</span>
                <span className="text-foreground font-mono font-medium">{quotation?.quotationNumber}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Date</span>
                <span className="text-foreground">{quotation ? new Date(quotation.createdAt).toLocaleDateString() : "-"}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Status</span>
                <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                  <SelectTrigger className="h-6 text-xs w-28 bg-transparent border-border px-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {Object.entries(statusConfig).map(([k, v]) => (
                      <SelectItem key={k} value={k} className="text-xs">{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Currency</span>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="h-6 text-xs w-20 bg-transparent border-border px-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {["USD", "EUR", "GBP", "AED", "SGD", "MYR"].map((c) => (
                      <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Line Items</span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-border h-7 text-xs gap-1"
                onClick={() => setShowCatalog(true)}
              >
                <Search className="w-3 h-3" />
                From Catalog
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-border h-7 text-xs gap-1"
                onClick={addBlankItem}
              >
                <Plus className="w-3 h-3" />
                Add Row
              </Button>
            </div>
          </div>

          {/* Table header */}
          <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-2 bg-muted/30 border-b border-border text-xs text-muted-foreground font-medium">
            <div className="col-span-5">Description</div>
            <div className="col-span-2 text-center">Qty</div>
            <div className="col-span-2 text-right">Unit Price</div>
            <div className="col-span-2 text-right">Total</div>
            <div className="col-span-1" />
          </div>

          {items.length === 0 ? (
            <div className="py-10 text-center">
              <Package className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No items yet. Add from catalog or create custom rows.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center">
                  <div className="col-span-12 md:col-span-5">
                    <Input
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Item description..."
                      className="h-7 text-xs bg-muted/30 border-border"
                    />
                  </div>
                  <div className="col-span-4 md:col-span-2">
                    <Input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, { quantity: parseInt(e.target.value) || 1 })}
                      className="h-7 text-xs bg-muted/30 border-border text-center"
                    />
                  </div>
                  <div className="col-span-4 md:col-span-2">
                    <Input
                      type="number"
                      min={0}
                      step={0.01}
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                      className="h-7 text-xs bg-muted/30 border-border text-right"
                    />
                  </div>
                  <div className="col-span-3 md:col-span-2 text-right">
                    <span className="text-sm font-medium text-foreground">
                      {currency} {item.totalPrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totals + Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Notes & Terms */}
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <Label className="text-xs font-semibold text-foreground">Notes</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes for the client..."
                className="bg-muted/30 border-border resize-none h-20 text-xs"
              />
            </div>
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <Label className="text-xs font-semibold text-foreground">Terms & Conditions</Label>
              <Textarea
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="bg-muted/30 border-border resize-none h-24 text-xs"
              />
            </div>
          </div>

          {/* Totals */}
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <Label className="text-xs font-semibold text-foreground">Summary</Label>

            <div className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Equipment Subtotal</span>
                <span className="text-foreground">{currency} {items.reduce((s, i) => s + i.totalPrice, 0).toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Labor Cost</span>
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground text-xs">{currency}</span>
                  <Input
                    type="number"
                    min={0}
                    step={0.01}
                    value={laborCost}
                    onChange={(e) => setLaborCost(parseFloat(e.target.value) || 0)}
                    className="h-6 w-24 text-xs bg-muted/30 border-border text-right"
                  />
                </div>
              </div>

              <div className="border-t border-border pt-2 flex justify-between text-xs font-medium">
                <span className="text-foreground">Subtotal</span>
                <span className="text-foreground">{currency} {subtotal.toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Discount (%)</span>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                  className="h-6 w-20 text-xs bg-muted/30 border-border text-right"
                />
              </div>

              {discountPercent > 0 && (
                <div className="flex justify-between text-xs text-green-400">
                  <span>Discount</span>
                  <span>- {currency} {discountAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Tax (%)</span>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                  className="h-6 w-20 text-xs bg-muted/30 border-border text-right"
                />
              </div>

              {taxPercent > 0 && (
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Tax</span>
                  <span>+ {currency} {taxAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="border-t border-border pt-3 flex justify-between">
                <span className="font-bold text-foreground">TOTAL</span>
                <span className="font-bold text-xl text-primary">{currency} {total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Catalog picker dialog */}
      <Dialog open={showCatalog} onOpenChange={setShowCatalog}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">Add from Catalog</DialogTitle>
          </DialogHeader>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              className="pl-9 bg-muted/50 border-border h-9 text-sm"
            />
          </div>
          <div className="max-h-80 overflow-auto space-y-1.5 pr-1">
            {filteredEquipment.map((eq) => (
              <button
                key={eq.id}
                onClick={() => addFromCatalog(eq)}
                className="w-full flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border hover:border-primary/40 hover:bg-muted/50 transition-all text-left"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{eq.name}</p>
                  <p className="text-xs text-muted-foreground">{eq.brand} {eq.model}</p>
                </div>
                <div className="flex-shrink-0 ml-3 text-right">
                  <p className="text-sm font-bold text-primary">${eq.unitPrice.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">{eq.currency}</p>
                </div>
              </button>
            ))}
            {filteredEquipment.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-6">No products found</p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Print styles */}
      <style>{`
        @media print {
          body { background: white !important; color: black !important; }
          .no-print { display: none !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
    </AppLayout>
  );
}
