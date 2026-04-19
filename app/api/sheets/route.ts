import { NextResponse } from "next/server";
import { getAllRetailers, rowsToRecords } from "@/lib/google-sheets";

export async function GET() {
  if (!process.env.GOOGLE_SHEET_ID) {
    return NextResponse.json({ success: true, data: [], _demo: true });
  }
  try {
    const rows    = await getAllRetailers();
    const records = rowsToRecords(rows);
    return NextResponse.json({ success: true, data: records });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
