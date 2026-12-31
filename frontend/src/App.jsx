import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = "https://jwt-student-app-72h0.onrender.com/api";

// REUSABLE POPUP
function Popup({ popup, closePopup }) {
    if (!popup.show) return null;

    return (
        <div className="popup-overlay" onClick={closePopup}>
            <div className="custom-popup" onClick={(e) => e.stopPropagation()}>
                <button className="popup-close" onClick={closePopup}>
                    ×
                </button>

                <div className={`popup-icon ${popup.type}`}>
                    {popup.type === "success" ? "✓" : "!"}
                </div>

                <p className="popup-eyebrow">
                    {popup.type === "success" ? "SUCCESS" : "PLEASE NOTE"}
                </p>

                <h2>{popup.title}</h2>
                <p className="popup-description">{popup.text}</p>

                <button className="popup-confirm" onClick={closePopup}>
                    Got it
                </button>
            </div>
        </div>
    );
}

function App() {
    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");

    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [activePage, setActivePage] = useState("dashboard");
    const [loading, setLoading] = useState(false);

    const [popup, setPopup] = useState({
        show: false,
        title: "",
        text: "",
        type: "error"
    });

    const authHeaders = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    const showPopup = (title, text, type = "error") => {
        setPopup({ show: true, title, text, type });
    };

    const closePopup = () => {
        setPopup({
            show: false,
            title: "",
            text: "",
            type: "error"
        });
    };

    // LOGOUT
    const logout = () => {
        localStorage.removeItem("token");

        setToken("");
        setUsername("");
        setPassword("");
        setStudents([]);
        setSearch("");
        setActivePage("dashboard");
        setName("");
        setCourse("");
        setEditingId(null);
        closePopup();
    };

    // FETCH STUDENTS
    const fetchStudents = async () => {
        if (!token) return;

        try {
            setLoading(true);

            const response = await axios.get(
                `${API}/students`,
                authHeaders
            );

            const studentData = Array.isArray(response.data)
                ? response.data
                : response.data?.students;

            setStudents(
                Array.isArray(studentData) ? studentData : []
            );
        } catch (error) {
            console.error("Fetch students error:", error);

            if (
                error.response?.status === 401 ||
                error.response?.status === 403
            ) {
                logout();
            } else {
                showPopup(
                    "Unable to Load Students",
                    "Something went wrong while loading student records."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) {
            fetchStudents();
        }
        // Fetch when the login token changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // LOGIN
    const login = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(`${API}/login`, {
                username,
                password
            });

            const receivedToken = response.data.token;

            if (!receivedToken) {
                throw new Error("No authentication token received.");
            }

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);
            setPassword("");
        } catch (error) {
            showPopup(
                "Login Failed",
                error.response?.data?.message ||
                "Invalid username or password. Please try again."
            );
        }
    };

    // RESET FORM
    const resetForm = () => {
        setName("");
        setCourse("");
        setEditingId(null);
    };

    // ADD OR UPDATE STUDENT
    const saveStudent = async (e) => {
        e.preventDefault();

        if (!name.trim() || !course.trim()) {
            showPopup(
                "Missing Information",
                "Please enter both the student's name and course."
            );
            return;
        }

        const studentData = {
            name: name.trim(),
            course: course.trim()
        };

        try {
            if (editingId !== null) {
                await axios.put(
                    `${API}/students/${editingId}`,
                    studentData,
                    authHeaders
                );

                resetForm();
                await fetchStudents();

                showPopup(
                    "Student Updated!",
                    "The student details have been updated successfully.",
                    "success"
                );
            } else {
                await axios.post(
                    `${API}/students`,
                    studentData,
                    authHeaders
                );

                resetForm();
                await fetchStudents();

                showPopup(
                    "Student Added!",
                    "The new student has been added successfully.",
                    "success"
                );
            }
        } catch (error) {
            console.error("Save student error:", error);

            if (error.response?.status === 409) {
                showPopup(
                    "Duplicate Student!",
                    error.response.data.message ||
                    "This student already exists. Please check the details."
                );
            } else if (
                error.response?.status === 401 ||
                error.response?.status === 403
            ) {
                logout();
            } else {
                showPopup(
                    "Something Went Wrong!",
                    error.response?.data?.message ||
                    "Unable to save the student. Please try again."
                );
            }
        }
    };

    // EDIT STUDENT
    const editStudent = (student) => {
        setEditingId(student.id);
        setName(student.name || "");
        setCourse(student.course || "");
        setActivePage("students");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // DELETE STUDENT
    const deleteStudent = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this student?"
        );

        if (!confirmed) return;

        try {
            await axios.delete(
                `${API}/students/${id}`,
                authHeaders
            );

            if (editingId === id) {
                resetForm();
            }

            await fetchStudents();

            showPopup(
                "Student Deleted",
                "The student record has been deleted successfully.",
                "success"
            );
        } catch (error) {
            console.error("Delete student error:", error);

            if (
                error.response?.status === 401 ||
                error.response?.status === 403
            ) {
                logout();
            } else {
                showPopup(
                    "Delete Failed",
                    error.response?.data?.message ||
                    "Unable to delete this student."
                );
            }
        }
    };

    // FILTER STUDENTS
    const filteredStudents = students.filter((student) => {
        const query = search.toLowerCase();

        return (
            (student.name || "").toLowerCase().includes(query) ||
            (student.course || "").toLowerCase().includes(query)
        );
    });

    // DASHBOARD STATISTICS
    const totalStudents = students.length;

    const totalCourses = new Set(
        students.map((student) => student.course).filter(Boolean)
    ).size;

    const firstLetter = (value) =>
        value?.charAt(0)?.toUpperCase() || "?";

    // LOGIN PAGE
    if (!token) {
        return (
            <div className="login-page">
                <div className="login-decoration decoration-one"></div>
                <div className="login-decoration decoration-two"></div>

                <div className="login-wrapper">
                    <div className="login-card">
                        <div className="login-brand">
                            <div className="brand-icon">S</div>
                            <span>Student Portal</span>
                        </div>

                        <div className="login-heading">
                            <p className="eyebrow">WELCOME BACK</p>
                            <h1>Sign in to your account</h1>
                            <p className="login-description">
                                Manage your student records, all in one place.
                            </p>
                        </div>

                        <form onSubmit={login} className="login-form">
                            <div className="form-field">
                                <label>Username</label>
                                <input
                                    type="text"
                                    placeholder="Enter your username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-field">
                                <label>Password</label>
                                <input
                                    type="password"
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className="primary-button login-button"
                            >
                                Sign In <span>→</span>
                            </button>
                        </form>

                        <p className="login-footer">
                            STUDENT MANAGEMENT PORTAL
                        </p>
                    </div>

                    {/* DEVELOPER PROFILE */}
                    <div className="developer-credit">
                        <img
                            className="developer-avatar"
                            src="/developer.webp"
                            alt="Vaishnavi"
                        />

                        <p className="developer-eyebrow">
                            DESIGNED & DEVELOPED BY
                        </p>

                        <h3>Vaishnavi</h3>

                        <p className="developer-description">
                            Designed and developed with a passion for
                            building elegant, functional applications.
                        </p>
                    </div>
                </div>

                <Popup popup={popup} closePopup={closePopup} />
            </div>
        );
    }

    // MAIN DASHBOARD
    return (
        <div className="app-layout">

            {/* SIDEBAR */}
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <div className="brand-icon">S</div>
                    <div>
                        <h2>Student Portal</h2>
                        <span>MANAGEMENT SYSTEM</span>
                    </div>
                </div>

                <div className="sidebar-section">
                    <p className="sidebar-label">WORKSPACE</p>

                    <button
                        className={`nav-item ${activePage === "dashboard" ? "active" : ""}`}
                        onClick={() => setActivePage("dashboard")}
                    >
                        <span className="nav-icon">⌂</span>
                        Dashboard
                    </button>

                    <button
                        className={`nav-item ${activePage === "students" ? "active" : ""}`}
                        onClick={() => {
                            setActivePage("students");
                            resetForm();
                        }}
                    >
                        <span className="nav-icon">♙</span>
                        Students
                        <span className="nav-count">{totalStudents}</span>
                    </button>
                </div>

                <div className="sidebar-bottom">
                    <div className="sidebar-profile">
                        <div className="profile-avatar">A</div>
                        <div className="profile-details">
                            <strong>Administrator</strong>
                            <span>Management</span>
                        </div>
                    </div>

                    <button className="logout-button" onClick={logout}>
                        <span>↪</span> Sign Out
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">
                <header className="topbar">
                    <div>
                        <p className="topbar-label">STUDENT MANAGEMENT</p>
                        <h2>
                            {activePage === "dashboard"
                                ? "Dashboard"
                                : "Students"}
                        </h2>
                    </div>

                    <div className="topbar-right">
                        <div className="status-indicator">
                            <span></span> System Online
                        </div>
                        <div className="topbar-avatar">A</div>
                    </div>
                </header>

                {/* DASHBOARD */}
                {activePage === "dashboard" && (
                    <section className="page-content">
                        <div className="welcome-banner">
                            <div>
                                <p className="eyebrow">OVERVIEW</p>
                                <h1>Welcome back, Admin!</h1>
                                <p>
                                    Here's what's happening in your student portal.
                                </p>
                            </div>
                            <div className="banner-decoration">✦</div>
                        </div>

                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-top">
                                    <span>Total Students</span>
                                    <div className="stat-icon purple">♙</div>
                                </div>
                                <h2>{totalStudents}</h2>
                                <p>Registered student records</p>
                            </div>

                            <div className="stat-card">
                                <div className="stat-top">
                                    <span>Available Courses</span>
                                    <div className="stat-icon blue">▤</div>
                                </div>
                                <h2>{totalCourses}</h2>
                                <p>Unique courses represented</p>
                            </div>

                            <div className="stat-card">
                                <div className="stat-top">
                                    <span>Portal Status</span>
                                    <div className="stat-icon green">✓</div>
                                </div>
                                <h2 className="online-text">Online</h2>
                                <p>Your portal is active</p>
                            </div>
                        </div>

                        <div className="dashboard-section">
                            <div className="section-heading">
                                <div>
                                    <p className="eyebrow">YOUR RECORDS</p>
                                    <h2>Recent Students</h2>
                                </div>

                                <button
                                    className="outline-button"
                                    onClick={() => setActivePage("students")}
                                >
                                    View All <span>→</span>
                                </button>
                            </div>

                            <div className="table-card">
                                {loading ? (
                                    <div className="empty-state">
                                        <div className="loading-spinner"></div>
                                        <p>Loading student records...</p>
                                    </div>
                                ) : students.length === 0 ? (
                                    <div className="empty-state">
                                        <div className="empty-icon">♙</div>
                                        <h3>No students yet</h3>
                                        <p>Add your first student to get started.</p>
                                        <button
                                            className="primary-button"
                                            onClick={() => setActivePage("students")}
                                        >
                                            Manage Students
                                        </button>
                                    </div>
                                ) : (
                                    <div className="table-scroll">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>STUDENT</th>
                                                    <th>COURSE</th>
                                                    <th>RECORD ID</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {students.slice(0, 5).map((student) => (
                                                    <tr key={student.id}>
                                                        <td>
                                                            <div className="student-cell">
                                                                <div className="student-avatar">
                                                                    {firstLetter(student.name)}
                                                                </div>
                                                                <strong>{student.name}</strong>
                                                            </div>
                                                        </td>
                                                        <td>{student.course}</td>
                                                        <td>
                                                            <span className="record-id">
                                                                #{student.id}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                )}

                {/* STUDENTS PAGE */}
                {activePage === "students" && (
                    <section className="page-content">
                        <div className="page-intro">
                            <div>
                                <p className="eyebrow">RECORD MANAGEMENT</p>
                                <h1>Student Directory</h1>
                                <p>
                                    Manage, update and organize your student records.
                                </p>
                            </div>
                        </div>

                        {/* ADD / EDIT FORM */}
                        <div className="form-card">
                            <div className="form-card-heading">
                                <div className="form-heading-icon">+</div>
                                <div>
                                    <h2>
                                        {editingId !== null
                                            ? "Edit Student"
                                            : "Add New Student"}
                                    </h2>
                                    <p>
                                        {editingId !== null
                                            ? "Update the student's information."
                                            : "Enter the details to register a new student."}
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={saveStudent} className="student-form">
                                <div className="form-field">
                                    <label>Student Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Ravi Kumar"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="form-field">
                                    <label>Course</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Java Full Stack"
                                        value={course}
                                        onChange={(e) => setCourse(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="form-actions">
                                    <button type="submit" className="primary-button">
                                        {editingId !== null
                                            ? "Save Changes"
                                            : "Add Student"}
                                        <span>→</span>
                                    </button>

                                    {editingId !== null && (
                                        <button
                                            type="button"
                                            className="cancel-button"
                                            onClick={resetForm}
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>

                        {/* STUDENT TABLE */}
                        <div className="directory-card">
                            <div className="directory-heading">
                                <div>
                                    <h2>All Students</h2>
                                    <p>
                                        {totalStudents} student
                                        {totalStudents !== 1 ? "s" : ""} registered
                                    </p>
                                </div>

                                <div className="search-box">
                                    <span>⌕</span>
                                    <input
                                        type="text"
                                        placeholder="Search students..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                            </div>

                            {loading ? (
                                <div className="empty-state">
                                    <div className="loading-spinner"></div>
                                    <p>Loading student records...</p>
                                </div>
                            ) : filteredStudents.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-icon">♙</div>
                                    <h3>
                                        {search
                                            ? "No matching students"
                                            : "No student records"}
                                    </h3>
                                    <p>
                                        {search
                                            ? "Try searching with another name or course."
                                            : "Your student directory is waiting for its first entry."}
                                    </p>
                                </div>
                            ) : (
                                <div className="table-scroll">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>STUDENT</th>
                                                <th>COURSE</th>
                                                <th>RECORD ID</th>
                                                <th className="actions-heading">ACTIONS</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {filteredStudents.map((student) => (
                                                <tr key={student.id}>
                                                    <td>
                                                        <div className="student-cell">
                                                            <div className="student-avatar">
                                                                {firstLetter(student.name)}
                                                            </div>
                                                            <strong>{student.name}</strong>
                                                        </div>
                                                    </td>

                                                    <td>
                                                        <span className="course-tag">
                                                            {student.course}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span className="record-id">
                                                            #{student.id}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <div className="action-buttons">
                                                            <button
                                                                className="edit-button"
                                                                onClick={() => editStudent(student)}
                                                            >
                                                                Edit
                                                            </button>

                                                            <button
                                                                className="delete-button"
                                                                onClick={() => deleteStudent(student.id)}
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </section>
                )}

                <footer className="app-footer">
                    <span>Student Portal</span>
                    <span className="footer-right">
                        Student Management System
                    </span>
                </footer>
            </main>

            <Popup popup={popup} closePopup={closePopup} />
        </div>
    );
}

export default App;