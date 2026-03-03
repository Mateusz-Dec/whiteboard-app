import React, { useRef, useEffect, useState } from "react";
import {
  Stage,
  Layer,
  Rect,
  Circle,
  Arrow,
  Transformer,
  Line,
  Text,
} from "react-konva";
import { useStore } from "./store";
import { v4 as uuidv4 } from "uuid";

export const Whiteboard = () => {
  const {
    shapes,
    tool,
    selectedId,
    setTool,
    addShape,
    updateShape,
    selectShape,
    saveHistory,
  } = useStore();
  const isDrawing = useRef(false);
  const currentShapeId = useRef(null);
  const stageRef = useRef(null);
  const transformerRef = useRef(null);

  // Stan dla edycji tekstu
  const [editingText, setEditingText] = useState(null);

  useEffect(() => {
    if (selectedId && transformerRef.current && stageRef.current) {
      const node = stageRef.current.findOne("#" + selectedId);
      if (node) {
        transformerRef.current.nodes([node]);
        transformerRef.current.getLayer()?.batchDraw();
      }
    }
  }, [selectedId]);

  const handleMouseDown = (e) => {
    const clickedOnEmpty = e.target === e.target.getStage();
    if (clickedOnEmpty) selectShape(null);

    if (tool === "hand" || tool === "cursor") return;

    isDrawing.current = true;

    const stage = e.target.getStage();
    if (!stage) return;
    const transform = stage.getAbsoluteTransform().copy();
    transform.invert();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const pos = transform.point(pointer);

    if (!pos) return;

    const id = uuidv4();
    currentShapeId.current = id;
    const baseShape = {
      id,
      type: tool,
      x: pos.x,
      y: pos.y,
      fill: "transparent",
      stroke: "#000000",
      strokeWidth: 2,
    };

    if (tool === "rect" || tool === "circle")
      addShape({ ...baseShape, width: 0, height: 0 });
    else if (tool === "arrow") addShape({ ...baseShape, points: [0, 0, 0, 0] });
    else if (tool === "scribble") addShape({ ...baseShape, points: [0, 0] });
    else if (tool === "text") {
      // Od razu dodajemy pusty tekst i wchodzimy w tryb edycji
      addShape({ ...baseShape, text: "", fontSize: 24 });
      isDrawing.current = false;
      setTool("cursor"); // Przełączamy na kursor, żeby nie dodawać tekstu w nieskończoność
      saveHistory();

      // Obliczamy pozycję inputa na ekranie
      const stageBox = stage.container().getBoundingClientRect();
      const pointer = stage.getPointerPosition();
      setEditingText({
        id,
        x: stageBox.left + pointer.x,
        y: stageBox.top + pointer.y,
        value: "",
      });
    }
  };

  const handleMouseMove = (e) => {
    if (!isDrawing.current || !currentShapeId.current) return;
    const stage = e.target.getStage();
    if (!stage) return;

    const transform = stage.getAbsoluteTransform().copy();
    transform.invert();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const pos = transform.point(pointer);

    const shape = shapes.find((s) => s.id === currentShapeId.current);
    if (!shape) return;

    if (tool === "rect") {
      updateShape(shape.id, {
        width: pos.x - shape.x,
        height: pos.y - shape.y,
      });
    } else if (tool === "circle") {
      const r = Math.sqrt(
        Math.pow(pos.x - shape.x, 2) + Math.pow(pos.y - shape.y, 2),
      );
      updateShape(shape.id, { width: r, height: r });
    } else if (tool === "arrow") {
      updateShape(shape.id, {
        points: [0, 0, pos.x - shape.x, pos.y - shape.y],
      });
    } else if (tool === "scribble") {
      const newPoints = shape.points
        ? [...shape.points, pos.x - shape.x, pos.y - shape.y]
        : [];
      updateShape(shape.id, { points: newPoints });
    }
  };

  const handleMouseUp = () => {
    if (isDrawing.current) {
      isDrawing.current = false;
      saveHistory();
    }
  };

  const handleWheel = (e) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const scaleBy = 1.1;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();

    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;

    stage.scale({ x: newScale, y: newScale });

    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    };
    stage.position(newPos);
  };

  const handleTextDblClick = (shape) => {
    const stage = stageRef.current;
    if (!stage) return;

    const shapeNode = stage.findOne("#" + shape.id);
    if (!shapeNode) return;

    const textPosition = shapeNode.getAbsolutePosition();
    const stageBox = stage.container().getBoundingClientRect();

    setEditingText({
      id: shape.id,
      x: stageBox.left + textPosition.x,
      y: stageBox.top + textPosition.y,
      value: shape.text || "",
    });
  };

  window.exportStageToImage = () => {
    const stage = stageRef.current;
    if (!stage) return;

    // 1. Pobieramy obraz jako surowe dane (przezroczyste PNG)
    const dataURL = stage.toDataURL({ pixelRatio: 2 });

    // 2. Tworzymy tymczasowy obraz, aby nałożyć białe tło
    const img = new Image();
    img.src = dataURL;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      // Wypełniamy białym tłem
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Rysujemy scenę
      ctx.drawImage(img, 0, 0);

      // Pobieramy gotowy plik
      const link = document.createElement("a");
      link.download = "whiteboard.png";
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
  };

  return (
    <div
      className="w-full h-full bg-gray-50"
      style={{
        backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <Stage
        ref={stageRef}
        width={window.innerWidth}
        height={window.innerHeight}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        draggable={tool === "hand"}
        className={`${tool === "hand" ? "cursor-grab active:cursor-grabbing" : tool === "cursor" ? "cursor-default" : "cursor-crosshair"}`}
      >
        <Layer>
          {shapes.map((shape) => {
            const commonProps = {
              id: shape.id,
              x: shape.x,
              y: shape.y,
              stroke: shape.stroke,
              strokeWidth: shape.strokeWidth,
              rotation: shape.rotation || 0,
              scaleX: shape.scaleX || 1,
              scaleY: shape.scaleY || 1,
              draggable: tool === "cursor",
              onClick: () => tool === "cursor" && selectShape(shape.id),
              onDragEnd: (e) => {
                updateShape(shape.id, { x: e.target.x(), y: e.target.y() });
                saveHistory();
              },
            };
            // ... (Reszta renderowania kształtów identyczna jak w wersji TS, ale bez typów)
            if (shape.type === "rect")
              return (
                <Rect
                  key={shape.id}
                  {...commonProps}
                  width={shape.width}
                  height={shape.height}
                />
              );
            if (shape.type === "circle")
              return (
                <Circle key={shape.id} {...commonProps} radius={shape.width} />
              );
            if (shape.type === "arrow")
              return (
                <Arrow
                  key={shape.id}
                  {...commonProps}
                  points={shape.points}
                  pointerLength={10}
                  pointerWidth={10}
                  fill="black"
                />
              );
            if (shape.type === "scribble")
              return (
                <Line
                  key={shape.id}
                  {...commonProps}
                  points={shape.points}
                  tension={0.5}
                  lineCap="round"
                  lineJoin="round"
                />
              );
            if (shape.type === "text")
              return (
                <Text
                  key={shape.id}
                  {...commonProps}
                  text={shape.text}
                  fontSize={shape.fontSize || 24}
                  fill={shape.stroke}
                  onDblClick={() => handleTextDblClick(shape)}
                />
              );
            return null;
          })}
          {selectedId && (
            <Transformer
              ref={transformerRef}
              onTransformEnd={() => {
                // Logika transformera (identyczna jak w TS)
                const node = transformerRef.current?.nodes()[0];
                if (node) {
                  const scaleX = node.scaleX();
                  const scaleY = node.scaleY();
                  const rotation = node.rotation();
                  const id = node.id();
                  const shape = shapes.find((s) => s.id === id);

                  node.scaleX(1);
                  node.scaleY(1);

                  if (shape?.type === "rect") {
                    updateShape(id, {
                      x: node.x(),
                      y: node.y(),
                      rotation,
                      width: Math.max(5, node.width() * scaleX),
                      height: Math.max(5, node.height() * scaleY),
                    });
                  } else if (shape?.type === "circle") {
                    updateShape(id, {
                      x: node.x(),
                      y: node.y(),
                      rotation,
                      width: Math.max(5, (node.width() * scaleX) / 2),
                      height: Math.max(5, (node.height() * scaleY) / 2),
                    });
                  } else if (shape?.type === "text") {
                    updateShape(id, {
                      x: node.x(),
                      y: node.y(),
                      rotation,
                      fontSize: (shape.fontSize || 20) * scaleX,
                    });
                  } else {
                    updateShape(id, {
                      x: node.x(),
                      y: node.y(),
                      rotation,
                      scaleX,
                      scaleY,
                    }); // Arrow/Scribble
                  }
                  saveHistory();
                }
              }}
            />
          )}
        </Layer>
      </Stage>
      {editingText && (
        <textarea
          value={editingText.value}
          onChange={(e) =>
            setEditingText({ ...editingText, value: e.target.value })
          }
          onBlur={() => {
            // Jeśli tekst jest pusty przy wyjściu, usuń kształt (opcjonalne, tutaj zostawiamy pusty lub domyślny)
            const finalVal =
              editingText.value.trim() === "" ? "Tekst" : editingText.value;
            updateShape(editingText.id, { text: finalVal });
            setEditingText(null);
            saveHistory();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              const finalVal =
                editingText.value.trim() === "" ? "Tekst" : editingText.value;
              updateShape(editingText.id, { text: finalVal });
              setEditingText(null);
              saveHistory();
            }
          }}
          style={{
            position: "absolute",
            top: editingText.y - 2, // Lekka korekta żeby pokrywało się z tekstem na canvasie
            left: editingText.x,
            fontSize: "24px",
            lineHeight: 1,
            color: "black",
            border: "none",
            padding: "0px",
            margin: 0,
            background: "transparent",
            outline: "none",
            resize: "none",
            overflow: "hidden",
            whiteSpace: "pre",
            zIndex: 100,
            minWidth: "100px",
            minHeight: "50px",
            fontFamily: "sans-serif",
          }}
          autoFocus
          placeholder="Wpisz tekst..."
        />
      )}
    </div>
  );
};
