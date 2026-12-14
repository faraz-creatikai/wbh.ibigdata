// MetaWhatsAppCampaigns.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { getFilteredWhatsapp } from "@/store/masters/whatsapp/whatsapp";
import { getFilteredCustomer } from "@/store/customer";
import { API_ROUTES } from "@/constants/ApiRoute";
import MetaWhatsAppTemplatePicker from "./MetaWhatsappTemplatePicker";

type CampaignSession = {
    id: string;
    status: string;
    totalRecipients: number;
    sent: number;
    delivered: number;
    read: number;
    replied: number;
    failed: number;
    startedAt: string;
    completedAt?: string | null;
    deliveryRate?: number;
    readRate?: number;
    replyRate?: number;
    failureRate?: number;
    durationSec?: number | null;
};

type Campaign = {
    id: string;
    name: string;
    status: "DRAFT" | "COMPLETED" | "SCHEDULED";
    createdAt: string;
    templateId: string;
    metaTemplateName?: string | null;
    targetIds?: string[];
    sessions: CampaignSession[];
};

type RecipientLog = {
    id: string;
    phoneKey: string;
    customerName: string;
    status: string;
    statusMessage?: string | null;
    timestamp: string;
};

type DetailedInsights = {
    campaign: {
        id: string;
        name: string;
        status: string;
        templateId: string;
        metaTemplateName?: string | null;
        createdAt: string;
        targetCount: number;
    };
    session: CampaignSession | null;
    recipientLogs: RecipientLog[];
};

type CustomerOption = {
    id: string;
    customerName: string;
    ContactNumber?: string;
    City?: string;
    Campaign?: string;
    LeadTemperature?: string;
};

type ConfirmDialogState = {
    title: string;
    description: string;
    confirmLabel: string;
    tone: "primary" | "danger";
    onConfirm: () => Promise<void> | void;
};

type DispatchResult = {
    campaign: Campaign;
    templateName: string;
    totalRecipients: number;
    queuedCount: number;
    failedCount: number;
    dispatchedAt: string;
};

const CUST_LIMIT_OPTIONS = [15, 25, 50, 100];

const metaParts = (t: any) => {
    const comps: any[] = t?.components || [];
    const header = comps.find((c) => c.type === "HEADER");
    return {
        headerFormat: (header?.format as string) ?? null,
        headerText: header?.format === "TEXT" ? (header.text as string) : null,
        headerImage: header?.format === "IMAGE" ? ((header.example?.header_handle?.[0] as string) ?? null) : null,
        body: (comps.find((c) => c.type === "BODY")?.text as string) ?? "",
        footer: (comps.find((c) => c.type === "FOOTER")?.text as string) ?? "",
    };
};

const firstImage = (field: any): string | null => {
    try {
        const parsed = typeof field === "string" ? JSON.parse(field) : field;
        return Array.isArray(parsed) && typeof parsed[0] === "string" && parsed[0] ? parsed[0] : null;
    } catch {
        return typeof field === "string" && field.startsWith("http") ? field : null;
    }
};

const Spinner = ({ className = "h-4 w-4" }: { className?: string }) => (
    <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
);

export default function MetaWhatsAppCampaigns({ adminId }: { adminId: string }) {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    // --- UI State ---
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isTemplatePickerOpen, setIsTemplatePickerOpen] = useState(false);
    const [viewingInsights, setViewingInsights] = useState<Campaign | null>(null);
    const [detailedInsights, setDetailedInsights] = useState<DetailedInsights | null>(null);
    const [insightsLoading, setInsightsLoading] = useState(false);
    const [startingId, setStartingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
    const [confirmBusy, setConfirmBusy] = useState(false);
    const [dispatchResult, setDispatchResult] = useState<DispatchResult | null>(null);
    const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

    // --- Form State ---
    const [name, setName] = useState("");
    const [selectedTemplateId, setSelectedTemplateId] = useState("");
    const [selectedCustomerIds, setSelectedCustomerIds] = useState<Set<string>>(new Set());
    const [isSubmitting, setIsSubmitting] = useState(false);

    // --- Customer Pagination & Filter State ---
    const [customers, setCustomers] = useState<CustomerOption[]>([]);
    const [custKeyword, setCustKeyword] = useState("");
    const [debouncedCustKeyword, setDebouncedCustKeyword] = useState("");
    const [custCity, setCustCity] = useState("");
    const [custCampaign, setCustCampaign] = useState("");
    const [custLeadTemp, setCustLeadTemp] = useState("");
    const [custContactNumber, setCustContactNumber] = useState("");
    const [showCustFilters, setShowCustFilters] = useState(false);
    const [custPage, setCustPage] = useState(1);
    const [custLimit, setCustLimit] = useState(15);
    const [isLoadingCust, setIsLoadingCust] = useState(false);
    const [hasMoreCust, setHasMoreCust] = useState(false);

    // --- Template State ---
    const [verifiedTemplates, setVerifiedTemplates] = useState<any[]>([]);
    const [templatesLoading, setTemplatesLoading] = useState(false);
    const [headerMediaUrl, setHeaderMediaUrl] = useState("");
    const [metaOnlyTemplates, setMetaOnlyTemplates] = useState<any[]>([]);

    const notify = (type: "success" | "error", text: string) => setToast({ type, text });

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 4500);
        return () => clearTimeout(t);
    }, [toast]);

    // Compute selected template for preview
    const activeTemplate = verifiedTemplates.find((t) => (t.id || t._id) === selectedTemplateId);
    const activeMeta = selectedTemplateId.startsWith("meta:")
        ? metaOnlyTemplates.find((t) => `meta:${t.name}` === selectedTemplateId)
        : null;
    const mp = activeMeta ? metaParts(activeMeta) : null;

    // 1. Fetch Main Dashboard
    const loadDashboard = async () => {
        setLoading(true);
        try {
            const res = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.META_CAMPAIGNS, { credentials: "include" });
            const data = await res.json();
            if (data.success) setCampaigns(data.campaigns);
        } catch (err) {
            console.error("Failed to load campaigns", err);
            notify("error", "Could not load campaigns.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    // 2. Fetch Detailed Insights
    const loadCampaignInsights = useCallback(async (campaignId: string) => {
        setInsightsLoading(true);
        try {
            const res = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.META_CAMPAIGN_INSIGHTS(campaignId), {
                credentials: "include",
            });
            const data = await res.json();
            if (data.success) {
                setDetailedInsights({
                    campaign: data.campaign,
                    session: data.session,
                    recipientLogs: data.recipientLogs || [],
                });
            }
        } catch (err) {
            console.error("Failed to load insights", err);
            notify("error", "Could not load detailed insights.");
        } finally {
            setInsightsLoading(false);
        }
    }, []);

    const openInsights = (c: Campaign) => {
        setViewingInsights(c);
        setDetailedInsights(null);
        loadCampaignInsights(c.id);
    };

    // 3. Fetch Templates
    const loadTemplates = async () => {
        setTemplatesLoading(true);
        try {
            const crmData = await getFilteredWhatsapp("?type=whatsapp&limit=100");
            const crmTemplates = (crmData?.data || []).filter((t: any) => !t.type || t.type === "whatsapp");

            const metaRes = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.GET_META_TEMPLATES, { credentials: "include" });
            const metaData = await metaRes.json();

            const approvedMetaNames = new Set(
                (metaData.metaTemplates || [])
                    .filter((t: any) => t.status === "APPROVED")
                    .map((t: any) => t.name)
            );

            const approvedTemplates = crmTemplates.filter((t: any) => {
                const metaName = t.name.toLowerCase().replace(/[^a-z0-9_]/g, "_");
                return approvedMetaNames.has(metaName);
            });

            setVerifiedTemplates(approvedTemplates);

            const crmMetaNames = new Set(crmTemplates.map((t: any) => t.name.toLowerCase().replace(/[^a-z0-9_]/g, "_")));
            setMetaOnlyTemplates(
                (metaData.metaTemplates || []).filter((t: any) => t.status === "APPROVED" && !crmMetaNames.has(t.name))
            );
        } catch (err) {
            console.error("Failed to load templates", err);
        } finally {
            setTemplatesLoading(false);
        }
    };

    // 4. Debounce Customer Keyword
    useEffect(() => {
        if (!isCreateModalOpen) return;
        const timer = setTimeout(() => {
            setDebouncedCustKeyword(custKeyword.trim());
            setCustPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [custKeyword, isCreateModalOpen]);

    // 5. Fetch Customers (Paginated & Server-Filtered)
    const fetchCustomers = useCallback(async () => {
        if (!isCreateModalOpen) return;
        setIsLoadingCust(true);
        try {
            const query = new URLSearchParams();
            query.set("Limit", String(custLimit));
            query.set("Skip", String((custPage - 1) * custLimit));

            if (debouncedCustKeyword) query.set("Keyword", debouncedCustKeyword);
            if (custCity.trim()) query.set("City", custCity.trim());
            if (custCampaign.trim()) query.set("Campaign", custCampaign.trim());
            if (custLeadTemp) query.set("LeadTemperature", custLeadTemp);
            if (custContactNumber.trim()) query.set("ContactNumber", custContactNumber.trim());

            const res = await getFilteredCustomer(query.toString());
            const list: any[] = Array.isArray(res) ? res : res?.data || [];

            const normalized: CustomerOption[] = list.map((c) => ({
                id: c.id || c._id,
                customerName: c.customerName || c.Name || "Unnamed Customer",
                ContactNumber: c.ContactNumber || "",
                City: c.City || "",
                Campaign: c.Campaign || "",
                LeadTemperature: c.LeadTemperature || "",
            }));

            setCustomers(normalized);
            setHasMoreCust(normalized.length === custLimit);
        } catch (err) {
            console.error("Failed to load customers", err);
        } finally {
            setIsLoadingCust(false);
        }
    }, [isCreateModalOpen, custPage, custLimit, debouncedCustKeyword, custCity, custCampaign, custLeadTemp, custContactNumber]);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    const resetCustFilters = () => {
        setCustKeyword("");
        setDebouncedCustKeyword("");
        setCustCity("");
        setCustCampaign("");
        setCustLeadTemp("");
        setCustContactNumber("");
        setCustPage(1);
    };

    const activeCustFilterCount = [custCity, custCampaign, custLeadTemp, custContactNumber].filter(
        (v) => v.trim() !== ""
    ).length;

    const allPageSelected = customers.length > 0 && customers.every((c) => selectedCustomerIds.has(c.id));

    const toggleAllOnPage = () => {
        setSelectedCustomerIds((prev) => {
            const next = new Set(prev);
            customers.forEach((c) => (allPageSelected ? next.delete(c.id) : next.add(c.id)));
            return next;
        });
    };

    const handleOpenCreateModal = () => {
        setName("");
        setSelectedTemplateId("");
        setHeaderMediaUrl("");
        setSelectedCustomerIds(new Set());
        resetCustFilters();
        setShowCustFilters(false);
        loadTemplates();
        setIsCreateModalOpen(true);
    };

    const handleTemplatePicked = (templateId: string, templateName: string) => {
        if (templateId) {
            setSelectedTemplateId(templateId);
            setHeaderMediaUrl("");
        } else {
            const metaKey = `meta:${templateName}`;
            setSelectedTemplateId(metaKey);
            const m = metaOnlyTemplates.find((t) => t.name === templateName);
            setHeaderMediaUrl(m ? metaParts(m).headerImage ?? "" : "");
        }
    };

    // 6. CRUD Actions (no alert/confirm)
    const handleCreateDraft = async () => {
        if (!name.trim() || !selectedTemplateId) {
            return notify("error", "Please provide a campaign name and select a verified template.");
        }
        if (selectedCustomerIds.size === 0) {
            return notify("error", "Please select at least one recipient.");
        }
        const needsMedia = !!activeMeta && !!mp?.headerFormat && mp.headerFormat !== "TEXT";
        if (needsMedia && !/^https?:\/\//i.test(headerMediaUrl.trim())) {
            return notify("error", "Enter a public https link for the template's media header.");
        }

        setIsSubmitting(true);
        try {
            const res = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.META_CAMPAIGNS, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    name: name.trim(),
                    ...(activeMeta
                        ? {
                              templateName: activeMeta.name,
                              ...(needsMedia ? { headerMediaUrl: headerMediaUrl.trim(), headerFormat: mp!.headerFormat } : {}),
                          }
                        : { templateId: selectedTemplateId }),
                    targetIds: Array.from(selectedCustomerIds),
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.success === false) {
                return notify("error", data.message || "Could not create the campaign draft.");
            }
            setIsCreateModalOpen(false);
            notify("success", `Campaign draft "${name.trim()}" created.`);
            loadDashboard();
        } catch {
            notify("error", "Could not create the campaign draft. Check your connection and try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const requestStartCampaign = (c: Campaign) => {
        const count = Array.isArray(c.targetIds) ? c.targetIds.length : 0;
        setConfirmDialog({
            title: `Start "${c.name}"?`,
            description: `This will immediately submit WhatsApp template messages${count > 0 ? ` for ${count} recipient${count === 1 ? "" : "s"}` : ""} to Meta. This action cannot be undone.`,
            confirmLabel: "Start Campaign",
            tone: "primary",
            onConfirm: async () => {
                setStartingId(c.id);
                try {
                    const res = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.START_META_CAMPAIGN(c.id), {
                        method: "POST",
                        credentials: "include",
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || data.success === false) {
                        notify("error", data.message || "Failed to start campaign.");
                    } else {
                        const debugArr: any[] = Array.isArray(data.debug) ? data.debug : [];
                        const queuedCount = debugArr.length > 0
                            ? debugArr.filter((d) => !d.skipped && !d.crash && !d.metaData?.error).length
                            : (data.customersFound ?? count);
                        const failedCount = debugArr.length > 0
                            ? debugArr.filter((d) => d.crash || d.metaData?.error).length
                            : 0;

                        await loadDashboard();
                        setDispatchResult({
                            campaign: { ...c, status: "COMPLETED" },
                            templateName: data.metaTemplateName || c.metaTemplateName || c.templateId.replace("meta:", ""),
                            totalRecipients: data.customersFound ?? data.targetIdsCount ?? count,
                            queuedCount,
                            failedCount,
                            dispatchedAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
                        });
                    }
                } catch {
                    notify("error", "Network error while starting campaign.");
                } finally {
                    setStartingId(null);
                }
            },
        });
    };

    const requestDeleteCampaign = (c: Campaign) => {
        setConfirmDialog({
            title: `Delete "${c.name}"?`,
            description: "This draft campaign will be permanently removed.",
            confirmLabel: "Delete Draft",
            tone: "danger",
            onConfirm: async () => {
                setDeletingId(c.id);
                try {
                    const res = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.DELETE_META_CAMPAIGN(c.id), {
                        method: "DELETE",
                        credentials: "include",
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || data.success === false) {
                        notify("error", data.message || "Failed to delete campaign.");
                    } else {
                        notify("success", `Draft "${c.name}" deleted.`);
                        await loadDashboard();
                    }
                } catch {
                    notify("error", "Network error while deleting campaign.");
                } finally {
                    setDeletingId(null);
                }
            },
        });
    };

    const executeConfirm = async () => {
        if (!confirmDialog) return;
        setConfirmBusy(true);
        try {
            await confirmDialog.onConfirm();
        } finally {
            setConfirmBusy(false);
            setConfirmDialog(null);
        }
    };

    // ==========================================
    // VIEW: INSIGHTS DASHBOARD
    // ==========================================
    if (viewingInsights) {
        const session = detailedInsights?.session || viewingInsights.sessions[0] || null;
        const logs = detailedInsights?.recipientLogs || [];
        const total = session?.totalRecipients || 0;
        const sent = session?.sent || 0;
        const delivered = session?.delivered || 0;
        const read = session?.read || 0;
        const replied = session?.replied || 0;
        const failed = session?.failed || 0;
        const pendingDelivery = Math.max(0, sent - delivered - failed);

        const pct = (part: number, base: number) => (base > 0 ? Math.round((part / base) * 100) : 0);
        const deliveryRate = session?.deliveryRate ?? pct(delivered, sent || total);
        const readRate = session?.readRate ?? pct(read, delivered || sent || total);
        const replyRate = session?.replyRate ?? pct(replied, delivered || sent || total);
        const failureRate = session?.failureRate ?? pct(failed, total);

        const funnelSteps = [
            { label: "Queued with Meta (Sent)", value: sent, rate: pct(sent, total), color: "bg-[#128C7E]" },
            { label: "Delivered", value: delivered, rate: deliveryRate, color: "bg-blue-500" },
            { label: "Read", value: read, rate: readRate, color: "bg-purple-500" },
            { label: "Replied", value: replied, rate: replyRate, color: "bg-emerald-500" },
            { label: "Failed", value: failed, rate: failureRate, color: "bg-red-500" },
        ];

        const statusBadge = (st: string) => {
            const s = (st || "").toLowerCase();
            if (s === "read") return "bg-purple-100 text-purple-700";
            if (s === "delivered") return "bg-blue-100 text-blue-700";
            if (s === "failed") return "bg-red-100 text-red-700";
            return "bg-amber-100 text-amber-800";
        };

        return (
            <div className="flex-1 flex flex-col p-6 md:p-8 bg-gray-50 text-gray-900 overflow-y-auto">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => {
                                setViewingInsights(null);
                                setDetailedInsights(null);
                            }}
                            className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors text-sm font-semibold shadow-xs cursor-pointer"
                        >
                            ← Back
                        </button>
                        <div>
                            <div className="flex items-center gap-2.5">
                                <h2 className="text-xl md:text-2xl font-bold text-gray-900">{viewingInsights.name}</h2>
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                                    {viewingInsights.status}
                                </span>
                            </div>
                            <p className="text-xs text-gray-500 font-medium mt-0.5">
                                Executed {session ? new Date(session.startedAt).toLocaleString() : "N/A"}
                                {session?.durationSec ? ` · Completed in ${session.durationSec}s` : ""}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => loadCampaignInsights(viewingInsights.id)}
                        disabled={insightsLoading}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                    >
                        {insightsLoading ? <Spinner className="h-3.5 w-3.5" /> : null}
                        Refresh Stats
                    </button>
                </div>

                {session ? (
                    <div className="space-y-6">
                        {pendingDelivery > 0 && (
                            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-xs text-amber-900">
                                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200/80 text-amber-800 font-bold">
                                    i
                                </span>
                                <div>
                                    <p className="font-bold">
                                        {pendingDelivery} message{pendingDelivery === 1 ? "" : "s"} awaiting Meta delivery confirmation
                                    </p>
                                    <p className="mt-0.5 text-amber-800/90 leading-relaxed">
                                        Meta queues messages and delivers them asynchronously (usually 10–60 seconds). Click <b>Refresh Stats</b> to see updated Delivered and Read counts as webhooks arrive.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* KPI Cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs">
                                <p className="text-gray-500 text-[11px] font-bold uppercase tracking-wider">Recipients</p>
                                <p className="mt-2 text-3xl font-black text-gray-900">{total}</p>
                                <p className="mt-1 text-[11px] text-gray-400">{sent} queued</p>
                            </div>
                            <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-xs">
                                <p className="text-blue-600 text-[11px] font-bold uppercase tracking-wider">Delivered</p>
                                <p className="mt-2 text-3xl font-black text-blue-600">{delivered}</p>
                                <p className="mt-1 text-[11px] font-semibold text-blue-500">{deliveryRate}% rate</p>
                            </div>
                            <div className="bg-white p-5 rounded-2xl border border-purple-100 shadow-xs">
                                <p className="text-purple-600 text-[11px] font-bold uppercase tracking-wider">Read</p>
                                <p className="mt-2 text-3xl font-black text-purple-600">{read}</p>
                                <p className="mt-1 text-[11px] font-semibold text-purple-500">{readRate}% rate</p>
                            </div>
                            <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-xs">
                                <p className="text-emerald-600 text-[11px] font-bold uppercase tracking-wider">Replied</p>
                                <p className="mt-2 text-3xl font-black text-emerald-600">{replied}</p>
                                <p className="mt-1 text-[11px] font-semibold text-emerald-500">{replyRate}% rate</p>
                            </div>
                            <div className="bg-red-50/40 p-5 rounded-2xl border border-red-100 shadow-xs">
                                <p className="text-red-500 text-[11px] font-bold uppercase tracking-wider">Failed</p>
                                <p className="mt-2 text-3xl font-black text-red-600">{failed}</p>
                                <p className="mt-1 text-[11px] font-semibold text-red-500">{failureRate}% rate</p>
                            </div>
                        </div>

                        {/* Delivery Funnel */}
                        <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-xs">
                            <h3 className="text-sm font-bold text-gray-900 mb-4">Delivery Funnel</h3>
                            <div className="space-y-3">
                                {funnelSteps.map((step) => (
                                    <div key={step.label} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs font-semibold">
                                            <span className="text-gray-700">{step.label}</span>
                                            <span className="text-gray-500">
                                                {step.value} <span className="text-gray-400">({step.rate}%)</span>
                                            </span>
                                        </div>
                                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                                            <div
                                                style={{ width: `${Math.min(100, step.rate)}%` }}
                                                className={`h-full rounded-full transition-all duration-500 ${step.color}`}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Recipient Delivery Log */}
                        <div className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-xs">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-bold text-gray-900">Recipient Delivery Log</h3>
                                <span className="text-xs font-medium text-gray-400">{logs.length} records</span>
                            </div>

                            {insightsLoading && logs.length === 0 ? (
                                <div className="space-y-2">
                                    {[0, 1, 2].map((i) => (
                                        <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
                                    ))}
                                </div>
                            ) : logs.length === 0 ? (
                                <p className="py-8 text-center text-xs text-gray-400">
                                    No individual message logs recorded for this session yet.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="bg-gray-50 text-gray-500">
                                                <th className="px-3 py-2.5 font-semibold rounded-l-lg">Customer</th>
                                                <th className="px-3 py-2.5 font-semibold">Phone</th>
                                                <th className="px-3 py-2.5 font-semibold">Status</th>
                                                <th className="px-3 py-2.5 font-semibold">Details</th>
                                                <th className="px-3 py-2.5 font-semibold rounded-r-lg">Sent At</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {logs.map((log) => {
                                                const isFailed = (log.status || "").toLowerCase() === "failed";
                                                return (
                                                    <tr key={log.id} className="hover:bg-gray-50/70">
                                                        <td className="px-3 py-2.5 font-semibold text-gray-900">{log.customerName}</td>
                                                        <td className="px-3 py-2.5 font-mono text-gray-600">{log.phoneKey}</td>
                                                        <td className="px-3 py-2.5 whitespace-nowrap">
                                                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadge(log.status)}`}>
                                                                {log.status === "sent" ? "Queued with Meta" : log.status}
                                                            </span>
                                                        </td>
                                                        <td
                                                            className={`px-3 py-2.5 max-w-sm leading-relaxed ${
                                                                isFailed ? "text-red-600 font-medium" : "text-gray-500"
                                                            }`}
                                                        >
                                                            {log.statusMessage || "—"}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">
                                                            {new Date(log.timestamp).toLocaleString()}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="bg-white p-10 rounded-2xl border border-gray-200 text-center">
                        <p className="text-gray-500 font-medium">No session execution data found yet.</p>
                    </div>
                )}
            </div>
        );
    }

    // ==========================================
    // VIEW: MAIN CAMPAIGN LIST
    // ==========================================
    return (
        <div className="flex-1 flex flex-col p-6 md:p-8 bg-gray-50 text-gray-900 min-h-0">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Bulk Campaigns</h2>
                    <p className="text-gray-500 text-sm font-medium mt-0.5">
                        Plan, execute, and track official Meta WhatsApp broadcasts.
                    </p>
                </div>
                <button
                    onClick={handleOpenCreateModal}
                    className="px-5 py-2.5 bg-[#128C7E] hover:bg-[#0F7A6E] text-white font-semibold text-sm rounded-xl shadow-sm transition-colors flex items-center gap-2 cursor-pointer"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M12 4v16m8-8H4" />
                    </svg>
                    New Campaign
                </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1">
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="h-44 animate-pulse rounded-2xl border border-gray-200 bg-white" />
                        ))}
                    </div>
                ) : campaigns.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-2xl border border-gray-200 border-dashed">
                        <p className="text-gray-700 font-semibold text-sm">No campaigns created yet</p>
                        <p className="text-gray-400 text-xs mt-1">Click “New Campaign” to broadcast an approved template.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-4">
                        {campaigns.map((c) => {
                            const session = c.sessions?.[0];
                            const recipientCount = session?.totalRecipients ?? (Array.isArray(c.targetIds) ? c.targetIds.length : 0);
                            const sent = session?.sent ?? 0;
                            const delivered = session?.delivered ?? 0;
                            const replied = session?.replied ?? 0;
                            const failed = session?.failed ?? 0;
                            const delRate = sent > 0 ? Math.round((delivered / sent) * 100) : 0;
                            const isStarting = startingId === c.id;
                            const isDeleting = deletingId === c.id;
                            const tplLabel = c.metaTemplateName
                                ? c.metaTemplateName
                                : c.templateId?.startsWith("meta:")
                                ? c.templateId.replace("meta:", "")
                                : "CRM Template";

                            return (
                                <div
                                    key={c.id}
                                    className="group bg-white rounded-2xl border border-gray-200/90 p-5 shadow-xs hover:shadow-md hover:border-[#25D366]/50 transition-all flex flex-col justify-between gap-4"
                                >
                                    {/* Top Row */}
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2.5">
                                                <h3 className="font-bold text-base text-gray-900 truncate">{c.name}</h3>
                                                <span
                                                    className={`shrink-0 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full ${
                                                        c.status === "COMPLETED"
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : c.status === "DRAFT"
                                                            ? "bg-amber-100 text-amber-700"
                                                            : "bg-blue-100 text-blue-700"
                                                    }`}
                                                >
                                                    {c.status}
                                                </span>
                                            </div>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                                <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] text-gray-600">
                                                    {tplLabel}
                                                </span>
                                                <span>•</span>
                                                <span>{recipientCount} recipient{recipientCount === 1 ? "" : "s"}</span>
                                                <span>•</span>
                                                <span>{new Date(c.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Mini Metrics Bar */}
                                    {session ? (
                                        <div className="rounded-xl bg-gray-50 p-3 space-y-2 border border-gray-100">
                                            <div className="grid grid-cols-4 gap-2 text-center">
                                                <div>
                                                    <p className="text-[10px] font-semibold uppercase text-gray-400">Sent</p>
                                                    <p className="text-sm font-bold text-gray-900">{sent}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-semibold uppercase text-blue-500">Delivered</p>
                                                    <p className="text-sm font-bold text-blue-600">{delivered}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-semibold uppercase text-emerald-500">Replied</p>
                                                    <p className="text-sm font-bold text-emerald-600">{replied}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[10px] font-semibold uppercase text-red-400">Failed</p>
                                                    <p className="text-sm font-bold text-red-600">{failed}</p>
                                                </div>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                                                <div
                                                    style={{ width: `${Math.min(100, delRate)}%` }}
                                                    className="h-full rounded-full bg-[#25D366] transition-all"
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="rounded-xl bg-amber-50/60 border border-amber-100 px-3 py-2.5 text-xs text-amber-800">
                                            Ready to launch. Click <b>Start Now</b> to send this campaign.
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div className="flex items-center justify-end gap-2.5 pt-1 border-t border-gray-100">
                                        {c.status === "DRAFT" ? (
                                            <>
                                                <button
                                                    onClick={() => requestDeleteCampaign(c)}
                                                    disabled={isDeleting || isStarting}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors border border-red-100 disabled:opacity-50 cursor-pointer"
                                                >
                                                    {isDeleting && <Spinner className="h-3.5 w-3.5" />}
                                                    {isDeleting ? "Deleting..." : "Delete"}
                                                </button>
                                                <button
                                                    onClick={() => requestStartCampaign(c)}
                                                    disabled={isStarting || isDeleting}
                                                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-gray-900 hover:bg-black rounded-xl transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                                                >
                                                    {isStarting && <Spinner className="h-3.5 w-3.5" />}
                                                    {isStarting ? "Sending Campaign..." : "Start Now"}
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                onClick={() => openInsights(c)}
                                                className="px-4 py-2 text-xs font-semibold text-[#128C7E] bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors border border-emerald-200/70 cursor-pointer"
                                            >
                                                View Full Insights →
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ========================================== */}
            {/* MODAL: CREATE CAMPAIGN */}
            {/* ========================================== */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center shrink-0 bg-gray-50/50 rounded-t-2xl">
                            <h2 className="text-xl font-bold text-gray-900">Create Bulk Campaign</h2>
                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="text-gray-400 hover:text-gray-800 text-2xl transition-colors cursor-pointer"
                            >
                                ×
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 flex flex-col md:flex-row gap-8 bg-gray-50/30">
                            {/* Left Column: Form & Customers */}
                            <div className="flex-1 space-y-6">
                                {/* Name */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                                        Campaign Name *
                                    </label>
                                    <input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="e.g. Diwali Sale 2026"
                                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#25D366] focus:ring-2 focus:ring-[#25D366]/20 transition-all shadow-sm"
                                    />
                                </div>

                                {/* Template Selection via MetaWhatsAppTemplatePicker */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                                        Template (Meta Verified) *
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setIsTemplatePickerOpen(true)}
                                        className="w-full flex items-center justify-between bg-white border border-gray-200 hover:border-[#25D366] rounded-xl px-4 py-3 text-sm text-left outline-none focus:border-[#25D366] focus:ring-2 focus:ring-[#25D366]/20 transition-all shadow-sm cursor-pointer"
                                    >
                                        {activeTemplate ? (
                                            <span className="flex items-center gap-2 min-w-0">
                                                <span className="truncate font-semibold text-gray-900">{activeTemplate.name}</span>
                                                <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                                                    Approved
                                                </span>
                                            </span>
                                        ) : activeMeta ? (
                                            <span className="flex items-center gap-2 min-w-0">
                                                <span className="truncate font-semibold text-gray-900">
                                                    {activeMeta.name.replace(/_/g, " ")}
                                                </span>
                                                <span className="shrink-0 rounded-md bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-700">
                                                    Meta
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 font-medium">
                                                {templatesLoading ? "Loading templates..." : "Choose an Approved Template..."}
                                            </span>
                                        )}
                                        <span className="ml-2 shrink-0 text-xs font-semibold text-[#128C7E]">
                                            {selectedTemplateId ? "Change" : "Browse"}
                                        </span>
                                    </button>

                                    {mp && mp.headerFormat && mp.headerFormat !== "TEXT" && (
                                        <div className="mt-3">
                                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                                                {mp.headerFormat.charAt(0) + mp.headerFormat.slice(1).toLowerCase()} header link *
                                            </label>
                                            <input
                                                value={headerMediaUrl}
                                                onChange={(e) => setHeaderMediaUrl(e.target.value)}
                                                placeholder="https://..."
                                                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#25D366] focus:ring-2 focus:ring-[#25D366]/20 transition-all shadow-sm"
                                            />
                                            <p className="mt-1.5 text-xs text-gray-500">
                                                This template needs a public link to its {mp.headerFormat.toLowerCase()}.
                                                {mp.headerImage ? " It is prefilled with Meta's sample image; replace it with your own." : ""}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* Customer Selection with Server Filters & Pagination */}
                                <div className="flex flex-col">
                                    <div className="flex justify-between items-end mb-2">
                                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">
                                            Recipients ({selectedCustomerIds.size} Selected)
                                        </label>
                                        <div className="flex items-center gap-3">
                                            {customers.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={toggleAllOnPage}
                                                    className="text-xs font-bold text-[#128C7E] hover:underline cursor-pointer"
                                                >
                                                    {allPageSelected ? "Deselect page" : "Select page"}
                                                </button>
                                            )}
                                            {selectedCustomerIds.size > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedCustomerIds(new Set())}
                                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                                                >
                                                    Clear
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Search & Filter Bar */}
                                    <div className="space-y-2.5 rounded-t-xl border border-gray-200 bg-gray-50/70 p-3 shadow-sm">
                                        <div className="flex flex-col gap-2 sm:flex-row">
                                            <div className="relative flex-1">
                                                <svg
                                                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                                                    fill="none"
                                                    viewBox="0 0 24 24"
                                                    stroke="currentColor"
                                                    strokeWidth={2}
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                                                    />
                                                </svg>
                                                <input
                                                    type="text"
                                                    value={custKeyword}
                                                    onChange={(e) => setCustKeyword(e.target.value)}
                                                    placeholder="Search by name, location, keyword..."
                                                    className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#25D366] focus:ring-2 focus:ring-[#25D366]/20"
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setShowCustFilters((prev) => !prev)}
                                                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                                                    showCustFilters || activeCustFilterCount > 0
                                                        ? "border-[#128C7E] bg-emerald-50 text-[#128C7E]"
                                                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                                                }`}
                                            >
                                                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                                </svg>
                                                Filters
                                                {activeCustFilterCount > 0 && (
                                                    <span className="rounded-full bg-[#128C7E] px-1.5 py-0.2 text-[11px] text-white">
                                                        {activeCustFilterCount}
                                                    </span>
                                                )}
                                            </button>
                                        </div>

                                        {showCustFilters && (
                                            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                                                <input
                                                    type="text"
                                                    value={custContactNumber}
                                                    onChange={(e) => {
                                                        setCustContactNumber(e.target.value);
                                                        setCustPage(1);
                                                    }}
                                                    placeholder="Phone / Contact Number"
                                                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-[#25D366]"
                                                />
                                                <input
                                                    type="text"
                                                    value={custCity}
                                                    onChange={(e) => {
                                                        setCustCity(e.target.value);
                                                        setCustPage(1);
                                                    }}
                                                    placeholder="City"
                                                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-[#25D366]"
                                                />
                                                <input
                                                    type="text"
                                                    value={custCampaign}
                                                    onChange={(e) => {
                                                        setCustCampaign(e.target.value);
                                                        setCustPage(1);
                                                    }}
                                                    placeholder="Campaign"
                                                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-[#25D366]"
                                                />
                                                <select
                                                    value={custLeadTemp}
                                                    onChange={(e) => {
                                                        setCustLeadTemp(e.target.value);
                                                        setCustPage(1);
                                                    }}
                                                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-[#25D366]"
                                                >
                                                    <option value="">All Lead Temperatures</option>
                                                    <option value="hot">Hot</option>
                                                    <option value="warm">Warm</option>
                                                    <option value="cold">Cold</option>
                                                </select>

                                                {activeCustFilterCount > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={resetCustFilters}
                                                        className="text-left text-xs font-medium text-[#128C7E] hover:underline sm:col-span-2 cursor-pointer"
                                                    >
                                                        Reset all filters
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Paginated Customer List */}
                                    <div className="h-[260px] overflow-y-auto border-x border-gray-200 bg-white p-2 shadow-sm">
                                        {isLoadingCust ? (
                                            <div className="space-y-2 p-1">
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                    <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100" />
                                                ))}
                                            </div>
                                        ) : customers.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center py-10 text-center">
                                                <p className="text-sm font-medium text-gray-700">No customers found</p>
                                                <p className="mt-1 text-xs text-gray-500">Try adjusting your search keyword or filters.</p>
                                            </div>
                                        ) : (
                                            <ul className="space-y-1">
                                                {customers.map((c) => {
                                                    const checked = selectedCustomerIds.has(c.id);
                                                    return (
                                                        <li key={c.id}>
                                                            <label
                                                                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 transition ${
                                                                    checked
                                                                        ? "border-indigo-300 bg-indigo-50/60"
                                                                        : "border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50"
                                                                }`}
                                                            >
                                                                <div className="flex min-w-0 items-center gap-3">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={checked}
                                                                        onChange={(e) => {
                                                                            const next = new Set(selectedCustomerIds);
                                                                            if (e.target.checked) next.add(c.id);
                                                                            else next.delete(c.id);
                                                                            setSelectedCustomerIds(next);
                                                                        }}
                                                                        className="h-4 w-4 cursor-pointer rounded border-gray-300 bg-gray-100 text-indigo-600 focus:ring-indigo-600 focus:ring-offset-0"
                                                                    />
                                                                    <div className="min-w-0">
                                                                        <p className="truncate text-sm font-semibold text-gray-900">{c.customerName}</p>
                                                                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-gray-500">
                                                                            {c.ContactNumber && c.ContactNumber !== "Forbidden" && <span>{c.ContactNumber}</span>}
                                                                            {c.City && <span>• {c.City}</span>}
                                                                            {c.Campaign && <span>• {c.Campaign}</span>}
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {c.LeadTemperature && (
                                                                    <span
                                                                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                                                                            c.LeadTemperature.toLowerCase() === "hot"
                                                                                ? "bg-red-50 text-red-700"
                                                                                : c.LeadTemperature.toLowerCase() === "warm"
                                                                                    ? "bg-amber-50 text-amber-700"
                                                                                    : "bg-sky-50 text-sky-700"
                                                                        }`}
                                                                    >
                                                                        {c.LeadTemperature}
                                                                    </span>
                                                                )}
                                                            </label>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}
                                    </div>

                                    {/* Pagination Footer */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-xl border border-gray-200 bg-gray-50 px-4 py-2.5 shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs font-medium text-gray-500">Page {custPage}</span>
                                            <div className="flex items-center gap-1.5">
                                                <label className="text-xs text-gray-500">Per page:</label>
                                                <select
                                                    value={custLimit}
                                                    disabled={isLoadingCust}
                                                    onChange={(e) => {
                                                        setCustLimit(Number(e.target.value));
                                                        setCustPage(1);
                                                    }}
                                                    className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 outline-none focus:border-[#25D366] disabled:opacity-50"
                                                >
                                                    {CUST_LIMIT_OPTIONS.map((opt) => (
                                                        <option key={opt} value={opt}>
                                                            {opt}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={custPage === 1 || isLoadingCust}
                                                onClick={() => setCustPage((p) => Math.max(1, p - 1))}
                                                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                            >
                                                Previous
                                            </button>
                                            <button
                                                type="button"
                                                disabled={!hasMoreCust || isLoadingCust}
                                                onClick={() => setCustPage((p) => p + 1)}
                                                className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#20bd5a] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: Template Preview */}
                            <div className="w-full md:w-80 shrink-0 flex flex-col">
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                                    Message Preview
                                </label>
                                <div
                                    className="flex-1 bg-[#efeae2] border border-gray-200 rounded-2xl p-4 shadow-inner relative"
                                    style={{
                                        backgroundImage: "radial-gradient(circle, rgba(0,0,0,0.04) 1px, transparent 1px)",
                                        backgroundSize: "16px 16px",
                                    }}
                                >
                                    {mp ? (
                                        <div className="bg-white rounded-2xl rounded-tl-sm p-1.5 shadow-sm inline-block w-full">
                                            {mp.headerFormat === "IMAGE" && (headerMediaUrl || mp.headerImage) && (
                                                <div className="w-full h-32 bg-gray-100 rounded-xl mb-2 overflow-hidden">
                                                    <img
                                                        src={headerMediaUrl || (mp.headerImage as string)}
                                                        alt="Template header"
                                                        referrerPolicy="no-referrer"
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            )}
                                            {mp.headerText && (
                                                <p className="px-1.5 pb-1 text-[14px] font-bold text-gray-900">{mp.headerText}</p>
                                            )}
                                            <div className="px-1.5 pb-1 text-[13px] text-gray-800 whitespace-pre-wrap leading-relaxed break-words">
                                                {mp.body.replace(/\{\{.+?\}\}/g, "[Customer Name]")}
                                            </div>
                                            {mp.footer && <p className="px-1.5 pb-1 text-[11px] text-gray-400">{mp.footer}</p>}
                                        </div>
                                    ) : activeTemplate ? (
                                        <div className="bg-white rounded-2xl rounded-tl-sm p-1.5 shadow-sm inline-block w-full">
                                            {activeTemplate.whatsappMediaType === "image" && firstImage(activeTemplate.whatsappImage) && (
                                                <div className="w-full h-32 bg-gray-100 rounded-xl mb-2 flex items-center justify-center overflow-hidden">
                                                    <img
                                                        src={firstImage(activeTemplate.whatsappImage) as string}
                                                        alt="Template header"
                                                        referrerPolicy="no-referrer"
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            )}
                                            {activeTemplate.whatsappMediaType === "document" && (
                                                <div className="w-full bg-gray-100 rounded-xl p-3 flex items-center gap-2 mb-2">
                                                    <span className="p-2 bg-indigo-100 text-indigo-500 rounded-lg">
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth="2"
                                                                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                                                            />
                                                        </svg>
                                                    </span>
                                                    <span className="text-xs font-semibold text-gray-700 truncate">Document Attached</span>
                                                </div>
                                            )}
                                            <div className="px-1.5 pb-1 text-[13px] text-gray-800 whitespace-pre-wrap leading-relaxed break-words">
                                                {activeTemplate.body.replace(/\{\{.+?\}\}/g, "[Customer Name]")}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-center p-4">
                                            <p className="text-sm text-gray-400 font-medium">
                                                Select a verified template to see the preview here.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-100 flex justify-end gap-3 shrink-0 bg-white rounded-b-2xl">
                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="px-5 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateDraft}
                                disabled={isSubmitting}
                                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold bg-[#128C7E] hover:bg-[#0F7A6E] text-white rounded-xl disabled:opacity-50 shadow-md transition-all cursor-pointer"
                            >
                                {isSubmitting && <Spinner className="h-4 w-4" />}
                                {isSubmitting ? "Saving Draft..." : "Create Campaign Draft"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Template Picker Modal */}
            <MetaWhatsAppTemplatePicker
                isOpen={isTemplatePickerOpen}
                onClose={() => setIsTemplatePickerOpen(false)}
                onSend={handleTemplatePicked}
            />

            {/* Confirmation Dialog */}
            {confirmDialog && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
                    onClick={() => !confirmBusy && setConfirmDialog(null)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-base font-bold text-gray-900">{confirmDialog.title}</h3>
                        <p className="mt-2 text-sm text-gray-600 leading-relaxed">{confirmDialog.description}</p>
                        <div className="mt-6 flex justify-end gap-2.5">
                            <button
                                type="button"
                                disabled={confirmBusy}
                                onClick={() => setConfirmDialog(null)}
                                className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={confirmBusy}
                                onClick={executeConfirm}
                                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-xs disabled:opacity-60 cursor-pointer ${
                                    confirmDialog.tone === "danger"
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-[#128C7E] hover:bg-[#0F7A6E]"
                                }`}
                            >
                                {confirmBusy && <Spinner className="h-4 w-4" />}
                                {confirmBusy ? "Please wait..." : confirmDialog.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Dispatch Success Dialog */}
            {dispatchResult && (
                <div
                    className="fixed inset-0 z-[75] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
                    onClick={() => setDispatchResult(null)}
                >
                    <div
                        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Top Banner */}
                        <div className="bg-gradient-to-r from-[#128C7E] to-[#25D366] px-6 py-5 text-white">
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 ring-4 ring-white/15">
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                </span>
                                <div className="min-w-0">
                                    <h3 className="text-lg font-bold">Campaign Submitted to Meta</h3>
                                    <p className="truncate text-xs text-white/90">
                                        {dispatchResult.campaign.name} · {dispatchResult.dispatchedAt}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 space-y-5">
                            {/* Summary Metrics */}
                            <div className="grid grid-cols-3 gap-3">
                                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-center">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Recipients</p>
                                    <p className="mt-1 text-2xl font-black text-gray-900">{dispatchResult.totalRecipients}</p>
                                </div>
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-center">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Queued</p>
                                    <p className="mt-1 text-2xl font-black text-emerald-700">{dispatchResult.queuedCount}</p>
                                </div>
                                <div className="rounded-xl border border-red-100 bg-red-50/60 p-3.5 text-center">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-red-600">Failed</p>
                                    <p className="mt-1 text-2xl font-black text-red-600">{dispatchResult.failedCount}</p>
                                </div>
                            </div>

                            {/* Template Info */}
                            <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-2.5 text-xs">
                                <span className="font-medium text-gray-500">Template used</span>
                                <span className="font-mono font-semibold text-gray-800">{dispatchResult.templateName}</span>
                            </div>

                            {/* Highlighted Meta Delivery Pending Alert */}
                            <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
                                <div className="flex items-start gap-3">
                                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400/30 text-amber-800">
                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </span>
                                    <div className="text-xs leading-relaxed text-amber-950">
                                        <p className="font-bold text-amber-900">Delivery is being processed by Meta</p>
                                        <p className="mt-1 text-amber-900/90">
                                            Your messages have been accepted and queued by WhatsApp Cloud API. Actual delivery to customer phones takes <b>10–60 seconds</b> (or longer for large lists).
                                        </p>
                                        <p className="mt-1 text-amber-900/90">
                                            Seeing <b>0 Delivered</b> right now is completely normal — Delivered, Read, and Reply counts will update automatically as Meta sends webhook confirmations.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 bg-gray-50/70 px-6 py-4">
                            <button
                                type="button"
                                onClick={() => setDispatchResult(null)}
                                className="rounded-xl bg-white border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const target = dispatchResult.campaign;
                                    setDispatchResult(null);
                                    openInsights(target);
                                }}
                                className="rounded-xl bg-[#128C7E] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#0F7A6E] cursor-pointer"
                            >
                                View Campaign Insights →
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification */}
            {toast && (
                <div
                    role="status"
                    className={`fixed bottom-6 right-6 z-[80] max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-xl ${
                        toast.type === "success" ? "bg-gray-900 text-white" : "bg-red-600 text-white"
                    }`}
                >
                    {toast.text}
                </div>
            )}
        </div>
    );
}