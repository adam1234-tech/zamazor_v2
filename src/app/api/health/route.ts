import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      service: "zamazor",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error("[Healthcheck Error]", err);
    return NextResponse.json(
      {
        status: "error",
        service: "zamazor",
        database: "disconnected",
      },
      { status: 503 },
    );
  }
}
