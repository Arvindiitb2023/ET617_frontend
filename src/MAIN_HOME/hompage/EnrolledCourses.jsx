// src/MAIN_HOME/hompage/EnrolledCourses.jsx
import React, { useEffect, useState } from "react";
import api from "../../axiosInstance";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { Link,useNavigate } from "react-router-dom";

const ProgressBar = ({ value = 0 }) => (
  <div className="w-full bg-gray-200 rounded-full h-2.5">
    <div
      className="h-2.5 rounded-full bg-blue-600 transition-all"
      style={{ width: `${Math.max(0, Math.min(100, Math.round(value * 100)))}%` }}
    />
  </div>
);

const EnrolledCourses = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
    const navigate = useNavigate();
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api.get("/enrollments/");
        if (!alive) return;
        setItems(res.data || []);
      } catch (e) {
        console.error(e);
        setErr("Failed to load your enrollments");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  if (loading) return <div className="p-6">Loading your courses…</div>;
  if (err) return <div className="p-6 text-red-600">{err}</div>;

  if (!items.length) {
    return (
      <div className="min-h-screen bg-[#f5f6fa] p-4 sm:p-6 md:p-6 font-sans space-y-4">
        <h2 className="text-2xl sm:text-3xl font-semibold mb-2 text-[#1e2b7a]">My Courses</h2>
        <p className="text-gray-600">You haven’t enrolled in any courses yet.</p>
        <Link to="/courses">
          <Button className="mt-4 px-6 py-2">Browse Courses</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f6fa] p-4 sm:p-6 md:p-6 font-sans space-y-4">
      <h2 className="text-2xl sm:text-3xl font-semibold mb-6 text-[#1e2b7a]">My Courses</h2>
      <p className="text-gray-600">Continue where you left off.</p>

      {items.map((enr) => (
        <Card key={enr.id}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-semibold">{enr.course_title}</h3>
                {enr.completed ? (
                  <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
                    Completed
                  </span>
                ) : (
                  <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                    In progress
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Enrolled on {new Date(enr.enrolled_at).toLocaleDateString()}
              </p>

              <div className="mt-3">
                <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                  <span>Progress</span>
                  <span>{Math.round((enr.progress || 0) * 100)}%</span>
                </div>
                <ProgressBar value={enr.progress || 0} />
              </div>
            </div>

            <div className="shrink-0">
              <Button
                className="w-auto px-6 py-2"
                onClick={() => navigate(`/course/${enr.course}`)}
              >
                {enr.completed ? "Review" : "Continue"}
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default EnrolledCourses;
