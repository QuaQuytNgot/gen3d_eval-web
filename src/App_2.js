import React, { useState, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";

const assets = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  image: `/images/${(i + 1)}.jpg`,
  model: `/models/${(i + 1)}.glb`,
}));

function Model({ url }) {
  const gltf = useGLTF(url);
  return <primitive object={gltf.scene} scale={1} />;
}

export default function App() {
  const [selected, setSelected] = useState(null);
  const [generate, setGenerate] = useState(false);
  const [page, setPage] = useState(1);
  const [ratings, setRatings] = useState({ structure: 0, color: 0 });
  const [submittedRatings, setSubmittedRatings] = useState([]);

  const itemsPerPage = 12;
  const start = (page - 1) * itemsPerPage;
  const end = start + itemsPerPage;
  const currentAssets = assets.slice(start, end);
  const totalPages = Math.ceil(assets.length / itemsPerPage);

  const handleSubmit = () => {
    if (ratings.structure === 0 || ratings.color === 0) {
      alert("Hãy chọn điểm cho cả hai câu hỏi!");
      return;
    }
    const result = {
      id: submittedRatings.length + 1,
      imageId: selected.id,
      structure: ratings.structure,
      color: ratings.color,
    };
    setSubmittedRatings((prev) => [...prev, result]);
    console.log("Kết quả chấm điểm:", result);
    alert("Cảm ơn bạn đã đánh giá!");
    setRatings({ structure: 0, color: 0 });
    setGenerate(false);
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>3D Model Gallery (Pagination + Lazy Loading + Survey + History)</h1>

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
              loading="lazy"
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

      {/* Khung hiển thị 3D + Survey */}
      {generate && selected && (
        <div>
          <div
            style={{
              height: 400,
              border: "1px solid #ccc",
              borderRadius: 8,
              overflow: "hidden",
              marginBottom: 20,
            }}
          >
            <Canvas camera={{ position: [0, 1.5, 4], fov: 50 }}>
              <ambientLight intensity={1.0} />
              <directionalLight position={[5, 10, 5]} intensity={0.9} />
              <OrbitControls />
              <Suspense fallback={null}>
                <Model url={selected.model} />
              </Suspense>
            </Canvas>
          </div>

          {/* Form chấm điểm */}
          <div style={{ marginBottom: 20 }}>
            <h3>Đánh giá model:</h3>
            <div>
              <label>Câu 1: Cấu trúc của 3D object có hợp lí không?</label>
              <br />
              {[1, 2, 3, 4, 5].map((val) => (
                <label key={val} style={{ marginRight: 10 }}>
                  <input
                    type="radio"
                    name="structure"
                    value={val}
                    checked={ratings.structure === val}
                    onChange={() => setRatings({ ...ratings, structure: val })}
                  />
                  {val}
                </label>
              ))}
            </div>
            <div style={{ marginTop: 10 }}>
              <label>Câu 2: Màu sắc của 3D object có hợp lí không?</label>
              <br />
              {[1, 2, 3, 4, 5].map((val) => (
                <label key={val} style={{ marginRight: 10 }}>
                  <input
                    type="radio"
                    name="color"
                    value={val}
                    checked={ratings.color === val}
                    onChange={() => setRatings({ ...ratings, color: val })}
                  />
                  {val}
                </label>
              ))}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            style={{
              padding: "10px 20px",
              backgroundColor: "green",
              color: "white",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Submit
          </button>
        </div>
      )}

      {/* Bảng lịch sử đánh giá */}
      {submittedRatings.length > 0 && (
        <div style={{ marginTop: 40 }}>
          <h2>Lịch sử đánh giá</h2>
          <table
            border="1"
            cellPadding="8"
            style={{ borderCollapse: "collapse", width: "100%", marginTop: 10 }}
          >
            <thead>
              <tr style={{ backgroundColor: "#f2f2f2" }}>
                <th>#</th>
                <th>Image ID</th>
                <th>Điểm cấu trúc</th>
                <th>Điểm màu sắc</th>
              </tr>
            </thead>
            <tbody>
              {submittedRatings.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.imageId}</td>
                  <td>{r.structure}</td>
                  <td>{r.color}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
