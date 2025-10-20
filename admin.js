// admin.js - (النسخة النهائية الكاملة - تحديث الواجهة بدون Realtime)

// --------------------------------------------------------------------------
// 1. تعريف الثوابت والمتغيرات
// --------------------------------------------------------------------------
const SUPABASE_URL = 'https://uftsrjnxgjyblkumvful.supabase.co/';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVmdHNyam54Z2p5YmxrdW12ZnVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4NDA0NDMsImV4cCI6MjA3NjQxNjQ0M30.DSfihZdbamaWjtHW9GZqROd1jJsM-dkcEveWXRMmuQc';

let supabase = null;
// عناصر الواجهة الرئيسية
let mainView = null;
let productsList = null;
let addProductBtn = null;
let logoutButton = null;
let adminSearchInput = null; // حقل البحث الجديد للأدمن

// عناصر واجهة الفورم
let formView = null;
let productForm = null;
let formTitle = null;
let submitButton = null;
let cancelFormBtn = null; // زر الإلغاء الجديد
let productIdInput = null;
let currentImagesContainer = null;
let currentImagesPreview = null;

// متغيرات لتتبع حالة تعديل الصور
let currentProductMedia = [];
let imagesToDelete = [];

// --------------------------------------------------------------------------
// 2. دالة تشغيل لوحة التحكم (مُعدلة للواجهة الجديدة)
// --------------------------------------------------------------------------
async function initializeApp() {
    // التحقق من تحميل مكتبة Supabase
    if (typeof window.supabase === 'undefined') {
        console.error('Supabase library not loaded!');
        document.body.innerHTML = '<p style="text-align: center; margin-top: 50px;">خطأ في تحميل المكونات الأساسية. يرجى المحاولة مرة أخرى.</p>';
        return;
    }
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // التحقق من تسجيل الدخول
    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) throw error; // التعامل مع أخطاء الاتصال بـ Supabase Auth
        if (!user) {
            window.location.href = 'login.html';
            return;
        }
        console.log('Welcome authenticated user:', user.email);
    } catch (authError) {
        console.error('Authentication error:', authError);
        // عرض رسالة خطأ مناسبة للمستخدم
        document.body.innerHTML = '<p style="text-align: center; margin-top: 50px;">حدث خطأ أثناء التحقق من الهوية. يرجى المحاولة مرة أخرى.</p>';
        return;
    }


    // ربط عناصر الواجهة بعد التأكد من وجودها
    mainView = document.getElementById('main-view');
    productsList = document.getElementById('products-list');
    addProductBtn = document.getElementById('add-product-btn');
    logoutButton = document.getElementById('logout-button');
    adminSearchInput = document.getElementById('admin-product-search');

    formView = document.getElementById('form-view');
    productForm = document.getElementById('product-form');
    formTitle = document.getElementById('form-title');
    submitButton = document.getElementById('submit-button');
    cancelFormBtn = document.getElementById('cancel-form-btn');
    productIdInput = document.getElementById('product-id');
    currentImagesContainer = document.getElementById('current-images-container');
    currentImagesPreview = document.getElementById('current-images-preview');

    // التحقق من وجود العناصر قبل إضافة المستمعين
    if (!mainView || !productsList || !addProductBtn || !logoutButton || !adminSearchInput ||
        !formView || !productForm || !formTitle || !submitButton || !cancelFormBtn || !productIdInput ||
        !currentImagesContainer || !currentImagesPreview) {
        console.error('One or more essential HTML elements are missing!');
        document.body.innerHTML = '<p style="text-align: center; margin-top: 50px;">خطأ في تحميل واجهة التحكم. يرجى مراجعة ملف HTML.</p>';
        return;
    }

    // إظهار الحاوية الرئيسية (لأنها لم تعد مخفية بالكامل في html)
    const container = document.querySelector('.container');
    if(container) container.style.display = 'block';

    // إضافة المستمعين
    addProductBtn.addEventListener('click', showAddForm);
    logoutButton.addEventListener('click', handleLogout);
    adminSearchInput.addEventListener('input', handleAdminSearch);
    productForm.addEventListener('submit', handleSubmit);
    cancelFormBtn.addEventListener('click', showMainView);
    productsList.addEventListener('click', handleProductActions);


    await loadAdminProducts(); // تحميل المنتجات في الواجهة الرئيسية
    // ❌ تم حذف استدعاء subscribeToChanges() لأنه لا يعتمد على Realtime
    showMainView(); // التأكد من عرض الواجهة الرئيسية في البداية
}

// --------------------------------------------------------------------------
// 3. وظائف التحكم في الواجهات (إظهار/إخفاء)
// --------------------------------------------------------------------------

/** إظهار الواجهة الرئيسية وإخفاء الفورم */
function showMainView() {
    if (mainView) mainView.style.display = 'block';
    if (formView) formView.style.display = 'none';
    if (adminSearchInput) adminSearchInput.value = ''; // مسح البحث
    // التأكد من تحديث القائمة عند العودة للواجهة الرئيسية
    loadAdminProducts();
}

/** إظهار الفورم وإخفاء الواجهة الرئيسية */
function showFormView(isEditing = false) {
    if (mainView) mainView.style.display = 'none';
    if (formView) formView.style.display = 'block';
    if (formTitle) formTitle.textContent = isEditing ? 'تعديل منتج' : 'إضافة منتج جديد';
    window.scrollTo(0, 0); // الانتقال لأعلى الصفحة
}

/** إعداد وعرض الفورم لوضع الإضافة */
function showAddForm() {
    resetForm(false); // إفراغ الفورم بدون العودة للواجهة الرئيسية
    showFormView(false); // عرض الفورم بعنوان "إضافة"
}

/** تسجيل الخروج */
async function handleLogout() {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Error logging out:', error);
        alert('حدث خطأ أثناء تسجيل الخروج.');
    }
}

// --------------------------------------------------------------------------
// 4. وظيفة معالجة الفورم (handleSubmit) - (لا تغيير)
// --------------------------------------------------------------------------
async function handleSubmit(e) {
    e.preventDefault();
    const currentProductId = productIdInput.value;
    if (currentProductId) {
        await handleUpdate(currentProductId);
    } else {
        await handleCreate();
    }
}

// --------------------------------------------------------------------------
// 5. وظائف الإنشاء، التعديل، الحذف (CRUD) - (مُعدلة للتحديث اليدوي)
// --------------------------------------------------------------------------

/**
 * إنشاء منتج جديد
 */
async function handleCreate() {
    const name = document.getElementById('product-name')?.value;
    const description = document.getElementById('product-description')?.value;
    const longDescription = document.getElementById('product-long-description')?.value;
    const price = document.getElementById('product-price')?.value;
    const category = document.getElementById('product-category')?.value;
    const mediaFiles = document.getElementById('product-media')?.files;

    if (!name || !description || !price) { alert("الرجاء إدخال اسم المنتج، وصفه القصير، وسعره."); return; }
    setLoadingState(true);
    try {
        let mediaURLs = []; let mediaTypes = [];
        if (mediaFiles?.length > 0) { const uploadResult = await uploadMultipleMedia(mediaFiles); mediaURLs = uploadResult.mediaURLs; mediaTypes = uploadResult.mediaTypes; }
        const { error: dbError } = await supabase.from('products').insert([{ name, description, long_description: longDescription || null, price, category: category || null, media_url: mediaURLs, media_type: mediaTypes }]);
        if (dbError) throw dbError;
        // ✅ تحديث القائمة بعد الإضافة الناجحة (تم نقله إلى resetForm)
        // await loadAdminProducts();
        resetForm(true); // العودة للواجهة الرئيسية (والتي ستحدث القائمة)

    } catch (error) { console.error("حدث خطأ أثناء الإنشاء:", error); alert(`حدث خطأ أثناء حفظ المنتج: ${error.message}`); }
    finally { setLoadingState(false); }
}

/**
 * تعديل منتج موجود
 */
async function handleUpdate(productId) {
    const name = document.getElementById('product-name')?.value;
    const description = document.getElementById('product-description')?.value;
    const longDescription = document.getElementById('product-long-description')?.value;
    const price = document.getElementById('product-price')?.value;
    const category = document.getElementById('product-category')?.value;
    const newMediaFiles = document.getElementById('product-media')?.files;
    if (!name || !description || !price) { alert("الرجاء إدخال اسم المنتج، وصفه القصير، وسعره."); return; }
    setLoadingState(true);
    try {
        let newUploadedURLs = []; let newUploadedTypes = [];
        if (newMediaFiles?.length > 0) { const uploadResult = await uploadMultipleMedia(newMediaFiles); newUploadedURLs = uploadResult.mediaURLs; newUploadedTypes = uploadResult.mediaTypes; }
        if (imagesToDelete.length > 0) { const fileNamesToDelete = imagesToDelete.map(url => url.substring(url.lastIndexOf('/') + 1)); await supabase.storage.from('media').remove(fileNamesToDelete); }
        const remainingMedia = currentProductMedia.filter(media => !imagesToDelete.includes(media.url));
        const finalMediaURLs = [...remainingMedia.map(media => media.url), ...newUploadedURLs];
        const finalMediaTypes = [...remainingMedia.map(media => media.type), ...newUploadedTypes];
        const { error: dbError } = await supabase.from('products').update({ name, description, long_description: longDescription || null, price, category: category || null, media_url: finalMediaURLs, media_type: finalMediaTypes }).eq('id', productId);
        if (dbError) throw dbError;
        // ✅ تحديث القائمة بعد التعديل الناجح (تم نقله إلى resetForm)
        // await loadAdminProducts();
        resetForm(true); // العودة للواجهة الرئيسية (والتي ستحدث القائمة)

    } catch (error) { console.error("حدث خطأ أثناء التحديث:", error); alert(`حدث خطأ أثناء تحديث المنتج: ${error.message}`); }
     finally { setLoadingState(false); }
}

/**
 * حذف منتج
 */
async function handleDelete(productId) {
    if (!confirm("هل أنت متأكد أنك تريد حذف هذا المنتج؟")) return;
    setLoadingState(true);
    try {
        const { data: product, error: fetchError } = await supabase.from('products').select('media_url').eq('id', productId).single();
        if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;
        if (product?.media_url?.length > 0) { const fileNames = product.media_url.map(url => url.substring(url.lastIndexOf('/') + 1)); await supabase.storage.from('media').remove(fileNames); }
        const { error: dbError } = await supabase.from('products').delete().eq('id', productId);
        if (dbError) throw dbError;
        // ✅ تحديث القائمة بعد الحذف الناجح
        await loadAdminProducts();
        // لا حاجة لـ resetForm هنا لأننا لا نغادر الواجهة الرئيسية

    } catch (error) { console.error("حدث خطأ أثناء الحذف:", error); alert(`حدث خطأ أثناء حذف المنتج: ${error.message}`); }
    finally { setLoadingState(false); }
}

/**
 * دالة مساعدة لرفع "مصفوفة" من الملفات
 */
async function uploadMultipleMedia(mediaFiles) {
    const uploadPromises = Array.from(mediaFiles).map(file => { const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`; return supabase.storage.from('media').upload(fileName, file); });
    const uploadResults = await Promise.all(uploadPromises);
    const errors = uploadResults.filter(result => result.error); if (errors.length > 0) { console.error('Errors uploading files:', errors); throw new Error(`فشل رفع ${errors.length} ملفات.`); }
    const urlPromises = uploadResults.map(result => supabase.storage.from('media').getPublicUrl(result.data.path));
    const publicUrlResults = await Promise.all(urlPromises);
    const urlErrors = publicUrlResults.filter(result => result.error); if(urlErrors.length > 0) { console.error('Errors getting public URLs:', urlErrors); throw new Error('فشل في الحصول على روابط بعض الملفات.'); }
    const mediaURLs = publicUrlResults.map(result => result.data.publicUrl);
    const mediaTypes = Array.from(mediaFiles).map(file => file.type);
    return { mediaURLs, mediaTypes };
}

// --------------------------------------------------------------------------
// 6. وظائف عرض المنتجات في لوحة التحكم (مع البحث)
// --------------------------------------------------------------------------
function handleAdminSearch(event) {
    const searchTerm = event.target.value.toLowerCase();
    const productElements = productsList?.querySelectorAll('.product');
    productElements?.forEach(element => {
        const productName = element.querySelector('h3')?.textContent.toLowerCase() || '';
        const productDesc = element.querySelector('.product-info-admin p:nth-of-type(1)')?.textContent.toLowerCase() || '';
        const productCat = element.querySelector('.product-info-admin p:nth-of-type(2)')?.textContent.toLowerCase() || '';
        if (productName.includes(searchTerm) || productDesc.includes(searchTerm) || productCat.includes(searchTerm)) { element.style.display = 'grid'; }
        else { element.style.display = 'none'; }
    });
}

async function loadAdminProducts() {
    if (!supabase || !productsList) return;
    productsList.innerHTML = '<p style="text-align:center; padding: 20px;">🔄 ... جاري تحميل المنتجات ...</p>';
    try {
        const { data: products, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        productsList.innerHTML = '';
        if (products.length === 0) { productsList.innerHTML = '<p style="text-align:center; padding: 20px;">لا توجد منتجات حالياً. اضغط على "إضافة منتج جديد".</p>'; }
        else { products.forEach(product => { productsList.appendChild(createAdminProductElement(product)); }); }
        if (adminSearchInput) handleAdminSearch({ target: adminSearchInput }); // تطبيق البحث بعد التحميل
    } catch (error) { console.error('Error loading admin products:', error); productsList.innerHTML = '<p style="text-align:center; color: red; padding: 20px;">حدث خطأ أثناء تحميل المنتجات.</p>'; }
}

function createAdminProductElement(product) {
    const productElement = document.createElement('div'); productElement.className = 'product'; productElement.dataset.productId = product.id; let mediaHTML = ''; const imageContainer = document.createElement('div'); imageContainer.className = 'product-image-container-admin';
    if (product.media_url?.length > 0) { const firstMediaUrl = product.media_url[0]; const firstMediaType = product.media_type[0]; if (firstMediaType?.startsWith('image/')) { mediaHTML = `<img src="${firstMediaUrl}" alt="${product.name}" loading="lazy">`; } else if (firstMediaType?.startsWith('video/')) { mediaHTML = `<video src="${firstMediaUrl}"></video>`; } } else { mediaHTML = '<div class="product-no-image">لا توجد صورة</div>'; }
    imageContainer.innerHTML = mediaHTML; const infoDiv = document.createElement('div'); infoDiv.className = 'product-info-admin'; infoDiv.innerHTML = `<h3>${product.name}</h3> <p><strong>الوصف:</strong> ${product.description || '-'}</p> <p><strong class="product-category-admin">التصنيف:</strong> ${product.category || 'غير مصنف'}</p> <div class="price">السعر: ${product.price}</div>`; const controlsDiv = document.createElement('div'); controlsDiv.className = 'product-controls'; controlsDiv.innerHTML = `<button class="edit-btn" data-id="${product.id}">تعديل</button> <button class="delete-btn" data-id="${product.id}">حذف</button>`;
    productElement.appendChild(imageContainer); productElement.appendChild(infoDiv); productElement.appendChild(controlsDiv);
    return productElement;
}

// --------------------------------------------------------------------------
// 7. وظائف مساعدة (Helpers)
// --------------------------------------------------------------------------
function handleProductActions(e) {
    const targetButton = e.target.closest('button'); if (!targetButton) return;
    if (targetButton.classList.contains('delete-btn')) { handleDelete(targetButton.dataset.id); }
    else if (targetButton.classList.contains('edit-btn')) { populateFormForEdit(targetButton.dataset.id); }
}

async function populateFormForEdit(productId) {
    resetForm(false); setLoadingState(true);
    try {
        const { data: product, error } = await supabase.from('products').select('*').eq('id', productId).single();
        if (error) throw error;
        document.getElementById('product-name').value = product.name || ''; document.getElementById('product-description').value = product.description || ''; document.getElementById('product-long-description').value = product.long_description || ''; document.getElementById('product-price').value = product.price || ''; document.getElementById('product-category').value = product.category || ''; productIdInput.value = product.id;
        if (currentImagesPreview && currentImagesContainer) {
            currentImagesPreview.innerHTML = ''; currentProductMedia = []; imagesToDelete = [];
            if (product.media_url?.length > 0) {
                currentImagesContainer.style.display = 'block';
                product.media_url.forEach((url, index) => {
                    const type = product.media_type[index]; currentProductMedia.push({ url, type }); const wrapper = document.createElement('div'); wrapper.className = 'image-preview-container'; if (type?.startsWith('image/')) { wrapper.innerHTML = `<img src="${url}" alt="صورة حالية ${index+1}" loading="lazy">`; } else { wrapper.innerHTML = `<video src="${url}"></video>`; } const deleteBtn = document.createElement('button'); deleteBtn.type = 'button'; deleteBtn.className = 'delete-image-btn'; deleteBtn.innerHTML = '&times;'; deleteBtn.onclick = (e) => { e.stopPropagation(); imagesToDelete.push(url); wrapper.remove(); }; wrapper.appendChild(deleteBtn); currentImagesPreview.appendChild(wrapper);
                });
            } else { currentImagesContainer.style.display = 'none'; }
        }
        submitButton.textContent = 'تحديث المنتج';
        showFormView(true);
    } catch (error) { console.error('Error fetching product for edit:', error); alert('حدث خطأ أثناء جلب بيانات المنتج للتعديل.'); showMainView(); }
    finally { setLoadingState(false); }
}

function resetForm(switchToMainView = true) {
    if (productForm) productForm.reset();
    if (productIdInput) productIdInput.value = '';
    if (submitButton) submitButton.textContent = 'حفظ المنتج';
    if (currentImagesContainer) currentImagesContainer.style.display = 'none';
    if (currentImagesPreview) currentImagesPreview.innerHTML = '';
    currentProductMedia = []; imagesToDelete = [];
    if (switchToMainView) { showMainView(); } // showMainView تتضمن loadAdminProducts()
}

function setLoadingState(isLoading) {
    if (submitButton) { submitButton.disabled = isLoading; submitButton.textContent = isLoading ? 'جاري المعالجة...' : (productIdInput?.value ? 'تحديث المنتج' : 'حفظ المنتج'); }
    if (cancelFormBtn) cancelFormBtn.disabled = isLoading;
    productForm?.querySelectorAll('input, textarea, button:not(#cancel-form-btn)').forEach(el => el.disabled = isLoading);
    if (cancelFormBtn) cancelFormBtn.disabled = false;
}

// --------------------------------------------------------------------------
// 8. تشغيل التطبيق
// --------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', initializeApp);