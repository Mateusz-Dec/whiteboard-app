import { create } from "zustand";

export const useStore = create((set, get) => ({
  shapes: [],
  history: [[]],
  historyStep: 0,
  tool: "cursor",
  selectedId: null,

  setTool: (tool) => set({ tool, selectedId: null }),
  selectShape: (id) => set({ selectedId: id }),

  addShape: (shape) => {
    const { shapes } = get();
    set({ shapes: [...shapes, shape] });
  },

  updateShape: (id, attrs) => {
    const { shapes } = get();
    set({
      shapes: shapes.map((shape) =>
        shape.id === id ? { ...shape, ...attrs } : shape,
      ),
    });
  },

  saveHistory: () => {
    const { shapes, history, historyStep } = get();
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(shapes);
    set({ history: newHistory, historyStep: newHistory.length - 1 });
  },

  undo: () => {
    const { historyStep, history } = get();
    if (historyStep === 0) return;
    const prevStep = historyStep - 1;
    set({ shapes: history[prevStep], historyStep: prevStep, selectedId: null });
  },

  redo: () => {
    const { historyStep, history } = get();
    if (historyStep === history.length - 1) return;
    const nextStep = historyStep + 1;
    set({ shapes: history[nextStep], historyStep: nextStep, selectedId: null });
  },
}));
