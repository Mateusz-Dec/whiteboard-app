import React from "react";
import { Whiteboard } from "./Whiteboard.jsx";
import { useStore } from "./store.js";
import {
  MousePointer2,
  Square,
  Circle as CircleIcon,
  ArrowUpRight,
  Undo2,
  Redo2,
  Download,
  Pencil,
  Hand,
  Type,
} from "lucide-react";

function App() {
  const { tool, setTool, undo, redo, history, historyStep } = useStore();

  const ToolButton = ({ id, icon, label }) => (
    <button
      onClick={() => setTool(id)}
      className={`p-3 rounded-full transition-all duration-200 flex items-center justify-center shrink-0
        ${
          tool === id
            ? "bg-blue-600 text-white shadow-md scale-110"
            : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
        }`}
      title={label}
    >
      {icon}
    </button>
  );

  const ActionButton = ({ onClick, disabled, icon, label, className = "" }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`p-3 rounded-full transition-all duration-200 flex items-center justify-center shrink-0 disabled:opacity-30 disabled:cursor-not-allowed
        ${className || "text-gray-500 hover:bg-gray-100 hover:text-gray-900"}`}
      title={label}
    >
      {icon}
    </button>
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gray-50 text-gray-900 font-sans">
      {/* Floating Toolbar */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-50">
        <div className="flex items-center gap-2 p-2 bg-white shadow-2xl border border-gray-200 rounded-full">
          {/* Sekcja Nawigacji */}
          <div className="flex items-center gap-1">
            <ToolButton
              id="cursor"
              icon={<MousePointer2 size={20} />}
              label="Wybierz"
            />
            <ToolButton id="hand" icon={<Hand size={20} />} label="Przesuń" />
          </div>

          {/* Separator */}
          <div className="w-px h-6 bg-gray-300 mx-1 shrink-0"></div>

          {/* Sekcja Tworzenia */}
          <div className="flex items-center gap-1">
            <ToolButton
              id="rect"
              icon={<Square size={20} />}
              label="Prostokąt"
            />
            <ToolButton
              id="circle"
              icon={<CircleIcon size={20} />}
              label="Koło"
            />
            <ToolButton
              id="arrow"
              icon={<ArrowUpRight size={20} />}
              label="Strzałka"
            />
            <ToolButton
              id="scribble"
              icon={<Pencil size={20} />}
              label="Ołówek"
            />
            <ToolButton id="text" icon={<Type size={20} />} label="Tekst" />
          </div>

          {/* Separator */}
          <div className="w-px h-6 bg-gray-300 mx-1 shrink-0"></div>

          {/* Sekcja Historii */}
          <div className="flex items-center gap-1">
            <ActionButton
              onClick={undo}
              disabled={historyStep === 0}
              icon={<Undo2 size={20} />}
              label="Cofnij"
            />
            <ActionButton
              onClick={redo}
              disabled={historyStep === history.length - 1}
              icon={<Redo2 size={20} />}
              label="Ponów"
            />
          </div>

          {/* Separator */}
          <div className="w-px h-6 bg-gray-300 mx-1 shrink-0"></div>

          {/* Sekcja Akcji */}
          <div className="flex items-center gap-1">
            <ActionButton
              onClick={() => window.exportStageToImage()}
              icon={<Download size={20} />}
              label="Eksportuj"
              className="text-emerald-600 hover:bg-emerald-50"
            />
          </div>
        </div>
      </div>
      <Whiteboard />
    </div>
  );
}

export default App;
