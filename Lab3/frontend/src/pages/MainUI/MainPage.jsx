import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Function to convert SVY21 → WGS84 (same as your svy21ToWgs84)
function svy21ToWgs84(x, y) {
  // Placeholder — use your real conversion function here
  return { lat: y / 100000, lng: x / 100000 }; 
}

export default function CarparkMap() {
  const [carparks, setCarparks] = useState([]);
  const [loading, setLoading] = useState(true);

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
      } catch (err) {
        console.error("Error fetching carparks:", err);
        alert("Failed to load carpark data.");
      } finally {
        setLoading(false);
      }
    }

    fetchCarparks();
  }, []);

  if (loading) return <p>Loading carparks...</p>;

  return (
    <div style={{ height: "100vh", width: "100%" }}>
      <MapContainer
        center={[1.3521, 103.8198]} // Singapore
        zoom={12}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
        />
        {carparks.map((cp) => (
          <Marker key={cp.car_park_no} position={[cp.latitude, cp.longitude]}>
            <Popup>
              <b>{cp.car_park_no}</b><br />
              Type: {cp.car_park_type}<br />
              System: {cp.type_of_parking_system}<br />
              Free Parking: {cp.free_parking}<br />
              Night Parking: {cp.night_parking}<br />
              Available Lots: {cp.lots_available}
              <br />
              <button onClick={() => alert(`Selected ${cp.car_park_no}`)}>
                Details
              </button>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
