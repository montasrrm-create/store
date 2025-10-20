// view.js - (النسخة النهائية الكاملة والمؤكدة)

// --------------------------------------------------------------------------
// 1. تعريف الثوابت
// --------------------------------------------------------------------------
const SUPABASE_URL = 'https://uftsrjnxgjyblkumvful.supabase.co/';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVmdHNyam54Z2p5YmxrdW12ZnVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4NDA0NDMsImV4cCI6MjA3NjQxNjQ0M30.DSfihZdbamaWjtHW9GZqROd1jJsM-dkcEveWXRMmuQc';

// 🚨 (هام) استخدام الرقم بالصيغة الدولية مع '+'
const WHATSAPP_NUMBER = '+201004724942'; // ✅ تم التأكد من الرقم

let supabase = null;
let productsList = null;
let productSearchInput = null;
let categoryCheckboxListContainer = null; // حاوية مربعات الاختيار
let categorySearchInput = null; // حقل البحث عن التصنيف
let selectedCategories = ['all']; // لتتبع التصنيفات المختارة (تبدأ بـ 'all')

// --------------------------------------------------------------------------
// 2. دالة تشغيل العرض
// --------------------------------------------------------------------------
function initializeApp() {
    // التحقق من تحميل مكتبة Supabase
    if (typeof window.supabase === 'undefined') {
        console.error('Supabase library not loaded!');
        document.body.innerHTML = '<p style="text-align: center; margin-top: 50px;">خطأ في تحميل المكونات الأساسية. يرجى المحاولة مرة أخرى.</p>';
        return;
    }
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    productsList = document.getElementById('products-list');
    productSearchInput = document.getElementById('product-search');
    categoryCheckboxListContainer = document.getElementById('category-checkbox-list');
    categorySearchInput = document.getElementById('category-search');

    if(productsList && supabase) {
        loadCategoriesAndProducts(); // تحميل التصنيفات أولاً ثم المنتجات
        subscribeToChanges(); // تشغيل خاصية التحديث الفوري

        // إضافة مستمع لحقل البحث
        if (productSearchInput) {
            productSearchInput.addEventListener('input', handleSearchOrFilterChange);
        }
        // إضافة مستمع لبحث التصنيفات
        if (categorySearchInput) {
            categorySearchInput.addEventListener('input', handleCategorySearch);
        }
        // إضافة مستمع لمربعات الاختيار (باستخدام تفويض الأحداث)
        if (categoryCheckboxListContainer) {
            categoryCheckboxListContainer.addEventListener('change', handleCategoryFilterChange);
        }
    } else {
        console.error('Could not find essential elements (productsList or supabase instance)');
        if(productsList) productsList.innerHTML = '<p>خطأ في تهيئة الصفحة. يرجى المحاولة مرة أخرى.</p>';
    }
}

// --------------------------------------------------------------------------
// 3. وظيفة إنشاء عنصر المنتج HTML (مع روابط للصورة والعنوان وتصحيح WhatsApp)
// --------------------------------------------------------------------------
function createProductElement(product) {
    const productElement = document.createElement('div');
    productElement.className = 'product';
    productElement.dataset.productId = product.id;

    const productLink = `product.html?id=${product.id}`;

    let mediaHTML = '';
    let swiperSlidesHTML = '';

    // بناء سلايدات Swiper
    if (product.media_url && Array.isArray(product.media_url) && product.media_url.length > 0) {
        for (let i = 0; i < product.media_url.length; i++) {
            const url = product.media_url[i];
            const type = product.media_type[i];
            let slideContent = '';

            if (type && type.startsWith('image/')) {
                slideContent = `<img src="${url}" alt="${product.name} - صورة ${i + 1}" loading="lazy">`;
            } else if (type && type.startsWith('video/')) {
                slideContent = `<video controls src="${url}" style="width:100%; height:100%; object-fit: contain;"></video>`;
            }
            swiperSlidesHTML += `<div class="swiper-slide">${slideContent}</div>`;
        }
        mediaHTML = `
            <a href="${productLink}" class="product-image-link">
                <div class="swiper product-card-swiper">
                    <div class="swiper-wrapper">
                        ${swiperSlidesHTML}
                    </div>
                    <div class="swiper-pagination"></div>
                </div>
            </a>
        `;
    } else {
        mediaHTML = `<a href="${productLink}" class="product-image-link"><div class="no-image-placeholder"></div></a>`;
    }

    // ✅ (الحل النهائي المؤكد) تجهيز رسالة ورابط الـ WhatsApp باستخدام encodeURIComponent
    const productName = product.name || 'منتج غير مسمى';
    const productPrice = product.price !== null && product.price !== undefined ? product.price : 'غير محدد';
    // بناء الرسالة مع أسطر جديدة (\n)
    const message = `مرحباً،\nأريد الاستفسار عن المنتج التالي:\n\n*المنتج:* ${productName}\n*السعر:* ${productPrice}`;
    // تشفير الرسالة بالكامل باستخدام encodeURIComponent
    const encodedMessage = encodeURIComponent(message);
    // بناء الرابط النهائي (مع إزالة '+' من الرقم في الرابط)
    const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER.replace('+', '')}?text=${encodedMessage}`;

    // الوصف القصير (سيتم قصه بالـ CSS)
    let descriptionText = product.description || 'لا يوجد وصف';

    // رابط التفاصيل المستقل
    const detailsLink = `<a href="${productLink}" class="details-btn">عرض التفاصيل</a>`;

    // (اختياري) عرض التصنيف
    const categoryHTML = product.category ? `<span class="product-category">${product.category}</span>` : '';

    // بناء الكود النهائي للكارت
    productElement.innerHTML = `
        ${mediaHTML}
        <div class="product-content">
            <h3><a href="${productLink}" class="product-title-link">${product.name}</a> ${categoryHTML}</h3>
            <p>${descriptionText}</p>
            ${detailsLink}
            <div class="price">السعر: ${product.price}</div>
        </div>
        <a href="${whatsappURL}" class="order-btn" target="_blank">اطلب الآن عبر WhatsApp</a>
    `;
    return productElement;
}


// --------------------------------------------------------------------------
// 4. وظائف جلب وعرض البيانات
// --------------------------------------------------------------------------

/**
 * دالة مساعدة لتشغيل Swiper على عنصر واحد
 */
function initializeCardSwiper(element) {
    if (typeof Swiper === 'undefined') { console.error('Swiper library not loaded!'); return; }
    const swiperEl = element.querySelector('.product-card-swiper');
    // التأكد من عدم تشغيل Swiper مرتين على نفس العنصر
    if (swiperEl && !swiperEl.swiperInitialized) {
         new Swiper(swiperEl, {
            loop: element.querySelectorAll('.swiper-slide').length > 1, // تفعيل اللف فقط إذا كان هناك أكثر من سلايد
            pagination: { el: '.swiper-pagination', clickable: true },
            grabCursor: true,
        });
        swiperEl.swiperInitialized = true; // إضافة علامة لمنع إعادة التشغيل
    }
}

/**
 * تحميل التصنيفات الفريدة وعرضها كـ checkboxes
 */
async function loadCategories() {
    if (!supabase || !categoryCheckboxListContainer) return;
    try {
        const { data, error } = await supabase.from('products').select('category').not('category', 'is', null).neq('category', '');
        if (error) throw error;

        const uniqueCategories = [...new Set(data.map(item => item.category))].sort();

        categoryCheckboxListContainer.querySelectorAll('.category-item:not(:first-child)').forEach(item => item.remove());

        uniqueCategories.forEach((category, index) => {
            const categoryId = `cat-${index + 1}`;
            const itemDiv = document.createElement('div'); itemDiv.className = 'category-item';
            const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.id = categoryId; checkbox.value = category;
            const label = document.createElement('label'); label.htmlFor = categoryId; label.textContent = category;
            itemDiv.appendChild(checkbox); itemDiv.appendChild(label);
            categoryCheckboxListContainer.appendChild(itemDiv);
        });

        const allCheckbox = document.getElementById('cat-all');
        if (allCheckbox) allCheckbox.checked = selectedCategories.length === 1 && selectedCategories[0] === 'all';

    } catch(error) {
        console.error('Error loading categories:', error);
    }
}

/**
 * دالة وسيطة لتحميل التصنيفات ثم المنتجات
 */
async function loadCategoriesAndProducts() {
    await loadCategories();
    loadInitialProducts();
}

/**
 * تحميل وعرض المنتجات (مع الفلترة والبحث)
 */
async function loadInitialProducts(searchTerm = '', categories = ['all']) {
    if (!supabase || !productsList) return;

    productsList.innerHTML = '<p style="text-align:center; padding: 20px;">🔄 ... جاري تحميل المنتجات ...</p>';

    try {
        let query = supabase.from('products').select('*').order('created_at', { ascending: false });

        // 1. إضافة شرط التصنيفات
        if (!(categories.length === 1 && categories[0] === 'all')) {
            query = query.in('category', categories);
        }

        // 2. إضافة شرط البحث
        if (searchTerm.trim() !== '') {
            const term = `%${searchTerm.trim()}%`;
            query = query.or(`name.ilike.${term},description.ilike.${term}`);
        }

        const { data: products, error } = await query;
        if (error) throw error;

        productsList.innerHTML = '';

        if (products.length === 0) {
            let message = 'لا توجد منتجات حالياً.';
            if (searchTerm || !(categories.length === 1 && categories[0] === 'all')) { message = `لا توجد منتجات تطابق بحثك أو التصنيفات المحددة.`; }
            productsList.innerHTML = `<p style="text-align:center; padding: 20px;">${message}</p>`;
        } else {
            products.forEach(product => {
                const newElement = createProductElement(product);
                productsList.appendChild(newElement);
                // تأجيل تشغيل Swiper قليلاً
                setTimeout(() => initializeCardSwiper(newElement), 0);
            });
        }
    } catch (error) {
        console.error('Error loading/searching products:', error);
        productsList.innerHTML = `<p style="text-align:center; color: red; padding: 20px;">حدث خطأ أثناء تحميل المنتجات. (${error.message})</p>`;
    }
}

/**
 * معالجة تغيير مربعات اختيار التصنيف
 */
function handleCategoryFilterChange(event) {
    if (event.target.type === 'checkbox') {
        const checkboxValue = event.target.value;
        const isChecked = event.target.checked;
        const allCheckbox = document.getElementById('cat-all');

        if (checkboxValue === 'all') {
            selectedCategories = ['all'];
            categoryCheckboxListContainer.querySelectorAll('input[type="checkbox"]:not(#cat-all)').forEach(cb => cb.checked = false);
            if(allCheckbox) allCheckbox.checked = true;
        } else {
            selectedCategories = selectedCategories.filter(cat => cat !== 'all'); // إزالة 'all'
            if(allCheckbox) allCheckbox.checked = false;

            if (isChecked) {
                // التأكد من عدم إضافة نفس التصنيف مرتين
                if (!selectedCategories.includes(checkboxValue)) {
                    selectedCategories.push(checkboxValue);
                }
            } else {
                selectedCategories = selectedCategories.filter(cat => cat !== checkboxValue);
                if (selectedCategories.length === 0) {
                    selectedCategories = ['all'];
                     if(allCheckbox) allCheckbox.checked = true;
                }
            }
        }
        handleSearchOrFilterChange(); // تحديث القائمة
    }
}

/**
 * فلترة قائمة مربعات الاختيار بناءً على البحث
 */
function handleCategorySearch(event) {
    const searchTerm = event.target.value.toLowerCase();
    const categoryItems = categoryCheckboxListContainer.querySelectorAll('.category-item');

    categoryItems.forEach(item => {
        const label = item.querySelector('label');
        const checkbox = item.querySelector('input');
        if (checkbox.value === 'all') { // زر "الكل" يظهر دائماً
            item.style.display = '';
            return;
        };

        if (label && label.textContent.toLowerCase().includes(searchTerm)) {
            item.style.display = '';
        } else {
            item.style.display = 'none';
        }
    });
}


/**
 * دالة موحدة لمعالجة تغيير البحث أو الفلتر
 */
function handleSearchOrFilterChange() {
    const searchTerm = productSearchInput ? productSearchInput.value : '';
    loadInitialProducts(searchTerm, selectedCategories);
}


/**
 * الاستماع للتغييرات (Realtime) - مع مراعاة الفلاتر
 */
function subscribeToChanges() {
     if (!supabase) return;
    supabase.channel('public:products_view_realtime').on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (payload) => {
        console.log('Public view received change!', payload);
        let newElement;
        const currentSearchTerm = productSearchInput ? productSearchInput.value.toLowerCase() : '';

        // دالة للتحقق مما إذا كان المنتج يجب عرضه بناءً على الفلاتر الحالية
        const shouldDisplay = (product) => {
            if (!product) return false;
            const matchesCategory = selectedCategories.includes('all') || selectedCategories.includes(product.category);
            const matchesSearch = currentSearchTerm === '' ||
                                  product.name?.toLowerCase().includes(currentSearchTerm) ||
                                  product.description?.toLowerCase().includes(currentSearchTerm);
            return matchesCategory && matchesSearch;
        };

        const handleRealtimeUpdate = (productData) => {
            const element = createProductElement(productData);
            if (productsList) productsList.prepend(element);
            setTimeout(() => initializeCardSwiper(element), 50);
        };

        const handleRealtimeReplace = (oldId, productData) => {
             const oldElement = document.querySelector(`[data-product-id="${oldId}"]`);
             if (oldElement) {
                const newElement = createProductElement(productData);
                const oldSwiperEl = oldElement.querySelector('.product-card-swiper');
                if (oldSwiperEl?.swiper) { try { oldSwiperEl.swiper.destroy(true, true); } catch(e){ console.warn("Swiper destroy error ignored:", e); } }
                oldElement.replaceWith(newElement);
                setTimeout(() => initializeCardSwiper(newElement), 50);
             } else {
                handleRealtimeUpdate(productData); // إذا لم يكن موجوداً، أضفه
             }
        };

        const handleRealtimeDelete = (productId) => {
             const oldElement = document.querySelector(`[data-product-id="${productId}"]`);
             if (oldElement) {
                 const oldSwiperEl = oldElement.querySelector('.product-card-swiper');
                 if (oldSwiperEl?.swiper) { try { oldSwiperEl.swiper.destroy(true, true); } catch(e){ console.warn("Swiper destroy error ignored:", e); } }
                 oldElement.remove();
                 // التحقق إذا أصبحت القائمة فارغة
                 if (productsList && productsList.children.length === 0){
                      loadInitialProducts(currentSearchTerm, selectedCategories); // إعادة تحميل لإظهار رسالة "لا توجد"
                 }
             }
        };


        if (payload.eventType === 'INSERT') {
            if (shouldDisplay(payload.new)) {
                handleRealtimeUpdate(payload.new);
            }
        }
        else if (payload.eventType === 'UPDATE') {
            const matchesFilter = shouldDisplay(payload.new);
            const oldElementExists = document.querySelector(`[data-product-id="${payload.new.id}"]`);

            if (matchesFilter) {
                handleRealtimeReplace(payload.new.id, payload.new);
            } else if (oldElementExists) {
                handleRealtimeDelete(payload.new.id);
            }
        }
        else if (payload.eventType === 'DELETE') {
            // دائماً احذف العنصر إذا كان موجوداً، بغض النظر عن الفلاتر
            handleRealtimeDelete(payload.old.id);
        }
    }).subscribe((status, err) => {
         if (status === 'SUBSCRIBED') { console.log('Successfully subscribed to public product changes!'); }
         else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { console.error('Failed to subscribe to public product changes:', err); }
         else if (status === 'CLOSED'){ console.log('Subscription to public product changes closed.'); }
    });
}

// --------------------------------------------------------------------------
// 5. تشغيل التطبيق
// --------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', initializeApp);