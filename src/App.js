import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import "./App.css";

import Main_dash from './MAIN_HOME/DashBoard/Main_dash';

// ✅ Point these to your actual files (fix paths as needed)
import SignIn from './MAIN_HOME/login/SigninForm';
import SignupForm from './MAIN_HOME/login/SignupForm';

import Dashboard from './MAIN_HOME/hompage/Dashboard';
import AllCourses from './MAIN_HOME/hompage/AllCourses';
import UserProfile from './MAIN_HOME/hompage/Profile';
import EnrolledCourses from './MAIN_HOME/hompage/EnrolledCourses';
import CoursePlayer from './MAIN_HOME/hompage/CoursePlayer';

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Simple auth gate
const RequireAuth = () => {
  const token = localStorage.getItem('access_token');
  return token ? <Outlet /> : <Navigate to="/signin" replace />;
};

function App() {
  

  return (
    <div className="full">
      <Router>
        <Routes>
          {/* Auth */}
          <Route path="/" element={<Navigate to="/signin" replace />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignupForm />} />

          {/* Protected app */}
          <Route element={<RequireAuth />}>
            <Route element={<Main_dash />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/courses" element={<AllCourses />} />
              <Route path="profile" element={<UserProfile />} />
              <Route path="/my-courses" element={<EnrolledCourses />} />
              <Route path="/course/:id" element={<CoursePlayer />} />
            </Route>
          </Route>
        </Routes>
      </Router>
      <ToastContainer />
    </div>
  );
}

export default App;
