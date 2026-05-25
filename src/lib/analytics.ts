export interface EventRecord {
  id: string;
  caseId: string;
  activity: string;
  timestamp: Date;
  cost: number;
  resource: string;
  additionalAttributes: string;
}

export interface AnalyticsResult {
  summary: {
    totalCases: number;
    totalEvents: number;
    avgCycleTimeHours: number;
    totalCost: number;
    avgCostPerCase: number;
  };
  activityStats: {
    activity: string;
    count: number;
    avgCost: number;
    uniqueResources: number;
  }[];
  resourceStats: {
    resource: string;
    eventCount: number;
    totalCost: number;
  }[];
  processFlow: {
    nodes: { id: string; label: string; count: number }[];
    edges: {
      id: string;
      source: string;
      target: string;
      count: number;
      avgDurationHrs: number;
      isBottleneck: boolean;
    }[];
  };
  throughput: {
    date: string;
    events: number;
    casesStarted: number;
  }[];
  caseList: {
    caseId: string;
    eventCount: number;
    cycleTimeHours: number;
    cost: number;
    path: string[];
  }[];
}

export function computeAnalytics(events: EventRecord[]): AnalyticsResult {
  if (events.length === 0) {
    return {
      summary: { totalCases: 0, totalEvents: 0, avgCycleTimeHours: 0, totalCost: 0, avgCostPerCase: 0 },
      activityStats: [],
      resourceStats: [],
      processFlow: { nodes: [], edges: [] },
      throughput: [],
      caseList: [],
    };
  }

  // 1. Group events by Case ID
  const cases: Record<string, EventRecord[]> = {};
  for (const e of events) {
    if (!cases[e.caseId]) {
      cases[e.caseId] = [];
    }
    cases[e.caseId].push(e);
  }

  // Sort events inside each case by timestamp
  for (const cid in cases) {
    cases[cid].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  const caseIds = Object.keys(cases);
  const totalCases = caseIds.length;
  let totalCost = 0;
  let totalCycleTimeMs = 0;

  const caseList: AnalyticsResult["caseList"] = [];

  // Track transitions for Process Flow map
  // transitionKey: "Source -> Target"
  const transitions: Record<string, { source: string; target: string; count: number; totalDurationMs: number }> = {};
  const activityFrequency: Record<string, { count: number; totalCost: number; resources: Set<string> }> = {};
  const resourceFrequency: Record<string, { count: number; totalCost: number }> = {};

  for (const cid of caseIds) {
    const caseEvents = cases[cid];
    let caseCost = 0;
    const path: string[] = [];

    // Cycle time
    const start = caseEvents[0].timestamp.getTime();
    const end = caseEvents[caseEvents.length - 1].timestamp.getTime();
    const durationMs = end - start;
    totalCycleTimeMs += durationMs;

    for (let i = 0; i < caseEvents.length; i++) {
      const e = caseEvents[i];
      caseCost += e.cost;
      totalCost += e.cost;
      path.push(e.activity);

      // Activity Stats
      if (!activityFrequency[e.activity]) {
        activityFrequency[e.activity] = { count: 0, totalCost: 0, resources: new Set() };
      }
      activityFrequency[e.activity].count++;
      activityFrequency[e.activity].totalCost += e.cost;
      activityFrequency[e.activity].resources.add(e.resource);

      // Resource Stats
      if (!resourceFrequency[e.resource]) {
        resourceFrequency[e.resource] = { count: 0, totalCost: 0 };
      }
      resourceFrequency[e.resource].count++;
      resourceFrequency[e.resource].totalCost += e.cost;

      // Transition Stats
      if (i > 0) {
        const prev = caseEvents[i - 1];
        const source = prev.activity;
        const target = e.activity;
        const transKey = `${source} -> ${target}`;
        const transDuration = e.timestamp.getTime() - prev.timestamp.getTime();

        if (!transitions[transKey]) {
          transitions[transKey] = { source, target, count: 0, totalDurationMs: 0 };
        }
        transitions[transKey].count++;
        transitions[transKey].totalDurationMs += transDuration;
      }
    }

    caseList.push({
      caseId: cid,
      eventCount: caseEvents.length,
      cycleTimeHours: Number((durationMs / (1000 * 60 * 60)).toFixed(2)),
      cost: Number(caseCost.toFixed(2)),
      path,
    });
  }

  // Activity Stats formatting
  const activityStats = Object.keys(activityFrequency).map((act) => ({
    activity: act,
    count: activityFrequency[act].count,
    avgCost: Number((activityFrequency[act].totalCost / activityFrequency[act].count).toFixed(2)),
    uniqueResources: activityFrequency[act].resources.size,
  }));

  // Resource Stats formatting
  const resourceStats = Object.keys(resourceFrequency).map((res) => ({
    resource: res,
    eventCount: resourceFrequency[res].count,
    totalCost: Number(resourceFrequency[res].totalCost.toFixed(2)),
  }));

  // Build Process Flow Graph Nodes and Edges
  const nodes = Object.keys(activityFrequency).map((act) => ({
    id: act,
    label: act,
    count: activityFrequency[act].count,
  }));

  const edges = Object.keys(transitions).map((key) => {
    const t = transitions[key];
    const avgDurationHrs = t.totalDurationMs / (1000 * 60 * 60 * t.count);
    return {
      id: key,
      source: t.source,
      target: t.target,
      count: t.count,
      avgDurationHrs: Number(avgDurationHrs.toFixed(2)),
      isBottleneck: avgDurationHrs > 24, // custom metric: bottleneck if average is > 24 hours
    };
  });

  // Throughput by Day
  const throughputMap: Record<string, { events: number; casesStarted: Set<string> }> = {};
  for (const e of events) {
    const dateStr = e.timestamp.toISOString().split("T")[0];
    if (!throughputMap[dateStr]) {
      throughputMap[dateStr] = { events: 0, casesStarted: new Set() };
    }
    throughputMap[dateStr].events++;
  }

  for (const cid of caseIds) {
    const startEvent = cases[cid][0];
    const dateStr = startEvent.timestamp.toISOString().split("T")[0];
    if (throughputMap[dateStr]) {
      throughputMap[dateStr].casesStarted.add(cid);
    }
  }

  const throughput = Object.keys(throughputMap)
    .sort()
    .map((date) => ({
      date,
      events: throughputMap[date].events,
      casesStarted: throughputMap[date].casesStarted.size,
    }));

  return {
    summary: {
      totalCases,
      totalEvents: events.length,
      avgCycleTimeHours: Number((totalCycleTimeMs / (1000 * 60 * 60 * totalCases)).toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      avgCostPerCase: Number((totalCost / totalCases).toFixed(2)),
    },
    activityStats,
    resourceStats,
    processFlow: { nodes, edges },
    throughput,
    caseList,
  };
}
