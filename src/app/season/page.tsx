import { getAllAnimes } from "@/lib/api";
import { buildSeasonAnimeCatalog } from "@/lib/seasonAnimeCatalog";
import SeasonCatalogClient from "./SeasonCatalogClient";

export const dynamic = "force-static";

export default function SeasonPage() {
  const calendarYear = new Date().getFullYear();
  const seasonAnimes = buildSeasonAnimeCatalog(getAllAnimes(), calendarYear);
  return <SeasonCatalogClient seasonAnimes={seasonAnimes} catalogYear={calendarYear} />;
}
