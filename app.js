const itemList = document.getElementById('item-list');
const addItemBtn = document.getElementById('add-item');
const shippingInput = document.getElementById('shipping-cost');
const taxToggle = document.getElementById('tax-toggle');
const taxLabel = document.getElementById('tax-label');

const subtotalDisplay = document.getElementById('subtotal-display');
const shippingSubtotalDisplay = document.getElementById('shipping-subtotal-display');
const shippingSubtotalRow = document.getElementById('shipping-subtotal-row');
const taxDisplay = document.getElementById('tax-display');
const grandTotalDisplay = document.getElementById('grand-total-display');

let items = [];
let currentCategory = 'normal';

// 初始化：讀取 JSON 檔案
async function init() {
    const dataFromScript = window.initialPrices;

    if (dataFromScript) {
        // 處理分類數據
        Object.keys(dataFromScript).forEach(category => {
            dataFromScript[category].forEach(item => {
                items.push({
                    name: item.名稱,
                    qty: 0,
                    price: item.價格,
                    isFixed: true,
                    category: category
                });
            });
        });
        console.log('透過本地變數載入成功');
    }

    if (items.length === 0) {
        showError('資料載入失敗。請確保目錄中存在 price.js。');
    }

    setupTabs();
    renderItems();
    calculate();
}

function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all
            tabBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked
            btn.classList.add('active');

            currentCategory = btn.dataset.category;
            renderItems();
        });
    });
}

function renderItems() {
    itemList.innerHTML = '';

    // 只顯示目前分類的商品，或者使用者新增的商品 (類別為 custom)
    items.forEach((item, index) => {
        if (item.category !== currentCategory && item.category !== 'custom') return;

        const row = document.createElement('tr');
        row.className = 'item-row';

        const isFixed = item.isFixed || false;

        row.innerHTML = `
            <td data-label="商品名稱">
                <input type="text" value="${item.name}" 
                    ${isFixed ? 'disabled' : ''} 
                    placeholder="商品名稱" 
                    oninput="updateItem(${index}, 'name', this.value)">
            </td>
            <td data-label="數量">
                <input type="number" value="${item.qty}" min="0" placeholder="0" 
                    oninput="updateItem(${index}, 'qty', this.value)">
            </td>
            <td data-label="單價">
                <input type="number" value="${item.price}" 
                    ${isFixed ? 'disabled' : ''} 
                    min="0" placeholder="0" 
                    oninput="updateItem(${index}, 'price', this.value)">
            </td>
            <td data-label="小計" class="item-subtotal">TWD ${(item.qty * item.price).toLocaleString()}</td>
            <td class="action-cell">
                ${!isFixed ? `<button class="btn-remove" onclick="removeItem(${index})">×</button>` : ''}
            </td>
        `;
        itemList.appendChild(row);
    });
}

window.updateItem = (index, field, value) => {
    if (field === 'qty' || field === 'price') {
        items[index][field] = Number(value) || 0;
    } else {
        items[index][field] = value;
    }

    calculate();

    // 更新該行的小計（不完整重新 render 避免失去焦點）
    refreshSubtotals();
};

function refreshSubtotals() {
    const rows = itemList.querySelectorAll('.item-row');
    let displayIdx = 0;
    items.forEach((item, index) => {
        if (item.category !== currentCategory && item.category !== 'custom') return;

        const row = rows[displayIdx];
        if (row) {
            const subtotalCell = row.querySelector('.item-subtotal');
            subtotalCell.innerText = `TWD ${(item.qty * item.price).toLocaleString()}`;
        }
        displayIdx++;
    });
}

window.removeItem = (index) => {
    if (items[index].isFixed) return;
    items.splice(index, 1);
    renderItems();
    calculate();
};

addItemBtn.addEventListener('click', () => {
    // 新增商品到 custom 類別，這樣在任何 tab 都會出現 (或者只在當前 tab 出現？)
    // 根據 user 習慣，通常是加在當前類別或一個獨立的部分。
    // 這裡設定為當前 category。
    items.push({ name: '', qty: 1, price: 0, isFixed: false, category: 'custom' });
    renderItems();
    calculate();
});

shippingInput.addEventListener('input', calculate);

function calculate() {
    // 總計計算仍然是三個加總的結果
    const selectedItems = items.filter(item => item.qty > 0);
    const itemsSubtotal = selectedItems.reduce((sum, item) => sum + (item.qty * item.price), 0);
    const shipping = Number(shippingInput.value) || 0;

    // 更新商品摘要預覽
    const summaryContainer = document.getElementById('item-summary');
    if (selectedItems.length > 0) {
        summaryContainer.style.display = 'table';
        summaryContainer.innerHTML = `
            <thead>
                <tr>
                    <th>品名</th>
                    <th style="text-align: center;">明細</th>
                    <th style="text-align: right;">金額</th>
                </tr>
            </thead>
            <tbody>
                ${selectedItems.map(item => `
                    <tr class="summary-row">
                        <td class="sum-name">${item.name}</td>
                        <td class="sum-math">TWD ${item.price.toLocaleString()} X ${item.qty}</td>
                        <td class="sum-total">TWD ${(item.qty * item.price).toLocaleString()}</td>
                    </tr>
                `).join('')}
                ${shipping > 0 ? `
                    <tr class="shipping-row"> 
                        <td class="shipping-cost">運費</td> 
                        <td class=""></td> 
                        <td class="shipping-cost-amount">TWD ${shipping.toLocaleString()}</td>
                    </tr>
                ` : ''}
            </tbody>
        `;
    } else {
        summaryContainer.style.display = 'none';
        summaryContainer.innerHTML = '';
    }

    const isTaxInclusive = document.getElementById('tax-incl').checked;

    let itemsExcl = 0;
    let shippingExcl = 0;
    let tax = 0;
    let grandTotal = 0;
    const taxLabel = document.getElementById('tax-amount-label');

    if (isTaxInclusive) {
        // 含稅模式：輸入的金額即為包含稅金的總額
        grandTotal = itemsSubtotal + shipping;
        tax = Math.round(grandTotal / 1.05 * 0.05);

        // 分拆並確保 ItemsExcl + ShippingExcl + Tax = GrandTotal
        shippingExcl = Math.round(shipping / 1.05);
        itemsExcl = grandTotal - tax - shippingExcl;

        if (taxLabel) taxLabel.innerText = "稅金 (內含 5%):";
    } else {
        // 未稅模式：在輸入的金額之上外加 5% 稅金
        itemsExcl = itemsSubtotal;
        shippingExcl = shipping;
        tax = Math.round((itemsExcl + shippingExcl) * 0.05);
        grandTotal = itemsExcl + shippingExcl + tax;

        if (taxLabel) taxLabel.innerText = "稅金 (5%):";
    }

    subtotalDisplay.innerText = `TWD ${itemsExcl.toLocaleString()}`;
    shippingSubtotalDisplay.innerText = `TWD ${(itemsExcl + shippingExcl).toLocaleString()}`;
    if (shippingSubtotalRow) {
        if (shipping > 0) {
            shippingSubtotalRow.style.display = 'flex';
        } else {
            shippingSubtotalRow.style.display = 'none';
        }
    }
    taxDisplay.innerText = `TWD ${tax.toLocaleString()}`;
    grandTotalDisplay.innerText = `TWD ${grandTotal.toLocaleString()}`;
}

function showError(msg) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = 'background: rgba(255, 94, 94, 0.1); border-left: 4px solid #ff5e5e; color: #ff5e5e; padding: 15px; margin-bottom: 30px; font-size: 0.9rem;';
    errorDiv.innerText = msg;
    document.querySelector('main').prepend(errorDiv);
}

init();
