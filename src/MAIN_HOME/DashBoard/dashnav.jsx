import React, { useEffect, useState, useRef } from 'react';
import { FaBell, FaChevronDown } from 'react-icons/fa';
import api from '../../axiosInstance';
import { NavLink, useNavigate } from 'react-router-dom';

const DashboardNavbar = ({ onSidebarToggle }) => {
  const [displayName, setDisplayName] = useState('');
  const [initials, setInitials] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        // ✅ your backend exposes /profile/me/
        const { data } = await api.get('/profile/me/');
        const fullName = (data.full_name || '').trim();
        const fallback = (data.username || data.email || '').trim();

        const name = fullName || fallback;
        setDisplayName(name);

        // initials from full_name (or username/email as fallback)
        const parts = name.replace(/[_\.]/g, ' ').split(' ').filter(Boolean);
        const inits =
          parts.length >= 2
            ? (parts[0][0] + parts[1][0]).toUpperCase()
            : (parts[0]?.[0] || 'U').toUpperCase();
        setInitials(inits);
      } catch (err) {
        console.error('Profile fetch failed:', err);
        setDisplayName('User');
        setInitials('U');
      }
    })();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/signin');
  };

  return (
    <div className="bg-white text-black flex justify-between items-center w-full px-6 h-[60px] shadow-sm z-50">
      {/* Left: Sidebar toggle + Search */}
      <button onClick={onSidebarToggle} className="text-2xl mr-4" title="Toggle Sidebar">☰</button>
      <div className="flex items-center gap-2 w-[300px] bg-[#f5f5f5] px-3 py-2 rounded-md">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input type="text" placeholder="Start typing to search..." className="bg-transparent outline-none text-sm placeholder:text-gray-400 w-full" />
      </div>

      {/* Right: Notifications + User */}
      <div className="flex items-center gap-4 relative" ref={dropdownRef}>
        <FaBell className="text-black text-[18px] cursor-pointer hover:text-[#ff4d4f] transition" />

        <div
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-2 cursor-pointer px-3 py-1 rounded-full hover:bg-gray-100 transition"
        >
          <div className="bg-[#ff4d4f] rounded-full w-8 h-8 flex items-center justify-center font-semibold text-white text-sm">
            {initials}
          </div>
          <span className="text-sm text-black capitalize flex items-center">
            {displayName}
            <FaChevronDown className="ml-1 text-xs" />
          </span>
        </div>

        {dropdownOpen && (
          <div className="absolute top-[60px] right-0 bg-white text-[#333] rounded-lg shadow-lg z-50 w-44 py-2">
            <NavLink to="/profile" className="block px-4 py-2 text-sm hover:bg-gray-100">Profile</NavLink>
            <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100">Logout</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardNavbar;
