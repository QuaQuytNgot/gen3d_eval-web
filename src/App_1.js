import React, { useState, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";

// Giả lập danh sách 100 ảnh (bạn thay bằng 5000 cũng ok)
const assets = Array.from({ length: 100 }, (_, i) => ({
  id: i + 1,
  image: `/images/img${(i % 10) + 1}.jpg`, // giả lập ảnh img1.jpg → img10.jpg
  model: `/models/mesh.glb`, // tất cả trỏ về 1 model demo
}));

// Component load model
function Model({ url }) {
  const gltf = useGLTF(url);
  return <primitive object={gltf.scene} scale={1} />;
}

export default function App() {
  const [selected, setSelected] = useState(null);
  const [generate, setGenerate] = useState(false);
  const [page, setPage] = useState(1);

  const itemsPerPage = 20; // 20 ảnh mỗi trang
  const start = (page - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const currentAssets = assets.slice(start, end);

  const totalPages = Math.ceil(assets.length / itemsPerPage);

  return (
    <div style={{ padding: 20 }}>
      <h1>3D Model Gallery (Pagination + Lazy Loading)</h1>

      {/* Gallery ảnh */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        {currentAssets.map((item) => (
          <div
            key={item.id}
            onClick={() => {
              setSelected(item);
              setGenerate(false);
            }}
            style={{
              border: selected?.id === item.id ? "2px solid blue" : "1px solid #ddd",
              borderRadius: 6,
              cursor: "pointer",
              padding: 4,
              width: 120,
              textAlign: "center",
            }}
          >
            <img
              src={item.image}
              alt={`Thumbnail ${item.id}`}
              style={{ width: "100%", height: 100, objectFit: "cover" }}
              loading="lazy" // lazy loading
            />
            <p style={{ fontSize: 12 }}>Image {item.id}</p>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div style={{ marginBottom: 20 }}>
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
          ⬅ Prev
        </button>
        <span style={{ margin: "0 10px" }}>
          Page {page} / {totalPages}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
        >
          Next ➡
        </button>
      </div>

      {/* Nút generate */}
      {selected && (
        <button
          onClick={() => setGenerate(true)}
          style={{ padding: "8px 16px", marginBottom: 20 }}
        >
          Generate
        </button>
      )}

      {/* Khung hiển thị 3D */}
      <div
        style={{
          height: 400,
          border: "1px solid #ccc",
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        <Canvas camera={{ position: [0, 1.5, 4], fov: 50 }}>
          <ambientLight intensity={1.0} />
          <directionalLight position={[5, 10, 5]} intensity={0.9} />
          <OrbitControls />
          <Suspense fallback={null}>
            {generate && selected && <Model url={selected.model} />}
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
