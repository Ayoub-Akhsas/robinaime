import Navbar from "@/components/layout/Navbar";
import DayTabs from "@/components/ui/DayTabs";
import { getAllAnimes, type Anime } from "@/lib/api";

export const dynamic = "force-static";

const DAYS = [
  { id: "sunday", label: "الأحد", key: 0 },
  { id: "monday", label: "الإثنين", key: 1 },
  { id: "tuesday", label: "الثلاثاء", key: 2 },
  { id: "wednesday", label: "الأربعاء", key: 3 },
  { id: "thursday", label: "الخميس", key: 4 },
  { id: "friday", label: "الجمعة", key: 5 },
  { id: "saturday", label: "السبت", key: 6 },
];

function groupAnimesByDay(animes: Anime[]) {
  const groups: Record<string, Anime[]> = {};
  for (const day of DAYS) groups[day.id] = [];
  for (const anime of animes) {
    if (!anime?.broadcast_day) continue;
    const target = anime.broadcast_day.toLowerCase().trim();
    for (const day of DAYS) {
      if (target === day.id || target.includes(day.id)) {
        groups[day.id].push(anime);
      }
    }
  }
  return groups;
}

export default function SchedulePage() {
  const grouped = groupAnimesByDay(getAllAnimes());
  return (
    <main className="min-h-screen bg-zinc-950 font-cairo overflow-x-hidden pb-20">
      <Navbar />
      <DayTabs days={DAYS} grouped={grouped} />
    </main>
  );
}
