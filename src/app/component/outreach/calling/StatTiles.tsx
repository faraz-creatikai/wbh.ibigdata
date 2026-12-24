import { LABELS, Stats, inr, time, tone } from "./callingStats"

export default function StatTiles({ stats }: { stats: Stats }) {
    const tiles = [
        ...(["answered", "no_answer", "voicemail", "failed", "skipped"] as const).map((k) => [LABELS[k], stats[k], tone(k)] as const),
        ["Talk time", time(stats.talkSeconds), "bg-sky-50 text-sky-700"] as const,
        ["Cost", inr(stats.costInr), "bg-slate-50 text-slate-700"] as const,
    ]
    return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tiles.map(([label, value, cls]) => (
                <div key={label} className={`rounded-lg px-3 py-2 ${cls}`}>
                    <p className="text-xs">{label}</p>
                    <p className="text-lg font-semibold">{value}</p>
                </div>
            ))}
        </div>
    )
}