import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Popup, Marker, useMapEvents, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

function BboxLoader({ setStations, enabled }) {
  const map = useMapEvents({
    moveend: () => enabled && fetchBbox(),
    zoomend: () => enabled && fetchBbox(),
  });

  async function fetchBbox() {
    const b = map.getBounds();
    const west = b.getWest();
    const south = b.getSouth();
    const east = b.getEast();
    const north = b.getNorth();

    const url = `/api/bbox?west=${west}&south=${south}&east=${east}&north=${north}&limit=2000`;
    const res = await fetch(url);
    const data = await res.json();
    setStations(data);
  }

  useEffect(() => {
    enabled && fetchBbox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return null;
}

function Controls({ setStations, setMode }) {
  const map = useMap();

  async function loadNearest() {
    setMode("nearest");

    if (!navigator.geolocation) {
      alert("Tarayıcı konumu desteklemiyor.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        const res = await fetch(`/api/nearest?lat=${lat}&lon=${lon}&limit=10`);
        const data = await res.json();
        setStations(data);

        map.setView([lat, lon], 12);
      },
      () => alert("Konum izni verilmedi veya alınamadı."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function loadBbox() {
    setMode("bbox");
  }

  return (
    <div style={{
      position: "absolute",
      top: 12,
      left: 12,
      zIndex: 9999,
      background: "white",
      padding: "10px 12px",
      borderRadius: 10,
      boxShadow: "0 2px 10px rgba(0,0,0,0.15)",
      display: "flex",
      gap: 8
    }}>
      <button onClick={loadBbox} style={{ padding: "8px 10px", cursor: "pointer" }}>
        Haritaya göre
      </button>
      <button onClick={loadNearest} style={{ padding: "8px 10px", cursor: "pointer" }}>
        En yakın 10
      </button>
    </div>
  );
}

export default function App() {
  const [stations, setStations] = useState([]);
  const [mode, setMode] = useState("bbox"); // bbox | nearest

  return (
    <div style={{ height: "100vh", position: "relative" }}>
      <MapContainer center={[39.0, 35.0]} zoom={6} style={{ height: "100%", width: "100%" }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        <Controls setStations={setStations} setMode={setMode} />
        <BboxLoader setStations={setStations} enabled={mode === "bbox"} />

        <MarkerClusterGroup>
          {stations.map((s) => (
            <Marker key={s._id} position={[s.latitude, s.longitude]}>
              <Popup>
                <b>{s.Title}</b><br />
                {s.Address}<br />
                {s.Town}<br />
                {s.UsageType} — {s.StatusType}
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}
