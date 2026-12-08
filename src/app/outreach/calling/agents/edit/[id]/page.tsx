"use client"
import CallingAgentEditor from "@/app/component/outreach/calling/CallingAgentEditor"
import { useParams } from "next/navigation"


export default function EditAgentPage() {
    const { id } = useParams<{ id: string }>()
    return <CallingAgentEditor key={id} agentId={id} />
}