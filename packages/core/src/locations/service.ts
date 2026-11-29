import { prisma } from "@onlinehome/db";
import type { Locale, LocationDto } from "@onlinehome/schemas";
import { pickLocalized } from "@onlinehome/i18n";

export async function listLocations(params: {
  locale: Locale;
  search?: string;
  popular?: boolean;
  valleyOnly?: boolean;
}): Promise<LocationDto[]> {
  const q = params.search?.trim();
  const rows = await prisma.location.findMany({
    where: {
      ...(params.popular ? { isPopular: true } : {}),
      ...(params.valleyOnly ? { isKathmanduValley: true } : {}),
      ...(q
        ? {
            OR: [
              { nameEn: { contains: q, mode: "insensitive" } },
              { nameNe: { contains: q, mode: "insensitive" } },
              { districtEn: { contains: q, mode: "insensitive" } },
              { districtNe: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ isPopular: "desc" }, { sortOrder: "asc" }, { nameEn: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: pickLocalized(row.nameEn, row.nameNe, params.locale),
    nameEn: row.nameEn,
    nameNe: row.nameNe,
    district: pickLocalized(row.districtEn, row.districtNe, params.locale),
    districtEn: row.districtEn,
    districtNe: row.districtNe,
    province: pickLocalized(row.provinceEn, row.provinceNe, params.locale),
    latitude: row.latitude,
    longitude: row.longitude,
    isKathmanduValley: row.isKathmanduValley,
    isPopular: row.isPopular,
  }));
}
