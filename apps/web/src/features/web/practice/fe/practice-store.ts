import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { AgentSettings } from "./agent";
import { defaultAgentSettings, normalizeAgentSettings } from "./agent";
import type { Conversation } from "./practice";

type PracticeState = {
  activeConversationId: Conversation["id"] | null;
  draft: string;
  agentSettings: AgentSettings;
  setActiveConversationId: (id: Conversation["id"] | null) => void;
  setDraft: (value: string) => void;
  clearDraft: () => void;
  setAgentSettings: (settings: AgentSettings) => void;
  updateAgentSettings: (settings: Partial<AgentSettings>) => void;
};

export const usePracticeStore = create<PracticeState>()(
  persist(
    (set) => ({
      activeConversationId: null,
      draft: "",
      agentSettings: defaultAgentSettings,
      setActiveConversationId: (id) => set({ activeConversationId: id }),
      setDraft: (value) => set({ draft: value }),
      clearDraft: () => set({ draft: "" }),
      setAgentSettings: (settings) => set({ agentSettings: normalizeAgentSettings(settings) }),
      updateAgentSettings: (settings) =>
        set((state) => ({
          agentSettings: normalizeAgentSettings({ ...state.agentSettings, ...settings }),
        })),
    }),
    {
      name: "practice-settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        agentSettings: state.agentSettings,
        activeConversationId: state.activeConversationId,
      }),
      merge: (persisted, current) => {
        const incoming = persisted as Partial<PracticeState>;
        return {
          ...current,
          ...incoming,
          agentSettings: normalizeAgentSettings({
            ...current.agentSettings,
            ...(incoming.agentSettings ?? {}),
          }),
        };
      },
    },
  ),
);
