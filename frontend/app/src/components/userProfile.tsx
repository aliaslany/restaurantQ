import React, { useState, useEffect } from "react";
import { getApprovals, userDetail, updateApprovals, answerForApproval, UpdateCommentById, calculatingResult, GetAllComments } from "../hooks/api_v2/fetchCategory";
import CategpryList from "./CategpryList";
import Restaurants from "./Restaurants";
import user from "../assets/user.png";

import "../UserProfile.css";

const UserProfile = ({ favorites }) => {
    const [activeTab, setActiveTab] = useState("profile");
    const [showModal, setShowModal] = useState(false);
    const [isExpectation, setIsExpectation] = useState("");
    const [data, setData] = useState([]);
    const [Approvals, setApprovals] = useState<any>(null); // State to store restaurant details
    const [Comments, setComments] = useState<any>(null); // State to store restaurant details
    const [User, setUser] = useState<any>(null); // State to store restaurant details

    let is_got_data = false

    const handleModalOpen = async (restaurant_id, user_id, is_expectation) => {
        setShowModal(true);
        setIsExpectation(is_expectation)
        const approvals = await answerForApproval(user_id, restaurant_id, is_expectation)
        setData(approvals)
    };

    const handleModalClose = () => {
        setShowModal(false);
    };

    const handlingApprovalStatus = async (id, status) => {
        try {
            const response = await updateApprovals(id, { is_approved: status });
            alert(response.message);
            await fetchApprovals(); // Fetch updated approvals directly
        } catch (error) {
            console.error("Error updating approval:", error);
            alert("An error occurred while updating approval.");
        }
    };
    const handlingCommentStatus = async (id, status) => {
        try {
            const response = await UpdateCommentById(id, { is_visible: status });
            alert('وضعیت کامنت با موفقیت ویرایش شد');
            await fetchComments(); // Fetch updated approvals directly
        } catch (error) {
            console.error("Error updating comments:", error);
            alert("ویرایش وضعیت کامنت با مشکل روبه رو شد");
        }
    }

    const calculatingAnswers = async () => {
        const result = await calculatingResult()
        alert(result.message);
    }

    const fetchApprovals = async () => {
        try {
            const response = await getApprovals();
            console.log("Fetched Approvals:", response); // Debug log
            if (response.message !== 'forbidden') {
                setApprovals(response); // Update approvals list
            }
        } catch (error) {
            console.error("Error fetching approvals:", error);
        }
    };
    const fetchComments = async () => {
        try {
            const response = await GetAllComments();
            console.log("Fetched Comments:", response); // Debug log
            if (response.message !== 'forbidden') {
                setComments(response); // Update approvals list
            }
        } catch (error) {
            console.error("Error fetching Comments:", error);
        }
    };
    const fetchUser = async () => {
        try {
            const response = await userDetail();
            console.log("Fetched User:", response); // Debug log
            setUser(response); // Update approvals list
        } catch (error) {
            console.error("Error fetching User:", error);
        }
    }
    useEffect(() => {
        fetchApprovals(); // Initial fetch
        fetchUser();
        fetchComments();
    }, [is_got_data]); // Runs once on component mount

    const renderContent = () => {
        switch (activeTab) {
            case "profile":
                return (User &&
                    <div className="tab-content">
                        <div className="profile-header">
                            <img
                                src={user}
                                alt="Profile"
                                className="profile-picture"
                            />
                            <h2>{User.fullname}</h2>
                        </div>
                    </div>

                );
            case "restaurants":
                return (<Restaurants User={User} />)
            case "approvals":
                return (<div className="tab-content">
                    <h3>درخواست‌ها</h3>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ردیف</th>
                                <th>نام کاربر</th>
                                <th>نام رستوران</th>
                                <th>نوع پاسخ</th>
                                <th>پاسخ‌ها</th>
                                <th>وضعیت</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Approvals.map((approval, index) => (
                                <tr key={index}>
                                    <td>{index + 1}</td>
                                    <td>{approval.username}</td>
                                    <td>{approval.restaurantname}</td>
                                    <td>{(approval.is_expectation && 'انتظارات') || 'دیدگاه'}</td>
                                    <td>
                                        <button
                                            className="btn-view-response"
                                            onClick={() => handleModalOpen(approval.restaurant_id, approval.user_id, approval.is_expectation)}
                                        >
                                            مشاهده
                                        </button>
                                    </td>
                                    <td>
                                        {!approval.is_approved && (
                                            <button
                                                className="btn-accept"
                                                onClick={() => handlingApprovalStatus(approval.id, true)}
                                            >
                                                تایید
                                            </button>
                                        ) || (
                                                <button
                                                    className="btn-reject"
                                                    onClick={() => handlingApprovalStatus(approval.id, false)}
                                                >
                                                    رد
                                                </button>
                                            )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {Approvals && (
                        <div className="button-container">
                            <button
                                className="btn-calculate-result"
                                onClick={() => calculatingAnswers()}
                            >
                                محاسبه پاسخ ها
                            </button>
                        </div>
                    )}
                </div>);
            case "comments":
                return <div className="tab-content">
                    <h3>کامنت</h3>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ردیف</th>
                                <th>نام کاربر</th>
                                <th>رستوران</th>
                                <th>کامنت</th>
                                <th>وضعیت</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Comments.map((comment, index) => (
                                <tr key={index}>
                                    <td>{index + 1}</td>
                                    <td>{comment.fullname}</td>
                                    <td>{comment.restaurant_name}</td>
                                    <td>{comment.comment}</td>
                                    <td>
                                        {!comment.is_visible && (
                                            <button
                                                className="btn-accept"
                                                onClick={() => handlingCommentStatus(comment.id, true)}
                                            >
                                                نمایش
                                            </button>
                                        ) || (
                                                <button
                                                    className="btn-reject"
                                                    onClick={() => handlingCommentStatus(comment.id, false)}
                                                >
                                                    پنهان
                                                </button>
                                            )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            case "category":
                return (<CategpryList />)
            default:
                return null;
        }
    };

    return (
        <div className="user-profile-container">
            <div className="user-profile">
                <div className="tabs">
                    <button className={`tab-button ${activeTab === "profile" ? "active" : ""}`} onClick={() => setActiveTab("profile")}>
                        پروفایل
                    </button>

                    <button className={`tab-button ${activeTab === "restaurants" ? "active" : ""}`} onClick={() => setActiveTab("restaurants")}>
                        رستوران ها
                    </button>

                    {Approvals && <button className={`tab-button ${activeTab === "comments" ? "active" : ""}`} onClick={() => setActiveTab("comments")}>
                        کامنت ها
                    </button>}

                    {Approvals && <button className={`tab-button ${activeTab === "approvals" ? "active" : ""}`} onClick={() => setActiveTab("approvals")}>
                        درخواست‌ها
                    </button>}

                    {Approvals && <button className={`tab-button ${activeTab === "category" ? "active" : ""}`} onClick={() => setActiveTab("category")}>
                        دسته بندی ها
                    </button>}
                </div>
                <div className="tab-content-wrapper">{renderContent()}</div>
            </div>
            {showModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        {/* Close Button */}
                        <button className="modal-close-button" onClick={handleModalClose}>
                            ✕
                        </button>
                        <div style={{ marginTop: '40px' }}>

                            {/* Modal Content */}
                            {data.map((item) => (
                                <QuestionCard
                                    key={item.question_id}
                                    question={item.question}
                                    selectedAnswer={(isExpectation && item.answer_expectation) || item.answer_perception}
                                />
                            ))}
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
};

function QuestionCard({ question, selectedAnswer }) {
    return (
        <div style={{
            marginBottom: "20px",
            padding: "20px",
            backgroundColor: "#1e1e1e",
            border: "1px solid #333",
            borderRadius: "10px",
            boxShadow: "0 4px 8px rgba(0, 0, 0, 0.3)",
        }}>
            <p style={{
                marginBottom: "10px",
                fontSize: "18px",
                fontWeight: "bold",
            }}>{question}</p>
            <div style={{
                display: "flex",
                justifyContent: "space-evenly",
                width: "100%",
            }}>
                {[1, 2, 3, 4, 5].map((answer) => (
                    <button
                        key={answer}
                        style={{
                            ...answerButtonStyle,
                            backgroundColor: selectedAnswer === answer ? "#28a745" : "#2c2c2c",
                            color: selectedAnswer === answer ? "#fff" : "#ccc",
                        }}
                    >
                        {answer}
                    </button>
                ))}
            </div>
        </div>
    );
}

const answerButtonStyle = {
    border: "1px solid #444",
    borderRadius: "5px",
    padding: "10px 20px",
    cursor: "pointer",
    fontSize: "16px",
    transition: "background-color 0.3s, color 0.3s",
};
export default UserProfile;
