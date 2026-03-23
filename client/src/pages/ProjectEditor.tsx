import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import {
  Camera,
  Save,
  Upload,
  Trash2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  FileText,
  Cable,
  Plus,
  Minus,
  Move,
  Eye,
  Server,
  ChevronLeft,
  Info,
  Maximize2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type CameraType = "dome" | "bullet" | "ptz" | "fisheye" | "turret" | "box";

interface CameraItem {
  id: string;
  projectId: number;
  equipmentId?: number;
  label: string;
  cameraType: CameraType;
  x: number;
  y: number;
  rotation: number;
  fovAngle: number;
  fovRange: number;
  color: string;
}

interface DvrItem {
  id?: number;
  label: string;
  x: number;
  y: number;
}

type Tool = "select" | "camera" | "dvr" | "pan";

const CAMERA_TYPES: { type: CameraType; label: string; color: string; icon: string }[] = [
  { type: "dome", label: "Dome", color: "#3b82f6", icon: "⬤" },
  { type: "bullet", label: "Bullet", color: "#10b981", icon: "▶" },
  { type: "ptz", label: "PTZ", color: "#f59e0b", icon: "◎" },
  { type: "fisheye", label: "Fisheye", color: "#8b5cf6", icon: "◉" },
  { type: "turret", label: "Turret", color: "#ef4444", icon: "◈" },
  { type: "box", label: "Box", color: "#06b6d4", icon: "▪" },
];

const DEFAULT_FOV: Record<CameraType, { angle: number; range: number }> = {
  dome: { angle: 90, range: 100 },
  bullet: { angle: 70, range: 130 },
  ptz: { angle: 60, range: 160 },
  fisheye: { angle: 180, range: 80 },
  turret: { angle: 90, range: 100 },
  box: { angle: 65, range: 120 },
};

function genId() {
  return `cam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// ─── Canvas Drawing Helpers ───────────────────────────────────────────────────

function drawCamera(
  ctx: CanvasRenderingContext2D,
  cam: CameraItem,
  selected: boolean,
  showFov: boolean,
  scale: number
) {
  const { x, y, rotation, fovAngle, fovRange, color, cameraType } = cam;
  const r = 14;

  ctx.save();
  ctx.translate(x, y);

  // FOV cone
  if (showFov) {
    const halfAngle = (fovAngle / 2) * (Math.PI / 180);
    const rotRad = rotation * (Math.PI / 180);

    ctx.save();
    ctx.rotate(rotRad);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fovRange, -halfAngle, halfAngle);
    ctx.closePath();
    ctx.fillStyle = color + "22";
    ctx.strokeStyle = color + "66";
    ctx.lineWidth = 1 / scale;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Camera body
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = selected ? "#ffffff" : color;
  ctx.fill();
  ctx.strokeStyle = selected ? color : color + "cc";
  ctx.lineWidth = selected ? 2.5 / scale : 1.5 / scale;
  ctx.stroke();

  // Direction indicator
  const rotRad2 = rotation * (Math.PI / 180);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(rotRad2) * r * 0.7, Math.sin(rotRad2) * r * 0.7);
  ctx.strokeStyle = selected ? color : "#ffffff";
  ctx.lineWidth = 2 / scale;
  ctx.stroke();

  // Label
  ctx.fillStyle = "#ffffff";
  ctx.font = `${10 / scale}px Inter, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const typeChar = cameraType === "dome" ? "D" : cameraType === "bullet" ? "B" : cameraType === "ptz" ? "P" : cameraType === "fisheye" ? "F" : cameraType === "turret" ? "T" : "X";
  ctx.fillText(typeChar, 0, 0);

  // Camera name below
  if (cam.label) {
    ctx.fillStyle = "#ffffffcc";
    ctx.font = `${9 / scale}px Inter, sans-serif`;
    ctx.fillText(cam.label, 0, r + 10 / scale);
  }

  ctx.restore();
}

function drawDvr(ctx: CanvasRenderingContext2D, dvr: DvrItem, scale: number) {
  const { x, y } = dvr;
  ctx.save();
  ctx.translate(x, y);

  // Box
  const w = 28, h = 20;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 4 / scale);
  ctx.fillStyle = "#1e293b";
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 1.5 / scale;
  ctx.stroke();

  // Label
  ctx.fillStyle = "#f59e0b";
  ctx.font = `bold ${8 / scale}px Inter, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("DVR", 0, 0);

  // Name
  if (dvr.label && dvr.label !== "DVR/NVR") {
    ctx.fillStyle = "#ffffffaa";
    ctx.font = `${8 / scale}px Inter, sans-serif`;
    ctx.fillText(dvr.label, 0, h / 2 + 8 / scale);
  }

  ctx.restore();
}

function drawCableLine(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  scale: number
) {
  ctx.save();
  ctx.setLineDash([6 / scale, 3 / scale]);
  ctx.strokeStyle = "#f59e0b55";
  ctx.lineWidth = 1 / scale;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProjectEditor() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id || "0");
  const [, navigate] = useLocation();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [dvr, setDvr] = useState<DvrItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [activeCameraType, setActiveCameraType] = useState<CameraType>("dome");
  const [showFov, setShowFov] = useState(true);
  const [showCables, setShowCables] = useState(true);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragCamStart, setDragCamStart] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [panOffsetStart, setPanOffsetStart] = useState({ x: 0, y: 0 });
  const [showQuotationDialog, setShowQuotationDialog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null);

  // tRPC queries
  const { data: project, isLoading: projectLoading } = trpc.projects.get.useQuery({ id: projectId });
  const { data: savedCameras } = trpc.cameras.list.useQuery({ projectId });
  const { data: savedDvr } = trpc.dvr.get.useQuery({ projectId });
  const { data: quotations = [] } = trpc.quotations.list.useQuery({ projectId });

  const utils = trpc.useUtils();
  const bulkSaveCameras = trpc.cameras.bulkSave.useMutation();
  const saveDvr = trpc.dvr.save.useMutation();
  const deleteDvr = trpc.dvr.delete.useMutation();
  const updateProject = trpc.projects.update.useMutation();
  const createQuotation = trpc.quotations.create.useMutation({
    onSuccess: (q) => {
      if (q) navigate(`/quotation/${q.id}`);
    },
  });

  // Load saved data
  useEffect(() => {
    if (savedCameras) {
      setCameras(
        savedCameras.map((c) => ({
          id: `cam_${c.id}`,
          projectId: c.projectId,
          equipmentId: c.equipmentId ?? undefined,
          label: c.label || "",
          cameraType: (c.cameraType as CameraType) || "dome",
          x: c.x,
          y: c.y,
          rotation: c.rotation,
          fovAngle: c.fovAngle,
          fovRange: c.fovRange,
          color: c.color || "#3b82f6",
        }))
      );
    }
  }, [savedCameras]);

  useEffect(() => {
    if (savedDvr && savedDvr.length > 0) {
      const d = savedDvr[0];
      setDvr({ id: d.id, label: d.label || "DVR/NVR", x: d.x, y: d.y });
    }
  }, [savedDvr]);

  useEffect(() => {
    if (project?.floorPlanImageUrl) {
      setBgImageUrl(project.floorPlanImageUrl);
    }
  }, [project]);

  // Load background image
  useEffect(() => {
    if (bgImageUrl) {
      const img = new Image();
      img.onload = () => {
        bgImageRef.current = img;
        redraw();
      };
      img.src = bgImageUrl;
    } else {
      bgImageRef.current = null;
      redraw();
    }
  }, [bgImageUrl]);

  // Canvas size
  const [canvasSize, setCanvasSize] = useState({ w: 1200, h: 800 });
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCanvasSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Redraw canvas
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    // Background
    if (bgImageRef.current) {
      ctx.drawImage(bgImageRef.current, 0, 0, 1200, 800);
    } else {
      // Grid
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, 1200, 800);
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1 / scale;
      for (let x = 0; x <= 1200; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 800); ctx.stroke();
      }
      for (let y = 0; y <= 800; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1200, y); ctx.stroke();
      }
      // Border
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2 / scale;
      ctx.strokeRect(0, 0, 1200, 800);
    }

    // Cable lines
    if (showCables && dvr) {
      cameras.forEach((cam) => {
        drawCableLine(ctx, cam, dvr, scale);
      });
    }

    // DVR
    if (dvr) drawDvr(ctx, dvr, scale);

    // Cameras
    cameras.forEach((cam) => {
      drawCamera(ctx, cam, cam.id === selectedId, showFov, scale);
    });

    ctx.restore();
  }, [cameras, dvr, selectedId, showFov, showCables, scale, offset, bgImageUrl]);

  useEffect(() => {
    redraw();
  }, [redraw, canvasSize]);

  // ─── Canvas coordinate helpers ─────────────────────────────────────────────

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - offset.x) / scale,
      y: (clientY - rect.top - offset.y) / scale,
    };
  };

  const hitTestCamera = (cx: number, cy: number): CameraItem | null => {
    const r = 18;
    for (let i = cameras.length - 1; i >= 0; i--) {
      const cam = cameras[i];
      const dx = cx - cam.x, dy = cy - cam.y;
      if (Math.sqrt(dx * dx + dy * dy) < r) return cam;
    }
    return null;
  };

  const hitTestDvr = (cx: number, cy: number): boolean => {
    if (!dvr) return false;
    return Math.abs(cx - dvr.x) < 20 && Math.abs(cy - dvr.y) < 16;
  };

  // ─── Mouse Events ──────────────────────────────────────────────────────────

  const handleMouseDown = (e: React.MouseEvent) => {
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);

    if (activeTool === "pan" || e.button === 1) {
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
      setPanOffsetStart({ ...offset });
      return;
    }

    if (activeTool === "camera") {
      const typeInfo = CAMERA_TYPES.find((t) => t.type === activeCameraType)!;
      const defaults = DEFAULT_FOV[activeCameraType];
      const newCam: CameraItem = {
        id: genId(),
        projectId,
        label: `CAM-${cameras.length + 1}`,
        cameraType: activeCameraType,
        x, y,
        rotation: 0,
        fovAngle: defaults.angle,
        fovRange: defaults.range,
        color: typeInfo.color,
      };
      setCameras((prev) => [...prev, newCam]);
      setSelectedId(newCam.id);
      return;
    }

    if (activeTool === "dvr") {
      setDvr({ label: "DVR/NVR", x, y });
      return;
    }

    if (activeTool === "select") {
      // Check DVR
      if (hitTestDvr(x, y)) {
        setSelectedId("__dvr__");
        setIsDragging(true);
        setDragStart({ x: e.clientX, y: e.clientY });
        setDragCamStart({ x: dvr!.x, y: dvr!.y });
        return;
      }
      // Check cameras
      const hit = hitTestCamera(x, y);
      if (hit) {
        setSelectedId(hit.id);
        setIsDragging(true);
        setDragStart({ x: e.clientX, y: e.clientY });
        setDragCamStart({ x: hit.x, y: hit.y });
      } else {
        setSelectedId(null);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      setOffset({ x: panOffsetStart.x + dx, y: panOffsetStart.y + dy });
      return;
    }

    if (isDragging && selectedId) {
      const dx = (e.clientX - dragStart.x) / scale;
      const dy = (e.clientY - dragStart.y) / scale;

      if (selectedId === "__dvr__") {
        setDvr((prev) => prev ? { ...prev, x: dragCamStart.x + dx, y: dragCamStart.y + dy } : prev);
      } else {
        setCameras((prev) =>
          prev.map((c) =>
            c.id === selectedId ? { ...c, x: dragCamStart.x + dx, y: dragCamStart.y + dy } : c
          )
        );
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale((s) => Math.min(Math.max(s * delta, 0.2), 4));
  };

  // Touch support
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      lastTouchRef.current = { x: t.clientX, y: t.clientY };
      const synth = { clientX: t.clientX, clientY: t.clientY, button: 0 } as React.MouseEvent;
      handleMouseDown(synth);
    }
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      const synth = { clientX: t.clientX, clientY: t.clientY } as React.MouseEvent;
      handleMouseMove(synth);
    }
  };
  const handleTouchEnd = () => handleMouseUp();

  // ─── Selected camera props ─────────────────────────────────────────────────

  const selectedCamera = cameras.find((c) => c.id === selectedId);

  const updateSelected = (patch: Partial<CameraItem>) => {
    setCameras((prev) => prev.map((c) => (c.id === selectedId ? { ...c, ...patch } : c)));
  };

  const deleteSelected = () => {
    if (!selectedId || selectedId === "__dvr__") return;
    setCameras((prev) => prev.filter((c) => c.id !== selectedId));
    setSelectedId(null);
  };

  // ─── Cable length calculation ──────────────────────────────────────────────

  const PIXELS_PER_METER = 10; // 1 meter = 10 pixels at 1:1 scale
  const cableLengths = dvr
    ? cameras.map((cam) => {
        const dx = cam.x - dvr.x, dy = cam.y - dvr.y;
        const pixels = Math.sqrt(dx * dx + dy * dy);
        return { label: cam.label, meters: (pixels / PIXELS_PER_METER).toFixed(1) };
      })
    : [];
  const totalCableMeters = cableLengths.reduce((sum, c) => sum + parseFloat(c.meters), 0);

  // ─── Save ──────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await bulkSaveCameras.mutateAsync({
        projectId,
        placements: cameras.map((c) => ({
          projectId,
          equipmentId: c.equipmentId,
          label: c.label,
          cameraType: c.cameraType,
          x: c.x,
          y: c.y,
          rotation: c.rotation,
          fovAngle: c.fovAngle,
          fovRange: c.fovRange,
          color: c.color,
        })),
      });
      if (dvr) {
        await saveDvr.mutateAsync({ projectId, label: dvr.label, x: dvr.x, y: dvr.y });
      } else {
        await deleteDvr.mutateAsync({ projectId });
      }
      utils.cameras.list.invalidate({ projectId });
      utils.dvr.get.invalidate({ projectId });
      toast.success("Layout saved");
    } catch {
      toast.error("Failed to save layout");
    } finally {
      setIsSaving(false);
    }
  };

  // ─── Floor plan upload ─────────────────────────────────────────────────────

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const url = ev.target?.result as string;
      setBgImageUrl(url);
      updateProject.mutate({ id: projectId, floorPlanImageUrl: url });
      toast.success("Floor plan uploaded");
    };
    reader.readAsDataURL(file);
  };

  // ─── Quotation creation ────────────────────────────────────────────────────

  const handleCreateQuotation = () => {
    createQuotation.mutate({ projectId });
  };

  if (projectLoading) {
    return (
      <AppLayout title="Loading...">
        <div className="flex items-center justify-center h-full">
          <div className="animate-pulse text-muted-foreground">Loading project...</div>
        </div>
      </AppLayout>
    );
  }

  const selectedTypeInfo = CAMERA_TYPES.find((t) => t.type === activeCameraType);

  return (
    <AppLayout
      title={project?.name || "Project Editor"}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="border-border h-8 gap-1.5 text-xs hidden sm:flex"
            onClick={() => navigate("/dashboard")}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </Button>
          {quotations.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              className="border-border h-8 gap-1.5 text-xs"
              onClick={() => navigate(`/quotation/${quotations[quotations.length - 1].id}`)}
            >
              <FileText className="w-3.5 h-3.5" />
              Quotation
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="border-primary/40 text-primary h-8 gap-1.5 text-xs"
              onClick={handleCreateQuotation}
              disabled={createQuotation.isPending}
            >
              <FileText className="w-3.5 h-3.5" />
              New Quote
            </Button>
          )}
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
      <div className="flex h-full overflow-hidden">
        {/* Left Toolbar */}
        <div className="w-14 md:w-16 flex-shrink-0 bg-card border-r border-border flex flex-col items-center py-3 gap-1.5">
          {/* Tools */}
          {[
            { tool: "select" as Tool, icon: Move, label: "Select" },
            { tool: "pan" as Tool, icon: Maximize2, label: "Pan" },
          ].map(({ tool, icon: Icon, label }) => (
            <button
              key={tool}
              onClick={() => setActiveTool(tool)}
              className={cn(
                "w-9 h-9 rounded-lg flex items-center justify-center transition-all",
                activeTool === tool
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
              title={label}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}

          <div className="w-8 border-t border-border my-1" />

          {/* Camera types */}
          {CAMERA_TYPES.map(({ type, label, color }) => (
            <button
              key={type}
              onClick={() => { setActiveCameraType(type); setActiveTool("camera"); }}
              className={cn(
                "w-9 h-9 rounded-lg flex items-center justify-center transition-all text-xs font-bold",
                activeTool === "camera" && activeCameraType === type
                  ? "ring-2 ring-offset-1 ring-offset-card"
                  : "hover:bg-accent"
              )}
              style={{
                backgroundColor: activeTool === "camera" && activeCameraType === type ? color + "33" : undefined,
                color: color,
              }}
              title={label + " Camera"}
            >
              {type[0].toUpperCase()}
            </button>
          ))}

          <div className="w-8 border-t border-border my-1" />

          {/* DVR */}
          <button
            onClick={() => setActiveTool("dvr")}
            className={cn(
              "w-9 h-9 rounded-lg flex items-center justify-center transition-all",
              activeTool === "dvr"
                ? "bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/50"
                : "text-muted-foreground hover:bg-accent"
            )}
            title="Place DVR/NVR"
          >
            <Server className="w-4 h-4" />
          </button>

          <div className="flex-1" />

          {/* Zoom */}
          <button
            onClick={() => setScale((s) => Math.min(s * 1.2, 4))}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScale((s) => Math.max(s * 0.8, 0.2))}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent"
            title="Reset view"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Canvas Area */}
        <div
          ref={containerRef}
          className="flex-1 overflow-hidden relative bg-[#0a0f1a]"
          style={{ cursor: activeTool === "pan" || isPanning ? "grab" : activeTool === "camera" ? "crosshair" : activeTool === "dvr" ? "crosshair" : "default" }}
        >
          {/* Toolbar overlay */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
            <div className="flex items-center gap-1 bg-card/90 backdrop-blur border border-border rounded-lg px-2 py-1">
              <button
                onClick={() => setShowFov((v) => !v)}
                className={cn("flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors", showFov ? "text-primary" : "text-muted-foreground")}
              >
                <Eye className="w-3 h-3" />
                <span className="hidden sm:inline">FOV</span>
              </button>
              <button
                onClick={() => setShowCables((v) => !v)}
                className={cn("flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors", showCables ? "text-amber-400" : "text-muted-foreground")}
              >
                <Cable className="w-3 h-3" />
                <span className="hidden sm:inline">Cables</span>
              </button>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 bg-card/90 backdrop-blur border border-border rounded-lg px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <Upload className="w-3 h-3" />
              <span className="hidden sm:inline">Floor Plan</span>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
          </div>

          {/* Camera count badge */}
          <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
            <div className="bg-card/90 backdrop-blur border border-border rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs">
              <Camera className="w-3 h-3 text-primary" />
              <span className="text-foreground font-medium">{cameras.length}</span>
              <span className="text-muted-foreground">cameras</span>
              {dvr && (
                <>
                  <span className="text-border">|</span>
                  <Server className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-400 font-medium">DVR</span>
                </>
              )}
            </div>
          </div>

          {/* Hint */}
          {cameras.length === 0 && !dvr && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Camera className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground/50 text-sm">
                  Select a camera type from the toolbar and click to place
                </p>
              </div>
            </div>
          )}

          <canvas
            ref={canvasRef}
            width={canvasSize.w}
            height={canvasSize.h}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="block"
          />
        </div>

        {/* Right Panel */}
        <div className="w-64 flex-shrink-0 bg-card border-l border-border flex flex-col overflow-hidden hidden lg:flex">
          <Tabs defaultValue="properties" className="flex flex-col h-full">
            <TabsList className="w-full rounded-none border-b border-border bg-transparent h-10 px-2 gap-1">
              <TabsTrigger value="properties" className="flex-1 text-xs h-7">Properties</TabsTrigger>
              <TabsTrigger value="cables" className="flex-1 text-xs h-7">Cables</TabsTrigger>
            </TabsList>

            <TabsContent value="properties" className="flex-1 overflow-auto p-3 space-y-4 mt-0">
              {selectedCamera ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Camera Properties</span>
                    <button
                      onClick={deleteSelected}
                      className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Label</Label>
                      <Input
                        value={selectedCamera.label}
                        onChange={(e) => updateSelected({ label: e.target.value })}
                        className="h-8 text-xs bg-muted/50 border-border"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Type</Label>
                      <Select
                        value={selectedCamera.cameraType}
                        onValueChange={(v) => {
                          const defaults = DEFAULT_FOV[v as CameraType];
                          const typeInfo = CAMERA_TYPES.find((t) => t.type === v)!;
                          updateSelected({ cameraType: v as CameraType, fovAngle: defaults.angle, fovRange: defaults.range, color: typeInfo.color });
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs bg-muted/50 border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border">
                          {CAMERA_TYPES.map((t) => (
                            <SelectItem key={t.type} value={t.type} className="text-xs">
                              {t.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Rotation</Label>
                        <span className="text-xs text-primary">{selectedCamera.rotation}°</span>
                      </div>
                      <Slider
                        min={0} max={360} step={5}
                        value={[selectedCamera.rotation]}
                        onValueChange={([v]) => updateSelected({ rotation: v })}
                        className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">FOV Angle</Label>
                        <span className="text-xs text-primary">{selectedCamera.fovAngle}°</span>
                      </div>
                      <Slider
                        min={20} max={360} step={5}
                        value={[selectedCamera.fovAngle]}
                        onValueChange={([v]) => updateSelected({ fovAngle: v })}
                        className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">Range (px)</Label>
                        <span className="text-xs text-primary">{selectedCamera.fovRange}</span>
                      </div>
                      <Slider
                        min={30} max={300} step={5}
                        value={[selectedCamera.fovRange]}
                        onValueChange={([v]) => updateSelected({ fovRange: v })}
                        className="[&_[role=slider]]:bg-primary [&_[role=slider]]:border-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Color</Label>
                      <div className="flex gap-1.5 flex-wrap">
                        {CAMERA_TYPES.map((t) => (
                          <button
                            key={t.color}
                            onClick={() => updateSelected({ color: t.color })}
                            className={cn(
                              "w-6 h-6 rounded-full border-2 transition-all",
                              selectedCamera.color === t.color ? "border-white scale-110" : "border-transparent"
                            )}
                            style={{ backgroundColor: t.color }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border">
                      <div>X: <span className="text-foreground">{Math.round(selectedCamera.x)}</span></div>
                      <div>Y: <span className="text-foreground">{Math.round(selectedCamera.y)}</span></div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-2">Active Tool</p>
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 border border-border">
                      {activeTool === "camera" && selectedTypeInfo ? (
                        <>
                          <div className="w-5 h-5 rounded-full" style={{ backgroundColor: selectedTypeInfo.color }} />
                          <span className="text-xs text-foreground">{selectedTypeInfo.label} Camera</span>
                        </>
                      ) : activeTool === "dvr" ? (
                        <>
                          <Server className="w-4 h-4 text-amber-400" />
                          <span className="text-xs text-foreground">Place DVR/NVR</span>
                        </>
                      ) : (
                        <>
                          <Move className="w-4 h-4 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Select / Move</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-foreground mb-2">Summary</p>
                    <div className="space-y-1.5">
                      {CAMERA_TYPES.map((t) => {
                        const count = cameras.filter((c) => c.cameraType === t.type).length;
                        if (count === 0) return null;
                        return (
                          <div key={t.type} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5">
                              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                              <span className="text-muted-foreground">{t.label}</span>
                            </div>
                            <span className="text-foreground font-medium">{count}</span>
                          </div>
                        );
                      })}
                      {cameras.length === 0 && (
                        <p className="text-xs text-muted-foreground/60">No cameras placed yet</p>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground/60 space-y-1 pt-2 border-t border-border">
                    <p>• Click canvas to place camera</p>
                    <p>• Drag to move items</p>
                    <p>• Scroll to zoom</p>
                    <p>• Click item to select</p>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="cables" className="flex-1 overflow-auto p-3 mt-0">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Cable className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold text-foreground">Cable Calculator</span>
                </div>

                {!dvr ? (
                  <div className="p-3 rounded-lg bg-muted/30 border border-border text-center">
                    <Server className="w-6 h-6 text-muted-foreground/40 mx-auto mb-1.5" />
                    <p className="text-xs text-muted-foreground">Place a DVR/NVR on the canvas to calculate cable lengths</p>
                  </div>
                ) : cameras.length === 0 ? (
                  <div className="p-3 rounded-lg bg-muted/30 border border-border text-center">
                    <Camera className="w-6 h-6 text-muted-foreground/40 mx-auto mb-1.5" />
                    <p className="text-xs text-muted-foreground">Place cameras to calculate cable runs</p>
                  </div>
                ) : (
                  <>
                    <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-2 border border-border">
                      <Info className="w-3 h-3 inline mr-1" />
                      Scale: 10px = 1 meter
                    </div>

                    <div className="space-y-1.5">
                      {cableLengths.map((c, i) => (
                        <div key={i} className="flex items-center justify-between text-xs py-1.5 px-2 rounded bg-muted/30 border border-border/50">
                          <span className="text-muted-foreground truncate mr-2">{c.label || `CAM-${i + 1}`}</span>
                          <span className="text-amber-400 font-medium flex-shrink-0">{c.meters}m</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-border">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-foreground">Total Cable</span>
                        <span className="text-primary">{totalCableMeters.toFixed(1)}m</span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>+ 20% slack</span>
                        <span>{(totalCableMeters * 1.2).toFixed(1)}m</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}
