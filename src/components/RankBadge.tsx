import { RANK_LABELS, type AcademicRankValue } from "@/lib/ranking";

const RANK_STYLES: Record<AcademicRankValue, string> = {
  GIOI: "bg-emerald-100 text-emerald-800 border-emerald-200",
  KHA: "bg-sky-100 text-sky-800 border-sky-200",
  TRUNG_BINH: "bg-amber-100 text-amber-800 border-amber-200",
  YEU: "bg-rose-100 text-rose-800 border-rose-200",
};

export function RankBadge({ rank }: { rank: AcademicRankValue }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${RANK_STYLES[rank]}`}
    >
      {RANK_LABELS[rank]}
    </span>
  );
}
