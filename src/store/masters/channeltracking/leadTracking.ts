import { API_ROUTES } from "@/constants/ApiRoute";

export const getLeadChannelStats = async (customerIds: string[], withSummary = false) => {
    try {
        const response = await fetch(API_ROUTES.CHANNELTRACKING.LEADS, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ customerIds, withSummary }),
        });
        return await response.json();
    } catch (error) {
        console.log("SERVER ERROR: ", error);
        return null;
    }
};

export type ChannelLogsPayload = {
    page: number;
    limit: number;
    keyword?: string;
    filters?: Partial<Record<string, string>>;
    channels?: string[];
    mode?: "all" | "contacted" | "not_contacted" | "failed";
    match?: "any" | "all";
    minSent?: number;
};

export const getChannelLogs = async (payload: ChannelLogsPayload, signal?: AbortSignal): Promise<any> => {
    try {
        const response = await fetch(API_ROUTES.CHANNELTRACKING.LOGS, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(payload),
            signal,
        });
        return await response.json();
    } catch (error: any) {
        if (error?.name === "AbortError") return { aborted: true };
        console.log("SERVER ERROR: ", error);
        return null;
    }
};