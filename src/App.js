import React, { useRef, useEffect } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { OBJLoader } from "three-stdlib";
import * as THREE from "three";

// Global reference để đồng bộ controls
const syncedControls = { current: null };

function SyncedOrbitControls() {
  const controls = useRef();
  const { camera, gl } = useThree();

  useEffect(() => {
    // cái nào xoay cuối cùng thì trở thành "master"
    controls.current.addEventListener("change", () => {
      syncedControls.current = controls.current;
    });
  }, []);

  useFrame(() => {
    if (syncedControls.current && syncedControls.current !== controls.current) {
      // đồng bộ camera từ master sang slave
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

// Load GLB
function GLBModel({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} scale={1.5} />;
}

// Load OBJ
function OBJModel({ url }) {
  const objRef = useRef();
  useEffect(() => {
    new OBJLoader().load(url, (obj) => {
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          // gán material nếu obj không có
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

// Canvas wrapper với ánh sáng chuẩn
function Viewer({ children }) {
  return (
    <Canvas style={{ width: "100%", height: "400px" }}>
      <ambientLight intensity={1.2} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} />
      <directionalLight position={[-5, 5, -5]} intensity={0.8} />
      <hemisphereLight
        skyColor={"#ffffff"}
        groundColor={"#444444"}
        intensity={0.6}
      />

      {children}
      <SyncedOrbitControls />
    </Canvas>
  );
}

// Main App
export default function App() {
  return (
    <div style={{ display: "flex", gap: "20px" }}>
      {/* GLB viewer */}
      <div style={{ flex: 1, border: "1px solid gray" }}>
        <Viewer>
          <GLBModel url={process.env.PUBLIC_URL + "/models/1.glb"} />
        </Viewer>
      </div>

      {/* OBJ viewer */}
      <div style={{ flex: 1, border: "1px solid gray" }}>
        <Viewer>
          <OBJModel url={process.env.PUBLIC_URL + "/models/1.obj"} />
        </Viewer>
      </div>
    </div>
  );
}
