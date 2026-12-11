import type { ElementType } from "react"
import { BadgeCheck, CalendarClock, Mail, MessagesSquare, PhoneMissed, PhoneOff, Smartphone, ThumbsDown, ThumbsUp } from "lucide-react"
import type {
    OutreachWebhookSetting,
    SaveOutreachWebhookSettingsPayload,
    WebhookChannel,
    WebhookOutcome,
} from "@/store/outreachcalling/outreachcalling.interface"

// =====================================================================
// STATIC DEFINITIONS
// =====================================================================
export type Slot = "whatsappBaileysTemplateId" | "whatsappMetaTemplateId" | "emailTemplateId"
export type ChannelKey = "whatsappBaileysEnabled" | "whatsappMetaEnabled" | "emailEnabled"

export type ChannelDef = {
    key: ChannelKey
    slot: Slot
    log: WebhookChannel
    kind: "whatsapp" | "email"
    title: string
    short: string
    desc: string
    icon: ElementType
    tone: string
}

export const CHANNELS: ChannelDef[] = [
    {
        key: "whatsappBaileysEnabled", slot: "whatsappBaileysTemplateId", log: "whatsapp_baileys", kind: "whatsapp",
        title: "baileys WhatsApp", short: "WhatsApp (baileys)",
        desc: "Your own baileys number. Any WhatsApp template works.",
        icon: Smartphone, tone: "bg-emerald-50 text-emerald-600",
    },
    {
        key: "whatsappMetaEnabled", slot: "whatsappMetaTemplateId", log: "whatsapp_meta", kind: "whatsapp",
        title: "Official WhatsApp", short: "WhatsApp (official)",
        desc: "WhatsApp Business account. Meta-approved templates only.",
        icon: BadgeCheck, tone: "bg-sky-50 text-sky-600",
    },
    {
        key: "emailEnabled", slot: "emailTemplateId", log: "email", kind: "email",
        title: "Email", short: "Email",
        desc: "Sent when the customer has a valid email address.",
        icon: Mail, tone: "bg-violet-50 text-violet-600",
    },
]

export type OutcomeDef = {
    id: WebhookOutcome
    title: string
    desc: string
    icon: ElementType
    tone: string
    ai?: boolean // only happens when Smart analysis is on
    inherits?: boolean // falls back to the "Had a conversation" message when not customised
}

export const OUTCOMES: OutcomeDef[] = [
    { id: "NO_ANSWER", title: "No answer", desc: "The customer never picked up: declined, busy, switched off or voicemail.", icon: PhoneMissed, tone: "bg-slate-100 text-slate-600" },
    { id: "NO_CONVERSATION", title: "Picked up, no real talk", desc: "The call was answered, but it was too short or the customer barely replied.", icon: PhoneOff, tone: "bg-amber-50 text-amber-600" },
    { id: "CONVERSATION", title: "Had a conversation", desc: "A real conversation happened.", icon: MessagesSquare, tone: "bg-sky-50 text-sky-600" },
    { id: "INTERESTED", title: "Interested", desc: "The customer wants to go ahead, or agreed to a visit or next step.", icon: ThumbsUp, tone: "bg-emerald-50 text-emerald-600", ai: true, inherits: true },
    { id: "CALLBACK", title: "Wants a callback", desc: "The customer asked to be called again later.", icon: CalendarClock, tone: "bg-violet-50 text-violet-600", ai: true, inherits: true },
    { id: "NOT_INTERESTED", title: "Not interested", desc: "The customer clearly said no. Nothing is sent unless you pick a message here.", icon: ThumbsDown, tone: "bg-rose-50 text-rose-600", ai: true },
]

export const VARIABLES: { name: string; ai?: boolean; hint: string }[] = [
    { name: "customerName", hint: "Customer's name" },
    { name: "name", hint: "Same as customerName" },
    { name: "phone", hint: "Customer's number" },
    { name: "agentName", hint: "AI agent that made the call" },
    { name: "adminName", hint: "Your name" },
    { name: "adminPhone", hint: "Your phone number" },
    { name: "companyName", hint: "Your company" },
    { name: "visitDay", ai: true, hint: "Visit day the customer mentioned" },
    { name: "visitTime", ai: true, hint: "Visit time the customer mentioned" },
    { name: "requirement", ai: true, hint: "One line about what they want" },
    { name: "summary", ai: true, hint: "One line call summary" },
]

// =====================================================================
// FORM STATE <-> API
// =====================================================================
export type RuleState = { custom: boolean } & Record<Slot, string | null>
export type Form = {
    isEnabled: boolean
    whatsappBaileysEnabled: boolean
    whatsappMetaEnabled: boolean
    emailEnabled: boolean
    useAi: boolean
    minDurationSec: number
    minCallerTurns: number
    rules: Record<WebhookOutcome, RuleState>
}

const emptyRule = (): RuleState => ({ custom: false, whatsappBaileysTemplateId: null, whatsappMetaTemplateId: null, emailTemplateId: null })

export const emptyForm = (): Form => ({
    isEnabled: false,
    whatsappBaileysEnabled: false,
    whatsappMetaEnabled: false,
    emailEnabled: false,
    useAi: false,
    minDurationSec: 20,
    minCallerTurns: 2,
    rules: Object.fromEntries(OUTCOMES.map((o) => [o.id, emptyRule()])) as Record<WebhookOutcome, RuleState>,
})

export const fromSetting = (s?: OutreachWebhookSetting | null): Form => {
    const f = emptyForm()
    if (!s) return f
    f.isEnabled = !!s.isEnabled
    f.whatsappBaileysEnabled = !!s.whatsappBaileysEnabled
    f.whatsappMetaEnabled = !!s.whatsappMetaEnabled
    f.emailEnabled = !!s.emailEnabled
    f.useAi = !!s.useAi
    f.minDurationSec = s.minDurationSec ?? 20
    f.minCallerTurns = s.minCallerTurns ?? 2
    for (const r of s.rules || []) {
        if (!f.rules[r.outcome]) continue
        f.rules[r.outcome] = {
            custom: true,
            whatsappBaileysTemplateId: r.whatsappBaileysTemplateId || null,
            whatsappMetaTemplateId: r.whatsappMetaTemplateId || null,
            emailTemplateId: r.emailTemplateId || null,
        }
    }
    return f
}

const hasAnyTemplate = (r: RuleState) => !!(r.whatsappBaileysTemplateId || r.whatsappMetaTemplateId || r.emailTemplateId)

export const toPayload = (f: Form): SaveOutreachWebhookSettingsPayload => ({
    isEnabled: f.isEnabled,
    whatsappBaileysEnabled: f.whatsappBaileysEnabled,
    whatsappMetaEnabled: f.whatsappMetaEnabled,
    emailEnabled: f.emailEnabled,
    useAi: f.useAi,
    minDurationSec: f.minDurationSec,
    minCallerTurns: f.minCallerTurns,
    // "Interested"/"Callback" send a rule only when customised (an empty custom rule = send nothing).
    // Other outcomes send a rule only when a template is picked.
    rules: OUTCOMES.filter((o) => (o.inherits ? f.rules[o.id].custom : hasAnyTemplate(f.rules[o.id]))).map((o) => ({
        outcome: o.id,
        whatsappBaileysTemplateId: f.rules[o.id].whatsappBaileysTemplateId,
        whatsappMetaTemplateId: f.rules[o.id].whatsappMetaTemplateId,
        emailTemplateId: f.rules[o.id].emailTemplateId,
    })),
})

// =====================================================================
// DERIVED HELPERS
// =====================================================================
export const channelsOn = (f: Form) => CHANNELS.filter((c) => f[c.key])

/** The rule that actually applies: Interested/Callback borrow "Had a conversation" until customised. */
export const effectiveRule = (f: Form, id: WebhookOutcome): RuleState => {
    const o = OUTCOMES.find((x) => x.id === id)
    return o?.inherits && !f.rules[id].custom ? f.rules.CONVERSATION : f.rules[id]
}

/** Channels that will really send for this outcome. */
export const sendsOn = (f: Form, id: WebhookOutcome) => {
    const r = effectiveRule(f, id)
    return channelsOn(f).filter((c) => !!r[c.slot])
}

/** Number of outcomes that can actually send a message right now. */
export const sendingCount = (f: Form) => OUTCOMES.filter((o) => (!o.ai || f.useAi) && sendsOn(f, o.id).length > 0).length

export const getWarnings = (f: Form): string[] => {
    const w: string[] = []
    if (!f.isEnabled) return w
    const on = channelsOn(f)
    if (on.length === 0) {
        w.push("Turn on at least one channel.")
        return w
    }
    if (sendingCount(f) === 0) w.push("Pick a template for at least one outcome, or nothing will be sent.")
    if (!f.useAi && OUTCOMES.some((o) => o.ai && on.some((c) => !!f.rules[o.id][c.slot])))
        w.push("You have messages saved for Interested, Callback or Not interested. They will not send while Smart analysis is off.")
    return w
}

export const when = (iso: string) =>
    new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })

export const plain = (s?: string | null) => (s || "").replace(/<[^>]+>/g, "")