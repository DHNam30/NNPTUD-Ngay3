// API Endpoint
const API_URL = 'https://api.escuelajs.co/api/v1/products';

// State Management
const state = {
    products: [],           // All data fetched from API
    categories: [],         // Categories fetched from API
    filteredProducts: [],   // Data after search & sort
    paginatedProducts: [],  // Data for current page
    currentPage: 1,
    pageSize: 5,
    searchQuery: '',
    sortConfig: {
        key: null,          // 'title' or 'price'
        direction: 'none'   // 'asc', 'desc', 'none'
    },
    isLoading: false
};

// DOM Elements
const els = {
    productTableBody: document.getElementById('productTableBody'),
    pagination: document.getElementById('pagination'),
    searchInput: document.getElementById('searchInput'),
    pageSizeSelect: document.getElementById('pageSizeSelect'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    errorMessage: document.getElementById('errorMessage'),
    sortTitle: document.getElementById('sort-title'),
    sortPrice: document.getElementById('sort-price'),
    customTooltip: document.getElementById('custom-tooltip'),
    // Modals
    detailModal: new bootstrap.Modal(document.getElementById('detailModal')),
    detailModalEl: document.getElementById('detailModal'),
    detailModalBody: document.getElementById('detailModalBody'),
    btnSwitchToEdit: document.getElementById('btnSwitchToEdit'),
    btnDeleteProduct: document.getElementById('btnDeleteProduct'),
    
    formModal: new bootstrap.Modal(document.getElementById('formModal')),
    formModalEl: document.getElementById('formModal'),
    formModalTitle: document.getElementById('formModalTitle'),
    productForm: document.getElementById('productForm'),
    inputCategoryId: document.getElementById('inputCategoryId'),
    
    // Toast
    toast: new bootstrap.Toast(document.getElementById('liveToast')),
    toastMessage: document.getElementById('toastMessage')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
    fetchCategories();
    setupEventListeners();
});

function setupEventListeners() {
    // Search with Debounce
    let debounceTimer;
    els.searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            state.searchQuery = e.target.value.trim().toLowerCase();
            state.currentPage = 1; // Reset to page 1 on search
            applySearchSortPagination();
        }, 300);
    });

    // Page Size
    els.pageSizeSelect.addEventListener('change', (e) => {
        state.pageSize = parseInt(e.target.value);
        state.currentPage = 1; // Reset to page 1 on page size change
        applySearchSortPagination();
    });

    // Form Submit
    // Note: We handle the button click manually to avoid default form submission issues
}

// --- 1. Fetch Data ---
async function fetchCategories() {
    try {
        const response = await fetch('https://api.escuelajs.co/api/v1/categories');
        if (!response.ok) throw new Error('Lỗi tải danh mục');
        const data = await response.json();
        state.categories = data;
        populateCategorySelect();
    } catch (error) {
        console.error('Error fetching categories:', error);
        showToast('Không thể tải danh mục');
    }
}

function populateCategorySelect() {
    const select = els.inputCategoryId;
    // Keep first option (-- Chọn danh mục --)
    select.innerHTML = '<option value="">-- Chọn danh mục --</option>';
    
    state.categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        select.appendChild(option);
    });
}

async function fetchProducts() {
    setLoading(true);
    try {
        // Fetching a larger set to demonstrate client-side search/sort/pagination effectively
        // Default API limit might be small, so we ask for 100 or 200.
        const response = await fetch(`${API_URL}?offset=0&limit=200`);
        if (!response.ok) throw new Error('Lỗi tải danh sách sản phẩm');
        
        const data = await response.json();
        state.products = data;
        applySearchSortPagination();
    } catch (error) {
        showError(error.message);
    } finally {
        setLoading(false);
    }
}

// --- Core Logic: Search -> Sort -> Pagination ---
function applySearchSortPagination() {
    let result = [...state.products];

    // 1. Search
    if (state.searchQuery) {
        result = result.filter(p => 
            p.title.toLowerCase().includes(state.searchQuery)
        );
    }

    // 2. Sort
    if (state.sortConfig.key && state.sortConfig.direction !== 'none') {
        result.sort((a, b) => {
            let valA = a[state.sortConfig.key];
            let valB = b[state.sortConfig.key];
            
            // Handle strings (case insensitive)
            if (typeof valA === 'string') valA = valA.toLowerCase();
            if (typeof valB === 'string') valB = valB.toLowerCase();

            if (valA < valB) return state.sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return state.sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }

    state.filteredProducts = result;

    // 3. Pagination
    const totalItems = result.length;
    const totalPages = Math.ceil(totalItems / state.pageSize);
    
    // Ensure currentPage is valid
    if (state.currentPage > totalPages) state.currentPage = totalPages || 1;
    if (state.currentPage < 1) state.currentPage = 1;

    const startIndex = (state.currentPage - 1) * state.pageSize;
    const endIndex = startIndex + state.pageSize;
    
    state.paginatedProducts = result.slice(startIndex, endIndex);

    renderTable();
    renderPagination(totalPages);
    updateSortIcons();
}

// --- Rendering ---
function renderTable() {
    const tbody = els.productTableBody;
    tbody.innerHTML = '';

    if (state.paginatedProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Không tìm thấy sản phẩm</td></tr>';
        return;
    }

    state.paginatedProducts.forEach(product => {
        const tr = document.createElement('tr');
        tr.className = 'hover-row';
        tr.dataset.id = product.id; // Store ID for click event
        
        // Image handling
        const imageUrl = (product.images && product.images.length > 0) ? product.images[0] : 'https://via.placeholder.com/60';
        // Clean up image URL if it has brackets/quotes
        const cleanImageUrl = imageUrl.replace(/["\[\]]/g, '');

        const categoryName = product.category ? escapeHtml(product.category.name) : 'Chưa phân loại';

        tr.innerHTML = `
            <td><span class="text-secondary">#${product.id}</span></td>
            <td>
                <div class="fw-bold text-dark">${escapeHtml(product.title)}</div>
            </td>
            <td>
                <span class="price-tag">$${product.price}</span>
            </td>
            <td>
                <span class="badge-category">${categoryName}</span>
            </td>
            <td>
                <img src="${cleanImageUrl}" class="product-thumb" alt="Img" 
                     onerror="this.src='https://via.placeholder.com/60?text=No+Img'"
                     onclick="event.stopPropagation(); window.open('${cleanImageUrl}', '_blank')">
            </td>
        `;

        // Row Click -> Detail Modal
        tr.addEventListener('click', () => openDetailModal(product));

        // Hover -> Tooltip
        tr.addEventListener('mousemove', (e) => showTooltip(e, product.description));
        tr.addEventListener('mouseleave', hideTooltip);

        tbody.appendChild(tr);
    });
}

function renderPagination(totalPages) {
    const pagination = els.pagination;
    pagination.innerHTML = '';

    if (totalPages <= 1) return;

    // Previous
    const prevLi = document.createElement('li');
    prevLi.className = `page-item ${state.currentPage === 1 ? 'disabled' : ''}`;
    prevLi.innerHTML = `<a class="page-link" href="#">Trước</a>`;
    prevLi.onclick = (e) => {
        e.preventDefault();
        if (state.currentPage > 1) handlePageChange(state.currentPage - 1);
    };
    pagination.appendChild(prevLi);

    // Page Numbers (Simple version: Show all or limited? Let's do simple range around current)
    // For simplicity in this demo, show max 5 pages around current
    let startPage = Math.max(1, state.currentPage - 2);
    let endPage = Math.min(totalPages, state.currentPage + 2);
    
    // Adjust if near start/end
    if (state.currentPage <= 3) endPage = Math.min(totalPages, 5);
    if (state.currentPage >= totalPages - 2) startPage = Math.max(1, totalPages - 4);

    if (startPage > 1) {
        pagination.appendChild(createPageItem(1));
        if (startPage > 2) pagination.appendChild(createEllipsis());
    }

    for (let i = startPage; i <= endPage; i++) {
        pagination.appendChild(createPageItem(i, i === state.currentPage));
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) pagination.appendChild(createEllipsis());
        pagination.appendChild(createPageItem(totalPages));
    }

    // Next
    const nextLi = document.createElement('li');
    nextLi.className = `page-item ${state.currentPage === totalPages ? 'disabled' : ''}`;
    nextLi.innerHTML = `<a class="page-link" href="#">Sau</a>`;
    nextLi.onclick = (e) => {
        e.preventDefault();
        if (state.currentPage < totalPages) handlePageChange(state.currentPage + 1);
    };
    pagination.appendChild(nextLi);
}

function createPageItem(page, isActive = false) {
    const li = document.createElement('li');
    li.className = `page-item ${isActive ? 'active' : ''}`;
    li.innerHTML = `<a class="page-link" href="#">${page}</a>`;
    li.onclick = (e) => {
        e.preventDefault();
        handlePageChange(page);
    };
    return li;
}

function createEllipsis() {
    const li = document.createElement('li');
    li.className = 'page-item disabled';
    li.innerHTML = `<span class="page-link">...</span>`;
    return li;
}

// --- Interactions ---

function handlePageChange(page) {
    state.currentPage = page;
    applySearchSortPagination();
}

function handleSort(key) {
    // Toggle: none -> asc -> desc -> none
    if (state.sortConfig.key !== key) {
        state.sortConfig.key = key;
        state.sortConfig.direction = 'asc';
    } else {
        if (state.sortConfig.direction === 'none') state.sortConfig.direction = 'asc';
        else if (state.sortConfig.direction === 'asc') state.sortConfig.direction = 'desc';
        else if (state.sortConfig.direction === 'desc') {
            state.sortConfig.direction = 'none';
            state.sortConfig.key = null;
        }
    }
    applySearchSortPagination();
}

function updateSortIcons() {
    const { key, direction } = state.sortConfig;
    
    const getIcon = (colKey) => {
        if (key !== colKey || direction === 'none') return '<i class="bi bi-arrow-down-up"></i>';
        return direction === 'asc' ? '<i class="bi bi-arrow-up text-primary"></i>' : '<i class="bi bi-arrow-down text-primary"></i>';
    };

    els.sortTitle.innerHTML = getIcon('title');
    els.sortPrice.innerHTML = getIcon('price');
}

// --- Tooltip Logic ---
function showTooltip(e, text) {
    const tooltip = els.customTooltip;
    tooltip.textContent = text || 'Không có mô tả';
    tooltip.style.display = 'block';
    tooltip.style.left = e.pageX + 15 + 'px';
    tooltip.style.top = e.pageY + 15 + 'px';
}

function hideTooltip() {
    els.customTooltip.style.display = 'none';
}

// --- Export CSV ---
function exportCSVCurrentView() {
    const rows = state.paginatedProducts;
    if (rows.length === 0) {
        showToast('Không có dữ liệu để xuất');
        return;
    }

    // Headers
    const headers = ['ID', 'Tên sản phẩm', 'Giá', 'Danh mục', 'Mô tả'];
    const csvRows = [headers.join(',')];

    // Data
    rows.forEach(row => {
        const categoryName = row.category ? row.category.name : '';
        const values = [
            row.id,
            `"${(row.title || '').replace(/"/g, '""')}"`, // Escape quotes
            row.price,
            `"${(categoryName || '').replace(/"/g, '""')}"`,
            `"${(row.description || '').replace(/"/g, '""')}"`
        ];
        csvRows.push(values.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `products_page_${state.currentPage}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- Modal & CRUD Logic ---

// 1. Detail Modal
function openDetailModal(product) {
    // Fill Detail Content
    const imagesHtml = product.images.map(img => {
        const clean = img.replace(/["\[\]]/g, '');
        return `<img src="${clean}" class="img-thumbnail me-2" style="width: 80px; height: 80px; object-fit: cover;">`;
    }).join('');

    els.detailModalBody.innerHTML = `
        <p><strong>ID:</strong> ${product.id}</p>
        <p><strong>Tên sản phẩm:</strong> ${escapeHtml(product.title)}</p>
        <p><strong>Giá:</strong> $${product.price}</p>
        <p><strong>Danh mục:</strong> ${product.category ? escapeHtml(product.category.name) : 'N/A'}</p>
        <p><strong>Mô tả:</strong> ${escapeHtml(product.description)}</p>
        <div><strong>Ảnh:</strong><br>${imagesHtml}</div>
    `;

    // Setup Edit Button
    els.btnSwitchToEdit.onclick = () => {
        els.detailModal.hide();
        openFormModal(product); // Edit Mode
    };

    // Setup Delete Button
    els.btnDeleteProduct.onclick = () => {
        if (confirm('Bạn có chắc chắn muốn xóa sản phẩm này không?')) {
            deleteProduct(product.id);
            els.detailModal.hide();
        }
    };

    els.detailModal.show();
}

// 2. Create/Edit Modal
function openCreateModal() {
    openFormModal(null); // Create Mode
}

function openFormModal(product) {
    const isEdit = !!product;
    els.formModalTitle.textContent = isEdit ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm';
    
    // Reset Form
    els.productForm.reset();
    document.getElementById('imageInputsContainer').innerHTML = ''; // Clear images
    
    if (isEdit) {
        document.getElementById('productId').value = product.id;
        document.getElementById('inputTitle').value = product.title;
        document.getElementById('inputPrice').value = product.price;
        document.getElementById('inputDescription').value = product.description;
        document.getElementById('inputCategoryId').value = product.category ? product.category.id : '';
        
        // Populate Images
        if (product.images && product.images.length > 0) {
            product.images.forEach(img => addImageInput(img.replace(/["\[\]]/g, '')));
        } else {
            addImageInput();
        }
    } else {
        document.getElementById('productId').value = '';
        addImageInput(); // Default 1 empty input
    }

    els.formModal.show();
}

function addImageInput(value = '') {
    const container = document.getElementById('imageInputsContainer');
    const div = document.createElement('div');
    div.className = 'input-group mb-2';
    div.innerHTML = `
        <input type="url" class="form-control" name="productImages" placeholder="https://..." value="${value}" required>
        <button class="btn btn-outline-danger" type="button" onclick="this.parentElement.remove()">X</button>
    `;
    container.appendChild(div);
}

// 3. Submit Form (Create/Update)
async function submitProductForm() {
    // Basic Validation
    const title = document.getElementById('inputTitle').value.trim();
    const price = parseFloat(document.getElementById('inputPrice').value);
    const description = document.getElementById('inputDescription').value.trim();
    const categoryId = parseInt(document.getElementById('inputCategoryId').value);
    
    // Collect images
    const imageInputs = document.querySelectorAll('input[name="productImages"]');
    const images = Array.from(imageInputs).map(input => input.value.trim()).filter(val => val !== '');

    if (!title || !description || isNaN(price) || price <= 0 || isNaN(categoryId) || images.length === 0) {
        alert('Vui lòng điền đúng và đủ các trường. Giá phải > 0. Ít nhất 1 link ảnh.');
        return;
    }

    const productId = document.getElementById('productId').value;
    const isEdit = !!productId;

    const payload = {
        title,
        price,
        description,
        categoryId,
        images
    };

    setLoading(true);
    els.formModal.hide(); // Hide modal immediately

    try {
        if (isEdit) {
            await updateProduct(productId, payload);
        } else {
            await createProduct(payload);
        }
    } catch (error) {
        alert('Lỗi: ' + error.message);
        console.error(error);
    } finally {
        setLoading(false);
    }
}

async function createProduct(payload) {
    const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Tạo thất bại');
    }

    const savedProduct = await response.json();
    state.products.unshift(savedProduct);
    showToast('Tạo mới thành công!');
    applySearchSortPagination();
}

async function updateProduct(id, payload) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Cập nhật thất bại');
    }

    const savedProduct = await response.json();
    const index = state.products.findIndex(p => p.id == id);
    if (index !== -1) {
        state.products[index] = savedProduct;
    }
    showToast('Cập nhật thành công!');
    applySearchSortPagination();
}

async function deleteProduct(id) {
    setLoading(true);
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Xóa thất bại');
        }

        state.products = state.products.filter(p => p.id != id);
        showToast('Xóa thành công!');
        applySearchSortPagination();
    } catch (error) {
        showError(error.message);
    } finally {
        setLoading(false);
    }
}

// --- Helpers ---
function setLoading(isLoading) {
    state.isLoading = isLoading;
    if (isLoading) {
        els.loadingOverlay.classList.remove('d-none');
    } else {
        els.loadingOverlay.classList.add('d-none');
    }
}

function showError(msg) {
    els.errorMessage.textContent = msg;
    els.errorMessage.classList.remove('d-none');
    setTimeout(() => els.errorMessage.classList.add('d-none'), 5000);
}

function showToast(msg) {
    els.toastMessage.textContent = msg;
    els.toast.show();
}

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
