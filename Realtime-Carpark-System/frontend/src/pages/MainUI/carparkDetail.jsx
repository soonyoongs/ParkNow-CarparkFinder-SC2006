import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTracking } from "../ParkingSessionUI/tracking";

export default function CarparkDetail() {
  const { startTracking, isTracking, startLocation } = useTracking();
  const [carpark, setCarpark] = useState(null);
  const navigate = useNavigate();
  useEffect(() => {
    const cp = JSON.parse(localStorage.getItem("selectedCarpark"));
    if (cp) {
      setCarpark(cp);
    }
  }, []);

  // ==== SAVE LOCATION ====
  const saveCurrentLocation = (cp) => {
    const allSaved = JSON.parse(localStorage.getItem("allSavedLocations") || "[]");
    const alreadySaved = allSaved.some((item) => item.car_park_no === cp.car_park_no);

    // detect a previous session that started at this carpark (even if stopped)
    const prevSessionHere =
      startLocation &&
      (startLocation.car_park_no === cp.car_park_no ||
        startLocation.carpark_number === cp.car_park_no ||
        startLocation.carpark_id === cp.car_park_no);
    
    // check last stopped session persisted in sessionStorage
    let lastStopped = null;
    try {
      lastStopped = JSON.parse(sessionStorage.getItem("tracking_lastStopped") || "null");
    } catch {}
    const prevStoppedHere =
      lastStopped &&
      (lastStopped.car_park_no === cp.car_park_no ||
        lastStopped.carpark_number === cp.car_park_no ||
        lastStopped.carpark_id === cp.car_park_no);

    // if new location (not saved and no previous session), create and start immediately
    if (!alreadySaved && !prevSessionHere) {
      allSaved.push(cp);
      localStorage.setItem("allSavedLocations", JSON.stringify(allSaved));
      alert("Starting parking session at this location...");
      startTracking(cp);
      navigate("/track");
      return;
    }

    // otherwise ask user before starting a new session (covers saved and previously-stopped sessions)
    const startNew = window.confirm(
      "You have started tracking at this location before. Start a new parking session at this location?"
    );
    if (startNew) {
      alert("Starting new parking session at this location...");
      startTracking(cp);
      navigate("/track");
    }
  };

  const handleNavigate = (cp) => {
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${cp.latitude},${cp.longitude}`,
      "_blank"
    );
  };

  if (!carpark) {
    return <p className="p-4">No carpark selected.</p>;
  }

  return (
    <div className="max-w-md mx-auto mt-8 p-4 bg-white shadow rounded-lg">
      <h2 className="text-xl font-semibold mb-4 text-center">
        Carpark Details
      </h2>

      <div id="carpark-info" className="carpark-detail">
        <p>
          <strong>Carpark Number:</strong> {carpark.car_park_no}
        </p>
        <p>
          <strong>Address:</strong> {carpark.address}
        </p>
        <p>
          <strong>Type:</strong> {carpark.car_park_type}
        </p>
        <p>
          <strong>System:</strong> {carpark.type_of_parking_system}
        </p>
        <p>
          <strong>Free Parking:</strong> {carpark.free_parking}
        </p>
        <p>
          <strong>Night Parking:</strong> {carpark.night_parking}
        </p>
        <p>
          <strong>Available Lots:</strong> {carpark.lots_available} / {carpark.total_lots}
        </p>
         {carpark.lot_breakdown && Object.entries(carpark.lot_breakdown).map(([type, data]) => {
           const lotNames = {
             C: "Car",
             H: "Heavy Vehicle",
             Y: "Motorcycle",
             S: "Motorcycle with side car"
           };

           // if type is not in lotNames, do not render anything
           if (!(type in lotNames)) return null;
           if (data.total === 0) return null;
           const label = lotNames[type];
           return (
             <div key={type}>
               {label}: {data.available} / {data.total}
             </div>
           );
         })}
      
        
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <button
          id="save-location-btn"
          onClick={() => saveCurrentLocation(carpark)}
          className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
        >
          Start Parking Here!
        </button>
        <button
          id="navigate-btn"
          onClick={() => handleNavigate(carpark)}
          className="bg-green-600 text-white py-2 rounded hover:bg-green-700"
        >
          Navigate
        </button>

        <button
          onClick={() => navigate("/main")}
        >
          Back
        </button>
      </div>
    </div>
  );
}

