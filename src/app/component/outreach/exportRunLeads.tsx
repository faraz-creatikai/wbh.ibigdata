import { getCampaignRun } from "@/store/masters/outreachcampaign/outreachcampaign";
import type { RunLogQuery } from "@/store/masters/outreachcampaign/outreachcampaign.interface";

// [column header, field on the lead]
const LEAD_COLUMNS: [string, string][] = [
  ["Name", "customerName"], ["Country code", "CountryCode"], ["Contact number", "ContactNumber"], ["Email", "Email"],
  ["Campaign", "Campaign"], ["Customer type", "CustomerType"], ["Customer subtype", "CustomerSubType"],
  ["Lead type", "LeadType"], ["Lead temperature", "LeadTemperature"], ["City", "City"], ["Location", "Location"],
  ["Sub location", "SubLocation"], ["Area", "Area"], ["Address", "Adderess"], ["Facilities", "Facillities"],
  ["Reference ID", "ReferenceId"], ["Customer ID", "CustomerId"], ["Client ID", "ClientId"],
  ["Customer date", "CustomerDate"], ["Customer year", "CustomerYear"], ["Price", "Price"], ["URL", "URL"],
  ["Google map", "GoogleMap"], ["Video", "Video"], ["Verified", "Verified"], ["Other", "Other"],
  ["Description", "Description"], ["Deal closed", "DealClosed"], ["Favourite", "isFavourite"], ["Created at", "createdAt"],
];

const CHANNELS: Record<string, string> = {
  email: "Email",
  whatsapp_baileys: "WhatsApp",
  whatsapp_meta: "WhatsApp Meta",
  ai_calling: "AI calling",
};

const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("en-IN") : "");

const cell = (value: unknown) => {
  let s = value === null || value === undefined ? "" : typeof value === "boolean" ? (value ? "Yes" : "No") : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop Excel running lead text as a formula
  return `"${s.replace(/"/g, '""')}"`;
};

const statusColumns = (channel: string, log: any): Record<string, string> => {
  const name = CHANNELS[channel] ?? channel;
  const t = log.tracking;
  const sent = log.status === "sent";
  const flag = (at?: string | null) => (!sent ? "" : !t ? "No data" : at ? when(at) : "No");
  return {
    [`${name} status`]: log.status,
    [`${name} sent at`]: sent ? when(log.createdAt) : "",
    [`${name} delivered`]: flag(t?.deliveredAt || t?.openedAt || t?.repliedAt),
    [`${name} ${channel.startsWith("whatsapp") ? "read" : "opened"}`]: flag(t?.openedAt),
    [`${name} replied`]: flag(t?.repliedAt),
    ...(channel === "email" && { [`${name} bounced`]: flag(t?.bouncedAt) }),
    [`${name} details`]: log.detail ?? "",
  };
};

/** Downloads one row per lead for the whole run (all pages, ignoring the on-screen filters). */
export async function exportRunLeads(campaignId: string, runId: string, campaignName: string) {
  const logs: any[] = [];
  for (let page = 1, totalPages = 1; page <= totalPages; page++) {
    const r = await getCampaignRun(campaignId, runId, { page, limit: 200 } as unknown as RunLogQuery);
    if (!r.ok) throw new Error(r.error.message);
    const data = r.data as unknown as { logs: { items: any[]; totalPages: number } };
    logs.push(...data.logs.items);
    totalPages = data.logs.totalPages;
  }
  if (!logs.length) throw new Error("There are no leads to export yet.");

  const leads = new Map<string, Record<string, unknown>>();
  for (const log of logs) {
    let row = leads.get(log.customerId);
    if (!row) {
      // lead is null when it was deleted or you no longer have access: keep the basics
      const lead = log.lead ?? { customerName: log.customerName, ContactNumber: log.contactNumber, Email: log.email };
      row = {};
      for (const [header, key] of LEAD_COLUMNS) row[header] = key === "createdAt" ? when(lead[key]) : lead[key];
      row["Assigned to"] = (lead.AssignTo ?? []).map((a: any) => a.name).join(", ");
      for (const [key, value] of Object.entries(lead.CustomerFields ?? {})) {
        row[`Field: ${key}`] = value !== null && typeof value === "object" ? JSON.stringify(value) : value;
      }
      leads.set(log.customerId, row);
    }
    Object.assign(row, statusColumns(log.channel, log));
  }

  const rows = [...leads.values()];
  const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const csv = [headers, ...rows.map((row) => headers.map((h) => row[h]))]
    .map((line) => line.map(cell).join(","))
    .join("\r\n");

  // the BOM makes Excel read Hindi, German and other non-English text correctly
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${campaignName.replace(/[^\p{L}\p{N}]+/gu, "-")}-leads.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return rows.length;
}