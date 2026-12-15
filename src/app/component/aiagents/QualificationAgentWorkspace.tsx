"use client"
import { formatDateDMY } from '@/app/utils/formatDateDMY'
import { getFilteredCustomer, getQualification, updateCustomer } from '@/store/customer'
import { toast } from 'react-toastify'
import React, { useEffect, useRef, useState } from 'react'

/* ── tiny icon components (no extra deps) ── */
const SearchIcon = () => (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="8" strokeWidth={2} />
        <path d="m21 21-4.35-4.35" strokeWidth={2} strokeLinecap="round" />
    </svg>
)
const UserIcon = () => (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
    </svg>
)
const SendIcon = () => (
    <svg className="w-3.5 h-3.5 fill-white" viewBox="0 0 24 24">
        <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
)
const SparkleIcon = () => (
    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
    </svg>
)
const ClearIcon = () => (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
)
const FiltersIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />
    </svg>
)
const ChevronLeftIcon = () => (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
    </svg>
)
const ChevronRightIcon = () => (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
)

/* ── temperature badge ── */
const TempBadge = ({ label }: { label: string }) => {
    const map: Record<string, { bg: string; color: string; dot: string }> = {
        Hot: { bg: 'rgba(239,68,68,0.08)', color: '#dc2626', dot: '#ef4444' },
        Warm: { bg: 'rgba(249,115,22,0.08)', color: '#ea580c', dot: '#f97316' },
        Cold: { bg: 'rgba(59,130,246,0.08)', color: '#2563eb', dot: '#3b82f6' },
        Mild: { bg: 'rgba(16,185,129,0.08)', color: '#059669', dot: '#10b981' },
    }
    const s = map[label] ?? { bg: 'rgba(100,116,139,0.08)', color: '#475569', dot: '#94a3b8' }
    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
            style={{ background: s.bg, color: s.color }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.dot }} />
            {label}
        </span>
    )
}

const extractTemp = (text: string) => {
    const m = text.match(/Lead:\s*(\w+)/i)
    return m ? m[1] : null
}

/* ── avatar initials ── */
const Avatar = ({ name }: { name: string }) => {
    const initials = (name || '?').split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()
    const colors: [string, string][] = [
        ['#e0f2fe', '#0284c7'], ['#fce7f3', '#db2777'], ['#d1fae5', '#059669'],
        ['#ede9fe', '#7c3aed'], ['#fef3c7', '#d97706'], ['#fee2e2', '#dc2626'],
    ]
    const idx = (name?.charCodeAt(0) ?? 0) % colors.length
    const [bg, fg] = colors[idx]
    return (
        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-bold flex-shrink-0"
            style={{ background: bg, color: fg }}>
            {initials}
        </div>
    )
}


interface AgentWebhookConfig {
    webhookUrl?: string | null;
    webhookMethod?: string | null;
    webhookHeaders?: Record<string, string> | null;
    webhookPayload?: Record<string, any> | null;
    promptRole?: string | null;
}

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

const SEARCH_FIELDS = ['All', 'Name', 'Email', 'Campaign', 'Type', 'Phone'] as const
type SearchFieldType = (typeof SEARCH_FIELDS)[number]


/* ─────────────────────────────────────────────── */
const QualificationAgentWorkspace = ({
    isOpen,
    agent,
}: {
    isOpen: boolean;
    agent?: AgentWebhookConfig;
}) => {
    const [customers, setCustomers] = useState<any[]>([])
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const [prompt, setPrompt] = useState('')
    const [messages, setMessages] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [searchField, setSearchField] = useState<SearchFieldType>('All')
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const [isCustomersLoading, setIsCustomersLoading] = useState(true)

    // Server-side pagination, search & filters
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
    const [hasNext, setHasNext] = useState(false)
    const [debouncedQuery, setDebouncedQuery] = useState('')
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [filters, setFilters] = useState<CustomerFilters>(EMPTY_FILTERS)
    const [appliedFilters, setAppliedFilters] = useState<CustomerFilters>(EMPTY_FILTERS)
    // Every customer ever loaded, by id, so the open customer survives page / search / filter changes.
    const [knownCustomers, setKnownCustomers] = useState<Record<string, any>>({})
    const genRef = useRef(0)            // bumps per request so stale responses are ignored
    const lastQueryKeyRef = useRef('')
    const autoSelectRef = useRef(false) // select the first customer after the popup opens
    const filterWrapRef = useRef<HTMLDivElement>(null)
    const listScrollRef = useRef<HTMLDivElement>(null)

    const mapCustomer = (item: any) => {
        const date = new Date(item.createdAt)
        const formattedDate =
            date.getDate().toString().padStart(2, '0') + '-' +
            (date.getMonth() + 1).toString().padStart(2, '0') + '-' +
            date.getFullYear()
        return {
            _id: item._id,
            Campaign: item.Campaign,
            Type: item.CustomerType,
            SubType: item.CustomerSubType,
            Name: item.customerName,
            Description: item.Description,
            Email: item.Email,
            City: item.City,
            Location: item.Location,
            Adderess: item.Adderess,
            Area: item.Area,
            SubLocation: item.SubLocation,
            CustomerId: item.CustomerId,
            ClientId: item.ClientId,
            CustomerYear: item.CustomerYear,
            Facillities: item.Facillities,
            ContactNumber: item.ContactNumber?.slice(0, 10),
            ReferenceId: item.ReferenceId,
            AssignTo: item.AssignTo ?? [],
            isFavourite: item.isFavourite,
            isChecked: item.isChecked,
            Other: item.Other,
            Date: item.CustomerDate === 'N/A' ? 'N/A' : item.CustomerDate ? formatDateDMY(item.CustomerDate) : formattedDate,
            CustomerImage: item.CustomerImage || '',
            SitePlan: item.SitePlan || '',
            URL: item.URL || '',
            Video: item.Video || '',
            GoogleMap: item.GoogleMap || '',
            Price: item.Price || '',
            CustomerFields: item.CustomerFields || {},
        }
    }

    // Close the filter dropdown on outside click / Esc
    useEffect(() => {
        if (!filtersOpen) return
        const out = (e: MouseEvent) => { if (!filterWrapRef.current?.contains(e.target as Node)) setFiltersOpen(false) }
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setFiltersOpen(false) }
        document.addEventListener('mousedown', out)
        document.addEventListener('keydown', esc)
        return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc) }
    }, [filtersOpen])

    // Each time the popup opens, the first loaded customer is selected (as before)
    useEffect(() => {
        if (isOpen) autoSelectRef.current = true
        else setFiltersOpen(false)
    }, [isOpen])

    // --- PAGINATED CUSTOMER LOADER: GET /customer?Limit=&Skip=&<filters> via getFilteredCustomer ---
    const buildCustomerParams = (pageNum: number) => {
        // Ask for ONE extra row: if it comes back there is a next page (the API doesn't expose a total).
        const params = new URLSearchParams({
            Limit: String(pageSize + 1),
            Skip: String((pageNum - 1) * pageSize),
            sort: 'desc',
        })

        // Search box
        if (debouncedQuery) {
            if (searchField === 'Campaign') params.set('Campaign', debouncedQuery)
            else if (searchField === 'Phone') params.set('ContactNumber', debouncedQuery)
            else if (searchField === 'Type') params.set('CustomerType', debouncedQuery)
            else params.set('Keyword', debouncedQuery) // "All", "Name" and "Email"
        }

        // Filter panel (overrides the search-chip value for the same param)
        FILTER_FIELDS.forEach(({ key }) => {
            const v = String((appliedFilters as any)[key] || '').trim()
            if (v) params.set(key, v)
        })
        // Backend only applies the date range when BOTH dates are present
        if (appliedFilters.StartDate && appliedFilters.EndDate) {
            params.set('StartDate', appliedFilters.StartDate)
            params.set('EndDate', appliedFilters.EndDate)
        }
        if (appliedFilters.favouritesOnly) params.set('isFavourite', 'true')

        return params.toString()
    }

    const fetchCustomerPage = async (pageNum: number) => {
        const gen = ++genRef.current
        setIsCustomersLoading(true)

        const res: any = await getFilteredCustomer(buildCustomerParams(pageNum))
        if (gen !== genRef.current) return // a newer request replaced this one

        setIsCustomersLoading(false)
        if (!Array.isArray(res)) {
            toast.error('Failed to load customers')
            setCustomers([])
            setHasNext(false)
            return
        }

        const rows = res.slice(0, pageSize).map(mapCustomer)
        setHasNext(res.length > pageSize)
        setCustomers(rows)
        setKnownCustomers((prev) => {
            const next = { ...prev }
            rows.forEach((c: any) => { next[String(c._id)] = c })
            return next
        })
        if (autoSelectRef.current) {
            autoSelectRef.current = false
            if (rows.length) setSelectedId(rows[0]._id)
        }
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

    // Fetch (only while the popup is open) whenever the page, page size, search or filters change.
    // Any change other than the page number sends you back to page 1 first.
    const queryKey = `${debouncedQuery}|${debouncedQuery ? searchField : ''}|${JSON.stringify(appliedFilters)}|${pageSize}`
    useEffect(() => {
        if (!isOpen) return
        if (lastQueryKeyRef.current !== queryKey) {
            lastQueryKeyRef.current = queryKey
            if (page !== 1) {
                setPage(1) // this effect runs again with page 1 and fetches
                return
            }
        }
        fetchCustomerPage(page)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queryKey, page, isOpen])

    const activeFilterCount =
        FILTER_FIELDS.filter(({ key }) => String((filters as any)[key] || '').trim()).length +
        (filters.StartDate && filters.EndDate ? 1 : 0) +
        (filters.favouritesOnly ? 1 : 0)
    const rangeFrom = customers.length ? (page - 1) * pageSize + 1 : 0
    const rangeTo = (page - 1) * pageSize + customers.length

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, isLoading])

    // The open customer reads from knownCustomers so it survives page / search / filter changes
    const selectedCustomer = selectedId ? knownCustomers[String(selectedId)] : undefined

    const autoResize = () => {
        const el = textareaRef.current
        if (el) {
            el.style.height = 'auto'
            el.style.height = Math.min(el.scrollHeight, 120) + 'px'
        }
    }

    const handleSubmit = async () => {
        if (!prompt.trim() || !selectedId || isLoading) return
        const userText = prompt
        setMessages((prev: any[]) => [...prev, { role: 'user', text: userText }])

        setPrompt('')
        if (textareaRef.current) textareaRef.current.style.height = 'auto'
        setIsLoading(true)
        try {
            const res = await getQualification({ customerId: selectedId, userPrompt: userText })
            const aiText = `\nLead: ${res?.data?.leadTemperature}\n\nReason: ${res?.data?.aiReason}`
            // setMessages((prev: any[]) => [...prev, { role: 'ai', text: aiText }])
            setMessages(prev => [
                ...prev,
                {
                    role: 'ai',
                    text: aiText,
                    leadTemperature: res?.data?.leadTemperature,
                    aiReason: res?.data?.aiReason,
                    answer: res?.data?.answer,
                    confirmed: false
                }
            ])
        } catch {
            setMessages((prev: any[]) => [...prev, { role: 'ai', text: 'Something went wrong. Please try again.' }])
        }
        setIsLoading(false)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() }
    }

    const hints = [
        'What is the lead temperature?',
        'Summarize this lead',
        'Is this a high-value prospect?',
    ]

    const handleUpdateTemperature = async (id: string, value: string) => {

        console.log(" id is ", id, "payload is ", value)

        const formData = new FormData();
        formData.append("LeadTemperature", value.toString());

        const res = await updateCustomer(id, formData);

        if (res) {

            return;
        }



    };

    const handleConfirm = async (index: number, isYes: boolean) => {
        const msg = messages[index];

        if (!msg?.leadTemperature || !selectedId) return;

        let updated = false;

        if (isYes) {
            await handleUpdateTemperature(selectedId, msg.leadTemperature);
            updated = true;
        }

        // update message state
        setMessages(prev =>
            prev.map((m, i) =>
                i === index
                    ? { ...m, confirmed: true, updated }
                    : m
            )
        );
    };

    return (
        <div className="flex h-full overflow-hidden rounded-xl" style={{ background: '#f8fafc' }}>

            {/* ══ LEFT PANEL ══ */}
            <div className="flex flex-col border-r" style={{
                width: '272px', minWidth: '272px', borderColor: '#e2e8f0', background: '#ffffff'
            }}>

                {/* Header */}
                <div ref={filterWrapRef} className="relative px-3 pt-3 pb-3 flex-shrink-0 border-b" style={{ borderColor: '#f1f5f9' }}>
                    <div className="flex items-center gap-2 mb-2.5">
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                            style={{ background: 'rgba(2,132,199,0.1)', color: '#0284c7' }}>
                            <UserIcon />
                        </div>
                        <span className="text-[11px] font-semibold tracking-wide uppercase" style={{ color: '#64748b' }}>
                            Customers
                        </span>
                        <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                            style={{ background: '#f1f5f9', color: '#94a3b8' }}
                            title="Rows on this page">
                            {customers.length}
                        </span>
                    </div>

                    {/* Row 1: search + filters */}
                    <div className="flex items-center gap-2">
                        <div className="relative flex-1 min-w-0">
                            <div className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: '#94a3b8' }}>
                                <SearchIcon />
                            </div>
                            <input
                                type="text"
                                placeholder="Search customers…"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="w-full h-9 pl-8 pr-7 rounded-xl text-[11.5px] outline-none border transition-all duration-150"
                                style={{ background: '#f8fafc', borderColor: '#e2e8f0', color: '#334155' }}
                                onFocus={e => {
                                    e.currentTarget.style.borderColor = '#7dd3fc'
                                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(125,211,252,0.12)'
                                }}
                                onBlur={e => {
                                    e.currentTarget.style.borderColor = '#e2e8f0'
                                    e.currentTarget.style.boxShadow = 'none'
                                }}
                            />
                            {searchQuery && (
                                <button onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
                                    style={{ color: '#cbd5e1' }}
                                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#94a3b8'}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#cbd5e1'}
                                >
                                    <ClearIcon />
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            title="Filters"
                            aria-label="Filters"
                            aria-expanded={filtersOpen}
                            onClick={() => setFiltersOpen((v) => !v)}
                            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer"
                            style={filtersOpen || activeFilterCount
                                ? { borderColor: '#7dd3fc', background: '#f0f9ff', color: '#0284c7' }
                                : { borderColor: '#e2e8f0', background: '#ffffff', color: '#64748b' }
                            }
                        >
                            <FiltersIcon />
                            {activeFilterCount > 0 && (
                                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                                    style={{ background: '#0284c7' }}>
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>
                    </div>

                    {/* Row 2: search-in chips (single line) */}
                    <div className="mt-2 flex items-center gap-1 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
                        {SEARCH_FIELDS.map(f => (
                            <button key={f} onClick={() => setSearchField(f)}
                                className="shrink-0 whitespace-nowrap text-[9.5px] font-semibold px-2 py-0.5 rounded-full transition-all duration-150"
                                style={searchField === f
                                    ? { background: '#0284c7', color: '#ffffff' }
                                    : { background: '#f1f5f9', color: '#94a3b8' }
                                }>
                                {f}
                            </button>
                        ))}
                    </div>

                    {/* Filter panel: opens to the RIGHT of the sidebar on desktop (never covers the list);
                        on mobile there is no room beside the list, so it drops down under the search row */}
                    {filtersOpen && (
                        <div className="absolute left-3 right-3 top-full z-30 mt-1.5 overflow-hidden rounded-2xl border bg-white shadow-xl lg:left-full lg:right-auto lg:top-3 lg:mt-0 lg:ml-3 lg:w-80"
                            style={{ borderColor: '#e2e8f0' }}>
                            <div className="flex items-center justify-between border-b px-3.5 py-2.5" style={{ borderColor: '#f1f5f9' }}>
                                <span className="text-xs font-extrabold" style={{ color: '#0f172a' }}>Filters</span>
                                {activeFilterCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setFilters(EMPTY_FILTERS)}
                                        className="text-[11px] font-semibold cursor-pointer"
                                        style={{ color: '#94a3b8' }}
                                    >
                                        Clear all
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 p-3.5 max-h-[min(50vh,22rem)] overflow-y-auto lg:max-h-[min(65vh,28rem)]">
                                {FILTER_FIELDS.map(({ key, label, options }) => (
                                    <label key={key} className="min-w-0">
                                        <span className="mb-0.5 block text-[10px] font-bold" style={{ color: '#64748b' }}>{label}</span>
                                        {options ? (
                                            <select
                                                value={(filters as any)[key]}
                                                onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value }))}
                                                className="w-full rounded-lg border bg-white px-2 py-1.5 text-xs outline-none capitalize"
                                                style={{ borderColor: '#e2e8f0', color: '#1e293b' }}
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
                                                className="w-full rounded-lg border bg-white px-2 py-1.5 text-xs outline-none"
                                                style={{ borderColor: '#e2e8f0', color: '#1e293b' }}
                                            />
                                        )}
                                    </label>
                                ))}
                                <label className="min-w-0">
                                    <span className="mb-0.5 block text-[10px] font-bold" style={{ color: '#64748b' }}>From date</span>
                                    <input
                                        type="date"
                                        value={filters.StartDate}
                                        onChange={(e) => setFilters((f) => ({ ...f, StartDate: e.target.value }))}
                                        className="w-full rounded-lg border bg-white px-2 py-1.5 text-xs outline-none"
                                        style={{ borderColor: '#e2e8f0', color: '#1e293b' }}
                                    />
                                </label>
                                <label className="min-w-0">
                                    <span className="mb-0.5 block text-[10px] font-bold" style={{ color: '#64748b' }}>To date</span>
                                    <input
                                        type="date"
                                        value={filters.EndDate}
                                        onChange={(e) => setFilters((f) => ({ ...f, EndDate: e.target.value }))}
                                        className="w-full rounded-lg border bg-white px-2 py-1.5 text-xs outline-none"
                                        style={{ borderColor: '#e2e8f0', color: '#1e293b' }}
                                    />
                                </label>
                                <label className="col-span-2 flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: '#475569' }}>
                                    <input
                                        type="checkbox"
                                        checked={filters.favouritesOnly}
                                        onChange={(e) => setFilters((f) => ({ ...f, favouritesOnly: e.target.checked }))}
                                        className="h-3.5 w-3.5"
                                        style={{ accentColor: '#0284c7' }}
                                    />
                                    Favourites only
                                </label>
                            </div>

                            <div className="flex justify-end border-t px-3.5 py-2.5" style={{ borderColor: '#f1f5f9' }}>
                                <button
                                    type="button"
                                    onClick={() => setFiltersOpen(false)}
                                    className="rounded-lg px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                                    style={{ background: '#0284c7' }}
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Customer list */}
                <div ref={listScrollRef} className="flex-1 min-h-0 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: '#e2e8f0 transparent' }}>
                    {isCustomersLoading ? (
    <div className="flex flex-col gap-3 px-4 py-4">
        {[1,2,3,4,5].map(i => (
            <div key={i} className="animate-pulse flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-gray-200" />
                <div className="flex-1">
                    <div className="h-2.5 bg-gray-200 rounded w-2/3 mb-1.5" />
                    <div className="h-2 bg-gray-100 rounded w-1/2" />
                </div>
            </div>
        ))}
    </div>
) : customers.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                            <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-2"
                                style={{ background: '#f1f5f9', color: '#cbd5e1' }}>
                                <SearchIcon />
                            </div>
                            <p className="text-[11px] font-medium" style={{ color: '#94a3b8' }}>No customers found</p>
                        </div>
                    ) : customers.map((c: any) => {
                        const isSelected = selectedId === c._id
                        return (
                            <button
                                key={c._id}
                                onClick={() => { setSelectedId(c._id); setMessages([]) }}
                                className="w-full text-left px-4 py-3 transition-all duration-150 border-b"
                                style={{
                                    borderColor: '#f1f5f9',
                                    background: isSelected ? 'rgba(2,132,199,0.05)' : 'transparent',
                                    borderLeft: isSelected ? '2px solid #0284c7' : '2px solid transparent',
                                }}
                                onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = '#f8fafc' }}
                                onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
                            >
                                <div className="flex items-start gap-2.5">
                                    <Avatar name={c.Name} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[12px] font-semibold truncate" style={{ color: isSelected ? '#0284c7' : '#1e293b' }}>
                                            {c.Name || '—'}
                                        </p>
                                        <p className="text-[10.5px] truncate mt-0.5" style={{ color: '#94a3b8' }}>
                                            {c.ContactNumber || c.Email || '—'}
                                        </p>
                                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                            {c.Campaign && (
                                                <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-md"
                                                    style={{ background: '#f0f9ff', color: '#0369a1' }}>
                                                    {c.Campaign}
                                                </span>
                                            )}
                                            {c.Type && (
                                                <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-md"
                                                    style={{ background: '#f0fdf4', color: '#166534' }}>
                                                    {c.Type}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </button>
                        )
                    })}
                </div>

                {/* Pagination */}
                {(customers.length > 0 || page > 1) && (
                    <div className="shrink-0 flex items-center justify-between gap-2 border-t bg-white px-3 py-2.5" style={{ borderColor: '#e2e8f0' }}>
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: '#64748b' }}>
                            Rows
                            <select
                                value={pageSize}
                                onChange={(e) => setPageSize(Number(e.target.value))}
                                className="rounded-lg border bg-white px-1.5 py-1 text-[11px] font-bold outline-none cursor-pointer"
                                style={{ borderColor: '#e2e8f0', color: '#334155' }}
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
                                className="flex h-7 w-7 items-center justify-center rounded-lg border hover:bg-slate-50 disabled:opacity-40 disabled:cursor-default cursor-pointer"
                                style={{ borderColor: '#e2e8f0', color: '#475569' }}
                            >
                                <ChevronLeftIcon />
                            </button>
                            <span className="min-w-[78px] text-center text-[11px] font-bold" style={{ color: '#334155' }}>
                                {rangeFrom ? `${rangeFrom}–${rangeTo}` : '—'}
                                <span className="font-medium" style={{ color: '#94a3b8' }}> · p{page}</span>
                            </span>
                            <button
                                type="button"
                                aria-label="Next page"
                                disabled={!hasNext || isCustomersLoading}
                                onClick={() => setPage((p) => p + 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border hover:bg-slate-50 disabled:opacity-40 disabled:cursor-default cursor-pointer"
                                style={{ borderColor: '#e2e8f0', color: '#475569' }}
                            >
                                <ChevronRightIcon />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ══ RIGHT PANEL ══ */}
            <div className="flex-1 flex flex-col min-w-0">

                {/* Customer header bar */}
                {selectedCustomer ? (
                    <div className="flex-shrink-0 px-5 py-3 border-b flex items-center gap-3"
                        style={{ background: '#ffffff', borderColor: '#e2e8f0' }}>
                        <Avatar name={selectedCustomer.Name} />
                        <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold" style={{ color: '#1e293b' }}>
                                {selectedCustomer.Name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                {selectedCustomer.Email && (
                                    <span className="text-[10.5px]" style={{ color: '#94a3b8' }}>{selectedCustomer.Email}</span>
                                )}
                                {selectedCustomer.ContactNumber && (
                                    <span className="text-[10.5px]" style={{ color: '#94a3b8' }}>· {selectedCustomer.ContactNumber}</span>
                                )}
                                {selectedCustomer.City && (
                                    <span className="text-[10.5px]" style={{ color: '#94a3b8' }}>· {selectedCustomer.City}</span>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap justify-end">
                            {selectedCustomer.Campaign && (
                                <span className="text-[9.5px] font-semibold px-2 py-1 rounded-lg"
                                    style={{ background: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd' }}>
                                    {selectedCustomer.Campaign}
                                </span>
                            )}
                            {selectedCustomer.Type && (
                                <span className="text-[9.5px] font-semibold px-2 py-1 rounded-lg"
                                    style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
                                    {selectedCustomer.Type}
                                </span>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex-shrink-0 border-b" style={{ background: '#ffffff', borderColor: '#e2e8f0', height: '56px' }} />
                )}

                {/* Chat area */}
                <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3"
                    style={{ scrollbarWidth: 'thin', scrollbarColor: '#e2e8f0 transparent' }}>

                    {/* Empty state — no customer selected */}
                    {!selectedId && (
                        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
                            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                                style={{ background: 'rgba(2,132,199,0.08)', color: '#0284c7' }}>
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                        d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0 1 12 15a9.065 9.065 0 0 0-6.23-.693L5 14.5m14.8.8 1.402 1.402c1 1 .03 2.798-1.414 2.798H4.213c-1.444 0-2.413-1.798-1.414-2.798L4.2 15.3" />
                                </svg>
                            </div>
                            <p className="text-[13px] font-semibold" style={{ color: '#334155' }}>Select a customer to qualify</p>
                            <p className="text-[11.5px] mt-1" style={{ color: '#94a3b8' }}>
                                Choose from the list and ask about lead quality
                            </p>
                        </div>
                    )}

                    {/* Empty state — customer selected, no messages */}
                    {selectedId && messages.length === 0 && !isLoading && (
                        <div className="flex flex-col items-center justify-center flex-1 py-10">
                            <div className="w-10 h-10 rounded-2xl flex items-center justify-center mb-3"
                                style={{ background: 'rgba(2,132,199,0.08)', color: '#0284c7' }}>
                                <SparkleIcon />
                            </div>
                            <p className="text-[12px] font-semibold mb-1" style={{ color: '#334155' }}>Qualification AI ready</p>
                            <p className="text-[11px] mb-5" style={{ color: '#94a3b8' }}>Ask anything about this lead</p>
                            <div className="flex flex-col gap-2 w-full max-w-[320px]">
                                {hints.map(h => (
                                    <button key={h} onClick={() => setPrompt(h)}
                                        className="text-left px-3.5 py-2.5 rounded-xl text-[11.5px] font-medium transition-all duration-150 border"
                                        style={{ background: '#f8fafc', borderColor: '#e2e8f0', color: '#475569' }}
                                        onMouseEnter={e => {
                                            (e.currentTarget as HTMLElement).style.background = '#f0f9ff'
                                                ; (e.currentTarget as HTMLElement).style.borderColor = '#bae6fd'
                                                ; (e.currentTarget as HTMLElement).style.color = '#0284c7'
                                        }}
                                        onMouseLeave={e => {
                                            (e.currentTarget as HTMLElement).style.background = '#f8fafc'
                                                ; (e.currentTarget as HTMLElement).style.borderColor = '#e2e8f0'
                                                ; (e.currentTarget as HTMLElement).style.color = '#475569'
                                        }}>
                                        {h}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Message bubbles */}
                    {messages.map((m: any, i: number) => {
                        const temp = m.role === 'ai' ? extractTemp(m.text) : null
                        const reason = m.role === 'ai' ? m.text.replace(/^[\s\S]*?Reason:\s*/i, '').trim() : null

                        return (
                            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>

                                {/* AI MESSAGE */}
                                {m.role === 'ai' && (
  <div className="max-w-[80%] rounded-2xl rounded-tl-md overflow-hidden border"
    style={{ borderColor: '#e2e8f0', background: '#ffffff', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>

    {/* Header: qualification label + badge */}
    {m.leadTemperature && (
      <div className="px-4 py-3 border-b flex items-center justify-between"
        style={{ borderColor: '#f1f5f9', background: '#f8fafc' }}>
        <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94a3b8' }}>
          Potential qualification
        </span>
        <TempBadge label={m.leadTemperature} />
      </div>
    )}

    {/* Reason */}
    {m.aiReason && (
      <div className="px-4 pt-3 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94a3b8' }}>
          Reason
        </p>
        <p className="text-[12.5px] leading-relaxed" style={{ color: '#334155' }}>
          {m.aiReason}
        </p>
      </div>
    )}

    {m.answer && (
      <div className="px-4 pt-3 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94a3b8' }}>
          Answer
        </p>
        <p className="text-[12.5px] leading-relaxed" style={{ color: '#334155' }}>
          {m.answer}
        </p>
      </div>
    )}

    {/* Confirmation */}
    {m.leadTemperature && (
      <div className="px-4 pb-3 border-t pt-3 flex flex-col gap-2" style={{ borderColor: '#f1f5f9' }}>
        {!m.confirmed ? (
          <>
            <p className="text-[11.5px]" style={{ color: '#64748b' }}>
              Save this qualification status to the customer profile?
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => handleConfirm(i, true)}
                className="text-[11.5px] cursor-pointer font-medium px-3 py-1.5 rounded-lg transition-opacity"
                style={{ background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }}>
                Yes, update
              </button>
              <button onClick={() => handleConfirm(i, false)}
                className="text-[11.5px] cursor-pointer font-medium px-3 py-1.5 rounded-lg transition-opacity border"
                style={{ borderColor: '#e2e8f0', color: '#64748b', background: 'transparent' }}>
                No
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-1.5">
            {m.updated
              ? <><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  <span className="text-[11.5px] font-medium" style={{ color: '#166534' }}>Qualification status updated</span></>
              : <><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  <span className="text-[11.5px]" style={{ color: '#94a3b8' }}>Not saved</span></>
            }
          </div>
        )}
      </div>
    )}
  </div>
)}

                                {/* USER MESSAGE */}
                                {m.role === 'user' && (
                                    <div
                                        className="max-w-[72%] px-3.5 py-2.5 rounded-2xl rounded-tr-md text-[12px] leading-relaxed"
                                        style={{
                                            background: '#0284c7',
                                            color: '#ffffff',
                                            boxShadow: '0 2px 8px rgba(2,132,199,0.25)'
                                        }}
                                    >
                                        {m.text}
                                    </div>
                                )}

                            </div>
                        )
                    })}

                    {/* Typing indicator */}
                    {isLoading && (
                        <div className="flex items-start gap-2">
                            <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
                                style={{ background: 'rgba(2,132,199,0.1)', color: '#0284c7' }}>
                                <SparkleIcon />
                            </div>
                            <div className="px-4 py-3 rounded-2xl rounded-tl-md border"
                                style={{ background: '#ffffff', borderColor: '#e2e8f0' }}>
                                <div className="flex items-center gap-1.5">
                                    {[0, 1, 2].map(i => (
                                        <span key={i} className="w-1.5 h-1.5 rounded-full"
                                            style={{
                                                background: '#0284c7', opacity: 0.6,
                                                animation: `qa-bounce 1.2s ${i * 0.2}s infinite`,
                                            }} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input area */}
                {selectedId && (
                    <div className="flex-shrink-0 border-t px-4 pt-3 pb-4"
                        style={{ borderColor: '#e2e8f0', background: '#ffffff' }}>
                        <div
                            className="flex items-end gap-2 rounded-2xl px-3.5 pt-2.5 pb-2 border-[1.5px] transition-all duration-200"
                            style={{ background: '#ffffff', borderColor: '#e2e8f0' }}
                            onFocusCapture={e => {
                                const w = e.currentTarget as HTMLElement
                                w.style.borderColor = '#7dd3fc'
                                w.style.boxShadow = '0 0 0 3px rgba(125,211,252,0.12)'
                            }}
                            onBlurCapture={e => {
                                const w = e.currentTarget as HTMLElement
                                w.style.borderColor = '#e2e8f0'
                                w.style.boxShadow = 'none'
                            }}
                        >
                            <div className="flex-1">
                                <textarea
                                    ref={textareaRef}
                                    rows={1}
                                    value={prompt}
                                    onChange={e => { setPrompt(e.target.value); autoResize() }}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Ask about this customer's lead quality…"
                                    disabled={isLoading}
                                    className="w-full resize-none bg-transparent outline-none leading-relaxed disabled:opacity-40"
                                    style={{ fontSize: '12.5px', color: '#0f172a', minHeight: '24px' }}
                                />
                                <div className="flex items-center justify-between pt-1.5 mt-1 border-t" style={{ borderColor: '#f1f5f9' }}>
                                    <div className="flex items-center gap-2">
                                        {hints.slice(0, 2).map(h => (
                                            <button key={h} onClick={() => setPrompt(h)}
                                                className="text-[9.5px] font-medium px-2 py-0.5 rounded-lg transition-all border"
                                                style={{ borderColor: '#e2e8f0', background: '#f8fafc', color: '#94a3b8' }}
                                                onMouseEnter={e => {
                                                    (e.currentTarget as HTMLElement).style.borderColor = '#bae6fd'
                                                        ; (e.currentTarget as HTMLElement).style.background = '#f0f9ff'
                                                        ; (e.currentTarget as HTMLElement).style.color = '#0284c7'
                                                }}
                                                onMouseLeave={e => {
                                                    (e.currentTarget as HTMLElement).style.borderColor = '#e2e8f0'
                                                        ; (e.currentTarget as HTMLElement).style.background = '#f8fafc'
                                                        ; (e.currentTarget as HTMLElement).style.color = '#94a3b8'
                                                }}>
                                                {h}
                                            </button>
                                        ))}
                                    </div>
                                    <span className="text-[9px] font-mono" style={{ color: '#cbd5e1' }}>↵ send</span>
                                </div>
                            </div>

                            <button
                                onClick={handleSubmit}
                                disabled={isLoading || !prompt.trim()}
                                className="w-8 h-8 mb-1 rounded-xl flex items-center justify-center transition-all duration-150 flex-shrink-0 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                                style={{ background: '#0284c7', boxShadow: '0 2px 8px rgba(2,132,199,0.3)' }}
                                onMouseEnter={e => { if (!isLoading && prompt.trim()) (e.currentTarget as HTMLElement).style.background = '#0369a1' }}
                                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#0284c7'}
                            >
                                {isLoading
                                    ? <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent"
                                        style={{ animation: 'qa-spin 0.8s linear infinite' }} />
                                    : <SendIcon />
                                }
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <style>{`
        @keyframes qa-bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-4px); }
        }
        @keyframes qa-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
        </div>
    )
}

export default QualificationAgentWorkspace