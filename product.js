// product.js - (النسخة النهائية الكاملة - مع المنتجات ذات الصلة والرقم الصحيح)

// --------------------------------------------------------------------------
// 1. تعريف الثوابت
// --------------------------------------------------------------------------
const SUPABASE_URL = 'https://uftsrjnxgjyblkumvful.supabase.co/';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVmdHNyam54Z2p5YmxrdW12ZnVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4NDA0NDMsImV4cCI6MjA3NjQxNjQ0M30.DSfihZdbamaWjtHW9GZqROd1jJsM-dkcEveWXRMmuQc';

// ✅ (تم التحديث) استخدام الرقم بالصيغة الدولية مع '+'
const WHATSAPP_NUMBER = '+201004724942';

let supabase = null;

// --------------------------------------------------------------------------
// 2. دالة تشغيل الصفحة
// --------------------------------------------------------------------------
async function loadProduct() {
    // التحقق من تحميل مكتبة Supabase
    if (typeof window.supabase === 'undefined') {
        console.error('Supabase library not loaded!');
        const container = document.getElementById('product-detail-container');
        if (container) container.innerHTML = `<h2>خطأ: لم يتم تحميل المكونات الأساسية.</h2>`;
        return;
    }
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');
    const detailContainer = document.getElementById('product-detail-container');

    if (!productId) {
        if (detailContainer) detailContainer.innerHTML = `<h2>خطأ: المنتج غير موجود.</h2>`;
        return;
    }

    // جلب بيانات المنتج الرئيسي
    try {
        const { data: product, error } = await supabase
            .from('products')
            .select('*') // جلب كل الأعمدة
            .eq('id', productId)
            .single();

        if (error) {
            // التعامل مع خطأ عدم العثور على المنتج بشكل خاص
            if (error.code === 'PGRST116') {
                 if (detailContainer) detailContainer.innerHTML = `<h2>خطأ: المنتج المطلوب غير موجود.</h2>`;
            } else {
                throw error; // رمي الأخطاء الأخرى
            }
            return;
        }

        // عرض المنتج الرئيسي
        renderProduct(product);

        // جلب وعرض المنتجات ذات الصلة (إذا كان للمنتج تصنيف)
        if (product.category) {
            loadRelatedProducts(product.category, productId);
        } else {
            // إخفاء قسم المنتجات ذات الصلة إذا لم يكن هناك تصنيف
             const relatedSection = document.getElementById('related-products');
             if (relatedSection) relatedSection.style.display = 'none';
        }
    } catch (error) {
         console.error('Error fetching product:', error);
         if (detailContainer) detailContainer.innerHTML = `<h2>خطأ في تحميل المنتج. (${error.message})</h2>`;
    }
}

// --------------------------------------------------------------------------
// 3. دالة عرض المنتج الواحد (تدعم Swiper وتعرض الوصف الطويل وتصحيح WhatsApp)
// --------------------------------------------------------------------------
function renderProduct(product) {
    const container = document.getElementById('product-detail-container');
    if (!container) return; // تأكد من وجود الحاوية

    // تجهيز معرض الصور/الفيديو (Swiper)
    let mediaHTML = '';
    let hasMedia = product.media_url && Array.isArray(product.media_url) && product.media_url.length > 0;

    if (hasMedia) {
        mediaHTML = `<h3>معرض الصور والفيديو</h3><div class="swiper"><div class="swiper-wrapper">`;
        product.media_url.forEach((url, index) => {
            const type = product.media_type[index];
            mediaHTML += `<div class="swiper-slide">`;
            if (type?.startsWith('image/')) {
                mediaHTML += `<img src="${url}" alt="${product.name} - صورة ${index + 1}" loading="lazy">`;
            } else if (type?.startsWith('video/')) {
                mediaHTML += `<video controls src="${url}" style="width:100%; height:100%; object-fit: contain;"></video>`; // Ensure video fits
            }
            mediaHTML += `</div>`;
        });
        mediaHTML += `</div><div class="swiper-pagination"></div><div class="swiper-button-prev"></div><div class="swiper-button-next"></div></div>`;
    } else {
        mediaHTML = '<p style="text-align:center; padding: 20px 0;">(لا توجد صور أو فيديوهات لهذا المنتج)</p>';
    }

    // ✅ (الحل النهائي المؤكد) تجهيز رسالة ورابط الـ WhatsApp باستخدام encodeURIComponent
    const productName = product.name || 'منتج غير مسمى';
    const productPrice = product.price !== null && product.price !== undefined ? product.price : 'غير محدد';
    // بناء الرسالة مع أسطر جديدة (\n)
    const message = `مرحباً،\nأريد الاستفسار عن المنتج التالي:\n\n*المنتج:* ${productName}\n*السعر:* ${productPrice}`;
    // تشفير الرسالة بالكامل
    const encodedMessage = encodeURIComponent(message);
    // بناء الرابط النهائي (مع إزالة '+' من الرقم في الرابط)
    const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER.replace('+', '')}?text=${encodedMessage}`;


    // استخدام الوصف الطويل (long_description) أو القصير كاحتياطي
    const displayDescription = product.long_description || product.description || 'لا يوجد وصف متاح.';

    // بناء الـ HTML النهائي للمنتج
    container.innerHTML = `
        <h1>${product.name}</h1>
        ${mediaHTML}
        <div class="product-price-full">
            السعر: ${product.price}
        </div>
        ${product.category ? `<div class="product-category-full">التصنيف: ${product.category}</div>` : ''} <div class="product-description-full">
            <h3>الوصف التفصيلي</h3>
            <p>${displayDescription.replace(/\n/g, '<br>')}</p> </div>
        <a href="${whatsappURL}" class="order-btn-full" target="_blank">اطلب الآن عبر WhatsApp</a>
    `;

    document.title = product.name; // تحديث عنوان الصفحة

    // تشغيل (Initialize) الـ Swiper فقط إذا كان هناك صور
    if (hasMedia && typeof Swiper !== 'undefined') {
        const swiperInstance = container.querySelector('.swiper');
        // التأكد من عدم تشغيله مرتين
        if (swiperInstance && !swiperInstance.swiperInitialized) {
            new Swiper(swiperInstance, {
                loop: product.media_url.length > 1, // تفعيل اللف فقط إذا كان هناك أكثر من صورة
                grabCursor: true,
                pagination: { el: '.swiper-pagination', clickable: true },
                navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
            });
            swiperInstance.swiperInitialized = true; // علامة لمنع إعادة التشغيل
        }
    } else if (hasMedia && typeof Swiper === 'undefined') {
        console.error('Swiper library not loaded!');
    }
}


// --------------------------------------------------------------------------
// 4. وظائف المنتجات ذات الصلة
// --------------------------------------------------------------------------

/**
 * جلب وعرض منتجات من نفس التصنيف (بشكل عشوائي)
 */
async function loadRelatedProducts(category, currentProductId) {
    if (!supabase) return;
    const relatedListContainer = document.getElementById('related-products-list');
    const relatedSection = document.getElementById('related-products');
    if (!relatedListContainer || !relatedSection) return;

    relatedListContainer.innerHTML = '<p>... جاري تحميل المنتجات ذات الصلة ...</p>';

    try {
        const { data: relatedProducts, error } = await supabase
            .from('products')
            .select('*')
            .eq('category', category)
            .neq('id', currentProductId)
            .limit(10); // جلب 10 كحد أقصى للخلط

        if (error) throw error;

        if (relatedProducts.length === 0) {
            relatedListContainer.innerHTML = ''; // إزالة رسالة التحميل
            relatedSection.style.display = 'none'; // إخفاء القسم بالكامل
            return;
        }

        // خلط وعرض 4 منتجات (أو أقل إذا لم يكن هناك 4)
        const shuffledProducts = relatedProducts.sort(() => 0.5 - Math.random());
        const productsToShow = shuffledProducts.slice(0, 4);

        relatedListContainer.innerHTML = ''; // إفراغ رسالة التحميل
        productsToShow.forEach(product => {
            const productCard = createRelatedProductElement(product);
            relatedListContainer.appendChild(productCard);
        });
        relatedSection.style.display = 'block'; // التأكد من إظهار القسم

    } catch (error) {
         console.error('Error fetching related products:', error);
         relatedListContainer.innerHTML = '<p style="color: red;">خطأ في تحميل المنتجات ذات الصلة.</p>';
         relatedSection.style.display = 'block'; // إظهار القسم حتى لو بخطأ
    }
}

/**
 * إنشاء عنصر HTML مصغر للمنتجات ذات الصلة
 */
function createRelatedProductElement(product) {
    const element = document.createElement('a');
    element.href = `product.html?id=${product.id}`;
    element.className = 'related-product-card';

    let imageHTML = '<div class="related-no-image"></div>';
    // عرض الصورة الأولى فقط
    if (product.media_url && product.media_url.length > 0) {
        const firstImageUrl = product.media_url[0];
        const firstImageType = product.media_type[0];
        if (firstImageType?.startsWith('image/')) {
            imageHTML = `<img src="${firstImageUrl}" alt="${product.name}" loading="lazy">`;
        }
        // يمكن إضافة حالة للفيديو إذا أردت، لكن الصور أفضل للمعاينات السريعة
    }

    element.innerHTML = `
        ${imageHTML}
        <div class="related-product-info">
            <h4>${product.name || 'منتج غير مسمى'}</h4>
            <span class="related-product-price">${product.price !== null ? product.price : '-'}</span>
        </div>
    `;
    return element;
}


// --------------------------------------------------------------------------
// 5. تشغيل التطبيق
// --------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', loadProduct);