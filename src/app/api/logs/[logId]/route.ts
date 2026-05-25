import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ logId: string }> }
) {
  try {
    const { logId } = await context.params;

    await prisma.eventLog.delete({
      where: { id: logId },
    });

    return NextResponse.json({ success: true, message: "Log deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
