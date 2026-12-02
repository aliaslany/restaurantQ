import React from "react";
import "../Footer.css"; // Import the footer-specific CSS

const Footer = () => {
    return (
        <footer  className="footer">
            <div className="footer-section">
                <h3>درباره ما</h3>
                <p>
                    این پلتفرم با هدف ارزیابی دقیق کیفیت خدمات رستوران ها و دیگر غذاخوری ها و همچنین ساده سازی شناسایی و جستجوی دقیق رستوران های نزدیک برای کاربران،  
                    تحت عنوان پروژه ی پایان نامه کارشناسی ارشد علی اسلانی کتولی تحت نظارت دکتر محمدرضا رزازی استاد دانشگاه صنعتی امیرکبیر در سال 1403 پیاده سازی شده است.
                        </p>
            </div>
            <div className="footer-section">
                <h3>ارتباط با ما</h3>
                <p>پست الکترونیک: a77aslani@gmail.com</p>
                <p>تلفن:  989927922354+</p>
                <p>  </p>
                <p>نشانی: تهران - میدان ولیعصر - خیابان حافظ - پلاک ۳۵۰ .دانشگاه صنعتی امیرکبیر - دانشکده مهندسی کامپیوتر-ط2 - آزمایشگاه نرم افزار پیشرفته</p>

            </div>
            <div className="footer-section">
                <h3>صفحات دیگر</h3>
                <ul>
                    <li><a href="https://aut.ac.ir/cv/2425/%D9%85%D8%AD%D9%85%D8%AF%D8%B1%D8%B6%D8%A7-%D8%B1%D8%B2%D8%A7%D8%B2%DB%8C">دکتر رزازی</a></li>
                    <li><a href="/cv">درباره دانشجو</a></li>
                    <li><a href="/faq">سوالات پر تکرار</a></li>
                    <li><a href="/conditions">شرایط ثبت رستوران و خدمات</a></li>
                </ul>
            </div>
        </footer>
    );
};

export default Footer;