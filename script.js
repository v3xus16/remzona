// === ЧАСТЬ 1: НАЧАЛО ===
const PARTS_API = 'https://script.google.com/macros/s/AKfycbxEYCsZdoQXZS6OgrHb7sedUUKrdR-Oh1reYbRdbPAd58M4h8M0pP945Nq0M_iMISDT_g/exec';

const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const leadForm = document.getElementById('lead-form');
const formOk = document.getElementById('form-ok');
const submitBtn = document.getElementById('submit-btn');
const phoneInput = document.getElementById('client-phone');
const problemInput = document.getElementById('client-problem');

let currentService = 'Общая заявка';
let loadedPartsCache = [];

function openModal(title) {
    if (!modal) return;
    currentService = title;
    modalTitle.textContent = title;
    leadForm.style.display = 'block';
    formOk.style.display = 'none';
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));

    const isOrder = title.startsWith('Заказ');
    if (problemInput) {
        problemInput.placeholder = isOrder
            ? 'Укажите нужное количество, VIN-код или комментарий'
            : 'Опишите поломку или марку грузовика';
    }
    modal.classList.add('active');
}

function closeModal() {
    if (modal) modal.classList.remove('active');
}

function toggleRow(row) {
    const isOpen = row.classList.contains('open');
    document.querySelectorAll('.srv-row').forEach(r => r.classList.remove('open'));
    if (!isOpen) row.classList.add('open');
}

function addProblem(btn, text) {
    btn.classList.toggle('active');
    const current = problemInput.value.trim();
    if (!current) problemInput.value = text;
    else if (!current.includes(text)) problemInput.value = current + ', ' + text.toLowerCase();
}

async function sendForm(e) {
    e.preventDefault();
    if (phoneInput.value.replace(/\D/g, '').length < 11) {
        alert('Введите полный номер телефона (11 цифр)');
        phoneInput.focus();
        return;
    }
    const name = document.getElementById('client-name').value.trim();
    const problem = problemInput.value.trim() || 'Не указан';
    const isOrder = currentService.startsWith('Заказ');

    const header = isOrder ? '📦 ЗАКАЗ ЗАПЧАСТИ — РЕМЗОНА' : '🔧 ЗАЯВКА НА РЕМОНТ — РЕМЗОНА';
    const itemLabel = isOrder ? 'Деталь' : 'Услуга';
    const noteLabel = isOrder ? '💬 Комментарий' : '🚛 Поломка';

    const text = `${header}\n\n📌 ${itemLabel}: ${currentService}\n👤 Клиент: ${name}\n📞 Телефон: ${phoneInput.value}\n${noteLabel}: ${problem}`;

    submitBtn.textContent = 'Отправка...';
    submitBtn.disabled = true;
    try {
        const res = await fetch(PARTS_API + '?tg=' + encodeURIComponent(text));
        const data = await res.json();
        if (!data.ok) {
            alert('Ошибка Telegram: ' + (data.error || 'проверьте настройки'));
            return;
        }
        leadForm.style.display = 'none';
        formOk.style.display = 'block';
        leadForm.reset();
    } catch (err) {
        alert('Ошибка связи: ' + err.message);
    } finally {
        submitBtn.textContent = 'Отправить заявку';
        submitBtn.disabled = false;
    }
}

if (phoneInput) {
    phoneInput.addEventListener('input', function() {
        let nums = this.value.replace(/\D/g, '');
        if (!nums) { this.value = ''; return; }
        nums = (nums.startsWith('8') || nums.startsWith('7')) ? '7' + nums.slice(1) : '7' + nums;
        nums = nums.substring(0, 11);
        let res = '+7';
        if (nums.length > 1) res += ' (' + nums.substring(1, 4);
        if (nums.length >= 5) res += ') ' + nums.substring(4, 7);
        if (nums.length >= 8) res += '-' + nums.substring(7, 9);
        if (nums.length >= 10) res += '-' + nums.substring(9, 11);
        this.value = res;
    });
}

if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.spot').forEach(el => {
        el.addEventListener('mousemove', e => {
            const r = el.getBoundingClientRect();
            el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            el.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
    });
}

function updateShopStatus() {
    const dot = document.getElementById('status-dot');
    const txt = document.getElementById('status-text');
    if (!dot || !txt) return;
    const now = new Date();
    const msk = new Date(now.getTime() + (now.getTimezoneOffset() + 180) * 60000);
    const day = msk.getDay();
    const hour = msk.getHours();
    if (day >= 1 && day <= 5 && hour >= 8 && hour < 17) {
        dot.classList.remove('closed');
        txt.textContent = 'ЦЕХ ОТКРЫТ • ИДЕТ ПРИЕМ ДО 17:00';
    } else {
        dot.classList.add('closed');
        txt.textContent = 'ЦЕХ ЗАКРЫТ ДО 08:00 • ЗАПИСЬ ОНЛАЙН';
    }
}
updateShopStatus();

let toastTimer;
function copyText(value, label) {
    navigator.clipboard.writeText(value).then(() => {
        const toast = document.getElementById('toast');
        toast.textContent = `[✓] ${label.toUpperCase()} СКОПИРОВАН`;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
    });
}
// === ЧАСТЬ 1: КОНЕЦ ===
// === ЧАСТЬ 2: НАЧАЛО ===
const chamber = document.getElementById('studio-chamber');
const kamazWrap = document.getElementById('kamaz-wrap');
const kamazImg = document.getElementById('kamaz-img');

if (chamber && kamazWrap && kamazImg) {
    let parked = false;
    let currentX = 48;
    const tick = () => {
        currentX += (0 - currentX) * 0.065;
        if (currentX < 0.05) currentX = 0;
        const blur = (currentX / 48) * 14;
        const op = Math.min(1, 1 - (currentX / 55));
        kamazWrap.style.transform = `translate3d(${currentX}%, 0, 0)`;
        kamazWrap.style.opacity = op.toFixed(2);
        kamazImg.style.filter = `saturate(76%) contrast(116%) brightness(94%) blur(${blur.toFixed(1)}px)`;
        if (currentX > 0) requestAnimationFrame(tick);
    };
    const obs = new IntersectionObserver(es => {
        es.forEach(e => {
            if (e.isIntersecting && !parked) { parked = true; requestAnimationFrame(tick); obs.unobserve(e.target); }
        });
    }, { threshold: 0.35 });
    obs.observe(chamber);
}

document.addEventListener('DOMContentLoaded', () => {
    const items = document.querySelectorAll('.fact-item, .srv-row, .rule-box, .infra-item, .sec-head, .map-box');
    const obs = new IntersectionObserver(es => {
        es.forEach((e, i) => {
            if (e.isIntersecting) { setTimeout(() => e.target.classList.add('visible'), (i % 3) * 80); obs.unobserve(e.target); }
        });
    }, { threshold: 0.1 });
    items.forEach(el => { el.classList.add('reveal'); obs.observe(el); });
});

if (modal) modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeDetailModal(); } });

const mapFrame = document.getElementById('map-frame');
if (mapFrame) {
    const yHost = ['yandex', 'ru'].join('.');
    mapFrame.src = 'https://' + yHost + '/map-widget/v1/?ll=52.456100%2C55.701150&z=16&pt=52.456100,55.701150,pm2rdm';
}
document.querySelectorAll('.js-map-link').forEach(link => {
    const yHost = ['yandex', 'ru'].join('.');
    link.href = 'https://' + yHost + '/maps/-/CXskYEpv';
});

function fillPartMedia(box, url) {
    box.textContent = '';
    if (!url || url.includes('nophoto') || url.includes('photonotavailable')) {
        const st = document.createElement('div');
        st.className = 'part-nophoto font-head';
        st.textContent = 'РЕМ';
        const sp = document.createElement('span');
        sp.textContent = 'ЗОНА';
        st.appendChild(sp);
        box.appendChild(st);
    } else {
        const im = document.createElement('img');
        im.src = url;
        im.loading = 'lazy';
        box.appendChild(im);
    }
}

async function loadParts(q = '') {
    const grid = document.getElementById('parts-grid');
    if (!grid) return;
    grid.textContent = '';
    const st = document.createElement('div');
    st.className = 'font-mono text-gray';
    st.textContent = 'ЗАГРУЗКА АКТУАЛЬНЫХ ЦЕН...';
    grid.appendChild(st);

    try {
        const res = await fetch(PARTS_API + (q ? '?q=' + encodeURIComponent(q) : ''));
        const data = await res.json();
        if (!data.ok) { st.textContent = 'ОШИБКА: ' + data.error; return; }
        if (!data.items.length) { st.textContent = 'ПО ЗАПРОСУ ДЕТАЛИ НЕ НАЙДЕНЫ'; return; }

        loadedPartsCache = data.items;
        grid.textContent = '';
        data.items.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'part-card';
            const top = document.createElement('div');
            top.className = 'part-clickable';
            top.onclick = () => openPartDetail(idx);

            const imgB = document.createElement('div');
            imgB.className = 'part-img';
            fillPartMedia(imgB, item.img);

            const art = document.createElement('div');
            art.className = 'part-art font-mono';
            art.textContent = 'АРТ: ' + item.art;

            const ttl = document.createElement('div');
            ttl.className = 'part-title';
            ttl.textContent = item.title;

            const stk = document.createElement('div');
            stk.className = 'part-stock font-mono';
            stk.textContent = item.stock;

            top.append(imgB, art, ttl, stk);

            const foot = document.createElement('div');
            foot.className = 'part-foot';
            const pr = document.createElement('span');
            pr.className = 'part-price font-mono';
            pr.textContent = item.price.toLocaleString('ru-RU') + ' ₽';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-red btn-sm';
            btn.textContent = 'Заказать';
            btn.onclick = () => openModal(`Заказ: ${item.title} (Арт: ${item.art}) — ${item.price} ₽`);

            foot.append(pr, btn);
            card.append(top, foot);
            grid.appendChild(card);
        });
    } catch (e) {
        st.textContent = 'ОШИБКА СВЯЗИ СО СКЛАДОМ';
    }
}

function searchParts(e) { e.preventDefault(); loadParts(document.getElementById('part-query').value.trim()); }
function filterBrand(btn, bq) {
    document.querySelectorAll('.b-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('part-query').value = bq;
    loadParts(bq);
}

function ensureDetailModal() {
    let m = document.getElementById('detail-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'detail-modal';
    m.className = 'modal-bg';
    const box = document.createElement('div');
    box.className = 'modal-box detail-modal-box';
    const cls = document.createElement('button');
    cls.type = 'button';
    cls.className = 'modal-close';
    cls.textContent = '✕';
    cls.onclick = closeDetailModal;
    const tag = document.createElement('div');
    tag.className = 'sec-tag font-mono';
    tag.textContent = '// КАРТОЧКА ТОВАРА';
    const grid = document.createElement('div');
    grid.className = 'detail-grid';
    const imgW = document.createElement('div');
    imgW.className = 'detail-img-wrap';
    imgW.id = 'detail-img-box';
    const info = document.createElement('div');
    const ttl = document.createElement('h3');
    ttl.className = 'detail-title font-head';
    ttl.id = 'detail-title';
    const meta = document.createElement('div');
    meta.className = 'detail-meta font-mono';
    meta.id = 'detail-meta';
    const pr = document.createElement('div');
    pr.className = 'detail-price font-mono';
    pr.id = 'detail-price';
    const desc = document.createElement('div');
    desc.className = 'detail-desc';
    desc.id = 'detail-desc';
    const ob = document.createElement('button');
    ob.type = 'button';
    ob.className = 'btn-red w-full';
    ob.id = 'detail-order-btn';
    ob.textContent = 'Оформить заказ';
    info.append(ttl, meta, pr, desc, ob);
    grid.append(imgW, info);
    box.append(cls, tag, grid);
    m.appendChild(box);
    m.onclick = e => { if (e.target === m) closeDetailModal(); };
    document.body.appendChild(m);
    return m;
}

function closeDetailModal() {
    const m = document.getElementById('detail-modal');
    if (m) m.classList.remove('active');
}

async function openPartDetail(idx) {
    const item = loadedPartsCache[idx];
    if (!item) return;
    const m = ensureDetailModal();
    fillPartMedia(document.getElementById('detail-img-box'), item.img);
    document.getElementById('detail-title').textContent = item.title;
    document.getElementById('detail-price').textContent = item.price.toLocaleString('ru-RU') + ' ₽';
    const meta = document.getElementById('detail-meta');
    meta.textContent = '';
    [['АРТИКУЛ: ', item.art], ['НАЛИЧИЕ: ', item.stock], ['ПРОИЗВОДИТЕЛЬ: ', 'Загрузка...']].forEach((r, i) => {
        const d = document.createElement('div');
        d.textContent = r[0];
        const s = document.createElement('span');
        s.textContent = r[1];
        if (i === 2) s.id = 'detail-brand-val';
        d.appendChild(s);
        meta.appendChild(d);
    });
    const descEl = document.getElementById('detail-desc');
    const fb = 'Деталь доступна к заказу и установке в техцентре «РемЗона» (Набережные Челны).';
    descEl.textContent = 'Загрузка описания со склада...';
    document.getElementById('detail-order-btn').onclick = () => {
        closeDetailModal();
        openModal(`Заказ: ${item.title} (Арт: ${item.art}) — ${item.price} ₽`);
    };
    m.classList.add('active');
    if (!item.url) {
        document.getElementById('detail-brand-val').textContent = 'Оригинал / Аналог';
        descEl.textContent = fb;
        return;
    }
    try {
        const res = await fetch(PARTS_API + '?detail=' + encodeURIComponent(item.url));
        const data = await res.json();
        if (data.ok && data.detail) {
            document.getElementById('detail-brand-val').textContent = data.detail.brand;
            descEl.textContent = data.detail.desc;
        }
    } catch (e) {
        document.getElementById('detail-brand-val').textContent = 'Оригинал / Аналог';
        descEl.textContent = fb;
    }
}

loadParts();
// === ЧАСТЬ 2: КОНЕЦ ===
