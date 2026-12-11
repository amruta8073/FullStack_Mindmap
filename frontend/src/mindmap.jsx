
import React, { useState } from "react";
import "./mindmap.css";

// Render backend URL
const API_BASE_URL = "https://fullstack-mindmap-1.onrender.com";
function MindMap({ title, onBack, onSave }) {
  const [mapTitle, setMapTitle] = useState(title || "Main Topic");

  const [nodes, setNodes] = useState([
    {
      id: 1,
      text: title || "Main Topic",
      parentId: null,
      level: 0,
      description: "Your central mind map topic."
    }
  ]);

  const [selectedNode, setSelectedNode] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selected = nodes.find(
    (node) => node.id === selectedNode
  );

  // Break long topic names into multiple lines
  const wrapText = (text, maxCharacters = 19) => {
    const words = String(text || "").split(/\s+/);
    const lines = [];
    let currentLine = "";

    words.forEach((word) => {
      if (
        currentLine &&
        (currentLine + " " + word).length > maxCharacters
      ) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = currentLine
          ? currentLine + " " + word
          : word;
      }
    });

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  };

  // Generate mind map using Gemini AI
  const generateWithAI = async () => {
    if (!mapTitle.trim()) {
      alert("Please enter a topic.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/api/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            topic: mapTitle.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "AI generation failed."
        );
      }

      if (!Array.isArray(data.branches)) {
        throw new Error("AI returned an invalid mind map.");
      }

      let newId = 2;

      const generatedNodes = [
        {
          id: 1,
          text: data.title || mapTitle,
          parentId: null,
          level: 0,
          description: data.description || "Main topic",
          source: "ai"
        }
      ];

      data.branches.forEach((branch) => {
        const branchId = newId++;

        generatedNodes.push({
          id: branchId,
          text: branch.name || "Main Branch",
          parentId: 1,
          level: 1,
          description:
            branch.description || "No explanation available.",
          source: "ai"
        });

        (branch.subtopics || []).forEach((subtopic) => {
          generatedNodes.push({
            id: newId++,
            text: subtopic.name || "Subtopic",
            parentId: branchId,
            level: 2,
            description:
              subtopic.description || "No explanation available.",
            source: "ai"
          });
        });
      });

      setNodes(generatedNodes);
      setMapTitle(data.title || mapTitle);
      setSelectedNode(1);

    } catch (err) {
      console.error("MindSpace AI Error:", err);

      setError(
        err.message === "Failed to fetch"
          ? "Could not connect to the backend. Please check your internet connection or try again after a moment."
          : err.message || "Could not connect to AI."
      );
    } finally {
      setLoading(false);
    }
  };

  // Add a manual main branch
  const addBranch = () => {
    const text = prompt("Enter your new branch name:");

    if (!text || !text.trim()) return;

    const newNode = {
      id: Date.now(),
      text: text.trim(),
      parentId: 1,
      level: 1,
      description: "Manually added branch.",
      source: "manual"
    };

    setNodes((previous) => [...previous, newNode]);
    setSelectedNode(newNode.id);
  };

  // Add a manual subtopic
  const addSubBranch = () => {
    if (!selected || selected.level !== 1) {
      alert("Please select a main branch to add a subtopic.");
      return;
    }

    const text = prompt("Enter your subtopic:");

    if (!text || !text.trim()) return;

    const newNode = {
      id: Date.now(),
      text: text.trim(),
      parentId: selected.id,
      level: 2,
      description: "Manually added subtopic.",
      source: "manual"
    };

    setNodes((previous) => [...previous, newNode]);
    setSelectedNode(newNode.id);
  };

  // Delete selected node and its children
  const deleteNode = () => {
    if (!selected || selected.level === 0) {
      alert("The central topic cannot be deleted.");
      return;
    }

    const idsToDelete = [selected.id];

    nodes.forEach((node) => {
      if (node.parentId === selected.id) {
        idsToDelete.push(node.id);
      }
    });

    setNodes((previous) =>
      previous.filter(
        (node) => !idsToDelete.includes(node.id)
      )
    );

    setSelectedNode(1);
  };

  // Mind map layout
  const root = nodes.find((node) => node.level === 0);
  const branches = nodes.filter((node) => node.level === 1);
  const subBranches = nodes.filter((node) => node.level === 2);

  const maxSubtopics = Math.max(
    2,
    ...branches.map(
      (branch) =>
        subBranches.filter(
          (sub) => sub.parentId === branch.id
        ).length
    )
  );

  const rowGap = Math.max(270, maxSubtopics * 105 + 90);

  const canvasHeight = Math.max(
    850,
    branches.length * rowGap + 180
  );

  const centerX = 850;
  const centerY = canvasHeight / 2;

  // Place branches alternately on left and right
  const branchPositions = branches.map((branch, index) => {
    const side = index % 2 === 0 ? -1 : 1;

    return {
      ...branch,
      x: centerX + side * 350,
      y: 90 + rowGap / 2 + index * rowGap,
      side
    };
  });

  // Position subtopics around their parent branch
  const subPositions = subBranches.map((sub) => {
    const parent = branchPositions.find(
      (branch) => branch.id === sub.parentId
    );

    if (!parent) return null;

    const siblings = subBranches.filter(
      (node) => node.parentId === sub.parentId
    );

    const siblingIndex = siblings.findIndex(
      (node) => node.id === sub.id
    );

    const spacing = 105;

    const offset =
      (siblingIndex - (siblings.length - 1) / 2) *
      spacing;

    return {
      ...sub,
      x: parent.x + parent.side * 280,
      y: parent.y + offset,
      side: parent.side
    };
  }).filter(Boolean);

  // Save complete mind map
  const saveMindMap = () => {
    onSave(mapTitle, nodes);
    alert("Your mind map has been saved!");
  };

  // Draw each topic card
  const drawNode = (node, x, y, type) => {
    const isSelected = selectedNode === node.id;

    const lines = wrapText(
      node.text,
      type === "root" ? 22 : 19
    );

    const width = type === "root" ? 240 : 205;

    const height = Math.max(
      type === "root" ? 86 : 76,
      lines.length * 21 + 30
    );

    // Pastel colour palette
    const fill =
      type === "root"
        ? "#F7D3DF"
        : type === "branch"
        ? "#DCEEDC"
        : "#FCE1D2";

    const textColor =
      type === "root"
        ? "#74394F"
        : type === "branch"
        ? "#28583B"
        : "#78452F";

    const borderColor =
      type === "root"
        ? "#C66B8D"
        : type === "branch"
        ? "#83B68B"
        : "#E4A17F";

    const fontSize = type === "root" ? 18 : 15;

    const firstLineY =
      y - ((lines.length - 1) * 21) / 2 + 5;

    return (
      <g
        key={node.id}
        className="mind-node"
        onClick={() => setSelectedNode(node.id)}
        style={{ cursor: "pointer" }}
      >
        <rect
          x={x - width / 2}
          y={y - height / 2}
          width={width}
          height={height}
          rx="18"
          fill={fill}
          stroke={isSelected ? "#A83F68" : borderColor}
          strokeWidth={isSelected ? 5 : 2}
        />

        <text
          x={x}
          y={firstLineY}
          textAnchor="middle"
          fill={textColor}
          fontSize={fontSize}
          fontWeight="700"
        >
          {lines.map((line, index) => (
            <tspan
              key={index}
              x={x}
              dy={index === 0 ? 0 : 21}
            >
              {line}
            </tspan>
          ))}
        </text>
      </g>
    );
  };

  return (
    <div className="editor-page">

      {/* Top Navigation */}
      <header className="editor-header">
        <div className="editor-brand">
          ✦ MindSpace
        </div>

        <h2>{mapTitle}</h2>

        <div className="editor-actions">
          <button
            className="back-btn"
            onClick={onBack}
          >
            ← Dashboard
          </button>

          <button
            className="save-btn"
            onClick={saveMindMap}
          >
            Save Mind Map
          </button>
        </div>
      </header>

      {/* AI Topic Input */}
      <div className="editor-toolbar">
        <input
          type="text"
          value={mapTitle}
          onChange={(e) => setMapTitle(e.target.value)}
          placeholder="Enter a topic, e.g. Cyber Security"
        />

        <button
          onClick={generateWithAI}
          disabled={loading}
        >
          {loading ? "Generating..." : "Generate with AI"}
        </button>

        <button onClick={addBranch}>
          + Add Branch
        </button>

        <button onClick={addSubBranch}>
          + Add Subtopic
        </button>

        <button
          className="delete-btn"
          onClick={deleteNode}
        >
          Delete Selected
        </button>
      </div>

      {error && (
        <p className="mindmap-error">
          {error}
        </p>
      )}

      {/* Mind Map Canvas */}
      <div className="mindmap-canvas">

        <div className="canvas-heading">
          <h3>Mind Map Workspace</h3>
          <p>Click a topic to read its explanation.</p>
        </div>

        <svg
          viewBox={`0 0 1700 ${canvasHeight}`}
          className="mindmap-svg"
          xmlns="http://www.w3.org/2000/svg"
        >

          {/* Connections from central topic */}
          {branchPositions.map((branch) => (
            <line
              key={"line-" + branch.id}
              x1={centerX}
              y1={centerY}
              x2={branch.x}
              y2={branch.y}
              stroke="#C77C9B"
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}

          {/* Connections to subtopics */}
          {subPositions.map((sub) => {
            const parent = branchPositions.find(
              (branch) => branch.id === sub.parentId
            );

            if (!parent) return null;

            return (
              <line
                key={"subline-" + sub.id}
                x1={parent.x}
                y1={parent.y}
                x2={sub.x}
                y2={sub.y}
                stroke="#91B99B"
                strokeWidth="3"
                strokeLinecap="round"
              />
            );
          })}

          {/* Central topic */}
          {root &&
            drawNode(root, centerX, centerY, "root")}

          {/* Main branches */}
          {branchPositions.map((branch) =>
            drawNode(
              branch,
              branch.x,
              branch.y,
              "branch"
            )
          )}

          {/* Subtopics */}
          {subPositions.map((sub) =>
            drawNode(
              sub,
              sub.x,
              sub.y,
              "sub"
            )
          )}

        </svg>
      </div>

      {/* Selected Topic Explanation */}
      <div className="editor-footer">
        <h3>{selected?.text || "Select a topic"}</h3>

        <p>
          {selected?.description ||
            "Click any node to read its explanation."}
        </p>

        <p>
          Total Topics: {nodes.length}
        </p>
      </div>

    </div>
  );
}

export default MindMap;
