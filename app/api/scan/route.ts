import { NextRequest, NextResponse } from "next/server";
import { getMeasurements, ScanPhotos } from "@/lib/snapmeasure";
import { Scan } from "@/lib/types";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const photos = body.photos as ScanPhotos;
  const history = (body.history as Scan[]) ?? [];

  if (!photos || !photos.front || !photos.side) {
    return NextResponse.json(
      { message: "Both photos need to come through before SnapMeasure can read them." },
      { status: 400 }
    );
  }

  try {
    const measurement = await getMeasurements(photos, history);
    return NextResponse.json(measurement);
  } catch {
    return NextResponse.json(
      { message: "SnapMeasure couldn't get a clean read on those photos. Retake them in even light and try again." },
      { status: 502 }
    );
  }
}
