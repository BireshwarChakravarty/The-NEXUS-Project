/**
 * Market-survey CSV import. Brokers export listings from CoStar, LoopNet, Crexi
 * or their own spreadsheets, and every source names its columns differently, so
 * headers are matched against a list of aliases after normalisation.
 */
import Papa from "papaparse";

export interface PropertyRow {
  name: string;
  address: string;
  city: string | null;
  submarket: string | null;
  lat: number | null;
  lng: number | null;
  availableRsf: number | null;
  askingRentPsf: number | null;
  leaseType: string | null;
  opexPsf: number | null;
  buildingClass: string | null;
  yearBuilt: number | null;
  floors: string | null;
  parkingRatio: string | null;
  amenities: string | null;
  notes: string | null;
  imageUrl: string | null;
}

type Field = keyof PropertyRow;

const ALIASES: Record<Field, string[]> = {
  name: ["name", "property", "propertyname", "building", "buildingname", "listing", "title"],
  address: ["address", "streetaddress", "propertyaddress", "street", "location"],
  city: ["city", "town", "municipality"],
  submarket: ["submarket", "market", "neighborhood", "neighbourhood", "area", "district"],
  lat: ["lat", "latitude"],
  lng: ["lng", "lon", "long", "longitude"],
  availableRsf: ["availablesf", "availablersf", "rsf", "sf", "size", "sqft", "squarefeet", "available", "spaceavailable", "totalavailablesf", "maxcontiguous"],
  askingRentPsf: ["askingrent", "askingrentpsf", "rent", "rentpsf", "rate", "askingrate", "rentsf", "rentyr", "rentsfyr", "askingrentsfyr"],
  leaseType: ["leasetype", "servicetype", "type", "rentbasis", "expensebasis"],
  opexPsf: ["opex", "opexpsf", "operatingexpenses", "cam", "nnn", "nnncharges", "expenses", "opexsf"],
  buildingClass: ["class", "buildingclass", "grade"],
  yearBuilt: ["yearbuilt", "built", "year"],
  floors: ["floor", "floors", "suite", "suitefloor"],
  parkingRatio: ["parking", "parkingratio"],
  amenities: ["amenities", "features", "highlights"],
  notes: ["notes", "comments", "description", "remarks"],
  imageUrl: ["image", "imageurl", "photo", "photourl", "picture"],
};

const NUMERIC: Field[] = ["lat", "lng", "availableRsf", "askingRentPsf", "opexPsf", "yearBuilt"];
const INTEGER: Field[] = ["availableRsf", "yearBuilt"];

function norm(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** "$42.50/SF/YR" → 42.5, "12,500 SF" → 12500, "" → null */
export function parseNumber(raw: string | undefined): number | null {
  if (raw == null) return null;
  const cleaned = raw.replace(/[$,\s]/g, "").match(/-?\d+(\.\d+)?/);
  if (!cleaned) return null;
  const n = Number(cleaned[0]);
  return Number.isFinite(n) ? n : null;
}

export function mapHeaders(headers: string[]): Partial<Record<Field, string>> {
  const mapping: Partial<Record<Field, string>> = {};
  const used = new Set<string>();
  for (const field of Object.keys(ALIASES) as Field[]) {
    for (const alias of ALIASES[field]) {
      const hit = headers.find((h) => !used.has(h) && norm(h) === alias);
      if (hit) {
        mapping[field] = hit;
        used.add(hit);
        break;
      }
    }
  }
  return mapping;
}

export interface ParseResult {
  rows: PropertyRow[];
  mapping: Partial<Record<Field, string>>;
  errors: string[];
}

export const MAX_IMPORT_ROWS = 500;

export function parsePropertyCsv(csv: string): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(csv.trim(), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  const headers = parsed.meta.fields ?? [];
  const mapping = mapHeaders(headers);
  const errors: string[] = parsed.errors.slice(0, 5).map((e) => `Row ${(e.row ?? 0) + 2}: ${e.message}`);

  if (!mapping.address && !mapping.name) {
    return {
      rows: [],
      mapping,
      errors: [
        `Couldn't find a property name or address column. Headers found: ${headers.join(", ") || "none"}.`,
      ],
    };
  }

  const rows: PropertyRow[] = [];
  parsed.data.slice(0, MAX_IMPORT_ROWS).forEach((raw, i) => {
    const get = (f: Field) => {
      const h = mapping[f];
      const v = h ? raw[h]?.trim() : undefined;
      return v ? v : undefined;
    };
    const row = {} as PropertyRow;
    for (const field of Object.keys(ALIASES) as Field[]) {
      const v = get(field);
      if (NUMERIC.includes(field)) {
        const n = parseNumber(v);
        (row[field] as number | null) = n != null && INTEGER.includes(field) ? Math.round(n) : n;
      } else {
        (row[field] as string | null) = v ?? null;
      }
    }
    if (row.lat != null && (row.lat < -90 || row.lat > 90)) row.lat = null;
    if (row.lng != null && (row.lng < -180 || row.lng > 180)) row.lng = null;
    if (row.imageUrl && !/^https:\/\//.test(row.imageUrl)) row.imageUrl = null;
    const address = row.address ?? row.name;
    const name = row.name ?? row.address;
    if (!address || !name) {
      errors.push(`Row ${i + 2}: skipped — no name or address.`);
      return;
    }
    rows.push({ ...row, name: name.slice(0, 200), address: address.slice(0, 300) });
  });
  if (parsed.data.length > MAX_IMPORT_ROWS) {
    errors.push(`Only the first ${MAX_IMPORT_ROWS} rows were imported.`);
  }
  return { rows, mapping, errors };
}
