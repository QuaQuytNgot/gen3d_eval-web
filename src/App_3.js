// src/App.js
import React, { useState, Suspense, useRef, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";

/*
  Example assets: mỗi asset có 2 file .glb
  Thay bằng danh sách thật của bạn.
*/
const assets = [
  {
    id: 1,
    image: "/images/cat.jpg",
    modelA: "/models/1.glb",
    modelB: "/models/1.obj",
  },
  {
    id: 2,
    image: "/images/dog.jpg",
    modelA: "/models/2.glb",
    modelB: "/models/3.glb",
  },
];

// simple Model loader component
function Model({ url }) {
  const gltf = useGLTF(url);
  return <primitive object={gltf.scene} dispose={null} />;
}

/*
  OrbitSync: mounted *inside* a Canvas. 
  - id: unique id for this viewer (e.g. "left" / "right")
  - syncState: object with pos, quat, target, source
  - setSyncState: function to update global sync state
*/
function OrbitSync({ id, syncState, setSyncState }) {
  const controlsRef = useRef();
  const isSyncingRef = useRef(false);
  const { camera } = useThree();

  // send local changes to global syncState
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onChange = () => {
      if (isSyncingRef.current) return;
      // package camera position, quaternion, and controls target
      setSyncState({
        pos: camera.position.toArray(),
        quat: camera.quaternion.toArray(),
        target: controls.target.toArray(),
        source: id,
        ts: Date.now(),
      });
    };
    controls.addEventListener("change", onChange);
    return () => controls.removeEventListener("change", onChange);
  }, [camera, setSyncState, id]);

  // apply external syncState to this viewer (unless it originated here)
  useEffect(() => {
    if (!syncState) return;
    if (syncState.source === id) return; // skip if this is the originator
    const controls = controlsRef.current;
    if (!controls) return;

    // mark as syncing so local change won't re-emit
    isSyncingRef.current = true;

    // apply camera transform + target
    camera.position.fromArray(syncState.pos);
    camera.quaternion.fromArray(syncState.quat);
    controls.target.fromArray(syncState.target);

    // ensure matrices updated
    camera.updateProjectionMatrix?.();
    controls.update();

    // clear syncing flag on next frame
    requestAnimationFrame(() => {
      isSyncingRef.current = false;
    });
  }, [syncState, id, camera]);

  return <OrbitControls ref={controlsRef} enableDamping />;
}

/*
  ViewerCanvas: a small wrapper to create a Canvas that uses OrbitSync and displays one model
  - id: unique id (string)
  - modelUrl: url to glb
  - syncState / setSyncState: passed from parent
*/
function ViewerCanvas({ id, modelUrl, syncState, setSyncState }) {
  return (
    <div style={{ width: "48%", height: 480, border: "1px solid #ddd", borderRadius: 8, overflow: "hidden" }}>
      <Canvas camera={{ position: [0, 1.5, 6], fov: 50 }}>
        <ambientLight intensity={1.2} /> 
        <directionalLight position={[5, 10, 5]} intensity={1.5} />
        <directionalLight position={[-5, 5, -5]} intensity={0.8} />
        <hemisphereLight skyColor={"#ffffff"} groundColor={"#444444"} intensity={0.6} />
        {/* OrbitSync must be inside Canvas so it can use useThree */}
        <OrbitSync id={id} syncState={syncState} setSyncState={setSyncState} />
        <Suspense fallback={null}>
          <Model url={modelUrl} />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default function App() {
  const [selected, setSelected] = useState(null);
  const [showCompare, setShowCompare] = useState(false);

  // syncState holds the latest camera/target from whichever viewer emitted it
  const [syncState, setSyncState] = useState(null);

  // optionally, when user opens compare, initialize syncState to default camera
  const initSync = () => {
    setSyncState({
      pos: [0, 1.5, 6],
      quat: [0, 0, 0, 1],
      target: [0, 0, 0],
      source: "init",
      ts: Date.now(),
    });
  };

  const handleGenerate = () => {
    if (!selected) return;
    initSync();
    setShowCompare(true);
  };

  return (
    <div style={{ padding: 16, fontFamily: "system-ui, Arial" }}>
      <h2 style={{ marginBottom: 12 }}>Compare two models (synchronized rotation)</h2>

      {/* Thumbnails */}
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        {assets.map((it) => (
          <div
            key={it.id}
            onClick={() => {
              setSelected(it);
              setShowCompare(false);
            }}
            style={{
              cursor: "pointer",
              border: selected?.id === it.id ? "2px solid #1976d2" : "1px solid #ddd",
              padding: 6,
              borderRadius: 6,
              width: 120,
              textAlign: "center",
            }}
          >
            <img src={it.image} alt={`thumb-${it.id}`} style={{ width: "100%", height: 80, objectFit: "cover", borderRadius: 4 }} />
            <div style={{ marginTop: 6, fontSize: 13 }}>Item {it.id}</div>
          </div>
        ))}
      </div>

      {/* Buttons */}
      <div style={{ marginBottom: 12 }}>
        <button onClick={handleGenerate} disabled={!selected} style={{ padding: "8px 14px", marginRight: 8 }}>
          Generate (compare)
        </button>
        <button onClick={() => { setShowCompare(false); setSelected(null); }} style={{ padding: "8px 14px" }}>
          Reset
        </button>
      </div>

      {/* Two viewers side-by-side */}
      {showCompare && selected && (
        <div style={{ display: "flex", gap: 12 }}>
          <ViewerCanvas id="left" modelUrl={selected.modelA} syncState={syncState} setSyncState={setSyncState} />
          <ViewerCanvas id="right" modelUrl={selected.modelB} syncState={syncState} setSyncState={setSyncState} />
        </div>
      )}

      {!showCompare && (
        <div style={{ color: "#666", marginTop: 16 }}>
          Chọn một item, sau đó nhấn <b>Generate (compare)</b> để mở hai view. Xoay bất kỳ view nào thì view còn lại sẽ xoay giống hệt.
        </div>
      )}
    </div>
  );
}
