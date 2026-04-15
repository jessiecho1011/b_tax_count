const itemList = document.getElementById('item-list');
const addItemBtn = document.getElementById('add-item');
const shippingInput = document.getElementById('shipping-cost');
const taxToggle = document.getElementById('tax-toggle');
const taxLabel = document.getElementById('tax-label');

const subtotalDisplay = document.getElementById('subtotal-display');
const shippingDisplay = document.getElementById('shipping-display');
const taxDisplay = document.getElementById('tax-display');
const grandTotalDisplay = document.getElementById('grand-total-display');

let items = [];

// 初始化：讀取 JSON 檔案
async function init() {
    // 優先檢查是否有透過 <script> 標籤載入的資料
    const dataFromScript = window.initialPrices || (typeof initialPrices !== 'undefined' ? initialPrices : null);
    
    if (dataFromScript) {
        items = dataFromScript.map(item => ({
            name: item.名稱,
            qty: 0,
            price: item.價格,
            isFixed: true
        }));
        console.log('透過本地變數載入成功');
    } else {
        // ... (fetch logic)
        // 若沒有則嘗試 fetch (適用於 http://)
        try {
            const response = await fetch('price.json');
            if (response.ok) {
                const data = await response.json();
                items = data.map(item => ({
                    name: item.名稱,
                    qty: 0,
                    price: item.價格,
                    isFixed: true
                }));
            }
        } catch (error) {
            console.warn('無法使用 fetch，切換為手動模式');
        }
    }
    
    if (items.length === 0) {
        showError('資料載入失敗。請確保目錄中存在 price.js 或啟動伺服器。');
    }
    
    renderItems();
    calculate();
}

function renderItems() {
    itemList.innerHTML = '';
    items.forEach((item, index) => {
        const row = document.createElement('tr');
        row.className = 'item-row';
        
        // 判斷是否為來自 JSON 的固定商品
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
    
    const row = itemList.children[index];
    const subtotalCell = row.querySelector('.item-subtotal');
    subtotalCell.innerText = `TWD ${(items[index].qty * items[index].price).toLocaleString()}`;
    
    calculate();
};

window.removeItem = (index) => {
    if (items[index].isFixed) return; // 保護機制
    items.splice(index, 1);
    renderItems();
    calculate();
};

addItemBtn.addEventListener('click', () => {
    items.push({ name: '', qty: 1, price: 0, isFixed: false });
    renderItems();
    calculate();
});

shippingInput.addEventListener('input', calculate);

function calculate() {
    const itemsSubtotal = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
    const shipping = Number(shippingInput.value) || 0;
    
    // 使用新的 Radio Button 判斷稅務模式
    const isTaxInclusive = document.getElementById('tax-incl').checked;
    
    let tax = 0;
    let grandTotal = 0;

    if (isTaxInclusive) {
        grandTotal = itemsSubtotal + shipping;
        tax = Math.round(grandTotal / 1.05 * 0.05);
    } else {
        const beforeTax = itemsSubtotal + shipping;
        tax = Math.round(beforeTax * 0.05);
        grandTotal = beforeTax + tax;
    }

    subtotalDisplay.innerText = `TWD ${itemsSubtotal.toLocaleString()}`;
    shippingDisplay.innerText = `TWD ${shipping.toLocaleString()}`;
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
