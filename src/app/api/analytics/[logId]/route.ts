import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { computeAnalytics } from "@/lib/analytics";

export async function GET(
  request: Request,
  context: { params: Promise<{ logId: string }> }
) {
  try {
    const { logId } = await context.params;
    const { searchParams } = new URL(request.url);

    // Filters
    const resource = searchParams.get("resource");
    const activity = searchParams.get("activity");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const minCost = searchParams.get("minCost");
    const maxCost = searchParams.get("maxCost");
    const category = searchParams.get("category");
    const priority = searchParams.get("priority");

    // Fetch all events for this log
    const events = await prisma.event.findMany({
      where: { logId },
      orderBy: { timestamp: "asc" },
    });

    if (events.length === 0) {
      return NextResponse.json({
        success: true,
        analytics: computeAnalytics([]),
      });
    }

    // Apply memory-based filters
    let filteredEvents = [...events];

    // 1. Time Range
    if (startDate) {
      const start = new Date(startDate);
      filteredEvents = filteredEvents.filter((e) => e.timestamp >= start);
    }
    if (endDate) {
      const end = new Date(endDate);
      filteredEvents = filteredEvents.filter((e) => e.timestamp <= end);
    }

    // 2. Resource
    if (resource && resource !== "all") {
      filteredEvents = filteredEvents.filter((e) => e.resource === resource);
    }

    // 3. Activity
    if (activity && activity !== "all") {
      filteredEvents = filteredEvents.filter((e) => e.activity === activity);
    }

    // 4. Cost Range
    if (minCost) {
      const min = parseFloat(minCost);
      filteredEvents = filteredEvents.filter((e) => e.cost >= min);
    }
    if (maxCost) {
      const max = parseFloat(maxCost);
      filteredEvents = filteredEvents.filter((e) => e.cost <= max);
    }

    // 5. Additional Attributes (JSON properties)
    if ((category && category !== "all") || (priority && priority !== "all")) {
      filteredEvents = filteredEvents.filter((e) => {
        try {
          const attrs = JSON.parse(e.additionalAttributes || "{}");
          
          if (category && category !== "all" && attrs.productCategory !== category) {
            return false;
          }
          if (priority && priority !== "all" && attrs.priority !== priority) {
            return false;
          }
          
          return true;
        } catch {
          return false;
        }
      });
    }

    const analytics = computeAnalytics(filteredEvents);

    // Also extract all unique filter options for the UI
    const allResources = Array.from(new Set(events.map((e: any) => e.resource)));
    const allActivities = Array.from(new Set(events.map((e: any) => e.activity)));
    
    const allCategories = Array.from(
      new Set(
        events.map((e: any) => {
          try {
            return JSON.parse(e.additionalAttributes || "{}").productCategory;
          } catch {
            return null;
          }
        }).filter(Boolean)
      )
    );

    const allPriorities = Array.from(
      new Set(
        events.map((e: any) => {
          try {
            return JSON.parse(e.additionalAttributes || "{}").priority;
          } catch {
            return null;
          }
        }).filter(Boolean)
      )
    );

    return NextResponse.json({
      success: true,
      analytics,
      filterOptions: {
        resources: allResources,
        activities: allActivities,
        categories: allCategories,
        priorities: allPriorities,
      },
    });
  } catch (error: any) {
    console.error("Analytics error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
