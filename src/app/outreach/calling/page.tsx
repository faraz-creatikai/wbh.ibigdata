"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import toast, { Toaster } from "react-hot-toast"
import {
    Search,
    Phone,
    PhoneCall,
    PhoneOff,
    Mail,
    History,
    Clock,
    PhoneOutgoing,
    PhoneMissed,
    Loader2,
    Bot,
    RefreshCcw,
    FileText,
    Volume2,
    ArrowLeft,
    PanelLeftClose,
    PanelLeftOpen,
    Mic,
    Send,
    Square,
    Settings2,
    X,
    CheckCircle2,
    AlertCircle,
    PhoneForwarded,
    Timer,
    Users,
    Check,
    ChevronDown,
    Webhook,
    PhoneIncoming,
    ChevronLeft,
    ChevronRight,
    SlidersHorizontal,
    BarChart3,
    Wallet,
} from "lucide-react"

import { getFilteredCustomer } from "@/store/customer"
import {
    getOutreachAgents,
    getOutreachVoices,
    startOutreachCall,
    getOutreachCalls,
    updateOutreachAgent,
} from "@/store/outreachcalling/outreachcalling"
import {
    OutreachCallLog,
    OutreachCallMode,
    OutreachTranscriptTurn,
    OutreachVoice,
    OutreachVoiceAgent,
    getEndKind,
} from "@/store/outreachcalling/outreachcalling.interface"
import {
    COUNTRY_CODES,
    DEFAULT_COUNTRY_CODE,
    isoToFlagEmoji,
} from "@/app/utils/countryCodes"
import { LeadBadges, LeadTrackingBar, useLeadTracking } from "@/app/component/outreach/LeadTracking"
import { CallDetailsModal } from "@/app/component/outreach/calling/CallDetails"

// =====================================================================
// CUSTOMER LIST PAGINATION
// =====================================================================
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100]   // "Rows" dropdown
const DEFAULT_PAGE_SIZE = 20                  // sent as `Limit`
const SEARCH_DEBOUNCE_MS = 400                // wait after typing before calling the API

// Filters supported by GET /customer (getCustomer controller). Each key is the query param name.
const FILTER_FIELDS: { key: string; label: string; options?: string[] }[] = [
    { key: "Campaign", label: "Campaign" },
    { key: "CustomerType", label: "Customer type" },
    { key: "LeadTemperature", label: "Lead temperature", options: ["hot", "warm", "cold"] },
    { key: "LeadType", label: "Lead type" },
    { key: "StatusType", label: "Status" },
    { key: "City", label: "City" },
    { key: "Location", label: "Location" },
    { key: "User", label: "Assigned to" },
]
const EMPTY_FILTERS = {
    Campaign: "", CustomerType: "", LeadTemperature: "", LeadType: "", StatusType: "",
    City: "", Location: "", User: "",
    StartDate: "", EndDate: "",
    favouritesOnly: false,
}
type CustomerFilters = typeof EMPTY_FILTERS
type SearchFieldType = "All" | "Name" | "Campaign" | "Phone"
const BOTTOM_GAP = 0

// =====================================================================
// BULK CALLING LIMIT  <-- change this number to allow more customers per bulk call
// =====================================================================
const BULK_CALL_LIMIT = 3

// =====================================================================
// VOICE LIST ORDER  <-- voices in the header's voice picker show in this order
// =====================================================================
// Write each as "Name" or "Name|language". Voices not listed follow in API order.
const VOICE_ORDER = ["Simran|hi", "Priya M1", "Anika M1", "Riya M1", "Kavya M1"]
const voiceRank = (v: OutreachVoice) => {
    const i = VOICE_ORDER.findIndex((e) => {
        const [name, lang] = e.split("|").map((x) => x.trim().toLowerCase())
        return v.name.toLowerCase() === name && (!lang || v.language.toLowerCase() === lang)
    })
    return i === -1 ? VOICE_ORDER.length : i
}
const sortVoices = (list: OutreachVoice[]) => [...list].sort((a, b) => voiceRank(a) - voiceRank(b))

const formatTalkTime = (seconds: number) => {
    if (!seconds || seconds <= 0) return "0s"
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m ${s}s`
    return `${s}s`
}

const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, "0")
    const s = (sec % 60).toString().padStart(2, "0")
    return `${m}:${s}`
}

// =====================================================================
// WHATSAPP AVAILABILITY GUESS (syntax check only, not live account verification)
// =====================================================================
const getPhoneEligibility = (cc?: string | null, num?: string): "valid" | "invalid" | null => {
    if (!num || num === "Forbidden") return null
    const cleanNum = num.replace(/\D/g, "")
    if (!cleanNum) return null

    // Country code defaults to "91" when unset/empty
    const cleanCc = (cc ?? "").replace(/\D/g, "") || "91"

    // India (+91): exact 10-digit subscriber number starting with 6, 7, 8, or 9
    if (cleanCc === "91") {
        return /^[6-9]\d{9}$/.test(cleanNum) ? "valid" : "invalid"
    }

    // International E.164 (CC + subscriber number): 8 to 15 total digits, subscriber at least 6 digits
    const totalDigits = cleanCc.length + cleanNum.length
    return cleanNum.length >= 6 && totalDigits >= 8 && totalDigits <= 15 ? "valid" : "invalid"
}

const WhatsAppBadge = ({ status }: { status: "valid" | "invalid" | null }) => {
    if (status === "valid") {
        return (
            <span
                title="Valid mobile format — potentially on WhatsApp (account not verified)"
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/80 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700"
            >
                <svg className="h-3 w-3 fill-current opacity-85" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.15.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.14-.3.3-.13.59.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z" />
                </svg>
                WA Likely
            </span>
        )
    }
    if (status === "invalid") {
        return (
            <span
                title="Landline or invalid mobile syntax — cannot receive WhatsApp"
                className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-medium text-amber-700"
            >
                Invalid Format
            </span>
        )
    }
    return null
}

const Avatar = ({
    name,
    className = "w-10 h-10 text-sm",
}: {
    name: string
    className?: string
}) => {
    const initials = (name || "?")
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    const colors = [
        ["#e0f2fe", "var(--color-primary)"],
        ["#fce7f3", "#db2777"],
        ["#d1fae5", "#059669"],
        ["#ede9fe", "#7c3aed"],
        ["#fef3c7", "#d97706"],
    ]
    const idx = (name?.charCodeAt(0) ?? 0) % colors.length
    const [bg, fg] = colors[idx]
    return (
        <div
            className={`${className} rounded-xl flex items-center justify-center font-bold shrink-0 shadow-2xs`}
            style={{ background: bg, color: fg }}
        >
            {initials}
        </div>
    )
}

export default function OutreachCallingPage() {
    // Customers state (matching your Sarvam calling page)
    const [customers, setCustomers] = useState<any[]>([])
    const [isCustomersLoading, setIsCustomersLoading] = useState(true)
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const selectedIdRef = useRef<string | null>(null)

    const [searchQuery, setSearchQuery] = useState("")
    const [searchField, setSearchField] = useState<"All" | "Name" | "Campaign" | "Phone">("All")
    const [isListCollapsed, setIsListCollapsed] = useState(false)

    // Server-side pagination, search & filters
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
    const [hasNext, setHasNext] = useState(false)
    const [debouncedQuery, setDebouncedQuery] = useState("")
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [filters, setFilters] = useState<CustomerFilters>(EMPTY_FILTERS)
    const [appliedFilters, setAppliedFilters] = useState<CustomerFilters>(EMPTY_FILTERS)
    // Every customer ever loaded, by id, so the open customer and the bulk-call picks
    // survive page / search / filter changes.
    const [knownCustomers, setKnownCustomers] = useState<Record<string, any>>({})
    const genRef = useRef(0)            // bumps per request so stale responses are ignored
    const lastQueryKeyRef = useRef("")

    // --- Outreach history tracking (badges + "skip already contacted" filter) ---
    const lt = useLeadTracking(customers.map((c: any) => String(c._id || c.id)))
    const shownCustomers = lt.filter(customers, (c: any) => String(c._id || c.id))
    const [historyOpen, setHistoryOpen] = useState(false)

    // App-shell height fitting
    const rootRef = useRef<HTMLDivElement>(null)
    const [rootHeight, setRootHeight] = useState<number | null>(null)
    const listScrollRef = useRef<HTMLDivElement>(null)
    const listScrollTopRef = useRef(0)
    const rightScrollRef = useRef<HTMLDivElement>(null)

    // Agents & Voices
    const [agents, setAgents] = useState<OutreachVoiceAgent[]>([])
    const [voices, setVoices] = useState<OutreachVoice[]>([])
    const [selectedAgentId, setSelectedAgentId] = useState<string>("")
    const [callMode, setCallMode] = useState<OutreachCallMode>("AI")
    const [isAgentsLoading, setIsAgentsLoading] = useState(true)

    // Agent & voice switcher (header)
    const [switcherOpen, setSwitcherOpen] = useState(false)
    const [switcherTab, setSwitcherTab] = useState<"agent" | "voice">("agent")
    const [pendingAgentId, setPendingAgentId] = useState("")
    const [pendingVoiceId, setPendingVoiceId] = useState("")
    const [voiceQuery, setVoiceQuery] = useState("")
    const [applying, setApplying] = useState(false)

    // Header settings menu
    const [menuOpen, setMenuOpen] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)
    const filterWrapRef = useRef<HTMLDivElement>(null)

    // Bulk calling
    const [bulkMode, setBulkMode] = useState(false)
    const [bulkIds, setBulkIds] = useState<string[]>([])
    const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)
    const [bulkStarting, setBulkStarting] = useState(false)

    // Selected customer's call logs
    const [customerCallLogs, setCustomerCallLogs] = useState<OutreachCallLog[]>([])
    const [isLogsLoading, setIsLogsLoading] = useState(false)
    const [logsLoadedFor, setLogsLoadedFor] = useState<string | null>(null)
    const [logFilter, setLogFilter] = useState<"all" | "completed" | "failed">("all")
    const [viewingCall, setViewingCall] = useState<OutreachCallLog | null>(null)

    // Active WebSocket Call State
    const [startingCall, setStartingCall] = useState(false)
    const [activeCall, setActiveCall] = useState<OutreachCallLog | null>(null)
    const [socketStatus, setSocketStatus] = useState<"IDLE" | "CONNECTING" | "CONNECTED" | "ENDED">("IDLE")
    const [liveTranscript, setLiveTranscript] = useState<OutreachTranscriptTurn[]>([])
    const [textInput, setTextInput] = useState("")
    const [isAssistantSpeaking, setIsAssistantSpeaking] = useState(false)
    const [isRecording, setIsRecording] = useState(false)
    const [elapsedSec, setElapsedSec] = useState(0)

    // Refs for WebSocket, Audio & Timer
    const wsRef = useRef<WebSocket | null>(null)
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const mediaRecorderRef = useRef<MediaRecorder | null>(null)
    const audioChunksRef = useRef<Blob[]>([])
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
    const transcriptEndRef = useRef<HTMLDivElement | null>(null)

    const selectedAgent = useMemo(
        () => agents.find((a) => a.id === selectedAgentId) || null,
        [agents, selectedAgentId]
    )

    const getVoiceName = (voiceId?: string) => {
        if (!voiceId) return "Default Voice"
        const found = voices.find((v) => v.id === voiceId)
        return found ? found.name : voiceId
    }
    const getVoiceMeta = (voiceId?: string) => {
        const found = voices.find((v) => v.id === voiceId)
        return found ? `${found.language} · ${found.model}` : ""
    }
    const callLive = socketStatus === "CONNECTED" || socketStatus === "CONNECTING"

    // Close the outreach-history popover on outside click / Esc
    // (clicks inside the Channel overview modal, which is a portal, must not close it)
    useEffect(() => {
        if (!historyOpen) return
        const inDialog = (t: EventTarget | null) => !!(t as HTMLElement)?.closest?.('[role="dialog"]')
        const out = (e: MouseEvent) => {
            if (!filterWrapRef.current?.contains(e.target as Node) && !inDialog(e.target)) setHistoryOpen(false)
        }
        const esc = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !document.querySelector('[aria-label="Channel overview"]')) setHistoryOpen(false)
        }
        document.addEventListener("mousedown", out)
        document.addEventListener("keydown", esc)
        return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc) }
    }, [historyOpen])

    // Close the settings menu on outside click / Esc
    useEffect(() => {
        if (!menuOpen) return
        const out = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false) }
        const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false) }
        document.addEventListener("mousedown", out)
        document.addEventListener("keydown", esc)
        return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc) }
    }, [menuOpen])

    // Close the filter dropdown on outside click / Esc
    useEffect(() => {
        if (!filtersOpen) return
        const out = (e: MouseEvent) => { if (!filterWrapRef.current?.contains(e.target as Node)) setFiltersOpen(false) }
        const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setFiltersOpen(false) }
        document.addEventListener("mousedown", out)
        document.addEventListener("keydown", esc)
        return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc) }
    }, [filtersOpen])

    // Fit app shell to viewport
    useEffect(() => {
        const fit = () => {
            const el = rootRef.current
            if (!el) return
            const top = el.getBoundingClientRect().top + window.scrollY
            let below = BOTTOM_GAP
            let node: HTMLElement | null = el.parentElement
            while (node && node !== document.body) {
                below += parseFloat(getComputedStyle(node).paddingBottom) || 0
                node = node.parentElement
            }
            setRootHeight(Math.max(460, Math.floor(window.innerHeight - top - below)))
        }
        fit()
        window.addEventListener("resize", fit)
        window.addEventListener("orientationchange", fit)
        return () => {
            window.removeEventListener("resize", fit)
            window.removeEventListener("orientationchange", fit)
        }
    }, [])

    // Load customers, active agents, and voices
    useEffect(() => {
        const init = async () => {
            setIsAgentsLoading(true)

            const [agentsRes, voicesRes] = await Promise.all([
                getOutreachAgents(true),
                getOutreachVoices(),
            ])

            if (agentsRes.success && agentsRes.data) {
                setAgents(agentsRes.data)
                if (agentsRes.data.length > 0) {
                    setSelectedAgentId(agentsRes.data[0].id)
                }
            }
            if (voicesRes.success && voicesRes.data) {
                setVoices(sortVoices(voicesRes.data))
            }
            setIsAgentsLoading(false)
        }

        init()
        return () => cleanupCallResources()
    }, [])

    // --- PAGINATED CUSTOMER LOADER: GET /customer?Limit=&Skip=&<filters> via getFilteredCustomer ---
    const buildCustomerParams = (pageNum: number) => {
        // Ask for ONE extra row: if it comes back there is a next page (the API doesn't expose a total).
        const params = new URLSearchParams({
            Limit: String(pageSize + 1),
            Skip: String((pageNum - 1) * pageSize),
            sort: "desc",
        })

        // Search box
        if (debouncedQuery) {
            if (searchField === "Campaign") params.set("Campaign", debouncedQuery)
            else if (searchField === "Phone") params.set("ContactNumber", debouncedQuery)
            else params.set("Keyword", debouncedQuery) // "All" and "Name"
        }

        // Filter panel (overrides the search-chip value for the same param)
        FILTER_FIELDS.forEach(({ key }) => {
            const v = String((appliedFilters as any)[key] || "").trim()
            if (v) params.set(key, v)
        })
        // Backend only applies the date range when BOTH dates are present
        if (appliedFilters.StartDate && appliedFilters.EndDate) {
            params.set("StartDate", appliedFilters.StartDate)
            params.set("EndDate", appliedFilters.EndDate)
        }
        if (appliedFilters.favouritesOnly) params.set("isFavourite", "true")

        return params.toString()
    }

    const fetchCustomerPage = async (pageNum: number) => {
        const gen = ++genRef.current
        setIsCustomersLoading(true)

        const res = await getFilteredCustomer(buildCustomerParams(pageNum))
        if (gen !== genRef.current) return // a newer request replaced this one

        setIsCustomersLoading(false)
        if (!Array.isArray(res)) {
            toast.error("Failed to load customers")
            setCustomers([])
            setHasNext(false)
            return
        }

        const rows = res.slice(0, pageSize)
        setHasNext(res.length > pageSize)
        setCustomers(rows)
        setKnownCustomers((prev) => {
            const next = { ...prev }
            rows.forEach((c: any) => { next[String(c._id || c.id)] = c })
            return next
        })
        listScrollRef.current?.scrollTo({ top: 0 })
    }

    // Debounce the search box and the filter panel
    useEffect(() => {
        const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), SEARCH_DEBOUNCE_MS)
        return () => clearTimeout(t)
    }, [searchQuery])

    useEffect(() => {
        const t = setTimeout(() => setAppliedFilters(filters), SEARCH_DEBOUNCE_MS)
        return () => clearTimeout(t)
    }, [filters])

    // Fetch whenever the page, page size, search or filters change. Any change other than
    // the page number sends you back to page 1 first.
    const queryKey = `${debouncedQuery}|${debouncedQuery ? searchField : ""}|${JSON.stringify(appliedFilters)}|${pageSize}`
    useEffect(() => {
        if (lastQueryKeyRef.current !== queryKey) {
            lastQueryKeyRef.current = queryKey
            if (page !== 1) {
                setPage(1) // this effect runs again with page 1 and fetches
                return
            }
        }
        fetchCustomerPage(page)
    }, [queryKey, page])

    const activeFilterCount =
        FILTER_FIELDS.filter(({ key }) => String((filters as any)[key] || "").trim()).length +
        (filters.StartDate && filters.EndDate ? 1 : 0) +
        (filters.favouritesOnly ? 1 : 0)
    const rangeFrom = customers.length ? (page - 1) * pageSize + 1 : 0
    const rangeTo = (page - 1) * pageSize + customers.length

    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [liveTranscript])

    const loadCustomerLogs = async (customerId: string, silent = false) => {
        if (!silent) setIsLogsLoading(true)
        const res = await getOutreachCalls({ customerId, limit: 50 })
        if (selectedIdRef.current !== customerId) return

        if (res.success && res.data) {
            setCustomerCallLogs(res.data)
        } else if (!silent) {
            toast.error(res.message || "Failed to load call logs")
        }

        setLogsLoadedFor(customerId)
        if (!silent) setIsLogsLoading(false)
    }

    useEffect(() => {
        selectedIdRef.current = selectedId
        setCustomerCallLogs([])
        setLogsLoadedFor(null)
        rightScrollRef.current?.scrollTo({ top: 0 })

        if (!selectedId) {
            setIsLogsLoading(false)
            return
        }
        loadCustomerLogs(String(selectedId))
    }, [selectedId])

    useEffect(() => {
        if (selectedId === null && listScrollRef.current) {
            listScrollRef.current.scrollTop = listScrollTopRef.current
        }
    }, [selectedId])

    const handleSelectCustomer = (id: string) => {
        listScrollTopRef.current = listScrollRef.current?.scrollTop ?? 0
        setSelectedId(id)
    }

    const SEARCH_FIELDS = ["All", "Name", "Campaign", "Phone"] as const

    const selectedCustomer = selectedId ? knownCustomers[String(selectedId)] : undefined
    const showLogsLoading = isLogsLoading || (!!selectedId && logsLoadedFor !== selectedId)

    const getFormattedPhone = (c: any) => {
        const countryInfo =
            COUNTRY_CODES.find((e) => e.code === (c?.CountryCode || DEFAULT_COUNTRY_CODE)) ||
            COUNTRY_CODES.find((e) => e.code === DEFAULT_COUNTRY_CODE)!
        const cleanCode = (countryInfo.code || "").replace(/\s/g, "")
        const cleanPhone = (c?.ContactNumber || "").replace(/\s/g, "")
        return {
            countryInfo,
            fullPhone: cleanPhone ? `+${cleanCode}${cleanPhone}` : "",
            displayPhone: cleanPhone ? `+${cleanCode} ${cleanPhone}` : "",
        }
    }

    const getTelHref = (c: any) => {
        const { fullPhone } = getFormattedPhone(c)
        return fullPhone ? `tel:${fullPhone}` : undefined
    }

    // --- WEBSOCKET & AUDIO HELPERS ---
    const cleanupCallResources = () => {
        if (timerRef.current) {
            clearInterval(timerRef.current)
            timerRef.current = null
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop()
        }
        if (audioRef.current) {
            audioRef.current.pause()
            audioRef.current = null
        }
        if (wsRef.current) {
            wsRef.current.close()
            wsRef.current = null
        }
        setIsRecording(false)
        setIsAssistantSpeaking(false)
    }

    const playBase64Audio = (base64: string, mimeType = "audio/wav") => {
        try {
            if (audioRef.current) audioRef.current.pause()
            const audio = new Audio(`data:${mimeType};base64,${base64}`)
            audioRef.current = audio
            setIsAssistantSpeaking(true)
            audio.onended = () => setIsAssistantSpeaking(false)
            audio.onerror = () => setIsAssistantSpeaking(false)
            audio.play().catch(() => setIsAssistantSpeaking(false))
        } catch {
            setIsAssistantSpeaking(false)
        }
    }

    const connectCallSocket = (wsUrl: string, callLog: OutreachCallLog) => {
        cleanupCallResources()
        setActiveCall(callLog)
        setLiveTranscript([])
        setElapsedSec(0)
        setSocketStatus("CONNECTING")

        const ws = new WebSocket(wsUrl)
        wsRef.current = ws

        ws.onopen = () => {
            setSocketStatus("CONNECTED")
            timerRef.current = setInterval(() => {
                setElapsedSec((prev) => prev + 1)
            }, 1000)
        }

        ws.onmessage = (event) => {
            try {
                const msg = JSON.parse(event.data)
                if (msg.event === "assistant_text" && msg.text) {
                    setLiveTranscript((prev) => [
                        ...prev,
                        { role: "assistant", text: msg.text, ts: new Date().toISOString() },
                    ])
                }
                if (msg.event === "user_transcript" && msg.text) {
                    setLiveTranscript((prev) => [
                        ...prev,
                        { role: "user", text: msg.text, ts: new Date().toISOString() },
                    ])
                }
                if (msg.event === "audio" && msg.data) {
                    playBase64Audio(msg.data, msg.mimeType || "audio/wav")
                }
                if (msg.event === "error") {
                    toast.error(msg.message || "Call session error")
                }
            } catch (err) {
                console.error("WS parse error:", err)
            }
        }

        ws.onclose = () => {
            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
            setSocketStatus("ENDED")
            setIsRecording(false)
            setIsAssistantSpeaking(false)
            if (selectedIdRef.current) {
                loadCustomerLogs(String(selectedIdRef.current), true)
            }
            lt.refresh() // update AI Calling badges / counts
        }

        ws.onerror = () => {
            toast.error("WebSocket connection failed")
            setSocketStatus("ENDED")
        }
    }

    const handleStartCustomerCall = async () => {
        if (!selectedCustomer) return
        if (!selectedAgentId) {
            toast.error("Please select an active voice agent first")
            return
        }

        const { fullPhone } = getFormattedPhone(selectedCustomer)
        if (!fullPhone) {
            toast.error("This customer has no contact number")
            return
        }

        const cid = String(selectedCustomer._id || selectedCustomer.id)
        setStartingCall(true)
        const res = await startOutreachCall({
            customerId: cid,
            recipientName: selectedCustomer.customerName,
            recipientPhone: fullPhone,
            agentId: selectedAgentId,
            mode: callMode,
        })
        setStartingCall(false)

        if (!res.success || !res.data) {
            toast.error(res.message || "Failed to start call")
            return
        }

        if (res.data.wsUrl) {
            toast.success(`Browser test connected for ${selectedCustomer.customerName || fullPhone}`)
            connectCallSocket(res.data.wsUrl, res.data.data)
        } else {
            toast.success(`Outbound phone call initiated to ${selectedCustomer.customerName || fullPhone}`)
            loadCustomerLogs(cid, true)
            lt.refresh() // update AI Calling badges / counts
        }
    }

    const handleSendTextTurn = (e: React.FormEvent) => {
        e.preventDefault()
        const clean = textInput.trim()
        if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return

        setLiveTranscript((prev) => [
            ...prev,
            { role: "user", text: clean, ts: new Date().toISOString() },
        ])
        wsRef.current.send(JSON.stringify({ event: "user_text", text: clean }))
        setTextInput("")
    }

    const toggleMicRecording = async () => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            toast.error("Start a call before speaking")
            return
        }

        if (isRecording && mediaRecorderRef.current) {
            mediaRecorderRef.current.stop()
            setIsRecording(false)
            return
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" })
            audioChunksRef.current = []

            recorder.ondataavailable = (ev) => {
                if (ev.data.size > 0) audioChunksRef.current.push(ev.data)
            }

            recorder.onstop = async () => {
                stream.getTracks().forEach((t) => t.stop())
                const blob = new Blob(audioChunksRef.current, { type: "audio/webm" })
                const buffer = await blob.arrayBuffer()
                const bytes = new Uint8Array(buffer)
                let binary = ""
                for (let i = 0; i < bytes.byteLength; i++) {
                    binary += String.fromCharCode(bytes[i])
                }
                const base64 = btoa(binary)

                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                    wsRef.current.send(
                        JSON.stringify({
                            event: "user_audio",
                            filename: "speech.webm",
                            mimeType: "audio/webm",
                            data: base64,
                        })
                    )
                }
            }

            mediaRecorderRef.current = recorder
            recorder.start()
            setIsRecording(true)
        } catch {
            toast.error("Microphone permission denied or unavailable")
        }
    }

    const handleHangup = () => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ event: "stop" }))
        }
        cleanupCallResources()
        setSocketStatus("ENDED")
        toast("Call ended")
    }

    // --- AGENT & VOICE SWITCHER ---
    const openSwitcher = (tab: "agent" | "voice") => {
        setPendingAgentId(selectedAgentId)
        setPendingVoiceId(selectedAgent?.ttsVoiceId || "")
        setVoiceQuery("")
        setSwitcherTab(tab)
        setSwitcherOpen(true)
    }

    const pickPendingAgent = (a: OutreachVoiceAgent) => {
        setPendingAgentId(a.id)
        setPendingVoiceId(a.ttsVoiceId || "")
    }

    const applySwitch = async () => {
        const agent = agents.find((a) => a.id === pendingAgentId)
        if (!agent) return
        setApplying(true)
        if (pendingVoiceId && pendingVoiceId !== agent.ttsVoiceId) {
            const res: any = await updateOutreachAgent(agent.id, { ttsVoiceId: pendingVoiceId })
            if (!res?.success) {
                setApplying(false)
                toast.error(res?.message || "Could not change the voice")
                return
            }
            setAgents((prev) => prev.map((a) => (a.id === agent.id ? { ...a, ttsVoiceId: pendingVoiceId } : a)))
            toast.success(`${agent.name} now uses ${getVoiceName(pendingVoiceId)}`)
        }
        setSelectedAgentId(agent.id)
        setApplying(false)
        setSwitcherOpen(false)
    }

    // --- BULK CALLING ---
    const customerKey = (c: any) => String(c._id || c.id)

    const toggleBulkMode = () => {
        if (bulkMode) {
            setBulkMode(false)
            setBulkIds([])
            return
        }
        setSelectedId(null)
        setIsListCollapsed(false)
        setBulkMode(true)
    }

    const toggleBulkCustomer = (c: any) => {
        const id = customerKey(c)
        if (bulkIds.includes(id)) {
            setBulkIds(bulkIds.filter((x) => x !== id))
            return
        }
        if (!getFormattedPhone(c).fullPhone) {
            toast.error("This customer has no contact number")
            return
        }
        if (bulkIds.length >= BULK_CALL_LIMIT) {
            toast.error(`You can bulk call up to ${BULK_CALL_LIMIT} customers at a time`)
            return
        }
        setBulkIds([...bulkIds, id])
    }

    const bulkTargets = bulkIds
        .map((id) => knownCustomers[id])
        .filter(Boolean) as any[]

    const startBulkCalls = async () => {
        if (!selectedAgentId) {
            toast.error("Please select an active voice agent first")
            return
        }
        setBulkStarting(true)
        const batchId = `bulk-${Date.now()}`
        const batchName = `Bulk call ${new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}`
        const results = await Promise.allSettled(
            bulkTargets.map((c) =>
                startOutreachCall({
                    customerId: customerKey(c),
                    recipientName: c.customerName,
                    recipientPhone: getFormattedPhone(c).fullPhone,
                    agentId: selectedAgentId,
                    mode: "AI",
                    batchId,
                    batchName,
                })
            )
        )
        const ok = results.filter((r) => r.status === "fulfilled" && (r.value as any)?.success).length
        const failed = results.length - ok
        setBulkStarting(false)
        setBulkConfirmOpen(false)
        if (ok) toast.success(`${ok} ${ok === 1 ? "call" : "calls"} started${failed ? `, ${failed} failed` : ""}`)
        else toast.error("No calls could be started")
        if (ok) {
            setBulkMode(false)
            setBulkIds([])
            if (selectedIdRef.current) loadCustomerLogs(String(selectedIdRef.current), true)
            lt.refresh() // update AI Calling badges / counts
        }
    }

    // Stats & Filtered Logs for Selected Customer
    const callStats = useMemo(() => {
        const completed = customerCallLogs.filter((l) => l.status === "COMPLETED")
        const talk = completed.reduce((sum, l) => sum + (l.durationSec || 0), 0)
        return {
            total: customerCallLogs.length,
            completed: completed.length,
            failed: customerCallLogs.filter((l) => l.status === "FAILED" || l.status === "NO_ANSWER").length,
            talk,
        }
    }, [customerCallLogs])

    const filteredLogs = useMemo(() => {
        return customerCallLogs.filter((l) => {
            if (logFilter === "completed") return l.status === "COMPLETED"
            if (logFilter === "failed") return l.status === "FAILED" || l.status === "NO_ANSWER"
            return true
        })
    }, [customerCallLogs, logFilter])

    const firstName = (selectedCustomer?.customerName || "").split(" ")[0] || "the customer"

    return (
        <div
            ref={rootRef}
            style={rootHeight ? { height: rootHeight } : undefined}
            className="h-[calc(100dvh-7rem)] flex flex-col max-w-[90rem] mx-auto w-full bg-white rounded-2xl border border-slate-200 overflow-hidden text-slate-900"
        >
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />

            {/* TOP BAR */}
            <div
                className={`${selectedCustomer ? "hidden lg:flex" : "flex"
                    } shrink-0 flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 px-4 py-3.5 border-b border-slate-200 bg-white`}
            >
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                        <img src="/taskbot.png" alt="Outreach Calling" className="h-full w-full object-contain" />
                    </div>
                    <div>
                        <h1 className="text-lg sm:text-xl font-extrabold text-[var(--color-primary)] flex items-center gap-2">
                            Customer Outreach Calling
                        </h1>
                        <p className="text-xs text-slate-500 font-medium hidden md:block">
                            Select a CRM customer to launch an AI voice agent call or view their call transcripts
                        </p>
                    </div>
                </div>

                <div className="shrink-0 flex flex-wrap gap-2 items-center">
                    {/* Agent & voice switcher (the only place to change agent or voice) */}
                    {isAgentsLoading ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                            <Loader2 size={12} className="animate-spin" /> Agent...
                        </span>
                    ) : !selectedAgent ? (
                        <Link
                            href="/outreach/calling/agents"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700"
                        >
                            <AlertCircle size={13} /> No active agent
                        </Link>
                    ) : (
                        <button
                            type="button"
                            disabled={callLive}
                            onClick={() => openSwitcher("agent")}
                            title={callLive ? "Finish the current call before switching" : "Switch agent or voice"}
                            className="group flex items-center gap-2 rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)]/50 py-1 pl-1.5 pr-2 text-left transition hover:bg-[var(--color-primary-lighter)] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                        >
                            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white p-1">
                                <img src="/taskbot.png" alt={selectedAgent.name} className="h-full w-full object-contain" />
                                <span
                                    className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${socketStatus === "CONNECTED" ? "bg-red-500 animate-pulse" : "bg-emerald-500"}`}
                                />
                            </div>
                            <div className="min-w-0 leading-tight">
                                <p className="max-w-[150px] truncate text-xs font-extrabold text-slate-900">{selectedAgent.name}</p>
                                <p className="flex max-w-[190px] items-center gap-1 truncate text-[10px] font-semibold text-slate-500">
                                    {socketStatus === "CONNECTED" ? (
                                        `On a call · ${formatTimer(elapsedSec)}`
                                    ) : (
                                        <>
                                            <Volume2 size={10} className="shrink-0" />
                                            <span className="truncate">{getVoiceName(selectedAgent.ttsVoiceId)}</span>
                                            <span>· {selectedAgent.language}</span>
                                        </>
                                    )}
                                </p>
                            </div>
                            {selectedAgent.maxCallDurationSec ? (
                                <Timer size={13} className="text-amber-600" aria-label="Auto-cut" />
                            ) : null}
                            {selectedAgent.transferNumber ? (
                                <PhoneForwarded size={13} className="text-emerald-600" aria-label="Transfer" />
                            ) : null}
                            <ChevronDown size={14} className="text-slate-400 transition group-hover:text-slate-700" />
                        </button>
                    )}
                    {/* Settings menu: agents, logs, webhook */}
                    <div ref={menuRef} className="relative">
                        <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={menuOpen}
                            onClick={() => setMenuOpen((v) => !v)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${menuOpen
                                ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)] text-[var(--color-primary)]"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]"
                                }`}
                        >
                            <Settings2 size={15} />
                            <span className="hidden sm:inline">Settings</span>
                            <ChevronDown size={13} className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} />
                        </button>

                        {menuOpen && (
                            <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                                {[
                                    { href: "/outreach/calling/agents", icon: Bot, tone: "bg-sky-50 text-sky-600", title: "Manage agents", sub: "Create and edit AI voice agents" },
                                    { href: "/outreach/calling/campaigns", icon: Users, tone: "bg-sky-50 text-sky-600", title: "Calling campaigns", sub: "Call many customers automatically" },
                                    { href: "/outreach/calling/logs", icon: History, tone: "bg-violet-50 text-violet-600", title: "All call logs", sub: "Transcripts, recordings and status" },
                                    { href: "/outreach/calling/webhook", icon: Webhook, tone: "bg-emerald-50 text-emerald-600", title: "Call follow-ups", sub: "Auto WhatsApp / email after each call" },
                                    { href: "/outreach/calling/incoming", icon: PhoneIncoming, tone: "bg-amber-50 text-amber-600", title: "Incoming calls", sub: "Forward callbacks to your own number" },
                                    { href: "/outreach/calling/usage", icon: Wallet, tone: "bg-rose-50 text-rose-600", title: "Usage and credits", sub: "Spend and remaining balances" },
                                ].map((item) => (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        role="menuitem"
                                        onClick={() => setMenuOpen(false)}
                                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50"
                                    >
                                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                                            <item.icon size={17} />
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-xs font-bold text-slate-900">{item.title}</span>
                                            <span className="block truncate text-[11px] text-slate-500">{item.sub}</span>
                                        </span>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* MAIN SPLIT WORKSPACE */}
            <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
                {/* ================= LEFT PANEL: CRM CUSTOMER LIST ================= */}
                <div
                    className={`${selectedCustomer ? "hidden" : "flex"} ${isListCollapsed ? "lg:hidden" : "lg:flex"
                        } flex-1 min-h-0 lg:flex-none w-full lg:w-[300px] xl:w-[330px] shrink-0 flex-col bg-slate-50/40 lg:border-r lg:border-slate-200`}
                >
                    <div
                        ref={filterWrapRef}
                        className="relative px-3 py-3 border-b border-slate-200 bg-white shrink-0"
                    >
                        {/* Row 1: search + filter + bulk call */}
                        <div className="flex items-center gap-2">
                            <div className="relative flex-1 min-w-0">
                                <Search
                                    size={15}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    type="text"
                                    placeholder="Search customers..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full h-9 pl-9 pr-3 rounded-xl text-sm outline-none border border-slate-200 focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-all bg-slate-50 focus:bg-white"
                                />
                            </div>

                            <button
                                type="button"
                                title="Filters"
                                aria-label="Filters"
                                aria-expanded={filtersOpen}
                                onClick={() => { setFiltersOpen((v) => !v); setHistoryOpen(false) }}
                                className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${filtersOpen || activeFilterCount
                                    ? "border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] text-[var(--color-primary)]"
                                    : "border-slate-200 bg-white text-slate-500 hover:border-[var(--color-primary-light)] hover:text-[var(--color-primary)]"
                                    }`}
                            >
                                <SlidersHorizontal size={16} />
                                {activeFilterCount > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[9px] font-bold text-white">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                title="Outreach history"
                                aria-label="Outreach history"
                                aria-expanded={historyOpen}
                                onClick={() => { setHistoryOpen((v) => !v); setFiltersOpen(false) }}
                                className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${historyOpen || lt.hide.length
                                    ? "border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] text-[var(--color-primary)]"
                                    : "border-slate-200 bg-white text-slate-500 hover:border-[var(--color-primary-light)] hover:text-[var(--color-primary)]"
                                    }`}
                            >
                                <BarChart3 size={16} />
                                {lt.hide.length > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[9px] font-bold text-white">
                                        {lt.hide.length}
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                title={bulkMode ? "Cancel bulk call" : "Bulk call"}
                                aria-label={bulkMode ? "Cancel bulk call" : "Bulk call"}
                                disabled={callLive}
                                onClick={toggleBulkMode}
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer disabled:opacity-50 ${bulkMode
                                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                                    : "border-slate-200 bg-white text-slate-500 hover:border-[var(--color-primary-light)] hover:text-[var(--color-primary)]"
                                    }`}
                            >
                                {bulkMode ? <X size={16} /> : <Users size={16} />}
                            </button>
                        </div>

                        {/* Row 2: search-in chips (single line) */}
                        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto">
                            {SEARCH_FIELDS.map((f) => (
                                <button
                                    key={f}
                                    type="button"
                                    onClick={() => setSearchField(f)}
                                    className={`shrink-0 whitespace-nowrap text-[10px] font-bold px-2.5 py-1 rounded-full transition-all border cursor-pointer ${searchField === f
                                        ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                                        : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                                        }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>

                        {bulkMode && (
                            <p className="mt-2 text-[11px] font-semibold text-[var(--color-primary)]">
                                Bulk call · pick up to {BULK_CALL_LIMIT} customers
                            </p>
                        )}

                        {lt.hide.length > 0 && (
                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--color-primary)]">
                                <span className="truncate">
                                    Hiding contacted · {lt.loading ? "checking…" : `${lt.hiddenCount} hidden`}
                                </span>
                                <button type="button" onClick={lt.clearHide} className="shrink-0 cursor-pointer text-slate-400 hover:text-slate-700">
                                    Clear
                                </button>
                            </div>
                        )}

                        {historyOpen && (
                            <div className="absolute left-3 right-3 top-full z-30 mt-1.5 rounded-xl shadow-xl lg:left-full lg:right-auto lg:top-3 lg:mt-0 lg:ml-3 lg:w-80">
                                <LeadTrackingBar lt={lt} />
                            </div>
                        )}

                        {/* Filter panel: opens to the RIGHT of the sidebar on desktop (never covers the list);
                            on mobile there is no room beside the list, so it drops down under the search row */}
                        {filtersOpen && (
                            <div className="absolute left-3 right-3 top-full z-30 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl lg:left-full lg:right-auto lg:top-3 lg:mt-0 lg:ml-3 lg:w-80">
                                <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                                    <span className="text-xs font-extrabold text-slate-900">Filters</span>
                                    {activeFilterCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setFilters(EMPTY_FILTERS)}
                                            className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                                        >
                                            Clear all
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-2.5 p-3.5 max-h-[min(50vh,22rem)] overflow-y-auto lg:max-h-[min(65vh,28rem)]">
                                    {FILTER_FIELDS.map(({ key, label, options }) => (
                                        <label key={key} className="min-w-0">
                                            <span className="mb-0.5 block text-[10px] font-bold text-slate-500">{label}</span>
                                            {options ? (
                                                <select
                                                    value={(filters as any)[key]}
                                                    onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value }))}
                                                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[var(--color-primary)] capitalize"
                                                >
                                                    <option value="">Any</option>
                                                    {options.map((o) => (
                                                        <option key={o} value={o}>{o}</option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <input
                                                    value={(filters as any)[key]}
                                                    onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value }))}
                                                    placeholder="Any"
                                                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[var(--color-primary)]"
                                                />
                                            )}
                                        </label>
                                    ))}
                                    <label className="min-w-0">
                                        <span className="mb-0.5 block text-[10px] font-bold text-slate-500">From date</span>
                                        <input
                                            type="date"
                                            value={filters.StartDate}
                                            onChange={(e) => setFilters((f) => ({ ...f, StartDate: e.target.value }))}
                                            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[var(--color-primary)]"
                                        />
                                    </label>
                                    <label className="min-w-0">
                                        <span className="mb-0.5 block text-[10px] font-bold text-slate-500">To date</span>
                                        <input
                                            type="date"
                                            value={filters.EndDate}
                                            onChange={(e) => setFilters((f) => ({ ...f, EndDate: e.target.value }))}
                                            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-[var(--color-primary)]"
                                        />
                                    </label>
                                    <label className="col-span-2 flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={filters.favouritesOnly}
                                            onChange={(e) => setFilters((f) => ({ ...f, favouritesOnly: e.target.checked }))}
                                            className="h-3.5 w-3.5 accent-[var(--color-primary)]"
                                        />
                                        Favourites only
                                    </label>
                                </div>

                                <div className="flex justify-end border-t border-slate-100 px-3.5 py-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setFiltersOpen(false)}
                                        className="rounded-lg bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] cursor-pointer"
                                    >
                                        Done
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>



                    {/* Scrollable Customer List */}
                    <div
                        ref={listScrollRef}
                        className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar"
                    >
                        {isCustomersLoading || (lt.hide.length > 0 && lt.loading && shownCustomers.length === 0) ? (
                            <div className="flex flex-col gap-2.5 p-3.5">
                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                    <div
                                        key={i}
                                        className="animate-pulse flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-100"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-slate-200 shrink-0" />
                                        <div className="flex-1">
                                            <div className="h-3 bg-slate-200 rounded w-2/3 mb-2" />
                                            <div className="h-2 bg-slate-100 rounded w-1/2" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : customers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center p-6">
                                <Search size={30} className="text-slate-300 mb-2.5" />
                                <p className="text-sm font-bold text-slate-500">No customers found</p>
                            </div>
                        ) : shownCustomers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center p-6">
                                <p className="text-sm font-bold text-slate-600">
                                    Every customer on this page was already contacted on the selected channels.
                                </p>
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Go to the next page, or{" "}
                                    <button
                                        type="button"
                                        onClick={lt.clearHide}
                                        className="cursor-pointer font-semibold text-[var(--color-primary)] hover:underline"
                                    >
                                        show them again
                                    </button>
                                    .
                                </p>
                            </div>
                        ) : (
                            <div className="p-2.5 space-y-1.5">
                                {shownCustomers.map((c: any) => {
                                    const cId = c._id || c.id
                                    const isChecked = bulkIds.includes(String(cId))
                                    const isSelected = bulkMode ? isChecked : selectedId === cId
                                    const { countryInfo, displayPhone } = getFormattedPhone(c)

                                    return (
                                        <div
                                            key={cId}
                                            onClick={() => (bulkMode ? toggleBulkCustomer(c) : handleSelectCustomer(cId))}
                                            className={`flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-all border ${isSelected
                                                ? "bg-[var(--color-primary-lighter)] border-[var(--color-primary-light)] shadow-2xs"
                                                : "bg-white border-transparent hover:border-slate-200"
                                                }`}
                                        >
                                            {bulkMode && (
                                                <span
                                                    className={`mt-2.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${isChecked
                                                        ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                                                        : "border-slate-300 bg-white"
                                                        }`}
                                                >
                                                    {isChecked && <Check size={13} strokeWidth={3} />}
                                                </span>
                                            )}
                                            <Avatar name={c.customerName} />
                                            <div className="flex-1 min-w-0">
                                                <p
                                                    className={`text-sm font-bold truncate ${isSelected ? "text-[var(--color-primary-darker)]" : "text-slate-900"
                                                        }`}
                                                >
                                                    {c.customerName || "—"}
                                                </p>
                                                <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5 flex items-center gap-1">
                                                    {displayPhone &&
                                                        isoToFlagEmoji({
                                                            iso2: countryInfo.iso2,
                                                            className: "w-[15px] h-[10px] inline-block shrink-0",
                                                        })}
                                                    <span>{displayPhone || c.Email || "No contact info"}</span>
                                                </p>
                                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                    <WhatsAppBadge status={getPhoneEligibility(c.CountryCode, c.ContactNumber)} />
                                                    {c.Campaign && (
                                                        <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 truncate max-w-full">
                                                            {c.Campaign}
                                                        </span>
                                                    )}
                                                    <LeadBadges lead={lt.leads[String(cId)]} compact />
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}

                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {(customers.length > 0 || page > 1) && (
                        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2.5">
                            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                                Rows
                                <select
                                    value={pageSize}
                                    onChange={(e) => setPageSize(Number(e.target.value))}
                                    className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-bold text-slate-700 outline-none focus:border-[var(--color-primary)] cursor-pointer"
                                >
                                    {PAGE_SIZE_OPTIONS.map((n) => (
                                        <option key={n} value={n}>{n}</option>
                                    ))}
                                </select>
                            </label>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    aria-label="Previous page"
                                    disabled={page === 1 || isCustomersLoading}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-default cursor-pointer"
                                >
                                    <ChevronLeft size={15} />
                                </button>
                                <span className="min-w-[78px] text-center text-[11px] font-bold text-slate-700">
                                    {rangeFrom ? `${rangeFrom}–${rangeTo}` : "—"}
                                    <span className="font-medium text-slate-400"> · page {page}</span>
                                </span>
                                <button
                                    type="button"
                                    aria-label="Next page"
                                    disabled={!hasNext || isCustomersLoading}
                                    onClick={() => setPage((p) => p + 1)}
                                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-default cursor-pointer"
                                >
                                    <ChevronRight size={15} />
                                </button>
                            </div>
                        </div>
                    )}

                    {bulkMode && (
                        <div className="shrink-0 border-t border-slate-200 bg-white p-3">
                            <div className="mb-2 flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-700">
                                    {bulkIds.length} of {BULK_CALL_LIMIT} selected
                                </span>
                                {bulkIds.length > 0 && (
                                    <button type="button" onClick={() => setBulkIds([])} className="font-semibold text-slate-400 hover:text-slate-700 cursor-pointer">
                                        Clear
                                    </button>
                                )}
                            </div>
                            <button
                                type="button"
                                disabled={bulkIds.length === 0 || !selectedAgentId}
                                onClick={() => setBulkConfirmOpen(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                            >
                                <PhoneCall size={14} />
                                {bulkIds.length ? `Call ${bulkIds.length} with AI` : "Select customers to call"}
                            </button>
                        </div>
                    )}
                </div>

                {/* ================= RIGHT PANEL: CALL STAGE & HISTORY ================= */}
                <div
                    className={`${selectedCustomer ? "flex" : "hidden lg:flex"
                        } flex-1 min-w-0 min-h-0 flex-col bg-slate-50/50`}
                >
                    {!selectedCustomer ? (
                        <div className="flex flex-1 flex-col items-center justify-center text-center p-8">
                            <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-[var(--color-primary-lighter)] border border-[var(--color-primary-light)] p-3 mb-4">
                                <img src="/taskbot.png" alt="Select Customer" className="h-full w-full object-contain" />
                            </div>
                            <h2 className="text-lg font-bold text-slate-800">Select a customer to start</h2>
                            <p className="text-sm text-slate-500 mt-1.5 max-w-sm">
                                Pick a customer from the left list to start an AI voice call, test via mic, or review their past transcripts.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* PINNED CUSTOMER HEADER */}
                            <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedId(null)}
                                        className="lg:hidden p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                                        aria-label="Back to customers"
                                    >
                                        <ArrowLeft size={19} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsListCollapsed((v) => !v)}
                                        className="hidden lg:flex p-2 -ml-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                                        title={isListCollapsed ? "Show customer list" : "Hide customer list"}
                                    >
                                        {isListCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
                                    </button>

                                    <Avatar
                                        name={selectedCustomer.customerName}
                                        className="w-10 h-10 text-sm"
                                    />
                                    <div className="min-w-0">
                                        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
                                            {selectedCustomer.customerName}
                                        </h2>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium text-slate-500 mt-0.5">
                                            <span className="flex items-center gap-1">
                                                <Phone size={12} /> {getFormattedPhone(selectedCustomer).displayPhone || "No number"}
                                            </span>
                                            {selectedCustomer.Email && (
                                                <span className="flex items-center gap-1 truncate">
                                                    <Mail size={12} /> {selectedCustomer.Email}
                                                </span>
                                            )}
                                            <WhatsAppBadge status={getPhoneEligibility(selectedCustomer.CountryCode, selectedCustomer.ContactNumber)} />
                                        </div>
                                        <div className="mt-1 flex flex-wrap gap-1.5">
                                            <LeadBadges lead={lt.leads[String(selectedId)]} compact />
                                        </div>
                                    </div>
                                </div>

                                {/* Manual Call + Start AI Call Buttons */}
                                <div className="flex items-center gap-2.5 shrink-0">
                                    <a
                                        href={getTelHref(selectedCustomer)}
                                        onClick={(e) => {
                                            if (!selectedCustomer.ContactNumber) {
                                                e.preventDefault()
                                                toast.error("This customer has no contact number")
                                            }
                                        }}
                                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                                    >
                                        <PhoneCall size={15} className="text-emerald-600" />
                                        Manual Call
                                    </a>

                                    {socketStatus === "CONNECTED" || socketStatus === "CONNECTING" ? (
                                        <button
                                            type="button"
                                            onClick={handleHangup}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-xs font-bold text-white hover:bg-red-700 transition-colors cursor-pointer"
                                        >
                                            <PhoneOff size={15} />
                                            End Call ({formatTimer(elapsedSec)})
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={startingCall || !selectedAgentId}
                                            onClick={handleStartCustomerCall}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-50 transition-colors cursor-pointer"
                                        >
                                            {startingCall ? (
                                                <Loader2 size={15} className="animate-spin" />
                                            ) : (
                                                <img src="/taskbot.png" alt="AI" className="w-4 h-4 object-contain" />
                                            )}
                                            {startingCall ? "Dialing..." : `Call ${firstName} with AI`}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* SCROLLABLE WORKSPACE */}
                            <div
                                ref={rightScrollRef}
                                className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-6 space-y-6"
                            >
                                {/* CALL SETUP: agent & voice are changed from the header only */}
                                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                                            <img src="/taskbot.png" alt="" className="h-full w-full object-contain" />
                                        </div>
                                        {isAgentsLoading ? (
                                            <p className="text-xs text-slate-400">Loading agent...</p>
                                        ) : selectedAgent ? (
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-extrabold text-slate-900">
                                                    {selectedAgent.name}
                                                </p>
                                                <p className="truncate text-xs text-slate-500">
                                                    <Volume2 size={11} className="mr-1 inline -mt-0.5 text-[var(--color-primary)]" />
                                                    {getVoiceName(selectedAgent.ttsVoiceId)} · {selectedAgent.language}
                                                    <span className="text-slate-400"> · change from the header</span>
                                                </p>
                                            </div>
                                        ) : (
                                            <p className="text-xs text-amber-700">
                                                No active agents.{" "}
                                                <Link href="/outreach/calling/agents" className="font-bold underline">Create one</Link>
                                            </p>
                                        )}
                                    </div>

                                    <div className="sm:w-64 shrink-0">
                                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">Call mode</p>
                                        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                                            {(
                                                [
                                                    { id: "AI", label: "Phone call" },
                                                    { id: "WEB_TEST", label: "Browser test" },
                                                ] as const
                                            ).map((m) => (
                                                <button
                                                    key={m.id}
                                                    type="button"
                                                    onClick={() => setCallMode(m.id)}
                                                    className={`rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer ${callMode === m.id
                                                        ? "bg-[var(--color-primary)] text-white"
                                                        : "text-slate-600 hover:text-slate-900"
                                                        }`}
                                                >
                                                    {m.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* LIVE CALL CONSOLE (Appears once a call is started or ended) */}
                                {socketStatus !== "IDLE" && (
                                    <div className="rounded-2xl border border-[var(--color-primary-light)] bg-white shadow-sm overflow-hidden">
                                        <div className="flex items-center justify-between border-b border-slate-100 bg-[var(--color-primary-lighter)]/40 px-4 py-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white border border-[var(--color-primary-light)] p-1">
                                                    <img src="/taskbot.png" alt="AI" className="h-full w-full object-contain" />
                                                    {isAssistantSpeaking && (
                                                        <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-[var(--color-primary)] animate-ping" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-slate-900">
                                                        {socketStatus === "CONNECTED"
                                                            ? "Live Conversation"
                                                            : socketStatus === "CONNECTING"
                                                                ? "Connecting Voice Stream..."
                                                                : "Call Session Ended"}
                                                    </p>
                                                    <p className="text-[11px] text-slate-500">
                                                        {selectedAgent?.name} · {formatTimer(elapsedSec)}
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    cleanupCallResources()
                                                    setSocketStatus("IDLE")
                                                    setActiveCall(null)
                                                }}
                                                className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                                            >
                                                Dismiss
                                            </button>
                                        </div>

                                        {/* Live Transcript Messages */}
                                        <div className="max-h-72 overflow-y-auto p-4 space-y-2.5 bg-slate-50/50">
                                            {liveTranscript.length === 0 ? (
                                                <p className="py-6 text-center text-xs text-slate-400">
                                                    Waiting for greeting audio...
                                                </p>
                                            ) : (
                                                liveTranscript.map((turn, i) => (
                                                    <div
                                                        key={i}
                                                        className={`flex ${turn.role === "assistant" ? "justify-start" : "justify-end"
                                                            }`}
                                                    >
                                                        <div
                                                            className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${turn.role === "assistant"
                                                                ? "border border-slate-200 bg-white text-slate-800"
                                                                : "bg-[var(--color-primary)] text-white"
                                                                }`}
                                                        >
                                                            {turn.text}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                            <div ref={transcriptEndRef} />
                                        </div>

                                        {/* Mic + Text Turn Input */}
                                        {socketStatus === "CONNECTED" && (
                                            <form
                                                onSubmit={handleSendTextTurn}
                                                className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={toggleMicRecording}
                                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${isRecording
                                                        ? "bg-red-600 text-white animate-pulse"
                                                        : "bg-[var(--color-primary-lighter)] text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]"
                                                        }`}
                                                >
                                                    {isRecording ? <Square size={13} /> : <Mic size={13} />}
                                                    {isRecording ? "Send Voice" : "Speak"}
                                                </button>

                                                <input
                                                    type="text"
                                                    value={textInput}
                                                    onChange={(e) => setTextInput(e.target.value)}
                                                    placeholder="Type a message to reply..."
                                                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
                                                />

                                                <button
                                                    type="submit"
                                                    disabled={!textInput.trim()}
                                                    className="inline-flex items-center gap-1 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-40 cursor-pointer"
                                                >
                                                    <Send size={13} />
                                                    Send
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                )}

                                {/* CUSTOMER CALL HISTORY */}
                                <div>
                                    <div className="flex items-center justify-between gap-3 mb-3.5">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <History className="text-slate-400" size={18} />
                                                <h3 className="text-base font-extrabold text-slate-800">
                                                    Call history for {selectedCustomer.customerName}
                                                </h3>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-0.5 ml-6">
                                                Outreach AI calls, durations, and full transcripts
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => selectedId && loadCustomerLogs(String(selectedId))}
                                            disabled={showLogsLoading}
                                            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[var(--color-primary)] transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            <RefreshCcw size={13} className={showLogsLoading ? "animate-spin" : ""} />
                                            Refresh
                                        </button>
                                    </div>

                                    {showLogsLoading ? (
                                        <div className="space-y-3">
                                            {[1, 2].map((i) => (
                                                <div
                                                    key={i}
                                                    className="animate-pulse h-20 bg-white border border-slate-200 rounded-2xl w-full"
                                                />
                                            ))}
                                        </div>
                                    ) : customerCallLogs.length === 0 ? (
                                        <div className="text-center py-10 bg-white rounded-2xl border border-slate-200">
                                            <History className="text-slate-300 mx-auto mb-2" size={28} />
                                            <h4 className="text-sm font-bold text-slate-800">No calls yet</h4>
                                            <p className="text-xs text-slate-500 mt-1">
                                                Click <strong>Call {firstName} with AI</strong> above to start the first outreach call.
                                            </p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Stats Strip */}
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                                                {[
                                                    { label: "Total calls", value: callStats.total },
                                                    { label: "Completed", value: callStats.completed },
                                                    { label: "Missed / Failed", value: callStats.failed },
                                                    { label: "Talk time", value: formatTalkTime(callStats.talk) },
                                                ].map((s) => (
                                                    <div
                                                        key={s.label}
                                                        className="bg-white rounded-xl border border-slate-200 px-3.5 py-2.5"
                                                    >
                                                        <p className="text-lg font-extrabold text-slate-900">{s.value}</p>
                                                        <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Filter Pills */}
                                            <div className="flex items-center gap-1.5 mb-3">
                                                {(
                                                    [
                                                        ["all", "All"],
                                                        ["completed", "Completed"],
                                                        ["failed", "Missed / Failed"],
                                                    ] as const
                                                ).map(([id, label]) => (
                                                    <button
                                                        key={id}
                                                        type="button"
                                                        onClick={() => setLogFilter(id)}
                                                        className={`text-xs font-bold px-3 py-1 rounded-full border transition-colors cursor-pointer ${logFilter === id
                                                            ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                                                            : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                                                            }`}
                                                    >
                                                        {label}
                                                    </button>
                                                ))}
                                            </div>

                                            {/* Call Log Cards */}
                                            <div className="space-y-2.5">
                                                {filteredLogs.map((log) => {
                                                    const isDone = log.status === "COMPLETED"
                                                    return (
                                                        <div
                                                            key={log.id}
                                                            onClick={() => setViewingCall(log)}
                                                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-[var(--color-primary-light)] transition-colors cursor-pointer"
                                                        >
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <span
                                                                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isDone
                                                                        ? "bg-emerald-50 text-emerald-600"
                                                                        : "bg-red-50 text-red-600"
                                                                        }`}
                                                                >
                                                                    {isDone ? (
                                                                        <PhoneOutgoing size={16} />
                                                                    ) : (
                                                                        <PhoneMissed size={16} />
                                                                    )}
                                                                </span>
                                                                <div className="min-w-0">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-xs font-bold text-slate-900">
                                                                            {log.agent?.name || "AI Voice Agent"}
                                                                        </span>
                                                                        <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                                                                            {log.durationSec ? `${log.durationSec}s` : "0s"}
                                                                        </span>
                                                                        <span className="text-[11px] text-slate-400">
                                                                            {new Date(log.createdAt).toLocaleString("en-IN", {
                                                                                day: "2-digit",
                                                                                month: "short",
                                                                                hour: "2-digit",
                                                                                minute: "2-digit",
                                                                            })}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-xs text-slate-500 truncate mt-0.5">
                                                                        {log.transcript?.[0]?.text || "No transcript recorded"}
                                                                    </p>
                                                                    {getEndKind(log.notes) === "transferred" && (
                                                                        <span className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                                                            <PhoneForwarded size={10} /> Transferred to human
                                                                        </span>
                                                                    )}
                                                                    {getEndKind(log.notes) === "cut" && (
                                                                        <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                                                            <Timer size={10} /> Auto-cut (max duration)
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <button
                                                                type="button"
                                                                onClick={() => setViewingCall(log)}
                                                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] cursor-pointer"
                                                            >
                                                                <FileText size={13} />
                                                                {log.transcript?.length ? `${log.transcript.length} turns` : "View"}
                                                            </button>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* AGENT & VOICE SWITCHER DIALOG */}
            {switcherOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
                    onMouseDown={() => !applying && setSwitcherOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-label="Switch agent or voice"
                        onMouseDown={(e) => e.stopPropagation()}
                        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div>
                                <h3 className="text-base font-extrabold text-slate-900">Agent & voice</h3>
                                <p className="text-xs text-slate-500">Used for every call you start from this page</p>
                            </div>
                            <button type="button" aria-label="Close" onClick={() => setSwitcherOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="px-5 pt-3">
                            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                                {(["agent", "voice"] as const).map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setSwitcherTab(t)}
                                        className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${switcherTab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                                    >
                                        {t === "agent" ? `Agent (${agents.length})` : "Voice"}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {switcherTab === "agent" ? (
                            <ul className="flex-1 space-y-2 overflow-y-auto p-5">
                                {agents.map((a) => {
                                    const sel = a.id === pendingAgentId
                                    return (
                                        <li
                                            key={a.id}
                                            onClick={() => pickPendingAgent(a)}
                                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${sel ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)]/60" : "border-slate-200 hover:border-slate-300"}`}
                                        >
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 border border-slate-100">
                                                <img src="/taskbot.png" alt="" className="h-full w-full object-contain" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-bold text-slate-900">{a.name}</p>
                                                <p className="truncate text-xs text-slate-500">
                                                    {getVoiceName(a.ttsVoiceId)} · {a.language}
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                    {a.transferNumber && (
                                                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                                            <PhoneForwarded size={10} /> Transfer
                                                        </span>
                                                    )}
                                                    {a.maxCallDurationSec ? (
                                                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                                            <Timer size={10} /> Auto-cut {formatTimer(a.maxCallDurationSec)}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                            {sel && <Check size={18} className="shrink-0 text-[var(--color-primary)]" />}
                                        </li>
                                    )
                                })}
                                <li className="pt-1 text-center">
                                    <Link href="/outreach/calling/agents" className="text-xs font-bold text-[var(--color-primary)] hover:underline">
                                        Manage agents
                                    </Link>
                                </li>
                            </ul>
                        ) : (
                            <>
                                <div className="mx-5 mt-3 flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                                    <Search size={14} className="shrink-0 text-slate-400" />
                                    <input
                                        autoFocus
                                        value={voiceQuery}
                                        onChange={(e) => setVoiceQuery(e.target.value)}
                                        placeholder="Search voices"
                                        className="w-full bg-transparent text-sm placeholder:text-slate-400 focus:outline-none"
                                    />
                                </div>
                                <ul className="flex-1 space-y-1.5 overflow-y-auto p-5 pt-3">
                                    {voices
                                        .filter((v) => `${v.name} ${v.language} ${v.model}`.toLowerCase().includes(voiceQuery.trim().toLowerCase()))
                                        .map((v) => {
                                            const sel = v.id === pendingVoiceId
                                            return (
                                                <li
                                                    key={v.id}
                                                    onClick={() => setPendingVoiceId(v.id)}
                                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${sel ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)]/60" : "border-slate-200 hover:border-slate-300"}`}
                                                >
                                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-500">
                                                        {v.name.charAt(0)}
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-sm font-semibold text-slate-900">{v.name}</span>
                                                        <span className="mt-0.5 flex gap-1.5">
                                                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium uppercase text-slate-600">{v.language}</span>
                                                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium uppercase text-slate-600">{v.model}</span>
                                                        </span>
                                                    </span>
                                                    {sel && <Check size={17} className="shrink-0 text-[var(--color-primary)]" />}
                                                </li>
                                            )
                                        })}
                                    <li className="pt-1 text-center text-[11px] text-slate-400">
                                        Changing the voice updates the selected agent for all its calls.
                                    </li>
                                </ul>
                            </>
                        )}

                        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
                            <p className="min-w-0 truncate text-xs text-slate-500">
                                {agents.find((a) => a.id === pendingAgentId)?.name || "-"} · {getVoiceName(pendingVoiceId)}
                            </p>
                            <div className="flex shrink-0 gap-2">
                                <button type="button" onClick={() => setSwitcherOpen(false)} disabled={applying} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={applySwitch}
                                    disabled={applying || !pendingAgentId}
                                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-40 cursor-pointer"
                                >
                                    {applying && <Loader2 size={13} className="animate-spin" />}
                                    Apply
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* BULK CALL CONFIRM DIALOG */}
            {bulkConfirmOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
                    onMouseDown={() => !bulkStarting && setBulkConfirmOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-label="Confirm bulk call"
                        onMouseDown={(e) => e.stopPropagation()}
                        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="border-b border-slate-100 px-5 py-4">
                            <h3 className="text-base font-extrabold text-slate-900">
                                Start {bulkTargets.length} {bulkTargets.length === 1 ? "call" : "calls"}?
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                                All calls start at the same time as phone calls.
                            </p>
                        </div>

                        <div className="space-y-3 p-5">
                            <div className="flex items-center gap-2.5 rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)]/50 px-3 py-2.5">
                                <img src="/taskbot.png" alt="" className="h-7 w-7 object-contain" />
                                <div className="min-w-0 text-xs">
                                    <p className="truncate font-bold text-slate-900">{selectedAgent?.name}</p>
                                    <p className="truncate text-slate-500">
                                        {getVoiceName(selectedAgent?.ttsVoiceId)} {getVoiceMeta(selectedAgent?.ttsVoiceId) && `· ${getVoiceMeta(selectedAgent?.ttsVoiceId)}`}
                                    </p>
                                </div>
                            </div>

                            <ul className="max-h-56 space-y-1.5 overflow-y-auto">
                                {bulkTargets.map((c) => (
                                    <li key={customerKey(c)} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2">
                                        <Avatar name={c.customerName} className="w-8 h-8 text-xs" />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-slate-900">{c.customerName || "-"}</p>
                                            <p className="text-xs text-slate-500">{getFormattedPhone(c).displayPhone}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
                            <button type="button" disabled={bulkStarting} onClick={() => setBulkConfirmOpen(false)} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={bulkStarting || bulkTargets.length === 0}
                                onClick={startBulkCalls}
                                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] disabled:opacity-40 cursor-pointer"
                            >
                                {bulkStarting ? <Loader2 size={13} className="animate-spin" /> : <PhoneCall size={13} />}
                                {bulkStarting ? "Dialing..." : `Start ${bulkTargets.length} ${bulkTargets.length === 1 ? "call" : "calls"}`}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TRANSCRIPT MODAL */}
            {viewingCall && <CallDetailsModal call={viewingCall} onClose={() => setViewingCall(null)} />}

            {/* TRANSCRIPT MODAL */}
            {/*  {viewingCall && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
                    onClick={() => setViewingCall(null)}
                >
                    <div
                        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    Call Transcript · {viewingCall.recipientName || viewingCall.recipientPhone}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {viewingCall.recipientPhone} · {viewingCall.status} ·{" "}
                                    {viewingCall.durationSec ? `${viewingCall.durationSec}s` : "0s"}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewingCall(null)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {viewingCall.notes && (
                            <div className="border-b border-slate-200 bg-white px-5 py-2 text-xs">
                                <span className="font-semibold text-slate-500">How it ended: </span>
                                <span className="font-medium text-slate-800">{viewingCall.notes}</span>
                            </div>
                        )}

                        <div className="max-h-[65vh] overflow-y-auto p-5 space-y-3 bg-slate-50/40">
                            {!viewingCall.transcript || viewingCall.transcript.length === 0 ? (
                                <p className="py-8 text-center text-sm text-slate-500">
                                    No transcript recorded for this call.
                                </p>
                            ) : (
                                viewingCall.transcript.map((turn, idx) => (
                                    <div
                                        key={idx}
                                        className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${turn.role === "assistant"
                                            ? "border border-slate-200 bg-white text-slate-800"
                                            : "ml-8 bg-[var(--color-primary)] text-white"
                                            }`}
                                    >
                                        <p className="text-[10px] font-bold uppercase opacity-75 mb-0.5">
                                            {turn.role === "assistant" ? "AI Agent" : "Customer"}
                                        </p>
                                        <p>{turn.text}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )} */}
        </div>
    )
}