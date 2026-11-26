/* ==========================================================================
   BODY SCENT - Shared Application Logic
   ========================================================================== */

const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw-bb1w9tSbkKcg3he0RGQqHfD4A8ids7LvUTfWimxpvmZVaf8dIlMA4GFjW4y0URVKNg/exec';
const GOOGLE_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTop0R8Ys04Njjj3LTlZd4v9ivImIzRvq3rZOphqpOdlrjq_t4e4MjgK8sqGjR0jUTIgjxXDv9ijrAq/pub?gid=0&single=true&output=csv';

document.addEventListener('DOMContentLoaded', () => {
  // 1. ตรวจสอบและทำงานในหน้า product.html
  if (document.getElementById('product-list')) {
    initProductPage();
  }

  // 2. ตรวจสอบและทำงานในหน้า order.html
  if (document.getElementById('orderForm')) {
    initOrderPage();
  }

  // 3. ตรวจสอบและทำงานในหน้า admin.html
  if (document.getElementById('ordersTable')) {
    initAdminPage();
  }
});

/* ==========================================================================
   1. หน้าแสดงสินค้า (product.html)
   ========================================================================== */
async function initProductPage() {
  const filterBar = document.getElementById('filter-bar');
  const productList = document.getElementById('product-list');

  const moods = [
    { key: 'all', label: 'ทั้งหมด' },
    { key: 'fresh', label: 'Fresh' },
    { key: 'sweet', label: 'Sweet' },
    { key: 'confident', label: 'Confident' },
    { key: 'romance', label: 'Romance' }
  ];

  // อ่านค่า ?mood=xxx จาก URL parameter
  const urlParams = new URLSearchParams(window.location.search);
  const initialMoodParam = (urlParams.get('mood') || 'all').toLowerCase();
  let activeMood = moods.some(m => m.key === initialMoodParam) ? initialMoodParam : 'all';

  let allProducts = [];

  // สร้างปุ่มกรองตาม Mood
  function renderFilterButtons() {
    if (!filterBar) return;
    filterBar.innerHTML = moods.map(mood => {
      const dotHtml = mood.key !== 'all'
        ? `<span data-mood="${mood.key}"><span class="mood-dot"></span></span>`
        : '';
      return `
        <button type="button" class="filter-btn ${activeMood === mood.key ? 'active' : ''}" data-filter="${mood.key}">
          ${dotHtml}${mood.label}
        </button>
      `;
    }).join('');

    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMood = btn.getAttribute('data-filter');
        renderFilterButtons();
        renderProducts();
      });
    });
  }

  // แสดงการ์ดสินค้า
  function renderProducts() {
    const filtered = activeMood === 'all'
      ? allProducts
      : allProducts.filter(p => p.mood.toLowerCase() === activeMood);

    if (filtered.length === 0) {
      productList.innerHTML = '<p style="text-align:center; grid-column: 1/-1; color: var(--text-secondary);">ไม่พบสินค้าในหมวดหมู่นี้</p>';
      return;
    }

    productList.innerHTML = filtered.map(product => {
      const orderUrl = `order.html?item=${encodeURIComponent(product.name)}&price=${encodeURIComponent(product.price)}`;
      return `
        <article class="product-card" data-mood="${escapeHtml(product.mood)}">
          <div class="product-image-wrap">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
          </div>
          <div class="product-info">
            <div class="product-meta">
              <span class="mood-dot"></span>
              <span>${escapeHtml(product.mood)} &bull; ${escapeHtml(product.size)}</span>
            </div>
            <h3 class="product-title">${escapeHtml(product.name)}</h3>
            <p class="product-desc">${escapeHtml(product.description || '')}</p>
            <div class="product-footer">
              <span class="product-price">฿${Number(product.price).toLocaleString()}</span>
              <a href="${orderUrl}" class="btn btn-sm">สั่งซื้อ</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  renderFilterButtons();

  try {
    const response = await fetch('products.json');
    if (!response.ok) throw new Error('ไม่สามารถโหลดข้อมูลสินค้าได้');
    allProducts = await response.json();
    renderProducts();
  } catch (error) {
    console.error('Error loading products:', error);
    productList.innerHTML = '<p style="text-align:center; grid-column: 1/-1; color: var(--text-secondary);">เกิดข้อผิดพลาดในการโหลดรายการสินค้า</p>';
  }
}

/* ==========================================================================
   2. หน้าสั่งซื้อสินค้า (order.html)
   ========================================================================== */
function initOrderPage() {
  const orderForm = document.getElementById('orderForm');
  const itemsInput = document.getElementById('items');
  const totalInput = document.getElementById('total');

  // อ่านค่า item และ price จาก URL parameter แล้วเติมลงฟอร์มอัตโนมัติ
  const urlParams = new URLSearchParams(window.location.search);
  const itemParam = urlParams.get('item');
  const priceParam = urlParams.get('price');

  if (itemParam !== null && itemsInput) {
    itemsInput.value = itemParam;
  }

  if (priceParam !== null && totalInput) {
    totalInput.value = priceParam;
  }

  // จัดการการส่งฟอร์มสั่งซื้อ
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const submitBtn = orderForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'กำลังส่งคำสั่งซื้อ...';
    }

    const payload = {
      customerName: document.getElementById('customerName').value.trim(),
      contact: document.getElementById('contact').value.trim(),
      items: document.getElementById('items').value.trim(),
      total: document.getElementById('total').value.trim(),
      note: document.getElementById('note').value.trim()
    };

    fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
      .then(() => {
        window.location.href = 'thankyou.html';
      })
      .catch(error => {
        console.error(error);
        alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'ยืนยันสั่งซื้อ';
        }
      });
  });
}

/* ==========================================================================
   3. หน้าจัดการคำสั่งซื้อ (admin.html)
   ========================================================================== */
async function initAdminPage() {
  const tbody = document.querySelector('#ordersTable tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 32px;">กำลังโหลดข้อมูลคำสั่งซื้อ...</td></tr>';

  try {
    // เพิ่ม timestamp เพื่อป้องกัน browser cache ข้อมูลเก่า
    const fetchUrl = `${GOOGLE_SHEET_CSV_URL}&t=${Date.now()}`;
    const response = await fetch(fetchUrl);
    if (!response.ok) throw new Error('ไม่สามารถดึงข้อมูล CSV ได้');

    const csvText = await response.text();
    const rows = parseCSV(csvText);

    // ตัดแถว Header (index 0) และกรองแถวว่างออก
    const dataRows = rows.slice(1).filter(row => row.some(cell => cell.trim() !== ''));

    // เรียงจากรายการล่าสุดขึ้นก่อน
    dataRows.reverse();

    if (dataRows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 32px;">ยังไม่มีรายการสั่งซื้อ</td></tr>';
      return;
    }

    tbody.innerHTML = dataRows.map(row => {
      const timestamp = formatDateTime(row[0] || '');
      const customerName = escapeHtml(row[1] || '-');
      const contact = escapeHtml(row[2] || '-');
      const items = escapeHtml(row[3] || '-');
      const total = row[4] ? `฿${Number(row[4]).toLocaleString()}` : '-';
      const note = escapeHtml(row[5] || '-');

      return `
        <tr>
          <td>${escapeHtml(timestamp)}</td>
          <td>${customerName}</td>
          <td>${contact}</td>
          <td>${items}</td>
          <td>${escapeHtml(total)}</td>
          <td>${note}</td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading orders:', error);
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 32px; color: #a94442;">เกิดข้อผิดพลาดในการโหลดข้อมูล</td></tr>';
  }
}

/* ==========================================================================
   CSV Parser & Utility Functions (ไม่ใช้ Library ภายนอก)
   ========================================================================== */
function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // เครื่องหมายคำพูดซ้อน ("") ภายในข้อความที่ครอบด้วย quote
        currentField += '"';
        i++;
      } else {
        // เปิดหรือปิดโหมด quote
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // จบคอลัมน์
      currentRow.push(currentField);
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      // รองรับทั้ง \r\n และ \n
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  // เก็บข้อมูลคอลัมน์/แถวสุดท้ายกรณีไฟล์ไม่ได้ลงท้ายด้วยบรรทัดใหม่
  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

function formatDateTime(rawDate) {
  if (!rawDate) return '-';
  const parsed = new Date(rawDate);
  if (isNaN(parsed.getTime())) {
    return rawDate;
  }
  return parsed.toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}