import React, { useState, useEffect, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInAnonymously,
  signInWithCustomToken,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  addDoc,
  onSnapshot,
  query,
  limit,
  serverTimestamp,
} from 'firebase/firestore';

// --- Firebase Configuration and Initialization ---
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : undefined;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- Tailwind CSS & Shadcn/ui-inspired components ---
const Input = ({ type = 'text', placeholder, value, onChange, className = '' }) => (
  <input
    type={type}
    placeholder={placeholder}
    value={value}
    onChange={onChange}
    className={`w-full px-4 py-2 mt-2 text-sm text-gray-900 placeholder-gray-500 bg-gray-100 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition duration-200 ${className}`}
  />
);

const Button = ({ children, onClick, className = '', type = 'button', disabled = false }) => (
  <button
    onClick={onClick}
    type={type}
    disabled={disabled}
    className={`w-full px-4 py-2 mt-4 text-sm font-medium text-white bg-blue-600 rounded-lg shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-gray-400 ${className}`}
  >
    {children}
  </button>
);

const Card = ({ children, className = '' }) => (
  <div className={`p-6 bg-white rounded-xl shadow-lg border border-gray-200 ${className}`}>
    {children}
  </div>
);

// --- Mock Data ---
const courses = [
  {
    id: 'course-1',
    title: 'Introduction to Web Development',
    description: 'Learn the fundamentals of HTML, CSS, and JavaScript.',
    content: (
      <>
        <h2 className="text-2xl font-bold mb-4">Module 1: HTML Basics</h2>
        <p className="text-gray-700 mb-4">
          HTML, or HyperText Markup Language, is the standard language for documents designed to be displayed in a web browser.
        </p>
        <p className="text-gray-700 mb-4">
          This is a simulated video. Click the buttons below to log events.
        </p>
      </>
    ),
    quizId: 'quiz-1',
    surveyId: 'survey-1',
    exerciseId: 'exercise-1',
  },
  {
    id: 'course-2',
    title: 'Data Structures and Algorithms',
    description: 'A deep dive into essential computer science concepts.',
    content: (
      <>
        <h2 className="text-2xl font-bold mb-4">Module 1: Array Manipulation</h2>
        <p className="text-gray-700 mb-4">
          An array is a data structure that consists of a collection of elements, each identified by at least one array index or key.
        </p>
        <p className="text-gray-700 mb-4">
          This is a simulated video. Click the buttons below to log events.
        </p>
      </>
    ),
    quizId: 'quiz-2',
    surveyId: 'survey-2',
    exerciseId: 'exercise-2',
  },
];

const quizzes = {
  'quiz-1': {
    title: 'Web Development Fundamentals Quiz',
    questions: [
      {
        text: 'What does HTML stand for?',
        options: ['Hyper Text Markup Language', 'Hyperlink and Text Markup Language', 'Home Tool Markup Language'],
        answer: 'Hyper Text Markup Language',
      },
      {
        text: 'Which of the following is a CSS framework?',
        options: ['React', 'Angular', 'Tailwind'],
        answer: 'Tailwind',
      },
    ],
  },
  'quiz-2': {
    title: 'Data Structures Quiz',
    questions: [
      {
        text: 'Which data structure stores a collection of elements identified by an index?',
        options: ['Linked List', 'Array', 'Stack'],
        answer: 'Array',
      },
      {
        text: 'What is a LIFO data structure?',
        options: ['Queue', 'Stack', 'Tree'],
        answer: 'Stack',
      },
    ],
  },
};

const surveys = {
  'survey-1': {
    title: 'Course Feedback Survey',
    questions: [
      'How would you rate the clarity of the course content (1-5)?',
      'What did you find most helpful in this course?',
    ],
  },
  'survey-2': {
    title: 'Course Feedback Survey',
    questions: [
      'How engaging was the content (1-5)?',
      'What topics would you like to see covered in more detail?',
    ],
  },
};

const exercises = {
  'exercise-1': {
    title: 'HTML Tag Ordering',
    instructions: 'Drag and drop the tags to form a correct HTML structure.',
    items: ['<p>', '<body>', '<h1>', '</html>'],
    solution: ['<html>', '<body>', '<h1>', '<p>'],
  },
  'exercise-2': {
    title: 'Algorithm Steps',
    instructions: 'Drag and drop the steps to correctly sort an array in ascending order.',
    items: ['Compare adjacent elements', 'Swap if they are in the wrong order', 'Repeat for all elements'],
    solution: ['Compare adjacent elements', 'Swap if they are in the wrong order', 'Repeat for all elements'],
  },
};

// --- App Component ---
const App = () => {
  const [user, setUser] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [currentCourseId, setCurrentCourseId] = useState(null);
  const [currentQuizId, setCurrentQuizId] = useState(null);
  const [currentSurveyId, setCurrentSurveyId] = useState(null);
  const [currentExerciseId, setCurrentExerciseId] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quizResults, setQuizResults] = useState(null);
  const [surveyAnswers, setSurveyAnswers] = useState({});
  const [activityLog, setActivityLog] = useState([]);
  const [discussionComments, setDiscussionComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [profileData, setProfileData] = useState({ name: '', interests: '', domain: '' });

  // --- Firestore Integration & Activity Logging ---

  // Log user activity to Firestore
  const logEvent = useCallback(async (event, details = {}) => {
    if (!db || !userId) {
      console.warn('Firestore not ready or user not logged in. Cannot log event.');
      return;
    }

    const logData = {
      userId: userId,
      event: event,
      timestamp: serverTimestamp(),
      ...details,
    };

    try {
      const logCollectionPath = `artifacts/${appId}/users/${userId}/clickstream_data`;
      await addDoc(collection(db, logCollectionPath), logData);
      console.log(`Event '${event}' logged successfully.`);
    } catch (e) {
      console.error('Error logging event: ', e);
    }
  }, [db, userId, appId]);

  // Hook to log page views
  useEffect(() => {
    if (isAuthReady && userId) {
      logEvent('page_view', {
        page: currentPage,
        courseId: currentCourseId,
        quizId: currentQuizId,
        surveyId: currentSurveyId,
        exerciseId: currentExerciseId,
      });
    }
  }, [currentPage, currentCourseId, currentQuizId, currentSurveyId, currentExerciseId, isAuthReady, userId, logEvent]);

  // Hook to listen for real-time activity log updates
  useEffect(() => {
    if (!isAuthReady || !userId) return;

    const logCollectionPath = `artifacts/${appId}/users/${userId}/clickstream_data`;
    const q = query(collection(db, logCollectionPath), limit(10));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = [];
      snapshot.forEach((doc) => {
        logs.push({ id: doc.id, ...doc.data() });
      });
      logs.sort((a, b) => b.timestamp?.seconds - a.timestamp?.seconds);
      setActivityLog(logs);
    }, (error) => {
      console.error('Error fetching activity log: ', error);
    });

    return () => unsubscribe();
  }, [isAuthReady, userId, appId, db]);

  // Hook to listen for real-time discussion comments
  useEffect(() => {
    if (!isAuthReady || !currentCourseId) return;

    const discussionCollectionPath = `artifacts/${appId}/public/data/course_discussions/${currentCourseId}/comments`;
    const q = query(collection(db, discussionCollectionPath), limit(100));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const comments = [];
      snapshot.forEach((doc) => {
        comments.push({ id: doc.id, ...doc.data() });
      });
      comments.sort((a, b) => a.timestamp?.seconds - b.timestamp?.seconds);
      setDiscussionComments(comments);
    }, (error) => {
      console.error('Error fetching discussion comments: ', error);
    });

    return () => unsubscribe();
  }, [isAuthReady, currentCourseId, appId, db]);

  // --- Profile Data Handling ---
  const fetchProfile = useCallback(async () => {
    if (!db || !userId) return;
    const profileDocPath = `artifacts/${appId}/users/${userId}/user_profile/data`;
    const profileRef = doc(db, profileDocPath);
    try {
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        setProfileData(profileSnap.data());
      } else {
        setProfileData({ name: '', interests: '', domain: '' });
      }
    } catch (e) {
      console.error('Error fetching profile: ', e);
    }
  }, [db, userId, appId]);

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!db || !userId) return;
    const profileDocPath = `artifacts/${appId}/users/${userId}/user_profile/data`;
    try {
      await setDoc(doc(db, profileDocPath), profileData, { merge: true });
      logEvent('profile_updated', { ...profileData });
      setCurrentPage('profile');
      alert('Profile saved successfully!');
    } catch (e) {
      console.error('Error saving profile: ', e);
      alert('Error saving profile.');
    }
  };

  // --- Authentication Handlers ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await createUserWithEmailAndPassword(auth, email, password);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Logout error: ', e);
    }
  };

  // --- Auth State Listener ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        setUserId(user.uid);
        setCurrentPage('dashboard');
        fetchProfile();
      } else {
        setUser(null);
        setUserId(null);
        setCurrentPage('login');
      }
      setIsAuthReady(true);
    });

    const signIn = async () => {
      try {
        if (initialAuthToken) {
          await signInWithCustomToken(auth, initialAuthToken);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error('Initial sign-in failed: ', e);
      }
    };

    signIn();
    return () => unsubscribe();
  }, [fetchProfile]);

  // --- Component Rendering ---
  const renderDashboard = () => (
    <div className="flex flex-col space-y-4">
      <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
      <p className="text-gray-600">Welcome to your learning dashboard. Here are some featured courses.</p>
      {courses.map((course) => (
        <Card key={course.id}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-semibold">{course.title}</h2>
              <p className="text-gray-600 mt-2">{course.description}</p>
            </div>
            <Button
              className="w-auto px-6 py-2"
              onClick={() => {
                logEvent('course_selected', { courseId: course.id, courseTitle: course.title });
                setCurrentCourseId(course.id);
                setCurrentPage('course');
              }}
            >
              Start Course
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );

  const renderCourses = () => (
    <div className="flex flex-col space-y-4">
      <h1 className="text-3xl font-bold text-gray-800">All Courses</h1>
      <p className="text-gray-600">Explore all available courses and find one that's right for you.</p>
      {courses.map((course) => (
        <Card key={course.id}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-semibold">{course.title}</h2>
              <p className="text-gray-600 mt-2">{course.description}</p>
            </div>
            <Button
              className="w-auto px-6 py-2"
              onClick={() => {
                logEvent('course_selected', { courseId: course.id, courseTitle: course.title });
                setCurrentCourseId(course.id);
                setCurrentPage('course');
              }}
            >
              Start Course
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );

  const renderProfile = () => (
    <div className="flex flex-col space-y-4">
      <h1 className="text-3xl font-bold text-gray-800">Your Profile</h1>
      <p className="text-gray-600">Update your personal information below.</p>
      <Card>
        <h2 className="text-xl font-semibold mb-2">User Information</h2>
        <p className="text-sm text-gray-600 mb-4">
          **Your unique User ID: **{userId}
        </p>
        <form onSubmit={saveProfile}>
          <Input
            placeholder="Your Name"
            value={profileData.name}
            onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
          />
          <Input
            placeholder="Your Interests (e.g., programming, design)"
            value={profileData.interests}
            onChange={(e) => setProfileData({ ...profileData, interests: e.target.value })}
          />
          <Input
            placeholder="Your Domain (e.g., software development)"
            value={profileData.domain}
            onChange={(e) => setProfileData({ ...profileData, domain: e.target.value })}
          />
          <Button type="submit">Save Profile</Button>
        </form>
      </Card>
    </div>
  );

  const renderActivityLog = () => (
    <div className="flex flex-col space-y-4">
      <h1 className="text-3xl font-bold text-gray-800">Your Activity Log</h1>
      <p className="text-gray-600">A record of your recent actions on the platform.</p>
      <Card>
        <div className="text-sm h-[70vh] overflow-y-auto">
          {activityLog.length > 0 ? (
            <ul className="space-y-2">
              {activityLog.map((log) => (
                <li key={log.id} className="p-2 border border-gray-100 rounded-lg bg-gray-50">
                  <p><strong>Event:</strong> {log.event}</p>
                  <p><strong>Details:</strong> {log.page || log.courseId || log.quizId || log.surveyId || log.exerciseId || 'N/A'}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {log.timestamp ? new Date(log.timestamp.seconds * 1000).toLocaleString() : 'Loading...'}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">No activity yet.</p>
          )}
        </div>
      </Card>
    </div>
  );

  const renderCourse = () => {
    const course = courses.find((c) => c.id === currentCourseId);
    if (!course) return <p>Course not found.</p>;

    const handleVideoAction = (action) => {
      logEvent('video_action', { courseId: course.id, action: action });
    };

    const handleCommentSubmit = async (e) => {
      e.preventDefault();
      if (!newComment.trim()) return;

      const discussionCollectionPath = `artifacts/${appId}/public/data/course_discussions/${currentCourseId}/comments`;
      const commentData = {
        userId: userId,
        userName: user?.email || 'Anonymous',
        text: newComment,
        timestamp: serverTimestamp(),
      };
      
      try {
        await addDoc(collection(db, discussionCollectionPath), commentData);
        logEvent('discussion_post', { courseId: course.id, commentText: newComment });
        setNewComment('');
      } catch (e) {
        console.error('Error posting comment: ', e);
      }
    };

    return (
      <div>
        <h1 className="text-3xl font-bold text-gray-800">{course.title}</h1>
        <p className="text-gray-600 mb-6">{course.description}</p>
        <Card className="mb-4">
          {course.content}
          <div className="flex space-x-2 mt-4">
            <Button onClick={() => handleVideoAction('play')}>Play Video</Button>
            <Button onClick={() => handleVideoAction('pause')}>Pause Video</Button>
            <Button onClick={() => handleVideoAction('seek')}>Seek Video</Button>
          </div>
        </Card>
        <div className="flex space-x-4 mb-6">
          <Button
            className="w-auto"
            onClick={() => {
              logEvent('quiz_started', { courseId: course.id, quizId: course.quizId });
              setCurrentQuizId(course.quizId);
              setCurrentPage('quiz');
            }}
          >
            Start Quiz
          </Button>
          <Button
            className="w-auto"
            onClick={() => {
              logEvent('survey_opened', { courseId: course.id, surveyId: course.surveyId });
              setCurrentSurveyId(course.surveyId);
              setCurrentPage('survey');
            }}
          >
            Take Survey
          </Button>
          <Button
            className="w-auto"
            onClick={() => {
              logEvent('exercise_opened', { courseId: course.id, exerciseId: course.exerciseId });
              setCurrentExerciseId(course.exerciseId);
              setCurrentPage('exercise');
            }}
          >
            Start Exercise
          </Button>
        </div>
        <Card>
          <h2 className="text-2xl font-semibold mb-4">Discussion</h2>
          <div className="space-y-4 max-h-80 overflow-y-auto">
            {discussionComments.length > 0 ? (
              discussionComments.map((comment, index) => (
                <div key={index} className="p-3 bg-gray-100 rounded-lg">
                  <p className="text-sm font-semibold text-gray-800">{comment.userName}</p>
                  <p className="text-gray-700 mt-1">{comment.text}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {comment.timestamp ? new Date(comment.timestamp.seconds * 1000).toLocaleString() : 'Loading...'}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-gray-500">No comments yet. Be the first to start a discussion!</p>
            )}
          </div>
          <form onSubmit={handleCommentSubmit} className="mt-4 flex">
            <Input
              type="text"
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="flex-grow mr-2"
            />
            <Button type="submit" className="w-auto px-6 py-2">Post</Button>
          </form>
        </Card>
      </div>
    );
  };

  const renderQuiz = () => {
    const quiz = quizzes[currentQuizId];
    const [answers, setAnswers] = useState({});

    if (!quiz) return <p>Quiz not found.</p>;

    const handleSubmit = (e) => {
      e.preventDefault();
      let score = 0;
      let results = [];
      quiz.questions.forEach((q, index) => {
        const isCorrect = answers[index] === q.answer;
        if (isCorrect) {
          score++;
        }
        results.push({ question: q.text, user_answer: answers[index], correct: isCorrect });
      });

      logEvent('quiz_attempt', {
        quizId: currentQuizId,
        score: score,
        totalQuestions: quiz.questions.length,
        results: results,
      });

      setQuizResults({ score, total: quiz.questions.length, results });
    };

    if (quizResults) {
      return (
        <div>
          <h1 className="text-3xl font-bold text-gray-800">{quiz.title}</h1>
          <Card className="mt-6">
            <h2 className="text-2xl font-semibold mb-4">Quiz Complete!</h2>
            <p className="text-xl">Your score: {quizResults.score} / {quizResults.total}</p>
            <ul className="mt-4 space-y-2">
              {quizResults.results.map((result, index) => (
                <li key={index} className={`p-2 rounded-lg ${result.correct ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  <strong>Q:</strong> {result.question} <br />
                  <strong>Your Answer:</strong> {result.user_answer || 'No answer'} <br />
                  <strong>Result:</strong> {result.correct ? 'Correct' : `Incorrect (Correct answer: ${quiz.questions[index].answer})`}
                </li>
              ))}
            </ul>
            <Button className="mt-6" onClick={() => {
              setQuizResults(null);
              setCurrentPage('dashboard');
            }}>Back to Dashboard</Button>
          </Card>
        </div>
      );
    }

    return (
      <div>
        <h1 className="text-3xl font-bold text-gray-800">{quiz.title}</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {quiz.questions.map((q, qIndex) => (
            <Card key={qIndex}>
              <h3 className="font-semibold text-lg">{q.text}</h3>
              <div className="mt-4 space-y-2">
                {q.options.map((option, oIndex) => (
                  <label key={oIndex} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name={`question-${qIndex}`}
                      value={option}
                      checked={answers[qIndex] === option}
                      onChange={() => setAnswers({ ...answers, [qIndex]: option })}
                      className="form-radio text-blue-600"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </Card>
          ))}
          <Button type="submit">Submit Quiz</Button>
        </form>
      </div>
    );
  };

  const renderSurvey = () => {
    const survey = surveys[currentSurveyId];
    if (!survey) return <p>Survey not found.</p>;

    const handleSurveySubmit = (e) => {
      e.preventDefault();
      logEvent('survey_submitted', { surveyId: currentSurveyId, answers: surveyAnswers });
      setSurveyAnswers({});
      setCurrentPage('dashboard');
    };

    return (
      <div>
        <h1 className="text-3xl font-bold text-gray-800">{survey.title}</h1>
        <form onSubmit={handleSurveySubmit} className="mt-6 space-y-6">
          {survey.questions.map((q, qIndex) => (
            <Card key={qIndex}>
              <h3 className="font-semibold text-lg">{q}</h3>
              <Input
                type="text"
                placeholder="Your answer..."
                value={surveyAnswers[qIndex] || ''}
                onChange={(e) => setSurveyAnswers({ ...surveyAnswers, [qIndex]: e.target.value })}
                className="mt-2"
              />
            </Card>
          ))}
          <Button type="submit">Submit Survey</Button>
        </form>
      </div>
    );
  };

  const renderInteractiveExercise = () => {
    const exercise = exercises[currentExerciseId];
    if (!exercise) return <p>Exercise not found.</p>;

    const [items, setItems] = useState(exercise.items);
    const [draggedItem, setDraggedItem] = useState(null);
    const [isCorrect, setIsCorrect] = useState(null);

    const handleDragStart = (e, item) => {
      setDraggedItem(item);
      e.dataTransfer.setData('text/plain', item);
    };

    const handleDragOver = (e) => {
      e.preventDefault();
    };

    const handleDrop = (e, targetIndex) => {
      e.preventDefault();
      if (!draggedItem) return;
      const newItems = [...items];
      const draggedIndex = newItems.indexOf(draggedItem);
      newItems.splice(draggedIndex, 1);
      newItems.splice(targetIndex, 0, draggedItem);
      setItems(newItems);
      setDraggedItem(null);
    };

    const checkSolution = () => {
      const result = JSON.stringify(items) === JSON.stringify(exercise.solution);
      setIsCorrect(result);
      logEvent('exercise_attempt', {
        exerciseId: currentExerciseId,
        isCorrect: result,
        userOrder: items,
      });
    };

    return (
      <div>
        <h1 className="text-3xl font-bold text-gray-800">{exercise.title}</h1>
        <p className="text-gray-600 mb-6">{exercise.instructions}</p>
        <Card>
          <div className="flex flex-col space-y-2" onDragOver={handleDragOver}>
            {items.map((item, index) => (
              <div
                key={index}
                className="p-4 bg-blue-100 border border-blue-200 rounded-lg cursor-grab text-center"
                draggable
                onDragStart={(e) => handleDragStart(e, item)}
                onDrop={(e) => handleDrop(e, index)}
              >
                {item}
              </div>
            ))}
          </div>
          <Button onClick={checkSolution} className="mt-6">Check Solution</Button>
          {isCorrect !== null && (
            <p className={`mt-4 text-center font-bold ${isCorrect ? 'text-green-600' : 'text-red-600'}`}>
              {isCorrect ? 'Correct!' : 'Incorrect, try again.'}
            </p>
          )}
        </Card>
      </div>
    );
  };

  const renderContent = () => {
    switch (currentPage) {
      case 'login':
        return (
          <div className="flex items-center justify-center min-h-screen p-4 bg-gray-50">
            <Card className="w-full max-w-sm">
              <h1 className="text-3xl font-bold text-center">Login</h1>
              <p className="mt-2 text-center text-gray-600">Enter your credentials to continue.</p>
              <form onSubmit={handleLogin} className="mt-6">
                <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                <Button type="submit" disabled={loading}>{loading ? 'Logging In...' : 'Login'}</Button>
              </form>
              <p className="mt-4 text-center text-sm text-gray-600">
                Don't have an account? <span className="font-medium text-blue-600 cursor-pointer hover:underline" onClick={() => setCurrentPage('register')}>Register here</span>
              </p>
            </Card>
          </div>
        );
      case 'register':
        return (
          <div className="flex items-center justify-center min-h-screen p-4 bg-gray-50">
            <Card className="w-full max-w-sm">
              <h1 className="text-3xl font-bold text-center">Register</h1>
              <p className="mt-2 text-center text-gray-600">Create a new account.</p>
              <form onSubmit={handleRegister} className="mt-6">
                <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                <Button type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register'}</Button>
              </form>
              <p className="mt-4 text-center text-sm text-gray-600">
                Already have an account? <span className="font-medium text-blue-600 cursor-pointer hover:underline" onClick={() => setCurrentPage('login')}>Login here</span>
              </p>
            </Card>
          </div>
        );
      case 'dashboard':
        return renderDashboard();
      case 'courses':
        return renderCourses();
      case 'profile':
        return renderProfile();
      case 'activityLog':
        return renderActivityLog();
      case 'course':
        return renderCourse();
      case 'quiz':
        return renderQuiz();
      case 'survey':
        return renderSurvey();
      case 'exercise':
        return renderInteractiveExercise();
      default:
        return null;
    }
  };

  if (!isAuthReady) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 font-sans antialiased flex">
      {user && (
        <aside className="w-64 bg-white shadow-lg p-6 flex-shrink-0">
          <div className="flex items-center mb-6">
            <h1 className="text-2xl font-bold text-blue-600">LearnFlow</h1>
          </div>
          <nav>
            <ul className="space-y-2">
              <li>
                <button
                  className={`w-full text-left py-2 px-4 rounded-lg transition duration-200 ${currentPage === 'dashboard' ? 'bg-blue-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
                  onClick={() => setCurrentPage('dashboard')}
                >
                  Dashboard
                </button>
              </li>
              <li>
                <button
                  className={`w-full text-left py-2 px-4 rounded-lg transition duration-200 ${currentPage === 'courses' ? 'bg-blue-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
                  onClick={() => setCurrentPage('courses')}
                >
                  All Courses
                </button>
              </li>
              <li>
                <button
                  className={`w-full text-left py-2 px-4 rounded-lg transition duration-200 ${currentPage === 'profile' ? 'bg-blue-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
                  onClick={() => setCurrentPage('profile')}
                >
                  Your Profile
                </button>
              </li>
              <li>
                <button
                  className={`w-full text-left py-2 px-4 rounded-lg transition duration-200 ${currentPage === 'activityLog' ? 'bg-blue-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
                  onClick={() => setCurrentPage('activityLog')}
                >
                  Activity Log
                </button>
              </li>
            </ul>
          </nav>
          <div className="mt-auto pt-6">
            <Button onClick={handleLogout} className="w-full">
              Logout
            </Button>
          </div>
        </aside>
      )}

      <main className="flex-grow p-8">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;