import styles from '../Modal.module.css';
import { useState } from "react";
import { RiCloseLine, RiArrowLeftLine } from "react-icons/ri"; // Import left arrow icon
import { login, register } from "../hooks/api_v2/fetchCategory";
import { Input } from "@chakra-ui/react";

const Modal = ({ setIsOpen }) => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [fullname, setFullname] = useState(""); // State for fullname
    const [isRegisterMode, setIsRegisterMode] = useState(false); // Tracks if user is registering

    const onLogin = async () => {
        console.log('==onLogin===', username, '=>', password);
        let res = await login({ username, password });
        if (Object.keys(res)[0] === 'error') {
            alert(res.error);
        } else {
            setUsername('');
            setPassword('');
            setIsOpen(false);
            window.location.reload();
        }
    };

    const onRegister = async () => {
        console.log('==onRegister===', fullname, username, '=>', password);
        let res = await register({ fullname, username, password });
        if (Object.keys(res)[0] === 'error') {
            alert(res.error);
        } 
        if (Object.keys(res)[0] === 'message') {
            alert(res.message)
        }else {
            setIsOpen(false);
            window.location.reload();
        }
    };

    return (
        <>
            <div className={styles.darkBG} onClick={() => setIsOpen(false)} />
            <div className={styles.centered}>
                <div className={styles.modal}>
                    <div className={styles.modalHeader}>
                        <h5 className={styles.heading}>ورود/ثبت نام</h5>
                    </div>
                    <button className={styles.closeBtn} onClick={() => setIsOpen(false)}>
                        <RiCloseLine style={{ marginBottom: "-3px" }} />
                    </button>
                    <div className={styles.modalContent} style={{ padding: "20px" }}>
                        {isRegisterMode && (
                            <>
                                <label htmlFor="fullname">نام کامل</label>
                                <Input
                                    id="fullname"
                                    type="text"
                                    value={fullname}
                                    style={{
                                        border: '1px solid #ccc',
                                        marginBottom: '15px',
                                        borderRadius: '5px',
                                        padding: '10px',
                                    }}
                                    onChange={(e) => setFullname(e.target.value)}
                                />
                            </>
                        )}
                        <label htmlFor="username">نام کاربری</label>
                        <Input
                            id="username"
                            type="text"
                            value={username}
                            style={{
                                border: '1px solid #ccc',
                                marginBottom: '15px',
                                borderRadius: '5px',
                                padding: '10px',
                            }}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                        <label htmlFor="password">رمز عبور</label>
                        <Input
                            id="password"
                            type="password"
                            value={password}
                            style={{
                                border: '1px solid #ccc',
                                borderRadius: '5px',
                                padding: '10px',
                            }}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                    <div className={styles.modalActions}>
                        <div className={styles.actionsContainer}>
                            {isRegisterMode ? (
                                <>
                                    <button
                                        className={styles.backBtn} // Style this in your CSS
                                        onClick={() => setIsRegisterMode(false)}
                                    >
                                        <RiArrowLeftLine style={{ marginRight: "5px" }} />
                                        برگشت
                                    </button>
                                    <button className={styles.deleteBtn} onClick={onRegister}>
                                        ثبت نام
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        className={styles.deleteBtn}
                                        onClick={() => setIsRegisterMode(true)}
                                    >
                                        ثبت نام
                                    </button>
                                    <button className={styles.cancelBtn} onClick={onLogin}>
                                        ورود
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Modal;
