import React from "react";

const Card = ({ children, className = "" }) => (
  <div className={`p-6 bg-white rounded-xl shadow-lg border border-gray-200 ${className}`}>
    {children}
  </div>
);

export default Card;
