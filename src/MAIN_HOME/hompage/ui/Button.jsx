import React from "react";

const Button = ({ children, onClick, className = "", type = "button", disabled = false }) => (
  <button
    onClick={onClick}
    type={type}
    disabled={disabled}
    className={`w-full px-4 py-2 mt-4 text-sm font-medium text-white bg-blue-600 rounded-lg shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-gray-400 ${className}`}
  >
    {children}
  </button>
);

export default Button;
