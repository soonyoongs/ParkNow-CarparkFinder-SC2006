import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// 🧮 Replace with your real conversion logic
function svy21ToWgs84(x, y) {
  return { lat: y / 100000, lng: x / 100000 };
}

// 📍 Fly map to selected carpark
function FlyToLocation({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 18);
  }, [position, map]);
  return null;
}

export default function CarparkMap() {
  const [carparks, setCarparks] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🗂️ Fetch carpark info + availability
  useEffect(() => {
    async function fetchCarparks() {
      try {
        // 1️⃣ Carpark Info
        const infoRes = await fetch(
          "https://data.gov.sg/api/action/datastore_search?resource_id=23f946fa-5579-47f9-3a80-43bbef41dd09&limit=5000"
        );
        const infoData = await infoRes.json();
        const infoRecords = infoData.result.records;

        // 2️⃣ Real-time Availability
        const availRes = await fetch(
          "https://api.data.gov.sg/v1/transport/carpark-availability"
        );
        const availData = await availRes.json();
        const availability = availData.items[0].carpark_data;

        // 3️⃣ Merge Data
        const merged = infoRecords
          .map((cp) => {
            const avail = availability.find(
              (a) => a.carpark_number === cp.car_park_no
            );
            const lots_available = avail
              ? avail.carpark_info[0].lots_available
              : "N/A";
            const coords = svy21ToWgs84(
              parseFloat(cp.x_coord),
              parseFloat(cp.y_coord)
            );
            return {
              ...cp,
              latitude: coords.lat,
              longitude: coords.lng,
              lots_available,
            };
          })
          .filter((cp) => cp.latitude && cp.longitude);

        setCarparks(merged);
        setFiltered(merged);
      } catch (err) {
        console.error("Error fetching carparks:", err);
        alert("Failed to load carpark data.");
      } finally {
        setLoading(false);
      }
    }

    fetchCarparks();
  }, []);

  // 🔍 Search behavior (replaces setupSearch)
  const handleSearch = () => {
    if (!carparks.length) {
      alert("Carpark data not loaded yet, please wait.");
      return;
    }

    const query = searchQuery.trim().toLowerCase();
    const results = carparks.filter((cp) =>
      cp.car_park_no.toLowerCase().includes(query)
    );

    if (results.length === 0) {
      alert("No carparks found.");
    }

    setFiltered(results);
  };

  // 🧭 Center map and highlight selected carpark
  const selectCarpark = (carparkNo) => {
    const cp = carparks.find((c) => c.car_park_no === carparkNo);
    if (cp) setSelected([cp.latitude, cp.longitude]);
  };

  if (loading) return <p className="p-4">Loading carparks...</p>;

  return (
    <div className="flex flex-col h-screen">
      {/* 🔍 Search bar */}
      <div className="p-3 bg-gray-100 flex items-center gap-2 shadow-md">
        <input
          id="search-input"
          type="text"
          placeholder="Search by carpark number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 p-2 border rounded"
        />
        <button
          id="search-btn"
          onClick={handleSearch}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Search
        </button>
      </div>

      {/* 🔎 Search results list */}
      <ul
        id="search-results"
        className="max-h-40 overflow-y-auto bg-white shadow-inner text-sm"
      >
        {filtered.map((cp) => (
          <li
            key={cp.car_park_no}
            onClick={() => selectCarpark(cp.car_park_no)}
            className="p-2 border-b hover:bg-blue-50 cursor-pointer"
          >
            Carpark: <b>{cp.car_park_no}</b> | Available: {cp.lots_available}
          </li>
        ))}
      </ul>

      {/* 🗺️ Map */}
      <div className="flex-1">
        <MapContainer
          center={[1.3521, 103.8198]}
          zoom={12}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />

          {/* Move map when selecting */}
          <FlyToLocation position={selected} />

          {/* 🧱 Carpark Markers */}
          {filtered.map((cp) => (
            <Marker key={cp.car_park_no} position={[cp.latitude, cp.longitude]}>
              <Popup>
                <b>{cp.car_park_no}</b><br />
                Type: {cp.car_park_type}<br />
                System: {cp.type_of_parking_system}<br />
                Free Parking: {cp.free_parking}<br />
                Night Parking: {cp.night_parking}<br />
                Available Lots: {cp.lots_available}
                <br />
                <button
                  onClick={() => {
    localStorage.setItem("selectedCarpark", JSON.stringify(cp));
    window.location.href = "/details"; // or use React Router navigate('/details')
  }}
  className="mt-1 bg-blue-500 text-white px-2 py-1 rounded"
                >
                  Details
                </button>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
