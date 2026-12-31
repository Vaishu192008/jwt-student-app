
import React, { useState } from "react";
import axios from "axios";
import "./App.css";

const API = "https://jwt-student-app-72h0.onrender.com/api";

function App() {
    const [editingId, setEditingId] = useState(null);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );
    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

    // Custom popup state
    const [popup, setPopup] = useState({
        show: false,
        title: "",
        text: "",
        type: "error"
    });

    const showMessage = (text, type = "success") => {
        setMessage(text);
        setMessageType(type);
    };

    // Show custom popup
    const showPopup = (title, text, type = "error") => {
        setPopup({
            show: true,
            title,
            text,
            type
        });
    };

    // Close popup
    const closePopup = () => {
        setPopup({
            show: false,
            title: "",
            text: "",
            type: "error"
        });
    };

    // Login
    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                `${API}/login`,
                { username, password }
            );

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);

            showMessage("Login successful!");
            await fetchStudents(receivedToken);

        } catch (error) {
            showMessage(
                error.response?.data?.message || "Login failed",
                "error"
            );
        }
    };

    // Fetch students
    const fetchStudents = async (jwtToken = token) => {
        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students);

        } catch (error) {
            showMessage(
                error.response?.data?.message ||
                "Unable to fetch students",
                "error"
            );
        }
    };

    // Load student details for editing
    const editStudent = (student) => {
        setEditingId(student.id);
        setName(student.name);
        setCourse(student.course);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Cancel editing
    const cancelEdit = () => {
        setEditingId(null);
        setName("");
        setCourse("");
    };

    // Add or update student
    const addStudent = async (e) => {
        e.preventDefault();

        try {
            if (editingId !== null) {
                await axios.put(
                    `${API}/students/${editingId}`,
                    {
                        name: name.trim(),
                        course: course.trim()
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                setEditingId(null);

                showPopup(
                    "Student Updated!",
                    "The student details have been updated successfully.",
                    "success"
                );

            } else {
                await axios.post(
                    `${API}/students`,
                    {
                        name: name.trim(),
                        course: course.trim()
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );
            }

            setName("");
            setCourse("");

            await fetchStudents();

        } catch (error) {
            if (error.response?.status === 409) {
                showPopup(
                    "Duplicate Student!",
                    "This student already exists. Please check the details and try again.",
                    "error"
                );
            } else {
                showPopup(
                    "Something Went Wrong!",
                    error.response?.data?.message ||
                    "Unable to save student. Please try again.",
                    "error"
                );
            }
        }
    };

    // Delete student
    const deleteStudent = async (id) => {
        try {
            await axios.delete(
                `${API}/students/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            await fetchStudents();
            showMessage("Student deleted successfully!", "success");

        } catch (error) {
            showMessage(
                error.response?.data?.message || "Delete failed",
                "error"
            );
        }
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("token");
        setToken("");
        setStudents([]);
        setName("");
        setCourse("");
        setEditingId(null);
        closePopup();
        showMessage("Logged out successfully", "success");
    };

    return (
        <div className="container">

            {/* Custom Popup */}
            {popup.show && (
                <div className="popup-overlay">
                    <div className="custom-popup">

                        <button
                            className="popup-close"
                            onClick={closePopup}
                        >
                            ×
                        </button>

                        <div className={`popup-icon ${popup.type}`}>
                            {popup.type === "error" ? "!" : "✓"}
                        </div>

                        <h2>{popup.title}</h2>

                        <p>{popup.text}</p>

                        <button
                            className="popup-confirm"
                            onClick={closePopup}
                        >
                            Got it
                        </button>

                    </div>
                </div>
            )}

            <h1>Secure Student Management</h1>

            {message && (
                <div className={`message ${messageType}`}>
                    {message}
                </div>
            )}

            {!token ? (
                <form onSubmit={handleLogin} className="login">

                    <h2>User Login</h2>

                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit">Login</button>

                </form>
            ) : (
                <div>

                    <h2>Student Dashboard</h2>

                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout}>Logout</button>

                    <button onClick={() => fetchStudents()}>
                        Get Students
                    </button>

                    <form onSubmit={addStudent} className="add-form">

                        <h3>
                            {editingId !== null
                                ? "Edit Student"
                                : "Add New Student"}
                        </h3>

                        <input
                            placeholder="Student Name"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                        />

                        <input
                            placeholder="Course"
                            value={course}
                            onChange={e => setCourse(e.target.value)}
                            required
                        />

                        <button type="submit">
                            {editingId !== null
                                ? "Update Student"
                                : "Add Student"}
                        </button>

                        {editingId !== null && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                            >
                                Cancel
                            </button>
                        )}

                    </form>

                    <h3>Student List</h3>

                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Course</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {students.map(student => (
                                <tr key={student.id}>
                                    <td>{student.id}</td>
                                    <td>{student.name}</td>
                                    <td>{student.course}</td>
                                    <td>
                                        <button
                                            onClick={() => editStudent(student)}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            onClick={() => deleteStudent(student.id)}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                </div>
            )}

        </div>
    );
}

export default App;
