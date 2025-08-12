// src/MAIN_HOME/hompage/Dashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../axiosInstance";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { toast } from "react-toastify";

const StatCard = ({ label, value, colorClass }) => (
  <div className="flex-1 min-w-[220px]">
    <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100">
      <div className={`text-4xl font-extrabold ${colorClass}`}>{value}</div>
      <div className="mt-2 text-gray-700 font-semibold leading-tight">{label}</div>
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [enrollingId, setEnrollingId] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [eRes, cRes] = await Promise.all([
          api.get("/enrollments/").catch(() => ({ data: [] })), // treat 401 as empty
          api.get("/courses/"),
        ]);
        if (!alive) return;
        setEnrollments(eRes.data || []);
        setCourses(cRes.data || []);
      } catch (e) {
        console.error(e);
        setErr("Failed to load dashboard");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const enrolledIds = useMemo(() => new Set(enrollments.map(e => e.course)), [enrollments]);

  const ongoingCount = useMemo(
    () => enrollments.filter(e => !e.completed).length,
    [enrollments]
  );
  const completedCount = useMemo(
    () => enrollments.filter(e => !!e.completed).length,
    [enrollments]
  );

  // Suggestions = published courses you are NOT enrolled in
  const suggestions = useMemo(
    () => (courses || []).filter(c => !enrolledIds.has(c.id)),
    [courses, enrolledIds]
  );

  const handleEnroll = async (course) => {
    setEnrollingId(course.id);
    try {
      await api.post(`/courses/${course.id}/enroll/`);
      toast.success(`Enrolled in “${course.title}”`);
      // Optimistic update: remove from suggestions and increase ongoing
      setEnrollments(prev => [{ id: `local-${course.id}`, course: course.id, course_title: course.title, completed: false, progress: 0, enrolled_at: new Date().toISOString() }, ...prev]);
      navigate(`/course/${course.id}`);
    } catch (e) {
      console.error(e.response?.data || e.message);
      if (e.response?.status === 401) {
        toast.info("Please sign in to enroll.");
        navigate("/signin");
      } else {
        toast.error("Could not enroll. Try again.");
      }
    } finally {
      setEnrollingId(null);
    }
  };

  if (loading) return <div className="p-6">Loading dashboard…</div>;
  if (err) return <div className="p-6 text-red-600">{err}</div>;

  return (
    <div className="min-h-screen bg-[#f5f6fa] p-4 sm:p-6 md:p-8 font-sans space-y-6">
      <h1 className="text-3xl md:text-4xl font-extrabold text-[#1e2b7a]">Dashboard</h1>
      <p className="text-gray-600">
        Here’s a quick overview of your learning journey and some new courses to explore.
      </p>

      {/* Stats row (no Suggested count as requested) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard label="Ongoing Courses" value={ongoingCount} colorClass="text-blue-600" />
        <StatCard label="Completed Courses" value={completedCount} colorClass="text-green-600" />
      </div>

      {/* Suggested Courses (no number badge) */}
      <div className="mt-4">
        <h2 className="text-2xl md:text-3xl font-semibold mb-2 text-[#1e2b7a]">Suggested Courses</h2>
        <p className="text-gray-600 mb-4">Discover new topics and skills to learn.</p>

        {suggestions.length === 0 ? (
          <Card>
            <p className="text-gray-600">No suggestions right now — you’re enrolled in everything available.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {suggestions.map(course => (
              <div
                key={course.id}
                className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div>
                  <h3 className="text-xl font-semibold">{course.title}</h3>
                  <p className="text-gray-600 mt-1">{course.description}</p>
                </div>

                <div className="flex gap-3">
                  {/* If user already enrolled (shouldn’t appear, but safe) show Continue */}
                  {enrolledIds.has(course.id) ? (
                    <Button
                      className="px-6 py-2"
                      onClick={() => navigate(`/course/${course.id}`)}
                    >
                      Continue
                    </Button>
                  ) : (
                    <Button
                      className="px-6 py-2"
                      disabled={enrollingId === course.id}
                      onClick={() => handleEnroll(course)}
                    >
                      {enrollingId === course.id ? "Enrolling…" : "Start Course"}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
