// src/MAIN_HOME/hompage/AllCourses.jsx
import React, { useEffect, useState } from "react";
import api from "../../axiosInstance";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const AllCourses = ({ logEvent }) => {
  const [courses, setCourses] = useState([]);
  const [enrolled, setEnrolled] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null); // course id while posting
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [cRes, eRes] = await Promise.all([
          api.get("/courses/"),
          api.get("/enrollments/").catch(() => ({ data: [] })), // if 401, treat as empty
        ]);
        if (!alive) return;
        setCourses(cRes.data || []);
        const enrolledIds = new Set((eRes.data || []).map((x) => x.course));
        setEnrolled(enrolledIds);
      } catch (e) {
        console.error(e);
        setErr("Failed to load courses");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handleEnroll = async (course) => {
    setEnrolling(course.id);
    try {
      const res = await api.post(`/courses/${course.id}/enroll/`);
      const enr = res.data?.enrollment;
      setEnrolled((prev) => new Set(prev).add(course.id));
      toast.success(`Enrolled in “${course.title}”`);
      logEvent?.("course_enrolled", { courseId: course.id, courseTitle: course.title });

      // Go straight to CoursePlayer for this course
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
      setEnrolling(null);
    }
  };

  if (loading) return <div className="p-6">Loading courses…</div>;
  if (err) return <div className="p-6 text-red-600">{err}</div>;

  return (
    <div className="min-h-screen bg-[#f5f6fa] p-4 sm:p-6 md:p-6 font-sans space-y-4">
      <h2 className="text-2xl sm:text-3xl font-semibold mb-6 text-[#1e2b7a]">
        Browse All Courses
      </h2>
      <p className="text-gray-600">Explore all available courses and enroll with one click.</p>

      {courses.map((course) => {
        const isEnrolled = enrolled.has(course.id);
        return (
          <Card key={course.id}>
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-semibold">{course.title}</h2>
                <p className="text-gray-600 mt-2">{course.description}</p>
              </div>

              {isEnrolled ? (
                <Button
                  className="w-[10%] px-6 py-2"
                  onClick={() => {
                    logEvent?.("course_continue", { courseId: course.id, courseTitle: course.title });
                    navigate(`/course/${course.id}`);
                  }}
                >
                  Continue
                </Button>
              ) : (
                <Button
                  className="w-[10%] px-6 py-2"
                  disabled={enrolling === course.id}
                  onClick={() => handleEnroll(course)}
                >
                  {enrolling === course.id ? "Enrolling…" : "Enroll"}
                </Button>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default AllCourses;

