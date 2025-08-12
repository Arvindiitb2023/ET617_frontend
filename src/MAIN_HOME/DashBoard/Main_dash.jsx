import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './SideBar';
import DashboardNavbar from './dashnav';

const Main_dash = () => {
  const navigate = useNavigate();
  const [userEmail, setUserEmail] = useState('');


  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      alert("Please log in first.");
      navigate("/signin");
    } else {
      const storedEmail = localStorage.getItem("user_email");
      setUserEmail(storedEmail || "Guest");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_email");
    navigate("/signin");
  };
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  return (
    <div className="flex min-h-screen bg-[#f6f6fa]">
      {/* Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onLogout={handleLogout} />

      {/* Main Content Wrapper */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Navbar */}
        <div
          className={`fixed top-0 z-50 transition-all duration-300
        ${isSidebarOpen ? 'left-[240px] w-[calc(100%-240px)]' : 'left-[64px] w-[calc(100%-64px)]'}
        bg-white`}
        >
          <DashboardNavbar onSidebarToggle={() => setIsSidebarOpen(!isSidebarOpen)} />
        </div>

        {/* Page Content */}
        <div
          className={`pt-[60px] px-4 sm:px-6 transition-all duration-300
        ${isSidebarOpen ? 'ml-[240px]' : 'ml-[64px]'}`}
        >
          <Outlet />
        </div>
      </div>
    </div>
  );

};

export default Main_dash;
