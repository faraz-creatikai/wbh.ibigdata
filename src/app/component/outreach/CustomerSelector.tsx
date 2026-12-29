"use client";

/**
 * CustomerSelector — pick customers for a campaign.
 *  - search + filters go to the same GET /customer endpoint your customer screen uses
 *  - server-side pagination (Skip / Limit)
 *  - selection is kept across pages and filters (it lives in the parent as a Map)
 *  - "Select page" / "Deselect page" acts only on the rows visible on the current page
 *  - "Selected" view lets you review / remove picks
 *
 * FIX: when editing a campaign only the customer IDs are known (Map value = null). Names used to be filled in
 * only for people who happened to be on the current "All customers" page, so most rows stayed as
 * "Previously saved customer". Now every unknown ID is looked up in the background, and a placeholder is never
 * stored in the selection (that used to block the lookup for that row for good).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { getCustomerCount } from "@/store/customer";
import { fetchCustomerPage } from "@/store/masters/outreachcampaign/outreachcampaign";
import {
  EMPTY_CUSTOMER_FILTERS,
  MAX_CAMPAIGN_CUSTOMERS,
  type CustomerFilters,
  type CustomerLite,
  type CustomerPage,
  type SelectedCustomers,
} from "@/store/masters/outreachcampaign/outreachcampaign.interface";
import { Banner, Icon, ICONS, Pagination, Spinner, btnSecondary, checkboxCls, cx, inputCls, useDebounce } from "./CampaignUi";
import { LeadBadges, LeadTrackingBar, useLeadTracking } from "./LeadTracking";

interface Props {
  selected: SelectedCustomers;
  onChange: (next: SelectedCustomers) => void;
  max?: number;
  /** highlight rows that have no email / phone for the chosen channels */
  needsEmail?: boolean;
  needsPhone?: boolean;
}

type Row = CustomerLite & { unknown?: boolean };

const RESOLVE_PAGE_SIZE = 500;
const RESOLVE_MAX_PAGES = 20; // safety stop

const placeholder = (id: string, notFound: boolean): Row => ({
  id,
  customerName: notFound ? "Customer not found (removed or no access)" : "Loading customer…",
  ContactNumber: "",
  CountryCode: "",
  Email: "",
  City: "",
  Campaign: "",
  LeadTemperature: "",
  LeadType: "",
  CustomerType: "",
  unknown: true,
});

/** never keep a placeholder in the selection: store null so the lookup can still fill it in */
const keep = (c: Row): CustomerLite | null => (c.unknown ? null : c);

const FILTER_FIELDS: { key: keyof CustomerFilters; label: string; placeholder: string }[] = [
  { key: "city", label: "City", placeholder: "e.g. Jaipur" },
  { key: "campaign", label: "Source campaign", placeholder: "e.g. Diwali offer" },
  { key: "leadTemperature", label: "Lead temperature", placeholder: "e.g. Hot" },
  { key: "leadType", label: "Lead type", placeholder: "e.g. Buyer" },
  { key: "customerType", label: "Customer type", placeholder: "e.g. Residential" },
  { key: "statusType", label: "Status", placeholder: "e.g. Verified" },
];

const tempTone = (t: string) =>
  /hot/i.test(t) ? "bg-red-100 text-red-800" : /warm/i.test(t) ? "bg-amber-100 text-amber-800" : /cold/i.test(t) ? "bg-sky-100 text-sky-800" : "bg-slate-100 text-slate-700";

const hasEmail = (email?: string | null) => {
  const v = (email ?? "").trim().toLowerCase();
  return v !== "" && v !== "n/a";
};

const getPhoneEligibility = (cc?: string | null, num?: string): "valid" | "invalid" | null => {
  if (!num || num === "Forbidden") return null;
  const cleanNum = num.replace(/\D/g, "");
  if (!cleanNum) return null;

  // Prisma defaults CountryCode to "91" when unset/empty
  const cleanCc = (cc ?? "").replace(/\D/g, "") || "91";

  // India (+91): exact 10-digit subscriber number starting with 6, 7, 8, or 9
  if (cleanCc === "91") {
    return /^[6-9]\d{9}$/.test(cleanNum) ? "valid" : "invalid";
  }

  // International E.164 (CC + subscriber number): 8 to 15 total digits, subscriber at least 6 digits
  const totalDigits = cleanCc.length + cleanNum.length;
  return cleanNum.length >= 6 && totalDigits >= 8 && totalDigits <= 15 ? "valid" : "invalid";
};

const WA_HELP = "“WA Likely” means the number has a valid mobile format. It does not confirm a WhatsApp account.";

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
    );
  }
  if (status === "invalid") {
    return (
      <span
        title="Landline or invalid mobile syntax — cannot receive WhatsApp"
        className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-medium text-amber-700"
      >
        Invalid Format
      </span>
    );
  }
  return null;
};

export default function CustomerSelector({ selected, onChange, max = MAX_CAMPAIGN_CUSTOMERS, needsEmail, needsPhone }: Props) {
  const [filters, setFilters] = useState<CustomerFilters>(EMPTY_CUSTOMER_FILTERS);
  const debounced = useDebounce(filters, 450);
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState<"all" | "selected">("all");
  const [page, setPage] = useState(1);
  const [selPage, setSelPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [data, setData] = useState<CustomerPage>({ items: [], total: 0, hasMore: false });
  const [fallbackTotal, setFallbackTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "info" | "warn"; text: string } | null>(null);
  const [lookupTick, setLookupTick] = useState(0);
  const [hideNoEmail, setHideNoEmail] = useState(false);
  const reqId = useRef(0);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const mounted = useRef(true);
  const resolving = useRef(false);
  const tried = useRef(new Set<string>()); // ids we already looked for

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /* ───── backend total count fallback (when unfiltered & fetchCustomerPage returns total: null) ───── */
  useEffect(() => {
    getCustomerCount()
      .then((res) => {
        if (mounted.current && typeof res?.totalCount === "number") {
          setFallbackTotal(res.totalCount);
        }
      })
      .catch(() => {});
  }, []);

  /* ───── load a page ───── */
  useEffect(() => {
    if (view !== "all") return;
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    fetchCustomerPage(debounced, page, limit).then((r) => {
      if (id !== reqId.current) return; // stale response
      if (r.ok) setData(r.data);
      else setError(r.error.message);
      setLoading(false);
    });
  }, [debounced, page, limit, view]);

  /* ───── edit mode, quick path: names for ids that are on the page we just loaded ───── */
  useEffect(() => {
    let next: SelectedCustomers | null = null;
    for (const c of data.items) {
      if (selected.get(c.id) === null) {
        next ??= new Map(selected);
        next.set(c.id, c);
      }
    }
    if (next) onChange(next);
  }, [data.items, selected, onChange]);

  /* ───── edit mode, full path: look up EVERY id that still has no name ───── */
  useEffect(() => {
    if (resolving.current) return;
    const need = new Set<string>();
    selected.forEach((c, id) => {
      if (c === null && !tried.current.has(id)) need.add(id);
    });
    if (!need.size) return;

    resolving.current = true;
    (async () => {
      const found = new Map<string, CustomerLite>();
      let failed = false;
      for (let p = 1; p <= RESOLVE_MAX_PAGES && found.size < need.size; p++) {
        const r = await fetchCustomerPage(EMPTY_CUSTOMER_FILTERS, p, RESOLVE_PAGE_SIZE);
        if (!r.ok) {
          failed = true;
          break;
        }
        for (const c of r.data.items) if (need.has(c.id)) found.set(c.id, c);
        if (!r.data.hasMore || r.data.items.length === 0) break;
      }
      resolving.current = false;
      if (!mounted.current) return;

      if (!failed) need.forEach((id) => tried.current.add(id)); // whatever is still missing really is gone / not allowed
      if (found.size) {
        const next = new Map(selectedRef.current);
        found.forEach((c, id) => {
          if (next.get(id) === null) next.set(id, c);
        });
        onChange(next);
      }
      if (failed) setNotice({ tone: "warn", text: "Couldn't load some customer names. Close and reopen this step to try again." });
      setLookupTick((n) => n + 1);
    })();
  }, [selected, onChange]);

  /* ───── rows for the current view ───── */
  const selectedRows = useMemo<Row[]>(
    () => [...selected.entries()].map(([id, c]) => c ?? placeholder(id, tried.current.has(id))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, lookupTick]
  );
  const selTotalPages = Math.max(1, Math.ceil(selectedRows.length / limit));
  const curSelPage = Math.min(selPage, selTotalPages);

  const baseRows: Row[] = view === "all" ? data.items : selectedRows.slice((curSelPage - 1) * limit, curSelPage * limit);
  const lt = useLeadTracking(baseRows.map((r) => r.id));

  const trackedRows: Row[] = view === "all" ? lt.filter(baseRows) : baseRows; // "Selected" tab always shows everyone
  const rows: Row[] = view === "all" && hideNoEmail ? trackedRows.filter((c) => hasEmail(c.Email)) : trackedRows;
  const emailHidden = trackedRows.length - rows.length;

  /* ───── filters ───── */
  const setFilter = <K extends keyof CustomerFilters>(key: K, value: CustomerFilters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const activeFilterCount =
    FILTER_FIELDS.filter((f) => String(filters[f.key]).trim()).length +
    (filters.startDate && filters.endDate ? 1 : 0) +
    (filters.isFavourite ? 1 : 0);
  const resetFilters = () => {
    setFilters({ ...EMPTY_CUSTOMER_FILTERS, keyword: filters.keyword, sort: filters.sort });
    setPage(1);
  };

  /* ───── selection ───── */
  const capNotice = () => setNotice({ tone: "warn", text: `A campaign can have at most ${max} customers.` });

  const toggle = (c: Row) => {
    const next = new Map(selected);
    if (next.has(c.id)) next.delete(c.id);
    else {
      if (next.size >= max) return capNotice();
      next.set(c.id, keep(c));
    }
    setNotice(null);
    onChange(next);
  };

  const pageAll = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const pageSome = rows.some((r) => selected.has(r.id));
  // At the campaign limit a page can never become fully selected, so a partly selected page must deselect
  const willDeselect = pageAll || (pageSome && selected.size >= max);
  const pageBusy = view === "all" && loading; // rows on screen still belong to the previous page

  const togglePage = () => {
    if (pageBusy) return;
    const next = new Map(selected);
    let capped = false;
    if (willDeselect) rows.forEach((r) => next.delete(r.id));
    else
      for (const r of rows) {
        if (next.has(r.id)) continue;
        if (next.size >= max) {
          capped = true;
          break;
        }
        next.set(r.id, keep(r));
      }
    if (capped) capNotice();
    else setNotice(null);
    onChange(next);
  };

  const clearAll = () => {
    setNotice(null);
    onChange(new Map());
    setView("all");
  };

  /* ───── cells ───── */
  const phoneCell = (c: Row) => {
    if (c.ContactNumber === "Forbidden") return <span className="italic text-slate-400">Hidden</span>;
    if (!c.ContactNumber) return needsPhone && !c.unknown ? <span className="text-amber-700">No phone</span> : <span className="text-slate-400">—</span>;
    const cc = c.CountryCode ? `+${c.CountryCode.replace(/^\+/, "")} ` : "";
    return (
      <div className="flex items-center gap-2">
        <span>{`${cc}${c.ContactNumber}`}</span>
        <WhatsAppBadge status={getPhoneEligibility(c.CountryCode, c.ContactNumber)} />
      </div>
    );
  };
  const emailCell = (c: Row) =>
    c.Email ? c.Email : needsEmail && !c.unknown ? <span className="text-amber-700">No email</span> : <span className="text-slate-400">—</span>;

  const pct = Math.min(100, Math.round((selected.size / max) * 100));
  const hasActiveQuery = activeFilterCount > 0 || filters.keyword.trim() !== "";
  const total = data.total ?? (!hasActiveQuery ? fallbackTotal : null);

  return (
    <div className="space-y-4">
      {/* selection summary */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-[180px]">
            <p className="text-sm text-slate-700">
              <span className="text-base font-semibold text-slate-900">{selected.size}</span> of {max} customers selected
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={selected.size} aria-valuemax={max}>
              <div className={cx("h-full rounded-full", pct >= 100 ? "bg-amber-500" : "bg-[var(--color-primary)]")} style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" className="flex rounded-lg border border-slate-300 bg-white p-0.5 text-sm">
              {(["all", "selected"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={cx(
                    "cursor-pointer rounded-md px-3 py-1.5 font-medium",
                    view === v ? "bg-[var(--color-primary)] text-white" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {v === "all" ? "All customers" : `Selected (${selected.size})`}
                </button>
              ))}
            </div>
            {selected.size > 0 && (
              <button type="button" className={cx(btnSecondary, "!px-3 !py-1.5")} onClick={clearAll}>
                <Icon d={ICONS.trash} /> Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      {/* search + filters */}
      {view === "all" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                <Icon d={ICONS.search} />
              </span>
              <input
                type="search"
                className={cx(inputCls, "pl-9")}
                placeholder="Search by name, phone, email, city, reference…"
                value={filters.keyword}
                onChange={(e) => setFilter("keyword", e.target.value)}
                aria-label="Search customers"
              />
            </div>
            <select
              value={filters.sort}
              onChange={(e) => setFilter("sort", e.target.value as "asc" | "desc")}
              className={cx(inputCls, "!w-auto")}
              aria-label="Sort order"
            >
              <option value="desc">Recently updated first</option>
              <option value="asc">Oldest first</option>
            </select>
            <button
              type="button"
              className={cx(btnSecondary, activeFilterCount > 0 && "!border-[var(--color-primary)]")}
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
            >
              <Icon d={ICONS.filter} />
              Filters
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-[var(--color-primary)] px-1.5 text-xs text-white">{activeFilterCount}</span>
              )}
            </button>
          </div>

          {showFilters && (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FILTER_FIELDS.map((f) => (
                  <label key={f.key} className="block text-xs font-medium text-slate-700">
                    {f.label}
                    <input
                      className={cx(inputCls, "mt-1")}
                      placeholder={f.placeholder}
                      value={String(filters[f.key])}
                      onChange={(e) => setFilter(f.key, e.target.value as never)}
                    />
                  </label>
                ))}
                <label className="block text-xs font-medium text-slate-700">
                  Added from
                  <input type="date" className={cx(inputCls, "mt-1")} value={filters.startDate} onChange={(e) => setFilter("startDate", e.target.value)} />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Added until
                  <input type="date" className={cx(inputCls, "mt-1")} value={filters.endDate} onChange={(e) => setFilter("endDate", e.target.value)} />
                </label>
                <label className="flex cursor-pointer items-center gap-2 self-end pb-2.5 text-sm text-slate-700">
                  <input type="checkbox" className={checkboxCls} checked={filters.isFavourite} onChange={(e) => setFilter("isFavourite", e.target.checked)} />
                  Favourites only
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  {!!filters.startDate !== !!filters.endDate ? "Set both dates to apply the date range." : "Filters apply as you type."}
                </p>
                <button type="button" onClick={resetFilters} className="cursor-pointer text-sm font-medium text-[var(--color-primary-dark)] hover:underline">
                  Reset filters
                </button>
              </div>
            </div>
          )}

          {/* one compact row: count and email filter on the left, page selection on the right */}
          <div className="flex items-center justify-between gap-3 text-sm">
            <div className="flex min-w-0 items-center gap-4">
              {(total !== null || loading) && (
                <p className="truncate text-slate-600">
                  {total === null || (loading && data.items.length === 0) ? "Loading…" : `${total} customer${total === 1 ? "" : "s"}`}
                </p>
              )}
              <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap text-slate-700">
                <input type="checkbox" className={checkboxCls} checked={hideNoEmail} onChange={(e) => setHideNoEmail(e.target.checked)} />
                With email only
                {hideNoEmail && emailHidden > 0 && <span className="text-xs text-slate-500">({emailHidden} hidden)</span>}
              </label>
            </div>
            <button
              type="button"
              className="shrink-0 cursor-pointer whitespace-nowrap font-medium text-[var(--color-primary-dark)] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              onClick={togglePage}
              disabled={pageBusy || rows.length === 0}
            >
              {willDeselect ? "Deselect this page" : "Select this page"}
            </button>
          </div>
        </div>
      )}

      {view === "all" && <LeadTrackingBar lt={lt} />}
      {notice && <Banner tone={notice.tone === "warn" ? "warn" : "info"}>{notice.text}</Banner>}
      {error && view === "all" && <Banner tone="error">{error}</Banner>}

      {/* table */}
      <div className={cx("overflow-x-auto rounded-lg border border-slate-200", loading && view === "all" && "opacity-60")} aria-busy={loading}>
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-600">
            <tr>
              <th className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  className={checkboxCls}
                  checked={pageAll}
                  ref={(el) => {
                    if (el) el.indeterminate = pageSome && !pageAll;
                  }}
                  onChange={togglePage}
                  disabled={pageBusy || rows.length === 0}
                  aria-label={willDeselect ? "Deselect everyone on this page" : "Select everyone on this page"}
                />
              </th>
              {["Name", "Phone", "Email", "City", "Source campaign", "Outreach history"].map((h) => (
                <th key={h} className="px-3 py-2.5 font-medium">
                  {h}
                  {h === "Phone" && (
                    <span title={WA_HELP} aria-label={WA_HELP} tabIndex={0} className="ml-1.5 inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-slate-300 text-[10px] text-slate-500">
                      i
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((c) => {
              const on = selected.has(c.id);
              return (
                <tr key={c.id} onClick={() => toggle(c)} className={cx("cursor-pointer", on ? "bg-[var(--color-primary-lighter)]/70" : "hover:bg-slate-50")}>
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      className={checkboxCls}
                      checked={on}
                      onChange={() => toggle(c)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${c.customerName}`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cx("font-medium", c.unknown ? "italic text-slate-500" : "text-slate-900")}>{c.customerName || "Unnamed"}</span>
                      {c.LeadTemperature && <span className={cx("rounded px-1.5 py-0.5 text-[11px]", tempTone(c.LeadTemperature))}>{c.LeadTemperature}</span>}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">{phoneCell(c)}</td>
                  <td className="max-w-[220px] truncate px-3 py-2.5 text-slate-700">{emailCell(c)}</td>
                  <td className="px-3 py-2.5 text-slate-700">{c.City || <span className="text-slate-400">—</span>}</td>
                  <td className="px-3 py-2.5 text-slate-700">{c.Campaign || <span className="text-slate-400">—</span>}</td>
                  <td className="min-w-[240px] px-3 py-2.5">
                    <LeadBadges lead={lt.leads[c.id]} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {rows.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-slate-600">
            {loading && view === "all" ? (
              <Spinner className="h-5 w-5" />
            ) : view === "selected" ? (
              <>Nobody selected yet. Switch to “All customers” and tick the people you want to reach.</>
            ) : emailHidden > 0 ? (
              <>Everyone on this page has no email. Try another page or untick “With email only”.</>
            ) : lt.hide.length > 0 && !lt.loading && data.items.length > 0 ? (
              <>
                Every customer on this page was already contacted on the selected channels. Go to the next page, or
                <button type="button" onClick={lt.clearHide} className="cursor-pointer font-medium text-[var(--color-primary-dark)] hover:underline">
                  show them again
                </button>
              </>
            ) : (
              <>
                No customers match these filters.
                {activeFilterCount > 0 && (
                  <button type="button" onClick={resetFilters} className="cursor-pointer font-medium text-[var(--color-primary-dark)] hover:underline">
                    Reset filters
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {view === "all" ? (
        <Pagination page={page} limit={limit} total={total} hasMore={data.hasMore} itemCount={data.items.length} onPage={setPage} onLimit={(l) => { setLimit(l); setPage(1); setSelPage(1); }} disabled={loading} />
      ) : (
        <Pagination page={curSelPage} limit={limit} total={selectedRows.length} itemCount={rows.length} onPage={setSelPage} onLimit={(l) => { setLimit(l); setPage(1); setSelPage(1); }} />
      )}
    </div>
  );
}


