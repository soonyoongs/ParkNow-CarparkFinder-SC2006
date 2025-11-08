import { useState } from "react";
import { useNavigate } from "react-router-dom";

/**
 * CreateAcc component allows users to create a new account.
 * It validates the input fields (name, vehicle number, email, password),
 * ensures passwords match, validates Singapore vehicle numbers,
 * and sends a POST request to the backend API to create the account.
 *
 * @component
 * @example
 * return <CreateAcc />;
 */
export const CreateAcc = () => {
  const [name, setName] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  // Singapore vehicle number regex: S + 1–2 letters + up to 4 digits + 1 letter
  const sgPlateRegex = /^S[A-Z]{1,2}\d{1,4}[A-Z]$/i;

  /**
   * Handles the form submission for creating a new account.
   * Validates password match, vehicle number format, and password length.
   * Sends a POST request to the backend API and handles success/error messages.
   *
   * @param {React.FormEvent<HTMLFormElement>} e - The form submit event
   * @returns {Promise<void>}
   */
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check password match
    if (password !== confirmPassword) {
      setMessage("❌ Passwords do not match");
      return;
    }

    // Validate vehicle number
    if (!sgPlateRegex.test(vehicleNumber)) {
      setMessage("❌ Invalid Singapore vehicle number format (e.g., SBA1234A)");
      return;
    }

    // Validate password length
    if (password.length < 8) {
      setMessage("❌ Password must be at least 8 characters long");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/createacc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, vehicleNumber, email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("✅ Account created successfully!");
        setTimeout(() => navigate("/auth/login"), 1500);
      } else {
        setMessage(`⚠️ ${data.error || "Registration failed"}`);
      }
    } catch (error) {
      console.error("Error creating account:", error);
      setMessage("⚠️ Server error. Please try again later.");
    }
  };

  return (
    <div className="login-page">
      <header>Create Account</header>
      <form className="login-form" onSubmit={handleSubmit}>
        <label>Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          required
        />

        <label>Vehicle Number</label>
        <input
          type="text"
          value={vehicleNumber}
          onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
          placeholder="e.g. SBA1234A"
          required
        />

        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          required
        />

        <label>Confirm Password</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm password"
          required
        />

        <button type="submit">Create Account</button>
      </form>

      {message && <p style={{ marginTop: "10px" }}>{message}</p>}

      <p style={{ marginTop: "10px" }}>
        Already have an account?{" "}
        <a href="/login">Login</a>
      </p>
    </div>
  );
};
