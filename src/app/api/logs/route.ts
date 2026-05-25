import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { generateMockEvents } from "@/lib/mockGenerator";

// GET /api/logs - List all uploaded event logs
export async function GET() {
  try {
    const logs = await prisma.eventLog.findMany({
      orderBy: { uploadedAt: "desc" },
      include: {
        _count: {
          select: { events: true },
        },
      },
    });

    return NextResponse.json({ success: true, logs });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/logs - Upload and parse log content (either raw CSV/JSON or request generating demo data)
export async function POST(request: Request) {
  try {
    const { name, format, content } = await request.json();

    if (!name) {
      return NextResponse.json({ success: false, error: "Log name is required" }, { status: 400 });
    }

    let parsedEvents: any[] = [];

    if (format === "csv") {
      // Basic CSV parsing
      const lines = content.split("\n").filter((l: string) => l.trim().length > 0);
      const headers = lines[0].split(",").map((h: string) => h.trim().replace(/^["']|["']$/g, ""));
      
      for (let i = 1; i < lines.length; i++) {
        const currentLine = lines[i];
        // Parse CSV values taking into account potential quotes with commas
        const matches = currentLine.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
        if (!matches || matches.length < 5) continue;

        const values = matches.map((v: string) => v.trim().replace(/^["']|["']$/g, ""));
        
        parsedEvents.push({
          caseId: values[0],
          activity: values[1],
          timestamp: values[2],
          cost: parseFloat(values[3]) || 0,
          resource: values[4] || "System",
          additionalAttributes: values[5] || "{}",
        });
      }
    } else if (format === "json") {
      parsedEvents = typeof content === "string" ? JSON.parse(content) : content;
    } else {
      return NextResponse.json({ success: false, error: "Unsupported format" }, { status: 400 });
    }

    if (parsedEvents.length === 0) {
      return NextResponse.json({ success: false, error: "No events parsed" }, { status: 400 });
    }

    // Insert into database
    const log = await prisma.eventLog.create({
      data: { name },
    });

    // Bulk creation
    await prisma.event.createMany({
      data: parsedEvents.map((event) => ({
        logId: log.id,
        caseId: event.caseId,
        activity: event.activity,
        timestamp: new Date(event.timestamp),
        cost: Number(event.cost) || 0,
        resource: event.resource || "System",
        additionalAttributes: typeof event.additionalAttributes === "object" 
          ? JSON.stringify(event.additionalAttributes) 
          : event.additionalAttributes || "{}",
      })),
    });

    return NextResponse.json({
      success: true,
      logId: log.id,
      eventsCount: parsedEvents.length,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
