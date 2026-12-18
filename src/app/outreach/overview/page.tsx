"use client";

import { LeadChannelOverview, useLeadTracking } from "@/app/component/outreach/LeadTracking";


export default function ChannelOverviewPage() {
    const lt = useLeadTracking([]);
    return <div className=" bg-white rounded-2xl p-4">
        <LeadChannelOverview lt={lt} />
    </div>;
}