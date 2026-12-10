import { describe, expect, it } from "vitest";
import { mapHeaders, parseNumber, parsePropertyCsv } from "./csv";

describe("parseNumber", () => {
  it("strips currency, units and separators", () => {
    expect(parseNumber("$42.50/SF/YR")).toBe(42.5);
    expect(parseNumber("12,500 SF")).toBe(12500);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("Negotiable")).toBeNull();
  });
});

describe("mapHeaders", () => {
  it("matches common listing-export headers", () => {
    const m = mapHeaders(["Property Name", "Street Address", "City", "Available SF", "Asking Rent ($/SF/YR)", "Class"]);
    expect(m.name).toBe("Property Name");
    expect(m.address).toBe("Street Address");
    expect(m.availableRsf).toBe("Available SF");
    expect(m.buildingClass).toBe("Class");
  });
});

describe("parsePropertyCsv", () => {
  it("imports rows and coerces numbers", () => {
    const csv = [
      "Building,Address,City,Submarket,RSF,Rent,Lease Type,Year Built,Latitude,Longitude",
      'Tower One,"100 Main St, Floor 12",Austin,CBD,"12,500",$48.00,FSG,2019,30.267,-97.743',
      "Riverside Plaza,200 River Rd,Austin,East,8000,36.5,NNN,2008,,",
    ].join("\n");
    const res = parsePropertyCsv(csv);
    expect(res.errors).toEqual([]);
    expect(res.rows).toHaveLength(2);
    expect(res.rows[0]).toMatchObject({
      name: "Tower One",
      address: "100 Main St, Floor 12",
      availableRsf: 12500,
      askingRentPsf: 48,
      leaseType: "FSG",
      yearBuilt: 2019,
      lat: 30.267,
      lng: -97.743,
    });
    expect(res.rows[1].lat).toBeNull();
  });

  it("explains when no usable columns exist", () => {
    const res = parsePropertyCsv("foo,bar\n1,2");
    expect(res.rows).toHaveLength(0);
    expect(res.errors[0]).toMatch(/property name or address/);
  });

  it("drops non-https image URLs and out-of-range coordinates", () => {
    const res = parsePropertyCsv("Name,Address,Image,Lat\nA,1 St,javascript:alert(1),123");
    expect(res.rows[0].imageUrl).toBeNull();
    expect(res.rows[0].lat).toBeNull();
  });
});
