"use client";
import React, { useEffect, useState } from "react";
import ProgressCircleItem from "./ProgressCircleItem";
import { getFollowupStatusStats } from "@/store/customer";

interface Metric {
    percentage: number;
    value: number;
    total: number;
    status: string;
    statusSecondary: string;
    color: string;
}

const getColorByPercentage = (percentage: number, defaultColor: string) =>
    percentage < 10 ? "#ef4444" : defaultColor;

const makeMetric = (value: number, total: number, status: string, statusSecondary: string): Metric => {
    const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
    return { percentage, value, total, status, statusSecondary, color: getColorByPercentage(percentage, "#0EA5E9") };
};

const OwnerFollowups = () => {
    const [metrics, setMetrics] = useState<Metric[]>([]);

    useEffect(() => {
        const load = async () => {
            // ONE small request instead of "all customers" + "all followups"
            const res = await getFollowupStatusStats();
            const s = res?.data;
            if (!s) return;

            setMetrics([
                makeMetric(s.followupCustomers, s.totalCustomers, " To Followup", " Customer"),
                makeMetric(s.interested, s.totalFollowups, " Interested ", " Followups"),
                makeMetric(s.notInterested, s.totalFollowups, " Not Interested ", " Followups"),
                makeMetric(s.wantDemo, s.totalFollowups, " Want Demo ", " Followups"),
            ]);
        };
        load();
    }, []);

    return (
        <div>
            <section className="mt-6 bg-white text-gray-700 p-5">
                <h2 className="font-bold text-xl mb-10">CUSTOMER FOLLOWUP</h2>

                <div className="grid lg:grid-cols-4 md:grid-cols-2 max-md:grid-cols-1 gap-12 px-5">
                    {metrics.map((m) => (
                        <ProgressCircleItem
                            key={m.status}
                            percentage={m.percentage}
                            value={m.value}
                            total={m.total}
                            status={m.status}
                            statusSecondary={m.statusSecondary}
                            color={m.color}
                        />
                    ))}
                </div>
            </section>
        </div>
    );
};

export default OwnerFollowups;
