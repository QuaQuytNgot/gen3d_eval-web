import React, { useRef, useEffect, useState } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF, Environment } from "@react-three/drei";
import { OBJLoader } from "three-stdlib";
import * as THREE from "three";
import { useControls, Leva } from "leva";

// Global reference để đồng bộ controls
const syncedControls = { current: null };

function SyncedOrbitControls() {
  const controls = useRef();
  const { camera, gl } = useThree();

  useEffect(() => {
    controls.current.addEventListener("change", () => {
      syncedControls.current = controls.current;
    });
  }, []);

  useFrame(() => {
    if (syncedControls.current && syncedControls.current !== controls.current) {
      controls.current.target.copy(syncedControls.current.target);
      controls.current.object.position.copy(
        syncedControls.current.object.position
      );
      controls.current.object.quaternion.copy(
        syncedControls.current.object.quaternion
      );
      controls.current.update();
    }
  });

  return <OrbitControls ref={controls} args={[camera, gl.domElement]} />;
}

function GLBModel({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} scale={1.5} />;
}

function OBJModel({ url }) {
  const objRef = useRef();
  useEffect(() => {
    new OBJLoader().load(url, (obj) => {
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material = new THREE.MeshStandardMaterial({
            color: "lightgreen",
          });
        }
      });
      obj.scale.set(1.5, 1.5, 1.5);
      objRef.current.add(obj);
    });
  }, [url]);
  return <group ref={objRef} />;
}

function Viewer({ children, vertexCount }) {
  const { ambientIntensity, dirIntensity, dirColor, envPreset } = useControls(
    "Lighting",
    {
      ambientIntensity: { value: 1.2, min: 0, max: 3, step: 0.1 },
      dirIntensity: { value: 1.5, min: 0, max: 3, step: 0.1 },
      dirColor: "#ffffff",
      envPreset: {
        options: ["city", "sunset", "dawn", "night", "forest", "studio", "warehouse"],
        value: "studio",
      },
    }
  );

  return (
    <div style={{ position: "relative", width: "100%", height: "450px" }}>
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          background: "rgba(0,0,0,0.7)",
          color: "white",
          padding: "8px 12px",
          borderRadius: "4px",
          fontSize: "14px",
          zIndex: 10,
        }}
      >
        vertex count: {vertexCount}
      </div>

      <Leva collapsed style={{ position: "absolute", top: 10, right: 10, zIndex: 20 }} />

      <Canvas
        style={{ width: "100%", height: "100%" }}
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        camera={{ position: [3, 2, 3], fov: 45 }}
      >
        <ambientLight intensity={ambientIntensity} />
        <directionalLight
          position={[5, 10, 5]}
          intensity={dirIntensity}
          color={dirColor}
        />
        <directionalLight position={[-5, 5, -5]} intensity={dirIntensity * 0.5} />
        <hemisphereLight
          skyColor={"#ffffff"}
          groundColor={"#444444"}
          intensity={0.5}
        />

        <Environment preset={envPreset} background={false} />

        {children}
        <SyncedOrbitControls />
      </Canvas>
    </div>
  );
}

// Cấu trúc data: Mỗi ảnh có 3 model (a, b, c)
// Tổ hợp: a-b, a-c, b-c = 3 cặp
const IMAGES_DATA = [
  {
    id: 1,
    name: "Image 1",
    image: "/images/1.jpg",
    models: [
      { name: "trellis", vertices: 12000 },
      { name: "wonder3d", vertices: 12000 },
      // { name: "model_c", vertices: 24531 },
    ],
  },
  {
    id: 2,
    name: "Image 2",
    image: "/images/2.jpg",
    models: [
      { name: "trellis", vertices: 12000 },
      { name: "wonder3d", vertices: 12000 },
      // { name: "model_c", vertices: 19823 },
    ],
  },
  {
    id: 3,
    name: "Image 3",
    image: "/images/3.jpg",
    models: [
      { name: "trellis", vertices: 12000 },
      { name: "wonder3d", vertices: 12000 },
      // { name: "model_c", vertices: 26543 },
    ],
  },
  {
    id: 4,
    name: "Image 4",
    image: "/images/4.jpg",
    models: [
      { name: "trellis", vertices: 100 },
      { name: "wonder3d", vertices: 100 },
      // { name: "model_c", vertices: 26543 },
    ],
  },
];

// Tạo list tất cả tổ hợp cần vote
function generateAllPairs() {
  const pairs = [];
  let pairId = 1;

  IMAGES_DATA.forEach((image) => {
    const models = image.models;
    // Tổ hợp: (0,1), (0,2), (1,2)
    // const combinations = [
    //   [0, 1],
    //   [0, 2],
    //   [1, 2],
    // ];
    const combinations = [];
    for (let i = 0; i < models.length; i++) {
      for (let j = i + 1; j < models.length; j++) {
        combinations.push([i, j]);
      }
    }

    combinations.forEach(([idxA, idxB]) => {
      pairs.push({
        pairId: pairId++,
        imageId: image.id,
        imageName: image.name,
        imageFile: image.image,
        modelA: {
          name: models[idxA].name,
          path: `/model/image${image.id}/${models[idxA].name}`,
          vertices: models[idxA].vertices,
        },
        modelB: {
          name: models[idxB].name,
          path: `/model/image${image.id}/${models[idxB].name}`,
          vertices: models[idxB].vertices,
        },
      });
    });
  });

  return pairs;
}

const ALL_PAIRS = generateAllPairs();

// Shuffle function để random thứ tự vote
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function App() {
  const [votes, setVotes] = useState([]);
  const [renderFormat, setRenderFormat] = useState("glb");
  const [pairIndex, setPairIndex] = useState(0);
  const [shuffledPairs] = useState(() => shuffleArray(ALL_PAIRS));
  const [stats, setStats] = useState({ aWins: 0, bWins: 0, skips: 0 });
  const [imageError, setImageError] = useState(false);
  const [votedPairs, setVotedPairs] = useState(new Set());

  const currentPair = shuffledPairs[pairIndex];
  const isCompleted = pairIndex >= shuffledPairs.length;

  const handleVote = (choice) => {
    if (isCompleted) return;

    const voteData = {
      timestamp: new Date().toISOString(),
      choice: choice,
      format: renderFormat,
      pairId: currentPair.pairId,
      imageId: currentPair.imageId,
      imageName: currentPair.imageName,
      modelA: currentPair.modelA.name,
      modelB: currentPair.modelB.name,
    };

    const newVotes = [...votes, voteData];
    setVotes(newVotes);

    setStats((prev) => ({
      ...prev,
      aWins: choice === "A" ? prev.aWins + 1 : prev.aWins,
      bWins: choice === "B" ? prev.bWins + 1 : prev.bWins,
      skips: choice === "Skip" ? prev.skips + 1 : prev.skips,
    }));

    localStorage.setItem("3d_voting_results", JSON.stringify(newVotes));
    console.log("Vote recorded:", voteData);

    // Cập nhật voted pairs và chuyển sang cặp tiếp theo
    const newVotedPairs = new Set(votedPairs);
    newVotedPairs.add(currentPair.pairId);
    setVotedPairs(newVotedPairs);

    setPairIndex(pairIndex + 1);
    setImageError(false);
  };

  const exportResults = () => {
    const dataStr = JSON.stringify(votes, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `voting_results_${new Date().getTime()}.json`;
    link.click();
  };

  useEffect(() => {
    const saved = localStorage.getItem("3d_voting_results");
    if (saved) {
      const parsed = JSON.parse(saved);
      setVotes(parsed);
      const newStats = parsed.reduce(
        (acc, vote) => {
          if (vote.choice === "A") acc.aWins++;
          else if (vote.choice === "B") acc.bWins++;
          else if (vote.choice === "Skip") acc.skips++;
          return acc;
        },
        { aWins: 0, bWins: 0, skips: 0 }
      );
      setStats(newStats);
    }
  }, []);

  const getModelUrl = (model) => {
    return (
      process.env.PUBLIC_URL +
      model.path +
      (renderFormat === "glb" ? ".glb" : ".obj")
    );
  };

  if (isCompleted) {
    return (
      <div
        style={{
          padding: "40px 20px",
          maxWidth: "1600px",
          margin: "0 auto",
          background: "#1a1a1a",
          minHeight: "100vh",
          color: "white",
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <h1 style={{ fontSize: "48px", marginBottom: "20px" }}>
          DOnE heheheheheheheheh
        </h1>
        {/* <p style={{ fontSize: "18px", marginBottom: "30px", color: "#aaa" }}>
          Bạn đã vote hết tất cả {shuffledPairs.length} tổ hợp
        </p> */}
        <div style={{ marginBottom: "30px", fontSize: "16px" }}>
          <p>Total Votes: {votes.length}</p>
          <p>A Over: {stats.aWins}</p>
          <p>B Over: {stats.bWins}</p>
          {/* <p>Skips: {stats.skips}</p> */}
        </div>
        <button
          onClick={exportResults}
          style={{
            padding: "15px 30px",
            fontSize: "16px",
            background: "#2a5a2a",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Export Results
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: "20px",
        maxWidth: "1600px",
        margin: "0 auto",
        background: "#1a1a1a",
        minHeight: "100vh",
        color: "white",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <h1 style={{ textAlign: "center", marginBottom: "10px" }}>
        Which is better?
      </h1>
      <p style={{ textAlign: "center", color: "#888", marginBottom: "30px" }}>
        Use mouse/touch to change the view.
      </p>

      {/* Stats and Format Control */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          flexWrap: "wrap",
          gap: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "20px",
            fontSize: "14px",
            flex: 1,
            minWidth: "300px",
          }}
        >
          <span>Progress: {votedPairs.size}/{shuffledPairs.length}</span>
          <span>A Wins: {stats.aWins}</span>
          <span>B Wins: {stats.bWins}</span>
          <span>Skips: {stats.skips}</span>
        </div>

        {/* Format Toggle Buttons */}
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={() => setRenderFormat("glb")}
            style={{
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: "bold",
              background: renderFormat === "glb" ? "#4a9f4a" : "#3a3a3a",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) =>
              renderFormat !== "glb" && (e.target.style.background = "#4a4a4a")
            }
            onMouseLeave={(e) =>
              renderFormat !== "glb" && (e.target.style.background = "#3a3a3a")
            }
          >
            .GLB
          </button>
          <button
            onClick={() => setRenderFormat("obj")}
            style={{
              padding: "8px 16px",
              fontSize: "14px",
              fontWeight: "bold",
              background: renderFormat === "obj" ? "#4a9f4a" : "#3a3a3a",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              transition: "background 0.2s",
            }}
            onMouseEnter={(e) =>
              renderFormat !== "obj" && (e.target.style.background = "#4a4a4a")
            }
            onMouseLeave={(e) =>
              renderFormat !== "obj" && (e.target.style.background = "#3a3a3a")
            }
          >
            .OBJ
          </button>
        </div>
      </div>

      {/* Single Image Preview */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginBottom: "30px",
        }}
      >
        <div
          style={{
            maxWidth: "400px",
            background: "#2a2a2a",
            borderRadius: "8px",
            padding: "15px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "250px",
          }}
        >
          <p style={{ marginBottom: "10px", color: "#aaa", fontSize: "12px" }}>
            {currentPair.imageName}
          </p>
          {!imageError ? (
            <img
              src={currentPair.imageFile}
              alt="Model preview"
              onError={() => setImageError(true)}
              style={{
                maxWidth: "100%",
                maxHeight: "220px",
                borderRadius: "4px",
              }}
            />
          ) : (
            <div style={{ color: "#888", textAlign: "center" }}>
              Image not found
            </div>
          )}
        </div>
      </div>

      {/* 3D Model Viewers */}
      <div style={{ display: "flex", gap: "20px", marginBottom: "20px" }}>
        <div
          style={{
            flex: 1,
            background: "#2a2a2a",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          <Viewer vertexCount={currentPair.modelA.vertices}>
            {renderFormat === "glb" ? (
              <GLBModel url={getModelUrl(currentPair.modelA)} />
            ) : (
              <OBJModel url={getModelUrl(currentPair.modelA)} />
            )}
          </Viewer>
        </div>

        <div
          style={{
            flex: 1,
            background: "#2a2a2a",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          <Viewer vertexCount={currentPair.modelB.vertices}>
            {renderFormat === "glb" ? (
              <GLBModel url={getModelUrl(currentPair.modelB)} />
            ) : (
              <OBJModel url={getModelUrl(currentPair.modelB)} />
            )}
          </Viewer>
        </div>
      </div>

      {/* Voting Buttons */}
      <div
        style={{
          display: "flex",
          gap: "15px",
          justifyContent: "center",
          marginBottom: "30px",
        }}
      >
        <button
          onClick={() => handleVote("A")}
          style={{
            flex: 1,
            maxWidth: "300px",
            padding: "15px",
            fontSize: "16px",
            fontWeight: "bold",
            background: "#4a4a4a",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            transition: "background 0.2s",
          }}
          onMouseEnter={(e) => (e.target.style.background = "#5a5a5a")}
          onMouseLeave={(e) => (e.target.style.background = "#4a4a4a")}
        >
          A is Better
        </button>

        <button
          onClick={() => handleVote("B")}
          style={{
            flex: 1,
            maxWidth: "300px",
            padding: "15px",
            fontSize: "16px",
            fontWeight: "bold",
            background: "#4a4a4a",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            transition: "background 0.2s",
          }}
          onMouseEnter={(e) => (e.target.style.background = "#5a5a5a")}
          onMouseLeave={(e) => (e.target.style.background = "#4a4a4a")}
        >
          B is Better
        </button>

        <button
          onClick={() => handleVote("Skip")}
          style={{
            flex: 1,
            maxWidth: "200px",
            padding: "15px",
            fontSize: "16px",
            fontWeight: "bold",
            background: "#3a3a3a",
            color: "#aaa",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            transition: "background 0.2s",
          }}
          onMouseEnter={(e) => (e.target.style.background = "#4a4a4a")}
          onMouseLeave={(e) => (e.target.style.background = "#3a3a3a")}
        >
          Skip
        </button>
      </div>

      {/* Export Button */}
      <div style={{ textAlign: "center" }}>
        <button
          onClick={exportResults}
          style={{
            padding: "10px 20px",
            fontSize: "14px",
            background: "#2a5a2a",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
          disabled={votes.length === 0}
        >
          Export Results {/* ({votes.length} votes) */}
        </button>
      </div>
    </div>
  );
}