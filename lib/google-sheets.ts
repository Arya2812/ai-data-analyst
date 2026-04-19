import { google } from "googleapis";

const SHEET_ID = process.env.GOOGLE_SHEET_ID!;
const DATA_RANGE = "AI chat agent!A1:ZZ";

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const key   = (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  return new google.auth.GoogleAuth({
    credentials: { client_email: email, private_key: key },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

export async function getAllRetailers(): Promise<string[][]> {
  const auth   = getAuth();
  const sheets = google.sheets({ version: "v4", auth });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: DATA_RANGE,
  });
  return res.data.values ?? [];
}

export type RetailerRecord = Record<string, string>;

export function rowsToRecords(rows: string[][]): RetailerRecord[] {
  if (rows.length === 0) return [];
  const headers = rows[0].map(h => h.trim());
  return rows.slice(1).map(row => {
    const rec: RetailerRecord = {};
    headers.forEach((h, i) => { rec[h] = row[i] ?? ""; });
    return rec;
  });
}
