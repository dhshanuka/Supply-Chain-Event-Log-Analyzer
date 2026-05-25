import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { generateMockEvents } from "@/lib/mockGenerator";

export async function POST() {
  try {
    // Generate mock events for 150 cases
    const mockEvents = generateMockEvents(150);

    // Create a new event log entry
    const log = await prisma.eventLog.create({
      data: {
        name: "Demo Supply Chain Log (150 Cases)",
      },
    });

    // Ingest events inside a transaction
    // Prisma SQLite can handle bulk inserts easily
    await prisma.event.createMany({
      data: mockEvents.map((event) => ({
        logId: log.id,
        caseId: event.caseId,
        activity: event.activity,
        timestamp: new Date(event.timestamp),
        cost: event.cost,
        resource: event.resource,
        additionalAttributes: event.additionalAttributes,
      })),
    });

    return NextResponse.json({
      success: true,
      message: "Seeded database successfully!",
      logId: log.id,
      casesCreated: 150,
      eventsCreated: mockEvents.length,
    });
  } catch (error: any) {
    console.error("Seeding error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to seed database" },
      { status: 500 }
    );
  }
}
