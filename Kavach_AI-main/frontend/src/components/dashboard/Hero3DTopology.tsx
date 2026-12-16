import React, { useEffect, useRef, useState } from "react";
import { Rotate3d, Shield } from "lucide-react";

interface OrbitAgentNode {
  id: string;
  label: string;
  role: string;
  color: string;
  pos: [number, number, number];
}

const AGENT_NODES: OrbitAgentNode[] = [
  {
    id: "A01",
    label: "Psychology",
    role: "Detects fear, urgency, greed & false authority",
    color: "#635BFF",
    pos: [1.0, 0.45, 0.35],
  },
  {
    id: "A02",
    label: "Scam Intel",
    role: "TF-IDF template match & 4-stage kill chain",
    color: "#0EA5E9",
    pos: [-0.95, 0.55, 0.3],
  },
  {
    id: "A03",
    label: "Verification",
    role: "Offline URL, domain, phone & email inspection",
    color: "#2563EB",
    pos: [0.2, 0.95, -0.55],
  },
  {
    id: "A04",
    label: "Threat Risk",
    role: "Evidence-weighted 4-tier risk classification",
    color: "#D97706",
    pos: [0.85, -0.65, -0.45],
  },
  {
    id: "A05",
    label: "Cognitive",
    role: "Case-grounded awareness quiz & training",
    color: "#059669",
    pos: [-0.85, -0.55, -0.4],
  },
  {
    id: "A06",
    label: "Response",
    role: "Containment checklist & reporting playbook",
    color: "#E11D48",
    pos: [0.0, -0.85, 0.72],
  },
];

// Octahedral/icosahedral shield wireframe vertices around center
const CORE_VERTICES: Array<[number, number, number]> = [
  [0, 0.46, 0],
  [0.42, 0, 0],
  [0, 0, 0.42],
  [-0.42, 0, 0],
  [0, 0, -0.42],
  [0, -0.46, 0],
];

const CORE_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [5, 1],
  [5, 2],
  [5, 3],
  [5, 4],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 1],
];

function rotatePoint(
  [x, y, z]: [number, number, number],
  rx: number,
  ry: number
): [number, number, number] {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return [x1, y2, z2];
}

interface ProjectedHit {
  node: OrbitAgentNode;
  sx: number;
  sy: number;
  r: number;
  z: number;
}

export function Hero3DTopology() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitsRef = useRef<ProjectedHit[]>([]);
  const rotRef = useRef({ rx: 0.28, ry: 0.4, vx: 0, vy: 0.005 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<OrbitAgentNode>(AGENT_NODES[0]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let tick = 0;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(240, Math.round(rect.height));

      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      if (!dragRef.current.active) {
        rotRef.current.ry += 0.0045 + rotRef.current.vy * 0.4;
        rotRef.current.rx += rotRef.current.vx * 0.4;
        rotRef.current.vx *= 0.92;
        rotRef.current.vy *= 0.92;
      }

      const { rx, ry } = rotRef.current;
      const cx = w / 2;
      const cy = h / 2 - 6;
      const radius = Math.min(w, h) * 0.31;
      const fov = 3.2;

      const project = ([x, y, z]: [number, number, number]) => {
        const scale = fov / (fov - z * 0.65);
        return {
          sx: cx + x * radius * scale,
          sy: cy + y * radius * scale,
          scale,
          z,
        };
      };

      // Subtle 3D equatorial orbit ring
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const rp = rotatePoint([Math.cos(a) * 1.12, 0, Math.sin(a) * 1.12], rx, ry);
        const p = project(rp);
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = "rgba(99, 91, 255, 0.16)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Secondary tilted orbit ring
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const rp = rotatePoint(
          [Math.cos(a) * 1.05, Math.sin(a) * 0.55, Math.sin(a) * 0.85],
          rx,
          ry
        );
        const p = project(rp);
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = "rgba(14, 165, 233, 0.14)";
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Core 3D wireframe octahedron
      const coreProjected = CORE_VERTICES.map((v) =>
        project(rotatePoint(v, rx + tick * 0.004, ry + tick * 0.008))
      );
      ctx.lineWidth = 1.2;
      for (const [a, b] of CORE_EDGES) {
        const pa = coreProjected[a];
        const pb = coreProjected[b];
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        ctx.strokeStyle = "rgba(99, 91, 255, 0.34)";
        ctx.stroke();
      }

      // Compute 3D projected agent nodes and depth-sort back-to-front
      const projectedNodes = AGENT_NODES.map((node, idx) => {
        const rotated = rotatePoint(node.pos, rx, ry);
        const p = project(rotated);
        return { node, idx, ...p };
      }).sort((a, b) => a.z - b.z);

      const newHits: ProjectedHit[] = [];

      // Draw spokes, animated data packets, and nodes in Z order
      for (const item of projectedNodes) {
        const isActive = item.node.id === hoveredId || item.node.id === selectedNode.id;
        const alpha = Math.max(0.35, Math.min(1, (item.z + 1.4) / 2.2));

        // 3D spoke to hub
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(item.sx, item.sy);
        ctx.strokeStyle = isActive
          ? item.node.color
          : `rgba(148, 163, 184, ${0.22 + alpha * 0.25})`;
        ctx.lineWidth = isActive ? 1.8 : 1.1;
        ctx.stroke();

        // Animated telemetry pulse packet along spoke
        const t = ((tick * 0.015 + item.idx * 0.17) % 1 + 1) % 1;
        const px = item.sx + (cx - item.sx) * t;
        const py = item.sy + (cy - item.sy) * t;
        ctx.beginPath();
        ctx.arc(px, py, 2.6 * item.scale, 0, Math.PI * 2);
        ctx.fillStyle = item.node.color;
        ctx.fill();

        // Agent node sphere
        const nodeR = (isActive ? 21 : 17.5) * item.scale;
        newHits.push({
          node: item.node,
          sx: item.sx,
          sy: item.sy,
          r: nodeR + 6,
          z: item.z,
        });

        // Soft outer halo
        if (isActive) {
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, nodeR + 6, 0, Math.PI * 2);
          ctx.fillStyle = `${item.node.color}22`;
          ctx.fill();
        }

        // White 3D badge disc with subtle drop shadow
        ctx.save();
        ctx.shadowColor = isActive ? `${item.node.color}40` : "rgba(15, 23, 42, 0.10)";
        ctx.shadowBlur = isActive ? 14 : 8;
        ctx.shadowOffsetY = 3;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, nodeR, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? item.node.color : "#FFFFFF";
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(item.sx, item.sy, nodeR, 0, Math.PI * 2);
        ctx.strokeStyle = isActive ? item.node.color : `${item.node.color}66`;
        ctx.lineWidth = isActive ? 2 : 1.3;
        ctx.stroke();

        // Agent code text
        ctx.fillStyle = isActive ? "#FFFFFF" : item.node.color;
        ctx.font = `700 ${Math.round(10 * item.scale)}px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.node.id, item.sx, item.sy);

        // Node label below disc
        ctx.fillStyle = isActive ? "#111827" : `rgba(71, 85, 105, ${alpha})`;
        ctx.font = `600 ${Math.round(10 * item.scale)}px "Inter", sans-serif`;
        ctx.fillText(item.node.label, item.sx, item.sy + nodeR + 11);
      }

      hitsRef.current = newHits;

      // Center Supervisor Hub disc
      ctx.save();
      ctx.shadowColor = "rgba(99, 91, 255, 0.25)";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.strokeStyle = "#635BFF";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.restore();
      tick += 1;
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [hoveredId, selectedNode.id]);

  const findHitAt = (clientX: number, clientY: number): OrbitAgentNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    // Check front-most first
    const hits = [...hitsRef.current].sort((a, b) => b.z - a.z);
    for (const h of hits) {
      const dx = x - h.sx;
      const dy = y - h.sy;
      if (dx * dx + dy * dy <= h.r * h.r) {
        return h.node;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    const hit = findHitAt(e.clientX, e.clientY);
    if (hit) setSelectedNode(hit);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      rotRef.current.ry += dx * 0.01;
      rotRef.current.rx = Math.max(-1.1, Math.min(1.1, rotRef.current.rx + dy * 0.01));
      rotRef.current.vy = dx * 0.006;
      rotRef.current.vx = dy * 0.006;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    } else {
      const hit = findHitAt(e.clientX, e.clientY);
      setHoveredId(hit ? hit.id : null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture wasn't active
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E6E9F2] bg-gradient-to-br from-[#FAFBFD] via-white to-[#F3F4FF] p-3 shadow-inner">
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD8FF] bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#635BFF] shadow-sm">
          <Rotate3d className="h-3 w-3" />
          Interactive 3D Topology &bull; Drag to Orbit
        </span>
        <span className="font-mono text-[10px] font-semibold text-[#64748B]">6 Active Nodes</span>
      </div>

      <div className="relative h-[245px] w-full">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            dragRef.current.active = false;
            setHoveredId(null);
          }}
          aria-label="Interactive 3D six-agent coordinated defense sphere"
          className={`h-full w-full touch-none ${hoveredId ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}`}
        />
        <div className="pointer-events-none absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2">
          <Shield className="h-5 w-5 text-[#635BFF]" />
        </div>
      </div>

      {/* Interactive Selected Node Telemetry Pill */}
      <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-[#E6E9F2] bg-white/95 px-3 py-2 text-xs shadow-sm backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
            style={{ backgroundColor: selectedNode.color }}
          >
            {selectedNode.id}
          </span>
          <span className="truncate font-semibold text-[#111827]">{selectedNode.label}</span>
        </div>
        <span className="truncate text-[11px] text-[#64748B]">{selectedNode.role}</span>
      </div>
    </div>
  );
}
