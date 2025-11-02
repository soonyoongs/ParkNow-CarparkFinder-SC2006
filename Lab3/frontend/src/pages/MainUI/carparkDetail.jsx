import { useEffect, useState } from "react";

export default function CarparkDetail() {
  const [carpark, setCarpark] = useState(null);

  useEffect(() => {
    const cp = JSON.parse(localStorage.getItem("selectedCarpark"));
    if (cp) {
      setCarpark(cp);
    }
  }, []);

  // ==== SAVE LOCATION ====
  const saveCurrentLocation = (cp) => {
    let allSaved =
      JSON.parse(localStorage.getItem("allSavedLocations") || "[]");
    if (!allSaved.some((item) => item.car_park_no === cp.car_park_no)) {
      allSaved.push(cp);
      localStorage.setItem("allSavedLocations", JSON.stringify(allSaved));
      alert("Location saved!");
<<<<<<< HEAD
      window.location.href = "/"; // or use React Router navigate()
=======
      window.location.href = "/MainPage"; // or use React Router navigate()
>>>>>>> 09f864a5cf753c9c87c6916cbaa93235b87610f2
    } else {
      alert("Location already saved!");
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
            M: "Motorcycle"
          };
          const label = lotNames[type] || type;
          return(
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
          Save Location
        </button>
        <button
          id="navigate-btn"
          onClick={() => handleNavigate(carpark)}
          className="bg-green-600 text-white py-2 rounded hover:bg-green-700"
        >
          Navigate
        </button>

        <button
          onClick={() => (window.location.href = "/main")}
        >
          Back
        </button>
      </div>
    </div>
  );
}

