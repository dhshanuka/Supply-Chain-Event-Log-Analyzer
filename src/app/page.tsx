"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Upload,
  Database,
  Calendar,
  DollarSign,
  Clock,
  Layers,
  Activity,
  Filter,
  User,
  MapPin,
  Trash2,
  Download,
  AlertCircle,
  ChevronRight,
  Search,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import ProcessFlow from "@/components/ProcessFlow";
import { generateMockEvents, convertToCSV } from "@/lib/mockGenerator";

const COLORS = ["#8b5cf6", "#06b6d4", "#ec4899", "#f59e0b", "#10b981"];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"overview" | "flow" | "bottlenecks" | "cases" | "upload">("overview");
  const [logs, setLogs] = useState<any[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<string>("");
  const [analytics, setAnalytics] = useState<any>(null);
  const [filterOptions, setFilterOptions] = useState<any>({
    resources: [],
    activities: [],
    categories: [],
    priorities: [],
  });
  
  // Advanced Filter state
  const [selectedResource, setSelectedResource] = useState<string>("all");
  const [selectedActivity, setSelectedActivity] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedPriority, setSelectedPriority] = useState<string>("all");
  const [minCost, setMinCost] = useState<string>("");
  const [maxCost, setMaxCost] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(true);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Upload fields
  const [uploadName, setUploadName] = useState<string>("");
  const [uploadContent, setUploadContent] = useState<string>("");
  const [uploadFormat, setUploadFormat] = useState<"csv" | "json">("csv");

  useEffect(() => {
    fetchLogs();
  }, []);

  useEffect(() => {
    if (selectedLogId) {
      fetchAnalytics(selectedLogId);
    } else {
      setAnalytics(null);
      setLoading(false);
    }
  }, [
    selectedLogId, 
    selectedResource, 
    selectedActivity, 
    selectedCategory, 
    selectedPriority,
    minCost,
    maxCost
  ]);

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/logs");
      const data = await res.json();
      if (data.success) {
        setLogs(data.logs);
        if (data.logs.length > 0 && !selectedLogId) {
          setSelectedLogId(data.logs[0].id);
        }
      }
    } catch (err) {
      console.error("Error fetching logs:", err);
    }
  };

  const fetchAnalytics = async (logId: string) => {
    setLoading(true);
    try {
      let query = `/api/analytics/${logId}?resource=${selectedResource}&activity=${selectedActivity}&category=${selectedCategory}&priority=${selectedPriority}`;
      if (minCost) query += `&minCost=${minCost}`;
      if (maxCost) query += `&maxCost=${maxCost}`;

      const res = await fetch(query);
      const data = await res.json();
      if (data.success) {
        setAnalytics(data.analytics);
        setFilterOptions(data.filterOptions);
      }
    } catch (err) {
      console.error("Error fetching analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        await fetchLogs();
        setSelectedLogId(data.logId);
      }
    } catch (err) {
      console.error("Error seeding DB:", err);
    } finally {
      setSeeding(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!confirm("Are you sure you want to delete this event log and all its parsed events?")) return;
    try {
      const res = await fetch(`/api/logs/${logId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        const remaining = logs.filter((l) => l.id !== logId);
        setLogs(remaining);
        if (selectedLogId === logId) {
          setSelectedLogId(remaining.length > 0 ? remaining[0].id : "");
        }
      }
    } catch (err) {
      console.error("Error deleting log:", err);
    }
  };

  const handleDemoDownload = () => {
    const mockEvents = generateMockEvents(50);
    const csvContent = convertToCSV(mockEvents);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "sample_supply_chain_events.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadName || !uploadContent) {
      alert("Please provide both log name and content.");
      return;
    }
    setUploading(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: uploadName,
          format: uploadFormat,
          content: uploadContent,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(`Successfully imported log with ${data.eventsCount} events!`);
        setUploadName("");
        setUploadContent("");
        await fetchLogs();
        setSelectedLogId(data.logId);
        setActiveTab("overview");
      } else {
        alert(`Upload failed: ${data.error}`);
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("An error occurred during log ingestion.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadName(file.name.replace(/\.[^/.]+$/, "")); // Strip extension
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setUploadContent(text);
      if (file.name.endsWith(".json")) {
        setUploadFormat("json");
      } else {
        setUploadFormat("csv");
      }
    };
    reader.readAsText(file);
  };

  const clearFilters = () => {
    setSelectedResource("all");
    setSelectedActivity("all");
    setSelectedCategory("all");
    setSelectedPriority("all");
    setMinCost("");
    setMaxCost("");
  };

  // Filter case list based on search bar
  const filteredCases = analytics?.caseList?.filter((c: any) => 
    c.caseId.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.path.some((step: string) => step.toLowerCase().includes(searchQuery.toLowerCase()))
  ) || [];

  return (
    <div className="flex-1 flex flex-col bg-dark-bg min-h-screen">
      {/* Upper premium navigation banner */}
      <header className="w-full glass-panel sticky top-0 z-20 px-6 py-4 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-[0_0_12px_rgba(139,92,246,0.4)]">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-wide">AETHER</h1>
            <p className="text-[10px] text-cyan-400 font-semibold uppercase tracking-wider">Supply Chain Event Log Analyzer</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {logs.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400 font-medium">Active Log:</span>
              <select
                value={selectedLogId}
                onChange={(e) => setSelectedLogId(e.target.value)}
                className="bg-zinc-900 border border-zinc-800 text-sm text-white rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {logs.map((log) => (
                  <option key={log.id} value={log.id}>
                    {log.name} ({log._count?.events || 0} events)
                  </option>
                ))}
              </select>
              <button
                onClick={() => handleDeleteLog(selectedLogId)}
                className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                title="Delete active event log"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            onClick={handleDemoDownload}
            className="flex items-center gap-2 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-3.5 py-1.5 rounded-lg border border-zinc-700/50 transition-all"
          >
            <Download className="w-3.5 h-3.5" /> Sample CSV
          </button>
        </div>
      </header>

      {/* Main split viewport layout */}
      {logs.length === 0 ? (
        // Premium onboarding screen if database is empty
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-xl text-center glass-panel rounded-3xl p-10 border border-white/10 shadow-2xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/20 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-secondary/20 rounded-full blur-3xl"></div>

            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center mx-auto mb-6 shadow-xl">
              <Activity className="w-8 h-8 text-white animate-pulse" />
            </div>

            <h2 className="text-2xl font-bold text-white mb-2">No Event Logs Loaded</h2>
            <p className="text-sm text-zinc-400 mb-8 max-w-md mx-auto">
              Supply Chain event log analyzing requires process streams. Load our built-in high-quality demo data containing 150 simulated warehouse and transport cycles, or upload a custom CSV/JSON stream.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={handleSeed}
                disabled={seeding}
                className="flex items-center justify-center gap-2 font-semibold text-white bg-gradient-to-r from-primary to-primary-hover px-6 py-3 rounded-xl shadow-lg transition-all hover:scale-[1.02] disabled:opacity-50"
              >
                <Database className="w-5 h-5" /> 
                {seeding ? "Populating Database..." : "Load Demo Logs"}
              </button>
              <button
                onClick={() => setActiveTab("upload")}
                className="flex items-center justify-center gap-2 font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-6 py-3 rounded-xl border border-zinc-700/50 transition-all hover:scale-[1.02]"
              >
                <Upload className="w-5 h-5" /> Upload File
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col md:flex-row">
          {/* Filtering Sidebar */}
          <aside className="w-full md:w-80 glass-panel border-r border-white/5 p-6 space-y-6 shrink-0">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Dashboard Filters</h3>
              </div>
              <button
                onClick={clearFilters}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 font-semibold"
              >
                CLEAR ALL
              </button>
            </div>

            {/* Filters selectors */}
            <div className="space-y-4 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1.5 font-medium">Activity Filter</label>
                <select
                  value={selectedActivity}
                  onChange={(e) => setSelectedActivity(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-primary"
                >
                  <option value="all">All Activities ({filterOptions.activities?.length || 0})</option>
                  {filterOptions.activities?.map((act: string) => (
                    <option key={act} value={act}>{act}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1.5 font-medium">Resource Filter</label>
                <select
                  value={selectedResource}
                  onChange={(e) => setSelectedResource(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-primary"
                >
                  <option value="all">All Resources ({filterOptions.resources?.length || 0})</option>
                  {filterOptions.resources?.map((res: string) => (
                    <option key={res} value={res}>{res}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1.5 font-medium">Product Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-primary"
                >
                  <option value="all">All Categories ({filterOptions.categories?.length || 0})</option>
                  {filterOptions.categories?.map((cat: string) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1.5 font-medium">Process Priority</label>
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-primary"
                >
                  <option value="all">All Priorities</option>
                  {filterOptions.priorities?.map((pri: string) => (
                    <option key={pri} value={pri}>{pri}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1.5 font-medium">Event Cost Range ($)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minCost}
                    onChange={(e) => setMinCost(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-primary placeholder-zinc-600"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxCost}
                    onChange={(e) => setMaxCost(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-primary placeholder-zinc-600"
                  />
                </div>
              </div>
            </div>

            {/* Quick overview of currently filtered records */}
            {analytics && (
              <div className="bg-zinc-950/60 rounded-xl border border-zinc-800 p-4 space-y-2 text-xs">
                <div className="text-zinc-500 font-semibold uppercase tracking-wider text-[10px]">Filter Match</div>
                <div className="flex justify-between text-zinc-300">
                  <span>Cases:</span>
                  <span className="font-bold text-white">{analytics.summary.totalCases}</span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Events:</span>
                  <span className="font-bold text-white">{analytics.summary.totalEvents}</span>
                </div>
              </div>
            )}
          </aside>

          {/* Central Workspace */}
          <main className="flex-1 flex flex-col p-6 overflow-hidden">
            {/* View Tabs Selector */}
            <div className="flex border-b border-zinc-800 gap-4 mb-6">
              {[
                { id: "overview", label: "Executive Dashboard", icon: TrendingUp },
                { id: "flow", label: "Workflow Process Flow", icon: Activity },
                { id: "bottlenecks", label: "Bottleneck Explorer", icon: Clock },
                { id: "cases", label: "Process Instance Inspector", icon: Search },
                { id: "upload", label: "Log Ingestion / Upload", icon: Upload },
              ].map((tab) => {
                const Icon = tab.icon;
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 border-b-2 px-1 py-3 text-xs font-semibold transition-all ${
                      isSelected
                        ? "border-primary text-primary"
                        : "border-transparent text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {tab.label}
                  </button>
                );
              })}
            </div>

            {loading ? (
              // Loader
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center space-y-4">
                  <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <div className="text-zinc-400 text-xs font-semibold tracking-wide">Crunching Supply Chain Performance...</div>
                </div>
              </div>
            ) : !analytics ? (
              <div className="flex-1 flex items-center justify-center text-zinc-400">
                Failed to compute analytics. Seed some data.
              </div>
            ) : (
              // Active Tab Render
              <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                
                {/* 1. OVERVIEW DASHBOARD */}
                {activeTab === "overview" && (
                  <div className="space-y-6">
                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                      {[
                        { label: "Total Cases Analyzed", val: analytics.summary.totalCases, icon: Layers, color: "text-primary" },
                        { label: "Total Events Streamed", val: analytics.summary.totalEvents, icon: Activity, color: "text-secondary" },
                        { label: "Avg Cycle Lead Time", val: `${analytics.summary.avgCycleTimeHours} hrs`, icon: Clock, color: "text-yellow-500" },
                        { label: "Aggregated Flow Costs", val: `$${analytics.summary.totalCost.toLocaleString()}`, icon: DollarSign, color: "text-emerald-500" },
                        { label: "Avg Cycle Cost / Case", val: `$${analytics.summary.avgCostPerCase.toLocaleString()}`, icon: DollarSign, color: "text-purple-400" },
                      ].map((m, idx) => {
                        const Icon = m.icon;
                        return (
                          <div key={idx} className="glass-card rounded-2xl p-5 border border-white/5 flex flex-col justify-between">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{m.label}</span>
                              <div className={`p-2 rounded-lg bg-zinc-900 ${m.color}`}>
                                <Icon className="w-4 h-4" />
                              </div>
                            </div>
                            <div className="text-xl font-bold text-white tracking-tight">{m.val}</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Chart Rows */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* Throughput Area Chart */}
                      <div className="glass-panel rounded-2xl p-6 lg:col-span-2 border border-white/5 space-y-4">
                        <div>
                          <h3 className="text-sm font-semibold text-white">Event Log Volume & Started Cases</h3>
                          <p className="text-xs text-zinc-400">Daily throughput timeline.</p>
                        </div>
                        <div className="h-72 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={analytics.throughput} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                              <defs>
                                <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorCases" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                              <XAxis dataKey="date" stroke="#71717a" fontSize={10} />
                              <YAxis stroke="#71717a" fontSize={10} />
                              <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", fontSize: "12px", color: "#fff" }} />
                              <Area type="monotone" dataKey="events" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorEvents)" strokeWidth={2} name="Events" />
                              <Area type="monotone" dataKey="casesStarted" stroke="#06b6d4" fillOpacity={1} fill="url(#colorCases)" strokeWidth={2} name="Cases Started" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Product Category Breakdown Pie Chart */}
                      <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4">
                        <div>
                          <h3 className="text-sm font-semibold text-white">Product Distribution</h3>
                          <p className="text-xs text-zinc-400">Breakdown of case categories.</p>
                        </div>
                        <div className="h-72 w-full flex items-center justify-center">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={analytics.activityStats.slice(0, 5)}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="count"
                                nameKey="activity"
                              >
                                {analytics.activityStats.slice(0, 5).map((entry: any, index: number) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", fontSize: "11px" }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. PROCESS FLOW MAP */}
                {activeTab === "flow" && (
                  <ProcessFlow
                    nodes={analytics.processFlow.nodes}
                    edges={analytics.processFlow.edges}
                  />
                )}

                {/* 3. BOTTLENECK ANALYSIS */}
                {activeTab === "bottlenecks" && (
                  <div className="space-y-6">
                    <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-white">Transition Delays (Avg Duration in Hours)</h3>
                        <p className="text-xs text-zinc-400">Identifies the highest gap in hours between workflow events.</p>
                      </div>
                      <div className="h-96 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={analytics.processFlow.edges.sort((a: any, b: any) => b.avgDurationHrs - a.avgDurationHrs)}
                            margin={{ top: 20, right: 10, left: -10, bottom: 40 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                            <XAxis
                              dataKey="id"
                              stroke="#71717a"
                              fontSize={9}
                              angle={-25}
                              textAnchor="end"
                              interval={0}
                            />
                            <YAxis stroke="#71717a" fontSize={10} label={{ value: 'Hours', angle: -90, position: 'insideLeft', style: { fill: '#71717a' } }} />
                            <Tooltip
                              contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", fontSize: "12px" }}
                              formatter={(value: any) => [`${value} hrs`, "Average Transition"]}
                            />
                            <Bar dataKey="avgDurationHrs" radius={[4, 4, 0, 0]}>
                              {analytics.processFlow.edges.map((entry: any, index: number) => (
                                <Cell
                                  key={`cell-${index}`}
                                  fill={entry.avgDurationHrs >= 24 ? "#f43f5e" : "#8b5cf6"}
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. PROCESS INSTANCE INSPECTOR */}
                {activeTab === "cases" && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left: Case List table */}
                    <div className="glass-panel rounded-2xl p-6 border border-white/5 lg:col-span-2 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="text-sm font-semibold text-white">Process Instances</h3>
                          <p className="text-xs text-zinc-400">Detailed list of individual cases matching active filters.</p>
                        </div>
                        <div className="relative">
                          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            placeholder="Search by Case ID or Path..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-zinc-950 border border-zinc-800 text-xs text-white rounded-lg pl-9 pr-4 py-2 w-full sm:w-60 focus:outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-zinc-800 text-zinc-400 font-semibold">
                              <th className="py-3 px-4">Case ID</th>
                              <th className="py-3 px-4">Steps count</th>
                              <th className="py-3 px-4">Cycle Time</th>
                              <th className="py-3 px-4">Accumulated Cost</th>
                              <th className="py-3 px-4 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/40">
                            {filteredCases.slice(0, 100).map((c: any) => (
                              <tr
                                key={c.caseId}
                                className={`hover:bg-zinc-900/30 cursor-pointer ${
                                  selectedCase?.caseId === c.caseId ? "bg-primary/5" : ""
                                }`}
                                onClick={() => setSelectedCase(c)}
                              >
                                <td className="py-3.5 px-4 font-bold text-white">{c.caseId}</td>
                                <td className="py-3.5 px-4 text-zinc-300">{c.eventCount} activities</td>
                                <td className="py-3.5 px-4 text-cyan-400 font-medium">{c.cycleTimeHours} hrs</td>
                                <td className="py-3.5 px-4 text-emerald-400 font-medium">${c.cost.toFixed(2)}</td>
                                <td className="py-3.5 px-4 text-right">
                                  <button className="text-[10px] bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 font-semibold px-2 py-1 rounded">
                                    Inspect Path
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Right: Path Inspector details card */}
                    <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4">
                      <h3 className="text-sm font-semibold text-white">Path Sequence Audit</h3>
                      {selectedCase ? (
                        <div className="space-y-6">
                          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 space-y-2">
                            <div className="text-xs text-zinc-500 font-bold uppercase">Case details</div>
                            <div className="flex justify-between text-xs">
                              <span className="text-zinc-400">Case ID:</span>
                              <span className="font-bold text-white">{selectedCase.caseId}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-zinc-400">Cycle Time:</span>
                              <span className="font-semibold text-cyan-400">{selectedCase.cycleTimeHours} hours</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-zinc-400">Cumulative Cost:</span>
                              <span className="font-semibold text-emerald-400">${selectedCase.cost}</span>
                            </div>
                          </div>

                          {/* Steps flow visual list */}
                          <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-zinc-800">
                            {selectedCase.path.map((step: string, idx: number) => (
                              <div key={idx} className="relative text-xs">
                                <span className="absolute -left-[22px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-primary bg-zinc-950 flex items-center justify-center">
                                  <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                                </span>
                                <div className="font-bold text-white mb-0.5">{step}</div>
                                {idx < selectedCase.path.length - 1 && (
                                  <div className="text-[10px] text-zinc-500 flex items-center gap-1 mt-1">
                                    <Clock className="w-3.5 h-3.5 text-cyan-500" /> Wait gap to next step
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="h-60 flex flex-col items-center justify-center text-center text-zinc-500 p-4">
                          <AlertCircle className="w-8 h-8 mb-2 text-zinc-600" />
                          <p className="text-xs">Select any case instance on the left to audit its chronological step-by-step path.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 5. LOG INGESTION / UPLOAD */}
                {activeTab === "upload" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-white">Manual Ingestion Stream</h3>
                        <p className="text-xs text-zinc-400">Copy & paste custom event rows or select format structure.</p>
                      </div>

                      <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
                        <div>
                          <label className="text-zinc-400 block mb-1.5 font-medium">Event Log Name</label>
                          <input
                            type="text"
                            placeholder="e.g., Q2 Deliveries Log"
                            value={uploadName}
                            onChange={(e) => setUploadName(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-primary"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-zinc-400 block mb-1.5 font-medium">Log Format</label>
                            <select
                              value={uploadFormat}
                              onChange={(e) => setUploadFormat(e.target.value as any)}
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-primary"
                            >
                              <option value="csv">CSV (Comma Separated)</option>
                              <option value="json">JSON Array</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-zinc-400 block mb-1.5 font-medium">Drag & Drop File</label>
                            <input
                              type="file"
                              accept=".csv,.json"
                              onChange={handleFileUploadChange}
                              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-zinc-400 focus:outline-none focus:border-primary file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-zinc-800 file:text-white file:cursor-pointer"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-zinc-400 block mb-1.5 font-medium">Payload Data Content</label>
                          <textarea
                            placeholder={
                              uploadFormat === "csv"
                                ? "caseId,activity,timestamp,cost,resource,additionalAttributes\nSC-10001,Order Placed,2026-05-01T08:00:00Z,5.00,Web Portal,{}\nSC-10001,Payment Processed,2026-05-01T10:15:00Z,2.50,StripeGateway,{}"
                                : '[\n  {\n    "caseId": "SC-10001",\n    "activity": "Order Placed",\n    "timestamp": "2026-05-01T08:00:00Z",\n    "cost": 5.00,\n    "resource": "Web Portal",\n    "additionalAttributes": "{}"\n  }\n]'
                            }
                            value={uploadContent}
                            onChange={(e) => setUploadContent(e.target.value)}
                            className="w-full h-64 bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white font-mono focus:outline-none focus:border-primary resize-y"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={uploading}
                          className="w-full py-3 rounded-lg font-semibold text-white bg-gradient-to-r from-primary to-primary-hover flex items-center justify-center gap-2 hover:opacity-95 transition-all shadow-md"
                        >
                          <Upload className="w-4 h-4" /> 
                          {uploading ? "Ingesting events..." : "Parse & Upload Log"}
                        </button>
                      </form>
                    </div>

                    <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4">
                      <h3 className="text-sm font-semibold text-white">CSV Structure Guidelines</h3>
                      <p className="text-xs text-zinc-400">
                        In order to parse your supply chain workflows correctly, ensure your CSV columns exactly match the order and names below:
                      </p>
                      
                      <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 font-mono text-xs text-zinc-300 space-y-1">
                        <div>caseId,activity,timestamp,cost,resource,additionalAttributes</div>
                        <div className="text-zinc-500">SC-10001,Order Placed,2026-05-01T08:00:00.000Z,5.0,Web Portal,&quot;&#123;&quot;&quot;priority&quot;&quot;:&quot;&quot;High&quot;&quot;&#125;&quot;</div>
                        <div className="text-zinc-500">SC-10001,Shipped,2026-05-02T14:30:00.000Z,50.0,FedEx,&quot;&#123;&quot;&quot;priority&quot;&quot;:&quot;&quot;High&quot;&quot;&#125;&quot;</div>
                      </div>

                      <div className="space-y-3 text-xs text-zinc-400">
                        <div className="flex gap-2">
                          <span className="text-cyan-400 font-semibold shrink-0">caseId:</span>
                          <span>Uniquely identifies a single order, shipment, or workflow instance.</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="text-cyan-400 font-semibold shrink-0">activity:</span>
                          <span>Name of the cycle milestone step (e.g. Quality Check).</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="text-cyan-400 font-semibold shrink-0">timestamp:</span>
                          <span>ISO 8601 compliant datetime format.</span>
                        </div>
                        <div className="flex gap-2">
                          <span className="text-cyan-400 font-semibold shrink-0">additionalAttributes:</span>
                          <span>Stringified JSON dictionary containing optional details such as facility, priority, and category.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
