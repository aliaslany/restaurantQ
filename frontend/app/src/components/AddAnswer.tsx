import React, { useEffect, useState } from "react";
import { getQuestionByRestaurantId, addingListOfAnswers } from "../hooks/api_v2/fetchCategory";
import { useParams, useNavigate } from 'react-router-dom';
import { Spinner, Text } from "@chakra-ui/react";

function AddAnswer({isExpectation}) {
  const [answers, setAnswers] = useState({});
  const [data, setData] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();

  const handleAnswerClick = (questionId, answer) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const handleButtonClick = async () => {
    let convertedAnswers = []
    for (let key in answers) {
      if (Object.prototype.hasOwnProperty.call(answers, key)) {
        convertedAnswers.push({ [key]: answers[key] });
      }
    }
    
    const res = await addingListOfAnswers({ restaurant_id: id, answers: convertedAnswers, isExpectation })
    if(res.status == 201){
      setSubmitted(true); // Mark as submitted
    }
  };

  const handleRedirect = () => {
    navigate("/"); // Replace `/next-page` with your desired route
    window.location.reload()
  };

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const res = await getQuestionByRestaurantId(id);
        if(res.status && res.status==500){
          setError('برای این رستوران سوالی طراحی نشده');
          setLoading(false);

        }else{
          setData(res);
          setLoading(false);
        }
        
      } catch (error) {
        setError(error.msg);
        console.log(error);
      }
    };
    fetchCategory();
  }, []);

  if (isLoading) return <Spinner />;
  if (error) return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      height: "100vh",
      backgroundColor: "#1a202c",
      color: "#ffffff",
      fontFamily: "Arial, sans-serif",
    }}>
      <p style={{
        fontSize: "24px",
        fontWeight: "bold",
        color: "red",
        marginBottom: "20px",
      }}>
        <Text>{error}</Text>
      </p>
      <button
        style={{
          backgroundColor: "#007BFF",
          color: "#FFF",
          border: "none",
          padding: "12px 25px",
          borderRadius: "5px",
          cursor: "pointer",
          fontSize: "18px",
          fontWeight: "bold",
          fontFamily: "Arial, sans-serif", // Explicitly set the fontFamily
          transition: "background-color 0.3s ease",
        }}
        onClick={handleRedirect}
        onMouseEnter={(e) => e.target.style.backgroundColor = "#0056b3"}
        onMouseLeave={(e) => e.target.style.backgroundColor = "#007BFF"}
      >
        <p>
          برگشت به صفحه اصلی
        </p>
      </button>
    </div>
  )

  // If submitted, show only the success message
  if (submitted) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        backgroundColor: "#1a202c",
        color: "#ffffff",
        fontFamily: "Arial, sans-serif",
      }}>
        <p style={{
          fontSize: "24px",
          fontWeight: "bold",
          color: "#28a745",
          marginBottom: "20px",
        }}>
          پاسخ های شما با موفقیت ثبت شد
        </p>
        <button
          style={{
            backgroundColor: "#007BFF",
            color: "#FFF",
            border: "none",
            padding: "12px 25px",
            borderRadius: "5px",
            cursor: "pointer",
            fontSize: "18px",
            fontWeight: "bold",
            fontFamily: "Arial, sans-serif", // Explicitly set the fontFamily
            transition: "background-color 0.3s ease",
          }}
          onClick={handleRedirect}
          onMouseEnter={(e) => e.target.style.backgroundColor = "#0056b3"}
          onMouseLeave={(e) => e.target.style.backgroundColor = "#007BFF"}
        >
          <p>
            برگشت به صفحه اصلی
          </p>
        </button>
      </div>
    );
  }

  // Default UI when not submitted
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      minHeight: "100vh",
      fontFamily: "Arial, sans-serif",
      backgroundColor: "#1a202c",
      color: "#ffffff",
    }}>
      <div style={{
        flex: "1",
        width: "100%",
        maxWidth: "800px",
        margin: "20px auto",
        padding: "20px",
        overflowY: "auto",
      }}>
        {data.map((item) => (
          <QuestionCard
            key={item.id}
            question={item.question}
            questionId={item.id}
            onAnswerClick={handleAnswerClick}
            selectedAnswer={answers[item.id]}
          />
        ))}
      </div>
      <div style={{
        position: "sticky",
        bottom: "0",
        backgroundColor: "#1a202c",
        padding: "20px",
        borderTop: "1px solid #444",
        display: "flex",
        justifyContent: "center",
        boxShadow: "0 -2px 10px rgba(0, 0, 0, 0.3)",
      }}>
        <button
          style={{
            backgroundColor: "#007BFF",
            color: "#FFF",
            border: "none",
            padding: "12px 25px",
            borderRadius: "5px",
            cursor: "pointer",
            fontSize: "18px",
            fontWeight: "bold",
            transition: "background-color 0.3s ease",
          }}
          onClick={handleButtonClick}
          onMouseEnter={(e) => e.target.style.backgroundColor = "#0056b3"}
          onMouseLeave={(e) => e.target.style.backgroundColor = "#007BFF"}
        >
          ثبت پاسخ ها
        </button>
      </div>
    </div>
  );
}

function QuestionCard({ question, questionId, onAnswerClick, selectedAnswer }) {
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
            onClick={() => onAnswerClick(questionId, answer)}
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

export default AddAnswer;
