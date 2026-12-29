import { PhoneCall } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import type { JourneyFlowNode } from "@/types/journey-builder";
import WorkflowNodeCard from "./WorkflowNodeCard";

export default function CallingNode({ data, selected }: NodeProps<JourneyFlowNode>) {
  // Only the card text changes; the saved node data is not modified.
  const agentName = data.config?.agentName;
  const view = { ...data, description: agentName ? `Agent: ${agentName}` : "Select a voice agent" };

  return <WorkflowNodeCard data={view} icon={PhoneCall} tone="purple" selected={selected} />;
}