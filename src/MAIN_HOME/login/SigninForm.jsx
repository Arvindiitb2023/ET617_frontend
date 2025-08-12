import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../axiosInstance";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "react-toastify";

const SignIn = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const emailRegex = /\S+@\S+\.\S+/;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const eobj = {};
    if (!email) eobj.email = "Email is required";
    else if (!emailRegex.test(email)) eobj.email = "Enter a valid email";
    if (!password) eobj.password = "Password is required";
    else if (password.length < 6) eobj.password = "At least 6 characters";
    setErrors(eobj);
    if (Object.keys(eobj).length) return;

    setLoading(true);
    try {
      const res = await api.post("/auth/token/", { username: email, password });
      const { access, refresh } = res.data;
      localStorage.setItem("access_token", access);
      localStorage.setItem("refresh_token", refresh);
      localStorage.setItem("user_email", email);
      toast.success("Logged in!");
      navigate("/dashboard");
    } catch (err) {
      console.error(err.response?.data || err.message);
      toast.error("Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f6f6f6] px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-3xl font-extrabold text-center mb-2">Login</h1>
        <p className="text-center text-gray-500 mb-6">
          Welcome back. Please sign in.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {errors.email && (
            <p className="text-xs text-red-600 -mt-2">{errors.email}</p>
          )}

          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              placeholder="Password"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <span
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-3 top-2.5 text-gray-500 cursor-pointer text-lg"
            >
              {showPw ? <FaEyeSlash /> : <FaEye />}
            </span>
          </div>
          {errors.password && (
            <p className="text-xs text-red-600 -mt-2">{errors.password}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-lg py-2 font-semibold text-white ${
              loading
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading ? "Signing in..." : "Login"}
          </button>

          <p className="text-sm text-center text-gray-600">
            Don’t have an account?{" "}
            <Link to="/signup" className="text-blue-600 font-semibold">
              Register here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default SignIn;
