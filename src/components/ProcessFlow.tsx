"use client";

import React, { useState } from "react";
import { ArrowRight, Clock, AlertTriangle, RefreshCw } from "lucide-react";

interface Node {
  id: string;
  label: string;
  count: number;
}

interface Edge {
  id: string;
  source: string;
  target: string;
  count: number;
  avgDurationHrs: number;
  isBottleneck: boolean;
}

interface ProcessFlowProps {
  nodes: Node[];
  edges: Edge[];
}

// Deterministic coordinates for supply chain activities to draw a beautiful process map
const NODE_COORDINATES: Record<string, { x: number; y: number }> = {
  "Order Placed": { x: 80, y: 200 },
  "Payment Processed": { x: 240, y: 200 },
  "Inventory Allocated": { x: 400, y: 200 },
  "Quality Inspection": { x: 580, y: 110 },
  "Re-Verification Required": { x: 580, y: 290 },
  "Packaging Completed": { x: 760, y: 200 },
  "Shipped": { x: 920, y: 200 },
  "Delivered": { x: 1080, y: 200 },
};

export default function ProcessFlow({ nodes, edges }: ProcessFlowProps) {
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  // Position nodes that might not have predefined coordinates (fallback)
  const getNodeCoords = (id: string, index: number) => {
    if (NODE_COORDINATES[id]) return NODE_COORDINATES[id];
    // Radial fallback layout
    const angle = (index / Math.max(1, nodes.length)) * 2 * Math.PI;
    return {
      x: 600 + Math.cos(angle) * 300,
      y: 200 + Math.sin(angle) * 150,
    };
  };

  return (
    <div className="w-full glass-panel rounded-2xl p-6 relative overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-primary" /> Process Flow Visualizer
          </h3>
          <p className="text-xs text-zinc-400">
            Interactive map of workflow sequence. Red transitions indicate bottlenecks (&gt; 24 hours).
          </p>
        </div>
        <div className="flex gap-4 mt-2 md:mt-0 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-primary rounded-full"></span>
            <span className="text-zinc-300">Activity Step</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-0.5 bg-zinc-500 block"></span>
            <span className="text-zinc-300">Normal Transition</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-0.5 bg-rose-500 block shadow-[0_0_8px_#f43f5e]"></span>
            <span className="text-rose-400 font-medium">Bottleneck (&gt;24h)</span>
          </div>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <div className="min-w-[1200px] h-[400px] relative bg-zinc-950/40 rounded-xl border border-zinc-800/50">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              {/* Arrow markers */}
              <marker
                id="arrow-normal"
                viewBox="0 0 10 10"
                refX="22"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#52525b" />
              </marker>
              <marker
                id="arrow-bottleneck"
                viewBox="0 0 10 10"
                refX="22"
                refY="5"
                markerWidth="8"
                markerHeight="8"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#f43f5e" />
              </marker>
            </defs>

            {/* Draw Edges / Connections */}
            {edges.map((edge) => {
              const srcIdx = nodes.findIndex((n) => n.id === edge.source);
              const tgtIdx = nodes.findIndex((n) => n.id === edge.target);
              
              const srcCoords = getNodeCoords(edge.source, srcIdx);
              const tgtCoords = getNodeCoords(edge.target, tgtIdx);

              // Calculate control points for smooth quadratic curves
              const dx = tgtCoords.x - srcCoords.x;
              const dy = tgtCoords.y - srcCoords.y;
              
              // Curve slightly so paths are visible if overlapping
              const midX = (srcCoords.x + tgtCoords.x) / 2;
              const midY = (srcCoords.y + tgtCoords.y) / 2 - (dy === 0 ? 25 : 0);

              const pathData = `M ${srcCoords.x} ${srcCoords.y} Q ${midX} ${midY} ${tgtCoords.x} ${tgtCoords.y}`;

              return (
                <g key={edge.id} className="cursor-pointer group">
                  <path
                    d={pathData}
                    fill="none"
                    stroke={edge.isBottleneck ? "#f43f5e" : "#3f3f46"}
                    strokeWidth={edge.isBottleneck ? "3" : "1.5"}
                    markerEnd={`url(#${edge.isBottleneck ? "arrow-bottleneck" : "arrow-normal"})`}
                    className={`transition-all duration-200 group-hover:stroke-cyan-400 ${
                      edge.isBottleneck ? "animate-[bottleneckPulse_2s_infinite]" : ""
                    }`}
                    onClick={() => {
                      setSelectedEdge(edge);
                      setSelectedNode(null);
                    }}
                  />
                  {/* Transition metadata label */}
                  <g
                    transform={`translate(${midX}, ${midY})`}
                    onClick={() => {
                      setSelectedEdge(edge);
                      setSelectedNode(null);
                    }}
                  >
                    <rect
                      x="-35"
                      y="-12"
                      width="70"
                      height="20"
                      rx="4"
                      fill="#09090b"
                      stroke={edge.isBottleneck ? "#f43f5e" : "#27272a"}
                      strokeWidth="1"
                      className="transition-all duration-200 group-hover:stroke-cyan-400"
                    />
                    <text
                      fill={edge.isBottleneck ? "#f43f5e" : "#a1a1aa"}
                      fontSize="9"
                      fontWeight="bold"
                      textAnchor="middle"
                      y="1"
                    >
                      {edge.avgDurationHrs >= 24
                        ? `${(edge.avgDurationHrs / 24).toFixed(1)}d`
                        : `${edge.avgDurationHrs.toFixed(0)}h`}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Draw Nodes / Activities */}
            {nodes.map((node, index) => {
              const coords = getNodeCoords(node.id, index);
              const isSelected = selectedNode?.id === node.id;

              return (
                <g
                  key={node.id}
                  transform={`translate(${coords.x}, ${coords.y})`}
                  className="cursor-pointer group"
                  onClick={() => {
                    setSelectedNode(node);
                    setSelectedEdge(null);
                  }}
                >
                  <circle
                    r="18"
                    fill="#18181b"
                    stroke={isSelected ? "#8b5cf6" : "#27272a"}
                    strokeWidth={isSelected ? "3" : "2"}
                    className="transition-all duration-200 group-hover:stroke-primary group-hover:r-20 shadow-lg"
                  />
                  <circle
                    r="8"
                    fill={isSelected ? "#8b5cf6" : "#71717a"}
                    className="transition-all duration-200 group-hover:fill-primary"
                  />
                  {/* Node Label Card */}
                  <g transform="translate(0, 32)">
                    <rect
                      x="-70"
                      y="-10"
                      width="140"
                      height="22"
                      rx="6"
                      fill="#18181b"
                      stroke={isSelected ? "#8b5cf6" : "#27272a"}
                      strokeWidth="1"
                    />
                    <text
                      fill="#ffffff"
                      fontSize="10"
                      fontWeight="bold"
                      textAnchor="middle"
                      y="4"
                    >
                      {node.label}
                    </text>
                  </g>
                  {/* Node frequency count badge */}
                  <g transform="translate(15, -15)">
                    <circle r="9" fill="#8b5cf6" />
                    <text
                      fill="#ffffff"
                      fontSize="8"
                      fontWeight="bold"
                      textAnchor="middle"
                      y="3"
                    >
                      {node.count}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Details sidebar popup overlay */}
      {(selectedEdge || selectedNode) && (
        <div className="absolute top-4 right-4 bg-zinc-900 border border-zinc-800 rounded-xl p-4 w-72 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-200 z-10">
          <div className="flex justify-between items-start mb-2">
            <h4 className="text-sm font-semibold text-white">
              {selectedNode ? "Activity Metrics" : "Transition Metrics"}
            </h4>
            <button
              onClick={() => {
                setSelectedEdge(null);
                setSelectedNode(null);
              }}
              className="text-zinc-500 hover:text-zinc-300 text-xs"
            >
              Close
            </button>
          </div>

          {selectedNode && (
            <div>
              <div className="text-xs text-zinc-400 mb-1">Step Name:</div>
              <div className="text-sm font-bold text-white mb-3">{selectedNode.label}</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-zinc-950 p-2 rounded">
                  <div className="text-zinc-500">Occurrences</div>
                  <div className="text-sm font-bold text-primary mt-0.5">{selectedNode.count}</div>
                </div>
                <div className="bg-zinc-950 p-2 rounded">
                  <div className="text-zinc-500">Process Share</div>
                  <div className="text-sm font-bold text-cyan-400 mt-0.5">
                    {((selectedNode.count / Math.max(1, nodes[0]?.count || 1)) * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedEdge && (
            <div>
              <div className="flex items-center gap-1 text-xs text-zinc-400 mb-1">
                <span>{selectedEdge.source}</span>
                <ArrowRight className="w-3 h-3 text-zinc-500" />
                <span>{selectedEdge.target}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-white mb-3">
                {selectedEdge.isBottleneck && <AlertTriangle className="w-4 h-4 text-rose-500" />}
                <span>
                  Avg Duration:{" "}
                  {selectedEdge.avgDurationHrs >= 24
                    ? `${(selectedEdge.avgDurationHrs / 24).toFixed(1)} days`
                    : `${selectedEdge.avgDurationHrs.toFixed(1)} hrs`}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-zinc-950 p-2 rounded">
                  <div className="text-zinc-500">Total Transitions</div>
                  <div className="text-sm font-bold text-primary mt-0.5">{selectedEdge.count}</div>
                </div>
                <div className="bg-zinc-950 p-2 rounded">
                  <div className="text-zinc-500">Transition Gap</div>
                  <div className="text-sm font-bold text-cyan-400 mt-0.5 flex items-center gap-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{selectedEdge.avgDurationHrs.toFixed(0)}h</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
