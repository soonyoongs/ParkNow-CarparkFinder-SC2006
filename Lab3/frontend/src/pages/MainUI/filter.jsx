import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function FilterCarparks({ carparks = [] }) {
  const [minLots, setMinLots] = useState(0);
  const [lotType, setLotType] = useState("");
  const [results, setResults] = useState([]);
  const navigate = useNavigate();

  const applyFilter = () => {
    const filtered = carparks.filter((cp) => {
      const available = parseInt(cp.lots_available) || 0;
      const matchesLots = available >= minLots;
      const matchesType = lotType === "" || cp.lot_type === lotType;
      return matchesLots && matchesType;
    });
    setResults(filtered);
  };

  return (
    <div className="max-w-lg mx-auto mt-10 p-6 bg-white shadow rounded">
      <h1 className="text-2xl font-semibold mb-4">Filter Carparks</h1>

      <div className="space-y-3">
        <label className="block">
          Minimum Available Lots:
          <input
            type="number"
            value={minLots}
            onChange={(e) => setMinLots(e.target.value)}
            className="border rounded p-1 ml-2"
          />
        </label>

        <label className="block">
          Lot Type:
          <select
            value={lotType}
            onChange={(e) => setLotType(e.target.value)}
            className="border rounded p-1 ml-2"
          >
            <option value="">Any</option>
            <option value="C">Car</option>
            <option value="H">Heavy Vehicle</option>
            <option value="M">Motorcycle</option>
          </select>
        </label>

        <div className="space-x-2 mt-4">
          <button
            onClick={applyFilter}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Apply Filter
          </button>
          <button
            onClick={() => navigate("/CarparkMap")}
            className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
          >
            Back
          </button>
        </div>
      </div>

      <ul className="mt-6 space-y-2">
        {results.length > 0 ? (
          results.map((cp) => (
            <li key={cp.car_park_no} className="border p-2 rounded">
              {cp.car_park_no} — {cp.lots_available} lots ({cp.lot_type})
            </li>
          ))
        ) : (
          <li>No carparks found.</li>
        )}
      </ul>
    </div>
  );
}

