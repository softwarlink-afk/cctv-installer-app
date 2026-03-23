import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Search,
  Plus,
  Camera,
  Server,
  Cable,
  Zap,
  Wrench,
  HardDrive,
  Package,
  Video,
  Filter,
  DollarSign,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const categoryIcons: Record<string, React.ElementType> = {
  camera: Camera,
  video: Video,
  server: Server,
  cable: Cable,
  zap: Zap,
  wrench: Wrench,
  "hard-drive": HardDrive,
  package: Package,
};

export default function Catalog() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({
    categoryId: "",
    name: "",
    model: "",
    brand: "",
    description: "",
    unitPrice: "",
    currency: "USD",
    cameraType: "",
  });

  const { data: categories = [] } = trpc.equipment.categories.useQuery();
  const { data: allEquipment = [], isLoading, refetch } = trpc.equipment.list.useQuery({
    categoryId: selectedCategory ?? undefined,
    search: search || undefined,
  });
  const utils = trpc.useUtils();

  const createMutation = trpc.equipment.create.useMutation({
    onSuccess: () => {
      toast.success("Product added to catalog");
      setShowAdd(false);
      setAddForm({ categoryId: "", name: "", model: "", brand: "", description: "", unitPrice: "", currency: "USD", cameraType: "" });
      utils.equipment.list.invalidate();
    },
    onError: () => toast.error("Failed to add product"),
  });

  const grouped = categories.map((cat) => ({
    ...cat,
    items: allEquipment.filter((e) => e.categoryId === cat.id),
  })).filter((cat) => cat.items.length > 0);

  return (
    <AppLayout
      title="Equipment Catalog"
      actions={
        <Button
          size="sm"
          className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 h-8"
          onClick={() => setShowAdd(true)}
        >
          <Plus className="w-3.5 h-3.5" />
          Add Product
        </Button>
      }
    >
      <div className="p-4 md:p-6 space-y-5">
        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search products, brands, models..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-muted/50 border-border h-9 text-sm"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setSelectedCategory(null)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                selectedCategory === null
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              All
            </button>
            {categories.map((cat) => {
              const Icon = categoryIcons[cat.icon || "package"] || Package;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5",
                    selectedCategory === cat.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  <Icon className="w-3 h-3" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Products */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-40 rounded-xl bg-card border border-border animate-pulse" />
            ))}
          </div>
        ) : allEquipment.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Package className="w-12 h-12 text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No products found</p>
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map((cat) => {
              const Icon = categoryIcons[cat.icon || "package"] || Package;
              return (
                <div key={cat.id}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <h2 className="font-semibold text-foreground text-sm">{cat.name}</h2>
                    <Badge variant="outline" className="text-xs border-border text-muted-foreground">
                      {cat.items.length}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {cat.items.map((item) => {
                      const specs = item.specs as Record<string, string> | null;
                      const isExpanded = expandedId === item.id;
                      return (
                        <div
                          key={item.id}
                          className="bg-card border border-border rounded-xl p-4 hover:border-primary/30 transition-all"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-foreground text-sm leading-tight truncate">{item.name}</h3>
                              {(item.brand || item.model) && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {item.brand}{item.brand && item.model ? " · " : ""}{item.model}
                                </p>
                              )}
                            </div>
                            <div className="flex-shrink-0 ml-3 text-right">
                              <div className="text-sm font-bold text-primary">
                                ${item.unitPrice.toFixed(2)}
                              </div>
                              <div className="text-xs text-muted-foreground">{item.currency}</div>
                            </div>
                          </div>

                          {item.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{item.description}</p>
                          )}

                          {specs && Object.keys(specs).length > 0 && (
                            <>
                              <button
                                onClick={() => setExpandedId(isExpanded ? null : item.id)}
                                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mt-1"
                              >
                                {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                Specifications
                              </button>
                              {isExpanded && (
                                <div className="mt-2 space-y-1 border-t border-border pt-2">
                                  {Object.entries(specs).map(([k, v]) => (
                                    <div key={k} className="flex justify-between text-xs">
                                      <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}</span>
                                      <span className="text-foreground font-medium">{v}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Product Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="bg-card border-border max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-foreground">Add Product to Catalog</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 max-h-[60vh] overflow-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs text-foreground">Category *</Label>
                <Select value={addForm.categoryId} onValueChange={(v) => setAddForm({ ...addForm, categoryId: v })}>
                  <SelectTrigger className="h-8 text-xs bg-muted/50 border-border">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)} className="text-xs">{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs text-foreground">Product Name *</Label>
                <Input
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  placeholder="e.g. 4MP Dome Camera"
                  className="h-8 text-xs bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-foreground">Brand</Label>
                <Input
                  value={addForm.brand}
                  onChange={(e) => setAddForm({ ...addForm, brand: e.target.value })}
                  placeholder="Hikvision"
                  className="h-8 text-xs bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-foreground">Model</Label>
                <Input
                  value={addForm.model}
                  onChange={(e) => setAddForm({ ...addForm, model: e.target.value })}
                  placeholder="DS-2CD2143G2"
                  className="h-8 text-xs bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-foreground">Unit Price *</Label>
                <Input
                  type="number"
                  value={addForm.unitPrice}
                  onChange={(e) => setAddForm({ ...addForm, unitPrice: e.target.value })}
                  placeholder="0.00"
                  className="h-8 text-xs bg-muted/50 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-foreground">Currency</Label>
                <Select value={addForm.currency} onValueChange={(v) => setAddForm({ ...addForm, currency: v })}>
                  <SelectTrigger className="h-8 text-xs bg-muted/50 border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {["USD", "EUR", "GBP", "AED", "SGD", "MYR"].map((c) => (
                      <SelectItem key={c} value={c} className="text-xs">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs text-foreground">Description</Label>
                <Textarea
                  value={addForm.description}
                  onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
                  placeholder="Product description..."
                  className="text-xs bg-muted/50 border-border resize-none h-16"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)} className="border-border text-xs">Cancel</Button>
            <Button
              onClick={() =>
                createMutation.mutate({
                  categoryId: parseInt(addForm.categoryId),
                  name: addForm.name,
                  model: addForm.model || undefined,
                  brand: addForm.brand || undefined,
                  description: addForm.description || undefined,
                  unitPrice: parseFloat(addForm.unitPrice) || 0,
                  currency: addForm.currency,
                })
              }
              disabled={!addForm.categoryId || !addForm.name || !addForm.unitPrice || createMutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
            >
              {createMutation.isPending ? "Adding..." : "Add Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
