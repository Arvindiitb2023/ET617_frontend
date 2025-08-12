import React from 'react';
import { ReactComponent as DashboardIcon } from '../../assets/Svg/dash.svg';
import { ReactComponent as Enroll } from '../../assets/Svg/enrolled.svg';
import { ReactComponent as Coursesvg } from '../../assets/Svg/courses.svg';
import { ReactComponent as Certificatesvg } from '../../assets/Svg/certificates.svg';
import { ReactComponent as LogoutIcon } from '../../assets/Svg/logout.svg';
import { ReactComponent as Logo } from '../../assets/Svg/learnflow.svg';

import { NavLink } from 'react-router-dom';

const Sidebar = ({ onLogout, isOpen }) => {
  const baseItem =
    'flex items-center gap-4 px-3 py-2 mb-6 rounded-md text-sm font-normal text-white transition-all duration-200 ease-in-out';

  const activeItem =
    'bg-[#1A205B] text-white backdrop-blur-sm shadow-md';

  const defaultItem =
    'hover:bg-[#1A205B] hover:text-white hover:pl-2 ';


  return (
    <div className={`fixed top-0 left-0 z-40 min-h-screen bg-[#212762] p-4 transition-all duration-300 ease-in-out
  ${isOpen ? 'w-[240px]' : 'w-[64px]'}
`}>

      <div className="flex justify-center items-center mt-6 mb-12">
        <Logo className={`h-12 w-auto transition-all duration-300 ${!isOpen && 'scale-0 hidden'}`} />
      </div>
      {/* Menu Items */}
      {[
        { to: "/dashboard", icon: <DashboardIcon />, label: "Dashboard" },
        { to: "/my-courses", icon: <Enroll />, label: "Enrolled Courses" },
        { to: "/courses", icon: <Coursesvg/>, label: "Courses" },
        { to: "/certificates", icon: <Certificatesvg />, label: "Certificates" },

      ].map(({ to, icon, label }) => (
        <NavLink
          to={to}
          key={label}
          className={({ isActive }) =>
            `${baseItem} ${isActive ? activeItem : defaultItem}`
          }
        >
          <div className="w-6 h-6 flex items-center justify-center">{icon}</div>
          {isOpen && <span>{label}</span>}
        </NavLink>
      ))}


      {/* Logout */}
      <div className={`${baseItem} ${defaultItem} cursor-pointer`} onClick={onLogout}>
        <div className="w-6 h-6 flex items-center justify-center">
          <LogoutIcon className="w-5 h-5 fill-white" />
        </div>
        {isOpen && <span>Logout</span>}
      </div>
    </div>

  );
};

export default Sidebar;

