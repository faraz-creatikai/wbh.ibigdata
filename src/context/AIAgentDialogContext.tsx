"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { IoMdClose } from "react-icons/io";
import { BeatLoader } from "react-spinners";
import { Sparkles } from "lucide-react";
import BottomPopup from "@/app/component/popups/BottomPopup";
import AIAgentSidebar from "@/app/component/aiagents/AIAgentSidebar";
import AIGenieWorkspace from "@/app/component/aiagents/AIGenieWorkspace";
import FollowupAgentWorkspace from "@/app/component/aiagents/FollowupAgentWorkspace";
import QualificationAgentWorkspace from "@/app/component/aiagents/QualificationAgentWorkspace";
import RecommendAgentWorkspace from "@/app/component/aiagents/RecommendAgentWorkspace";
import CallingAgentWorkspace from "@/app/component/aiagents/CallingAgentWorkspace";
import SocialMiningAgentWorkspace from "@/app/component/aiagents/MiningAgentWorkspace";
import SocialAgentWorkspace from "@/app/component/aiagents/SocialAgentWorkspace";
import AnalyticsAgentWorkspace from "@/app/component/aiagents/AnalyticsAgentWorkspace";
import ScriptAgentWorkspace from "@/app/component/aiagents/ScriptAgentWorkspace";
import EmailCampaignAgentWorkspace from "@/app/component/aiagents/EmailCampaignAgentWorkspace";
import VideoProjectWorkspace from "@/app/component/aiagents/VideoProjectWorkspace";
import WebhookAgentWorkspace from "@/app/component/aiagents/WebhookAgentWorkspace";

export interface AIAgent {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  campaign?: string;
  targetSegment?: string;
  capability?: string;
  tasksCompleted?: number;
  accuracy?: number;
  createdAt?: string;
  assignedUsers?: string[];
}

export const AGENTS_TYPE_ICON: Record<string, React.ReactNode> = {
  Outreach: <Sparkles />,
  Analytics: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335552/img-8_twulvb.png"
      alt="Analytics"
      className="object-contain w-10 h-10"
    />
  ),
  Calling: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335521/img-6_mky5rb.png"
      alt="Calling"
      className="object-contain w-10 h-10"
    />
  ),
  Research: <img src="/icons/research.png" alt="Research" />,
  Automation: <img src="/icons/automation.png" alt="Automation" />,
  Followup: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335523/img-7_xjwzbl.png"
      alt="Followup"
      className="object-contain w-10 h-10"
    />
  ),
  Matching: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335520/img-2_l1xdll.png"
      alt="Matching"
      className="object-contain w-10 h-10"
    />
  ),
  Qualification: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335520/img-1_nz99v7.png"
      alt="Qualification"
      className="object-contain w-10 h-10"
    />
  ),
  Recommendation: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335520/img-3_scja92.png"
      alt="Recommendation"
      className="object-contain w-10 h-10"
    />
  ),
  Mining: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335520/img-3_scja92.png"
      alt="Mining"
      className="object-contain w-10 h-10"
    />
  ),
  Social: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335521/img-4_damgxf.png"
      alt="Social"
      className="object-contain w-10 h-10"
    />
  ),
  Script: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335553/img-10_ajsusz.png"
      alt="Script"
      className="object-contain w-10 h-10"
    />
  ),
  Assistant: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335552/img-8_twulvb.png"
      alt="Assistant"
      className="object-contain w-10 h-10"
    />
  ),
  Email: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335523/img-7_xjwzbl.png"
      alt="Email"
      className="object-contain w-10 h-10"
    />
  ),
  Video: (
    <img
      src="https://res.cloudinary.com/djipgt6vc/image/upload/v1774335520/img-3_scja92.png"
      alt="Video"
      className="object-contain w-10 h-10"
    />
  ),
  default: "AG",
};

interface OpenAgentOptions {
  agent?: AIAgent;
  type?: string;
  name?: string;
}

interface AIAgentDialogContextValue {
  isAIAgentsDialogOpen: boolean;
  setIsAIAgentDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedAgent: AIAgent | null;
  setSelectedAgent: React.Dispatch<React.SetStateAction<AIAgent | null>>;
  agents: AIAgent[];
  setAgents: React.Dispatch<React.SetStateAction<AIAgent[]>>;
  openAgentDialog: (target?: string | AIAgent | OpenAgentOptions) => void;
  closeAgentDialog: () => void;
}

const AIAgentDialogContext = createContext<AIAgentDialogContextValue | null>(
  null
);

export function AIAgentDialogProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAIAgentsDialogOpen, setIsAIAgentDialogOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AIAgent | null>(null);
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [aiLoading] = useState(false);
  const [currentStep] = useState("");

  const openAgentDialog = useCallback(
    (target?: string | AIAgent | OpenAgentOptions) => {
      if (!target) {
        if (!selectedAgent && agents.length > 0) {
          setSelectedAgent(agents[0]);
        }
        setIsAIAgentDialogOpen(true);
        return;
      }

      if (typeof target === "string") {
        const matched = agents.find(
          (a) => a.type.toLowerCase() === target.toLowerCase()
        );
        setSelectedAgent(
          matched || {
            id: `virtual-${target.toLowerCase()}`,
            name: target === "Matching" ? "AI Genie" : `${target} Agent`,
            description: "",
            type: target,
            status: "active",
          }
        );
      } else if ("id" in target && target.id) {
        setSelectedAgent(target as AIAgent);
      } else {
        const opts = target as OpenAgentOptions;
        if (opts.agent) {
          setSelectedAgent(opts.agent);
        } else if (opts.type) {
          const matched = agents.find(
            (a) => a.type.toLowerCase() === opts.type!.toLowerCase()
          );
          setSelectedAgent(
            matched || {
              id: `virtual-${opts.type.toLowerCase()}`,
              name: opts.name || `${opts.type} Agent`,
              description: "",
              type: opts.type,
              status: "active",
            }
          );
        }
      }

      setIsAIAgentDialogOpen(true);
    },
    [agents, selectedAgent]
  );

  const closeAgentDialog = useCallback(() => {
    setIsAIAgentDialogOpen(false);
  }, []);

  return (
    <AIAgentDialogContext.Provider
      value={{
        isAIAgentsDialogOpen,
        setIsAIAgentDialogOpen,
        selectedAgent,
        setSelectedAgent,
        agents,
        setAgents,
        openAgentDialog,
        closeAgentDialog,
      }}
    >
      {children}

      <BottomPopup onClose={closeAgentDialog} isOpen={isAIAgentsDialogOpen}>
        {({ isMaximized, toggleMaximize }) => (
          <div
            className={`flex flex-row relative overflow-hidden ${
              isMaximized ? "" : "rounded-t-2xl"
            } h-[100%] w-full`}
            style={{ background: "#ffffff" }}
          >
            {/* LEFT DARK SIDEBAR */}
            {!isMaximized && (
              <AIAgentSidebar
                selectedAgent={selectedAgent}
                AGENTS_TYPE_ICON={AGENTS_TYPE_ICON}
                onClose={closeAgentDialog}
              />
            )}

            {/* RIGHT WORKSPACE */}
            <div className="flex-1 flex flex-col pb-5 w-full overflow-hidden bg-white">
              {/* Top strip */}
              <div
                className="flex items-center justify-between relative px-5 flex-shrink-0 border-b"
                style={{
                  height: "44px",
                  background: "#f8fafc",
                  borderColor: "#e2e8f0",
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="text-[9px] font-semibold uppercase tracking-widest"
                    style={{ color: "#94a3b8" }}
                  >
                    Workspace
                  </span>
                  <div
                    className="w-px h-3.5"
                    style={{ background: "#e2e8f0" }}
                  />
                  {/* Live badge */}
                  <div
                    className="flex items-center gap-1.5 px-2 py-0.5 rounded-full"
                    style={{
                      background: aiLoading
                        ? "rgba(56,189,248,0.1)"
                        : "rgba(16,185,129,0.08)",
                      border: `1px solid ${
                        aiLoading
                          ? "rgba(56,189,248,0.25)"
                          : "rgba(16,185,129,0.2)"
                      }`,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        background: aiLoading ? "#38bdf8" : "#10b981",
                        animation: aiLoading ? "pulse 1s infinite" : "none",
                      }}
                    />
                    <span
                      className="text-[9px] font-mono font-medium flex items-center gap-1"
                      style={{ color: aiLoading ? "#0ea5e9" : "#10b981" }}
                    >
                      {currentStep || "Ready"}
                      {aiLoading && <BeatLoader size={2} color="#0ea5e9" />}
                    </span>
                  </div>
                </div>

                {/* Maximize + Close */}
                <div className="flex items-center gap-1 absolute top-2 right-2 z-50">
                  <button
                    onClick={toggleMaximize}
                    title={isMaximized ? "Minimize" : "Maximize"}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-transparent text-[#94a3b8] hover:bg-[#e0f2fe] hover:text-[#0284c7] transition-all cursor-pointer"
                  >
                    {isMaximized ? (
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="4 14 10 14 10 20" />
                        <polyline points="20 10 14 10 14 4" />
                        <line x1="10" y1="14" x2="3" y2="21" />
                        <line x1="21" y1="3" x2="14" y2="10" />
                      </svg>
                    ) : (
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="15 3 21 3 21 9" />
                        <polyline points="9 21 3 21 3 15" />
                        <line x1="21" y1="3" x2="14" y2="10" />
                        <line x1="3" y1="21" x2="10" y2="14" />
                      </svg>
                    )}
                  </button>

                  <button
                    onClick={closeAgentDialog}
                    className="w-7 h-7 flex items-center justify-center rounded-lg bg-transparent text-[#94a3b8] hover:bg-[#fee2e2] hover:text-[#ef4444] transition-all cursor-pointer"
                  >
                    <IoMdClose size={18} />
                  </button>
                </div>
              </div>

              {/* WORKSPACE SWITCHER */}
              {selectedAgent?.type === "Matching" ? (
                <AIGenieWorkspace agentName={selectedAgent.name} />
              ) : selectedAgent?.type === "Followup" ? (
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  <FollowupAgentWorkspace data={selectedAgent} />
                </div>
              ) : selectedAgent?.type === "Qualification" ? (
                <div className="flex-1 overflow-hidden px-6 py-4">
                  <QualificationAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Recommendation" ? (
                <div className="flex-1 overflow-hidden px-6 py-4">
                  <RecommendAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Calling" ? (
                <div className="flex-1 overflow-y-auto px-6">
                  <CallingAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Mining" ? (
                <div className="flex-1 overflow-hidden">
                  <SocialMiningAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Social" ? (
                <div className="flex-1 overflow-hidden">
                  <SocialAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Analytics" ? (
                <div className="flex-1 overflow-hidden px-6 py-4">
                  <AnalyticsAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Script" ? (
                <div className="flex-1 overflow-hidden px-6 py-4">
                  <ScriptAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Email" ? (
                <div className="flex-1 overflow-hidden px-6 py-4">
                  <EmailCampaignAgentWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Video" ? (
                <div className="flex-1 overflow-hidden px-6 py-4">
                  <VideoProjectWorkspace isOpen={isAIAgentsDialogOpen} />
                </div>
              ) : selectedAgent?.type === "Assistant" ? (
                <div className="flex-1 overflow-hidden px-6 py-4">
                  <WebhookAgentWorkspace
                    isOpen={isAIAgentsDialogOpen}
                    agent={selectedAgent}
                  />
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center py-16 text-center px-6">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                    style={{ background: "#fff1f2" }}
                  >
                    <span className="text-xl" style={{ color: "#f43f5e" }}>
                      !
                    </span>
                  </div>
                  <p
                    className="text-[14px] font-semibold"
                    style={{ color: "#334155" }}
                  >
                    Something went wrong
                  </p>
                  <p
                    className="text-[12px] mt-1"
                    style={{ color: "#94a3b8" }}
                  >
                    Please try again later
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </BottomPopup>
    </AIAgentDialogContext.Provider>
  );
}

export function useAIAgentDialog() {
  const ctx = useContext(AIAgentDialogContext);
  if (!ctx) {
    throw new Error(
      "useAIAgentDialog must be used inside AIAgentDialogProvider"
    );
  }
  return ctx;
}