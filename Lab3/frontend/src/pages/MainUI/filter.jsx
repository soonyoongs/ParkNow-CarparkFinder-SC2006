import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function FilterCarparks() {
  const location = useLocation();
  const navigate = useNavigate();
  const carparks = location.state?.carparks || [];

  const [minLots, setMinLots] = useState(0);
  const [lotType, setLotType] = useState("");
  const [results, setResults] = useState([]);
  

  const applyFilter = () => {
    const filtered = carparks.filter((cp) => {
      const available = isNaN(parseInt(cp.lots_available))? 0 : parseInt(cp.lots_available);
      const matchesLots = available >= minLots;
      const matchesType = lotType === "" || cp.lot_type === lotType;
      return matchesLots && matchesType;
    });
    console.log("Filtered Carparks:", filtered);
    setResults(filtered);
  };

  return (
    <div className="filter-top">
      <h1 style = {{justifyContent: "center"}}>Filter Carparks</h1>

      <div>
        <label className="block">
          Minimum Available Lots:{"  "}
          <input
            type="number"
            value={minLots}
            onChange={(e) => setMinLots(e.target.value)}
          />
        </label>
        <br />
        <label className="block">
          Lot Type: {" "}
          <select
            value={lotType}
            onChange={(e) => setLotType(e.target.value)}
          >
            <option value="">Any</option>
            <option value="C">Car</option>
            <option value="H">Heavy Vehicle</option>
            <option value="M">Motorcycle</option>
          </select>
        </label>

        <div className="filter-buttons">
          <button
            onClick={applyFilter}
          >
            Apply Filter
          </button>
          <button
            onClick={() => navigate("/main")}
          >
            Back
          </button>
        </div>
      </div>

      <ul className="filter-results">
        {results.length > 0 ? (
          results.map((cp) => (
            <li key={cp.car_park_no}>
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

