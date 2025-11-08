import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * FilterCarparks component allows users to filter carparks based on:
 * - Minimum available lots
 * - Lot type (Car, Heavy Vehicle, Motorcycle)
 * 
 * Displays filtered results and allows the user to clear the filter or navigate back.
 *
 * @component
 * @example
 * return <FilterCarparks />;
 */
export default function FilterCarparks() {
  const location = useLocation();
  const navigate = useNavigate();
  const carparks = location.state?.carparks || [];

  /** @type {[Array|null, Function]} Filtered carpark results */
  const [results, setResults] = useState(null);

  /**
   * Filter input values before applying filter.
   * @type {{ minLots: string, lotType: string }}
   */
  const [inputs, setInputs] = useState({ minLots: "", lotType: "" });

  /** Stores the last applied filter values for display */
  const [appliedFilter, setAppliedFilter] = useState(null);

    /**
   * Handles changes to filter input fields.
   * Updates the inputs state but does not modify results immediately.
   *
   * @param {React.ChangeEvent<HTMLInputElement|HTMLSelectElement>} e
   */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setInputs((prev) => ({ ...prev, [name]: value }));
  };

    /**
   * Handles changes to filter input fields.
   * Updates the inputs state but does not modify results immediately.
   *
   * @param {React.ChangeEvent<HTMLInputElement|HTMLSelectElement>} e
   */
  const applyFilter = () => {
    const filtered = carparks.filter((cp) => {
      const breakdown = cp.lot_breakdown || {};
      const { minLots, lotType } = inputs;

      let available = 0;

      if (lotType === "" || lotType === "Any") {
        // sum all available lots
        available = Object.values(breakdown).reduce(
          (sum, t) => sum + (parseInt(t.available) || 0),
          0
        );
      } else {
        available = parseInt(breakdown[lotType]?.available || 0);
      }

      const matchesLots =
        available >= (parseInt(minLots) || 0) || isNaN(parseInt(minLots));
      const matchesType = lotType === "" || lotType === "Any" || breakdown[lotType];

      return matchesLots && matchesType;
    });

    // ✅ Only now update results
    setResults(filtered);
    setAppliedFilter(inputs); //lock in applied filter
  };

  /**
   * Clears the filter inputs and resets the results.
   */
  const clearFilter = () => {
    setInputs({ minLots: "", lotType: "" });
    setResults(null);
  };


  return (
    <div className="filter-top">
      <h1 style = {{justifyContent: "center"}}>Filter Carparks</h1>

      <div>
        <label className="block">
          Minimum Available Lots:
          <input
            name="minLots"
            type="number"
            value={inputs.minLots}
            onChange ={handleChange}
          />
        </label>
        <br />
        <label className="block">
          Lot Type: {" "}
          <select
            name="lotType"
            value={inputs.lotType}
            onChange={handleChange}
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
            onClick={clearFilter}
          >
            Clear Filter
          </button>
          <button
            onClick={() => navigate("/main")}
          >
            Back
          </button>
        </div>
      </div>

      {results && (
        <div className="results">
          <h2>
            {results.length} carparks found:
          </h2>
          <ul className="results-list">
            {results.map((cp) => {
              const breakdown = cp.lot_breakdown || {};
              const { lotType } = appliedFilter;

              const lotData =
                lotType === "" || lotType === "Any"
                  ? Object.values(breakdown).reduce(
                      (sum, t) => sum + (parseInt(t.available) || 0),
                      0
                    )
                  : breakdown[lotType];

              const display =
                lotType === "" || lotType === "Any"
                  ? `${lotData} available (all types)`
                  : lotData
                  ? `${lotData.available}/${lotData.total} (${lotType})`
                  : `No data for ${lotType}`;

              return (
                <li key={cp.car_park_no}>
                  <strong>{cp.car_park_no}</strong> — {display}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

