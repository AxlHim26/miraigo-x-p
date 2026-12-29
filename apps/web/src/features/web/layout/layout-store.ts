import { create } from 'zustand';

type LayoutState = {
  sidebarOpen: boolean;
  commandOpen: boolean;
  immersiveMode: boolean;
  createSetOpen: boolean;
  setCreateSetOpen: (createSetOpen: boolean) => void;
  setSidebarOpen: (sidebarOpen: boolean) => void;
  setCommandOpen: (commandOpen: boolean) => void;
  setImmersiveMode: (immersiveMode: boolean) => void;
};

export const useLayoutStore = create<LayoutState>((set) => ({
  sidebarOpen: false,
  commandOpen: false,
  immersiveMode: false,
  createSetOpen: false,
  setCreateSetOpen: (createSetOpen) => set({ createSetOpen }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setImmersiveMode: (immersiveMode) => set({ immersiveMode }),
}));
