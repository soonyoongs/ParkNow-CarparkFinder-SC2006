import { useState, useEffect } from "react";

export default function TrackParking() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTracking, setIsTracking] = useState(true);

  // 🕒 Start tracking when component mounts
  useEffect(() => {
    let startTime = new Date();
    let interval;

    if (isTracking) {
      interval = setInterval(() => {
        const elapsed = Math.floor((new Date() - startTime) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    }

    // Cleanup interval on unmount or stop
    return () => clearInterval(interval);
  }, [isTracking]);

  // 🧮 Derived display values
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  const fee = ((elapsedSeconds / 3600) * 1.5).toFixed(2); // Example $1.50/hr

  // 🛑 Stop tracking
  const stopTracking = () => {
    setIsTracking(false);
    alert("Parking stopped!");
    window.location.href = "/main"; // back to home page
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow text-center">
      <h1 className="text-2xl font-semibold mb-6">Track Parking</h1>

      <div id="parking-info" className="space-y-2 mb-6">
        <p className="text-lg">
          Elapsed Time:{" "}
          <span id="elapsed-time" className="font-mono">
            {minutes}:{seconds.toString().padStart(2, "0")}
          </span>
        </p>
        <p className="text-lg">
          Estimated Fee: $<span id="fee">{fee}</span>
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <button
          onClick={stopTracking}
          className="bg-red-600 text-white py-2 rounded hover:bg-red-700"
        >
          Stop Tracking
        </button>
        <button
          onClick={() => (window.location.href = "/")}
          className="bg-gray-500 text-white py-2 rounded hover:bg-gray-600"
        >
          Back
        </button>
      </div>
    </div>
  );
}

