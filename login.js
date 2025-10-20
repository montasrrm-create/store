// login.js

const SUPABASE_URL = 'https://uftsrjnxgjyblkumvful.supabase.co/';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVmdHNyam54Z2p5YmxrdW12ZnVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4NDA0NDMsImV4cCI6MjA3NjQxNjQ0M30.DSfihZdbamaWjtHW9GZqROd1jJsM-dkcEveWXRMmuQc';

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const loginForm = document.getElementById('login-form');
const errorMsg = document.getElementById('error-msg');

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        // محاولة تسجيل الدخول
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password,
        });

        if (error) {
            // فشل تسجيل الدخول
            throw error;
        }

        // نجاح تسجيل الدخول
        console.log('Login successful!', data);
        // التوجيه إلى صفحة الأدمن
        window.location.href = 'admin.html';

    } catch (error) {
        console.error('Error logging in:', error.message);
        errorMsg.textContent = 'فشل تسجيل الدخول. تأكد من الإيميل والباسوورد.';
        errorMsg.style.display = 'block';
    }
});