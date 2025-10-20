// app.js

// --------------------------------------------------------------------------
// 1. تعريف الثوابت والمتغيرات العالمية (Global Variables)
// --------------------------------------------------------------------------
const SUPABASE_URL = 'https://uftsrjnxgjyblkumvful.supabase.co/'; // ✅ تم التحديث
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVmdHNyam54Z2p5YmxrdW12ZnVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4NDA0NDMsImV4cCI6MjA3NjQxNjQ0M30.DSfihZdbamaWjtHW9GZqROd1jJsM-dkcEveWXRMmuQc'; // ✅ تم التحديث

// تعريف المتغيرات دون تهيئة قيمها بعد
let supabase = null; 
let postsList = null; 
// --------------------------------------------------------------------------


// --------------------------------------------------------------------------
// 2. دالة تشغيل المشروع بالكامل (initializeApp)
// --------------------------------------------------------------------------
function initializeApp() {
    // 🚀 تهيئة العميل (تتم هنا لضمان تحميل المكتبة)
    // هذا الكود لن يُنفَّذ إلا بعد تحميل جميع موارد الصفحة الخارجية (window.onload)
    
    // 💡 تصحيح: يجب استخدام الكائن العام "window.supabase" الذي توفره المكتبة
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    
    // الحصول على مرجع عنصر القائمة بعد تحميل HTML
    postsList = document.getElementById('posts-list');

    // إضافة المستمع إلى الفورم
    const postForm = document.getElementById('post-form');
    if (postForm) {
        postForm.addEventListener('submit', handleSubmit);
    }
    
    // تشغيل التحميل والاشتراك
    if(postsList && supabase) {
        loadInitialPosts();
        subscribeToNewPosts();
    }
}

// --------------------------------------------------------------------------
// 3. وظيفة معالجة إرسال النموذج (handleSubmit)
// --------------------------------------------------------------------------

async function handleSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('post-title').value;
    const content = document.getElementById('post-content').value;
    const mediaFile = document.getElementById('post-media').files[0];
    const description = document.getElementById('post-description').value;

    let mediaURL = null;
    let mediaType = null;
    const submitButton = document.querySelector('button[type="submit"]');

    if (!title || !content) {
        alert("الرجاء إدخال العنوان والمحتوى.");
        return;
    }

    try {
        submitButton.textContent = 'جاري المعالجة والرفع...';
        submitButton.disabled = true;

        // 🚀 خطوة 1: رفع الملف إلى Supabase Storage
        if (mediaFile) {
            mediaType = mediaFile.type;
            const fileName = `${Date.now()}-${mediaFile.name.replace(/\s/g, '_')}`;
            const bucketName = 'media'; // ⚠️ تأكد أن هذا الـ "Bucket" موجود وهو "Public"

            const { error: uploadError } = await supabase.storage
                .from(bucketName)
                .upload(fileName, mediaFile, {
                    cacheControl: '3600',
                    upsert: false 
                });

            if (uploadError) throw uploadError;

            const { data: publicURLData } = supabase
                .storage
                .from(bucketName)
                .getPublicUrl(fileName);

            mediaURL = publicURLData.publicUrl;
        }

        // 💾 خطوة 2: حفظ البيانات النصية ورابط الملف في جدول "posts"
        const { error: dbError } = await supabase
            .from('posts') // ⚠️ تأكد أن الجدول موجود وأن RLS (الأمان) يسمح بالإضافة
            .insert([
                { 
                    title: title, 
                    content: content, 
                    description: description, 
                    media_url: mediaURL,
                    media_type: mediaType
                }
            ]);

        if (dbError) throw dbError;

        alert("تم حفظ البوست بنجاح!");
        document.getElementById('post-form').reset();

    } catch (error) {
        console.error("حدث خطأ:", error);
        alert(`حدث خطأ أثناء حفظ البوست. راجع الكونسول لمزيد من التفاصيل.`);
    } finally {
        submitButton.textContent = 'حفظ البوست وعرضه';
        submitButton.disabled = false;
    }
}


// --------------------------------------------------------------------------
// 4. وظيفة إنشاء عنصر البوست HTML (Rendering Logic)
// --------------------------------------------------------------------------

function createPostElement(post) {
    const postElement = document.createElement('div');
    postElement.className = 'post';

    let mediaHTML = '';
    if (post.media_url) {
        if (post.media_type && post.media_type.startsWith('image/')) {
            mediaHTML = `<img src="${post.media_url}" alt="${post.description || 'صورة البوست'}">`;
        } else if (post.media_type && post.media_type.startsWith('video/')) {
            mediaHTML = `<video controls src="${post.media_url}"></video>`;
        }
    }

    postElement.innerHTML = `
        <h3>${post.title}</h3>
        <p><strong>المحتوى:</strong> ${post.content}</p>
        ${mediaHTML}
        ${post.description ? `<p><strong>الوصف:</strong> ${post.description}</p>` : ''}
    `;
    return postElement;
}


// --------------------------------------------------------------------------
// 5. وظيفة عرض البوستات (Initial Load and Realtime Subscription)
// --------------------------------------------------------------------------

async function loadInitialPosts() {
    const { data: posts, error } = await supabase
        .from('posts') // ⚠️ تأكد أن RLS (الأمان) يسمح بالقراءة
        .select('*')
        .order('created_at', { ascending: false }); 

    if (error) {
        console.error('Error loading posts:', error);
        return;
    }
    
    postsList.innerHTML = ''; 
    posts.forEach(post => {
        postsList.appendChild(createPostElement(post));
    });
}

function subscribeToNewPosts() {
    supabase
        .channel('public:posts')
        .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'posts' },
            (payload) => {
                const newPostElement = createPostElement(payload.new);
                postsList.prepend(newPostElement);
            }
        )
        .subscribe();
}

// --------------------------------------------------------------------------
// 6. تشغيل التطبيق بعد تحميل جميع الموارد
// --------------------------------------------------------------------------
// 🛑 استخدام window.onload لضمان تحميل مكتبة Supabase من الإنترنت قبل التهيئة
window.onload = initializeApp;