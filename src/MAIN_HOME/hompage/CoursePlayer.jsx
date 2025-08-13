// src/MAIN_HOME/hompage/CoursePlayer.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../axiosInstance";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { toast } from "react-toastify";
import { track } from "../../utils/clickstream";

const toYouTubeEmbed = (url = "") => {
  try {
    if (url.includes("youtube.com/watch?v=")) {
      const v = new URL(url).searchParams.get("v");
      return `https://www.youtube.com/embed/${v}`;
    }
    if (url.includes("youtu.be/")) {
      const id = url.split("youtu.be/")[1].split(/[?&]/)[0];
      return `https://www.youtube.com/embed/${id}`;
    }
  } catch { }
  return null;
};

const VideoPlayer = ({ url, title, videoId, courseId, moduleId }) => {
  const yt = toYouTubeEmbed(url);

  // For HTML5 video tracking
  const handlePlay = () => {
    track("video_play", { course: courseId, module: moduleId, video: videoId });
  };
  const handlePause = () => {
    track("video_pause", { course: courseId, module: moduleId, video: videoId });
  };
  const handleTimeUpdate = (e) => {
    const vid = e.target;
    const progress = vid.currentTime / vid.duration;
    track("video_progress", {
      course: courseId,
      module: moduleId,
      video: videoId,
      meta: { currentTime: vid.currentTime, duration: vid.duration, progress }
    });
  };

  if (yt) {
    // For YouTube embed, we can at least track load as play start
    track("video_play", { course: courseId, module: moduleId, video: videoId, meta: { provider: "youtube" } });
    return (
      <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
        <iframe
          title={title}
          src={yt}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full rounded-lg border border-gray-200"
        />
      </div>
    );
  }
  return (
    <video
      controls
      src={url}
      className="w-full rounded-lg border border-gray-200"
      style={{ maxHeight: 520 }}
      onPlay={handlePlay}
      onPause={handlePause}
      onTimeUpdate={handleTimeUpdate}
    />
  );
};
const QuizBlock = ({ quiz, onSubmitted }) => {
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  if (!quiz) return null;

  const handleChoose = (qId, optId) => setAnswers((p) => ({ ...p, [qId]: optId }));

  const handleSubmit = async () => {
    if (!Object.keys(answers).length) {
      toast.info("Please select at least one answer.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post(`/quiz/${quiz.id}/submit/`, { answers });
      toast.success(
        `Score: ${res.data.correct}/${res.data.total} • ${Math.round(res.data.score * 100)}% ${res.data.passed ? "✅ Passed" : "❌ Not passed"
        }`
      );
      track("quiz_submit", { quiz: quiz.id, meta: res.data });
      onSubmitted?.(res.data);
    } catch (e) {
      console.error(e);
      toast.error("Could not submit quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <h3 className="text-xl font-semibold mb-4">{quiz.title}</h3>
      <div className="space-y-6">
        {(quiz.questions || []).map((q, idx) => (
          <div key={q.id} className="border-b pb-4">
            <p className="font-medium mb-2">Q{idx + 1}. {q.text}</p>
            <div className="space-y-2">
              {(q.options || []).map((opt) => (
                <label key={opt.id} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`q_${q.id}`}
                    checked={String(answers[q.id]) === String(opt.id)}
                    onChange={() => handleChoose(q.id, opt.id)}
                  />
                  <span>{opt.text}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <Button onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit Quiz"}
        </Button>
      </div>
    </Card>
  );
};

const CoursePlayer = () => {
  const { id } = useParams(); // course id
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);

  // tabs: content | quizzes | grades
  const [tab, setTab] = useState("content");

  // content nav
  const [active, setActive] = useState({ moduleIndex: 0, videoIndex: 0 });

  // quizzes
  const [quizList, setQuizList] = useState([]); // [{quiz:{..}, best_score, passed, locked}]
  const [currentQuiz, setCurrentQuiz] = useState(null); // full quiz detail

  // grades
  const [grades, setGrades] = useState(null);

  const modules = course?.modules || [];
  const activeModule = modules[active.moduleIndex] || null;
  const videos = activeModule?.videos || [];
  const activeVideo = videos[active.videoIndex] || null;

  const loadCourse = async () => {
    const res = await api.get(`/courses/${id}/`);
    setCourse(res.data);
    const firstHasVideos = (res.data?.modules?.[0]?.videos?.length ?? 0) > 0;
    setActive({ moduleIndex: 0, videoIndex: firstHasVideos ? 0 : -1 });
  };

  const loadQuizzes = async () => {
    try {
      const q = await api.get(`/courses/${id}/quizzes/`);
      setQuizList(q.data.results || []);
    } catch {
      setQuizList([]);
    }
  };

  const loadGrades = async () => {
    try {
      const g = await api.get(`/courses/${id}/grades/`);
      setGrades(g.data);
    } catch {
      setGrades(null);
    }
  };

  const loadQuizDetail = async (quizId) => {
    const r = await api.get(`/quiz/${quizId}/`);
    setCurrentQuiz(r.data);
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await loadCourse();
        await Promise.all([loadQuizzes(), loadGrades()]);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load course");
        navigate("/courses");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  const hasContent = useMemo(
    () => (modules || []).some((m) => (m.videos || []).length || (m.exercises || []).length),
    [modules]
  );

  const onQuizSubmitted = async () => {
    // Refresh lock states and grades after a submission
    await Promise.all([loadQuizzes(), loadGrades()]);
    // If the just-submitted quiz is now passed, auto‑select the next unlocked quiz
    const idx = quizList.findIndex((q) => q.quiz.id === currentQuiz?.id);
    if (idx >= 0) {
      const next = quizList[idx + 1];
      if (next && !next.locked) {
        setCurrentQuiz(null); // collapse current
      }
    }
  };

  if (loading) return <div className="p-6">Loading course…</div>;
  if (!course) return null;

  return (
    <div className="min-h-screen bg-[#f5f6fa] p-4 sm:p-6 md:p-6 font-sans">
      <div className="mb-4">
        <button className="text-sm text-blue-600 hover:underline" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <h1 className="text-2xl sm:text-3xl font-semibold text-[#1e2b7a]">{course.title}</h1>
      <p className="text-gray-600 mb-4">{course.description}</p>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button
          className={`px-3 py-1 rounded-lg text-sm ${tab === "content" ? "bg-blue-600 text-white" : "bg-white border"}`}
          onClick={() => setTab("content")}
        >
          Content
        </button>
        <button
          className={`px-3 py-1 rounded-lg text-sm ${tab === "quizzes" ? "bg-blue-600 text-white" : "bg-white border"}`}
          onClick={() => setTab("quizzes")}
        >
          Quizzes
        </button>
        <button
          className={`px-3 py-1 rounded-lg text-sm ${tab === "grades" ? "bg-blue-600 text-white" : "bg-white border"}`}
          onClick={() => setTab("grades")}
        >
          Grades
        </button>
      </div>

      {/* GRADES TAB */}
      {tab === "grades" && (
        <Card>
          <h3 className="text-xl font-semibold mb-3">Your Grades</h3>
          {!grades ? (
            <p className="text-gray-600">No grades yet.</p>
          ) : (
            <div className="space-y-3">
              <p className="text-gray-700">
                Overall score: <strong>{Math.round((grades.overall_score || 0) * 100)}%</strong>
                &nbsp; • Passed {grades.passed_quizzes}/{grades.total_quizzes} quizzes
              </p>
              <div className="border rounded-lg divide-y">
                {(grades.per_quiz || []).map((q) => (
                  <div key={q.quiz_id} className="p-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{q.title}</p>
                      <p className="text-sm text-gray-500">
                        Best score: {Math.round((q.best_score || 0) * 100)}% • {q.passed ? "Passed ✅" : "Not passed ❌"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* QUIZZES TAB */}
      {tab === "quizzes" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quiz list */}
          <div className="lg:col-span-1">
            <Card>
              <h3 className="text-lg font-semibold mb-3">Quizzes</h3>
              <div className="space-y-2">
                {quizList.length === 0 && <p className="text-gray-600">No quizzes yet.</p>}
                {quizList.map((row, i) => {
                  const q = row.quiz;
                  return (
                    <button
                      key={q.id}
                      disabled={row.locked}
                      onClick={async () => {
                        if (row.locked) return;
                        track("quiz_open", { course: id, quiz: q.id });
                        await loadQuizDetail(q.id);
                      }}
                      className={`w-full text-left px-3 py-2 rounded border ${row.locked ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-white hover:bg-gray-50"
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Quiz {i + 1}: {q.title}</span>
                        <span className="text-xs">
                          {row.passed ? "Passed ✅" : row.locked ? "Locked 🔒" : "Unlocked 🔓"}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500">
                        Best: {Math.round((row.best_score || 0) * 100)}% • Required: {Math.round((q.passing_score || 0) * 100)}%
                      </p>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Quiz detail */}
          <div className="lg:col-span-2">
            {currentQuiz ? (
              <QuizBlock quiz={currentQuiz} onSubmitted={onQuizSubmitted} />
            ) : (
              <Card>
                <p className="text-gray-600">Select an unlocked quiz to start.</p>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* CONTENT TAB */}
      {tab === "content" && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar: modules and items */}
          <div className="lg:col-span-1">
            <Card>
              <h3 className="text-lg font-semibold mb-3">Modules</h3>
              <div className="space-y-3">
                {modules.map((m, mIdx) => (
                  <div key={m.id} className="border rounded-lg">
                    <button
                      className={`w-full text-left px-3 py-2 font-medium ${mIdx === active.moduleIndex ? "bg-blue-50" : "bg-white"}`}
                      onClick={() => setActive({ moduleIndex: mIdx, videoIndex: 0 })}
                    >
                      {m.title}
                    </button>

                    {!!(m.videos || []).length && (
                      <div className="px-3 py-2 border-t space-y-1">
                        {m.videos.map((v, vIdx) => (
                          <button
                            key={v.id}
                            className={`w-full text-left text-sm px-2 py-1 rounded ${mIdx === active.moduleIndex && vIdx === active.videoIndex
                                ? "bg-blue-100"
                                : "hover:bg-gray-100"
                              }`}
                            onClick={() => setActive({ moduleIndex: mIdx, videoIndex: vIdx })}
                          >
                            ▶ {v.title}
                          </button>
                        ))}
                      </div>
                    )}

                    {!!(m.exercises || []).length && (
                      <div className="px-3 py-2 border-t">
                        <p className="text-xs text-gray-500 mb-1">Exercises</p>
                        <ul className="text-sm list-disc ml-5">
                          {m.exercises.map((ex) => <li key={ex.id}>{ex.title}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
                {!hasContent && <p className="text-sm text-gray-500">No content in this course yet.</p>}
              </div>
            </Card>
          </div>

          {/* Main viewer */}
          <div className="lg:col-span-3">
            <Card>
              {activeVideo ? (
                <>
                  <h3 className="text-xl font-semibold mb-3">{activeVideo.title}</h3>
                  <VideoPlayer
                    url={activeVideo.url}
                    title={activeVideo.title}
                    videoId={activeVideo.id}
                    courseId={course.id}
                    moduleId={activeModule.id}
                  />
                  {activeModule?.videos?.length > 1 && (
                    <div className="flex gap-2 mt-4 flex-wrap">
                      {activeModule.videos.map((v, idx) => (
                        <button
                          key={v.id}
                          onClick={() => setActive((a) => ({ ...a, videoIndex: idx }))}
                          className={`text-xs px-2 py-1 rounded border ${idx === active.videoIndex ? "bg-blue-600 text-white" : "bg-white hover:bg-gray-100"
                            }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-gray-600">Select a video from the left to begin.</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoursePlayer;
