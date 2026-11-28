'use strict';

const $ = id => document.getElementById(id);
const demo = new URLSearchParams(location.search).has('demo');
const tg = demo ? undefined : window.Telegram?.WebApp;
const user = tg?.initDataUnsafe?.user;
const config = window.SHOP_CONFIG ?? {};
const endpoint = config.apiUrl;
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const storageKey = key => demo ? key + '_demo' : user ? key + '_' + user.id : key;
const shopPhotos = {
    rose: 'assets/rose-bouquet.jpg',
    tulips: 'assets/ivory-tulips.jpg'
};
const demoCategories = [
    { id: 1, name: 'Монобукеты' }, { id: 2, name: 'Розы' }, { id: 3, name: 'Авторские' },
    { id: 4, name: 'Сезонные' }, { id: 5, name: 'Пионы' }, { id: 6, name: 'Гортензии' }
];
const demoProducts = [
    { id: 1, category: 3, name: 'Розовый сад', price: 3200, discount: 10, localPhoto: shopPhotos.rose, description: 'Розовые садовые розы в матовой упаковке.' },
    { id: 2, category: 1, name: 'Белые тюльпаны', price: 3200, localPhoto: shopPhotos.tulips, description: 'Сливочно-белые тюльпаны в шалфейной упаковке.' },
    { id: 'peonies', category: 5, name: 'Облако пионов', price: 4900, localPhoto: 'assets/peonies.jpg', description: 'Объёмный букет из нежно-розовых пионов. Светлая упаковка подчёркивает цвет лепестков.' },
    { id: 'hydrangeas', category: 6, name: 'Голубая гортензия', price: 4300, localPhoto: 'assets/hydrangeas.jpg', description: 'Пышные голубые соцветия гортензии в лаконичной упаковке. Букет для тех, кто любит холодные оттенки.' },
    { id: 'sunflowers', category: 4, name: 'Солнечное утро', price: 3500, localPhoto: 'assets/sunflowers.jpg', description: 'Подсолнухи с крупными золотистыми лепестками. Яркий букет на день рождения или просто для хорошего утра.' },
    { id: 'daisies', category: 4, name: 'Ромашковый луг', price: 2900, localPhoto: 'assets/daisies.jpg', description: 'Белые ромашки с жёлтыми серединками. Свободная сборка сохраняет лёгкость полевого букета.' },
    { id: 'mixed-bouquet', category: 3, name: 'Летняя палитра', price: 4400, localPhoto: 'assets/mixed-bouquet.jpg', description: 'Авторский букет с розовыми, персиковыми и лиловыми акцентами в светлой упаковке.' },
    { id: 'red-roses', category: 2, name: 'Красные розы', price: 5200, localPhoto: 'assets/red-roses.jpg', description: 'Классический букет из красных роз с плотными бутонами. Подходит для признания, годовщины или важного вечера.' }
];

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(storageKey(key));
        const legacy = !demo && user ? localStorage.getItem(key) : null;
        return JSON.parse(value ?? legacy) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(storageKey(key), JSON.stringify(value));
    } catch {
        // Keep the current session usable when storage is unavailable.
    }
}

function node(tag, className, label) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (label != null) element.textContent = label;
    return element;
}

function button(label, className, handler) {
    const element = node('button', className, label);
    element.type = 'button';
    element.onclick = handler;
    return element;
}

function visible(element, show) {
    element.classList.toggle('hidden', !show);
}

function setupHero() {
    const media = document.querySelector('.hero-media');
    const toggle = $('hero-motion-toggle');
    if (!media || !toggle) return () => {};

    const hero = media.closest('.hero');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const interval = 5500;
    let inViewport = !window.IntersectionObserver;
    let paused = false;
    let timer;
    let customSlide;

    function select(image) {
        for (const slide of media.children) slide.classList.toggle('is-active', slide === image);
    }

    function schedule() {
        clearTimeout(timer);
        const ready = Array.from(media.children).filter(image => image.complete && image.naturalWidth > 0);
        const active = ready.find(image => image.classList.contains('is-active')) ?? ready[0];
        if (active) select(active);
        visible(toggle, ready.length > 1 && !reducedMotion.matches);
        if (ready.length < 2 || reducedMotion.matches || paused || document.hidden || !inViewport) return;
        timer = setTimeout(() => {
            select(ready[(ready.indexOf(active) + 1) % ready.length]);
            schedule();
        }, interval);
    }

    function addSlide(url) {
        const image = node('img', 'hero-photo');
        image.alt = '';
        image.decoding = 'async';
        image.onload = schedule;
        image.onerror = schedule;
        media.append(image);
        image.src = url;
        return image;
    }

    media.querySelector('.hero-photo')?.addEventListener('load', schedule);
    for (const url of ['assets/hero-tulips.jpg', 'assets/hero-summer.jpg']) addSlide(url);
    toggle.onclick = () => {
        paused = !paused;
        hero.classList.toggle('is-paused', paused);
        toggle.setAttribute('aria-label', paused ? 'Возобновить смену фотографий' : 'Приостановить смену фотографий');
        schedule();
    };
    reducedMotion.addEventListener?.('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    if (window.IntersectionObserver) {
        new IntersectionObserver(([entry]) => {
            inViewport = entry.isIntersecting;
            schedule();
        }).observe(hero);
    }
    schedule();

    return url => {
        let source;
        try {
            const parsed = new URL(url);
            if (['https:', 'http:'].includes(parsed.protocol)) source = parsed.href;
        } catch {
            // Keep the local slides when no compatible banner URL is configured.
        }
        if (customSlide?.src === source) return;
        customSlide?.remove();
        customSlide = source ? addSlide(source) : undefined;
        schedule();
    };
}

const updateHeroBanner = setupHero();

let toastTimer;
function notify(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    visible($('toast'), true);
    toastTimer = setTimeout(() => visible($('toast'), false), 4200);
}

async function request(action, payload = {}, allowRejected = false) {
    if (demo) {
        if (action === 'get_data') return { categories: demoCategories, products: demoProducts };
        if (action === 'get_reviews') return { reviews: [] };
        if (action === 'check_promo') return payload.code.toUpperCase() === 'FLOWER10'
            ? { status: 'success', discount: 10 } : { status: 'error' };
        if (action === 'create_order') return { status: 'success' };
        throw new Error('Unsupported demo action');
    }
    if (!endpoint) throw new Error('Apps Script URL missing');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
        const response = await fetch(endpoint, {
            method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action, ...payload, ...(tg?.initData ? { initData: tg.initData } : {}) }),
            signal: controller.signal
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        if (!data || typeof data !== 'object') throw new Error('Invalid response');
        if (data.status !== 'success' && !allowRejected &&
            !(action === 'get_reviews' && data.status == null && Array.isArray(data.reviews))) {
            throw Object.assign(new Error('Request rejected'), { code: data.code });
        }
        return data;
    } finally {
        clearTimeout(timeout);
    }
}

const storedCart = readStorage('tg_shop_cart', {});
const cart = new Map(Object.entries(storedCart && typeof storedCart === 'object' && !Array.isArray(storedCart) ? storedCart : {})
    .filter(([, qty]) => Number.isSafeInteger(qty) && qty > 0 && qty <= 99));
const storedFavorites = readStorage('tg_shop_favs', []);
const favorites = new Set(Array.isArray(storedFavorites) ? storedFavorites.map(String) : []);
let categories = [];
let products = [];
let catalogState = 'loading';
let screen = { name: 'home' };
let modal = null;
let modalTrigger;
let promo;
let orderRequest;
let submitting = false;
let promoPending = false;

const views = { home: 'categories-view', list: 'products-view', favorites: 'favorites-view', detail: 'product-details-view' };
const getProduct = id => products.find(product => product.id === String(id));
const priceOf = p => Math.round(p.price * (1 - p.discount / 100));
const lineItems = () => Array.from(cart, ([id, qty]) => ({ product: getProduct(id), qty })).filter(item => item.product);
const subtotal = () => lineItems().reduce((sum, { product, qty }) => sum + priceOf(product) * qty, 0);
const total = () => Math.round(subtotal() * (1 - (promo?.discount ?? 0) / 100));

function photo(element, url, alt = '', localPhoto) {
    element.alt = alt;
    const showLocal = () => {
        element.onerror = () => visible(element, false);
        if (!localPhoto) return visible(element, false);
        element.src = localPhoto;
        visible(element, true);
    };
    element.onerror = showLocal;
    visible(element, false);
    element.removeAttribute('src');
    try {
        const parsed = new URL(url);
        if (!['https:', 'http:'].includes(parsed.protocol)) return showLocal();
        element.src = parsed.href;
        visible(element, true);
    } catch {
        showLocal();
    }
}

async function loadCatalog({ fresh = false } = {}) {
    catalogState = 'loading';
    render();
    try {
        const data = await request('get_data', fresh ? { fresh: true } : {});
        if (!Array.isArray(data.categories) || !Array.isArray(data.products)) throw new Error('Invalid catalog');
        categories = data.categories.filter(c => c?.id != null && typeof c.name === 'string').map(c => ({ ...c, id: String(c.id) }));
        products = data.products.filter(p => p?.id != null && typeof p.name === 'string' && p.price !== '' && p.price != null &&
            Number.isFinite(Number(p.price)) && Number(p.price) >= 0).map(p => ({
            ...p, id: String(p.id), category: String(p.category), price: Number(p.price),
            localPhoto: demo ? p.localPhoto : String(p.id) === 'demo-1' ? shopPhotos.rose : undefined,
            discount: Math.max(0, Math.min(100, Number(p.discount) || 0))
        }));
        updateHeroBanner(data.settings?.banner_url);
        catalogState = 'ready';
    } catch {
        catalogState = 'error';
    }
    render();
    renderCart();
}

function catalogMessage(target) {
    if (catalogState === 'ready') return false;
    if (!demo && !endpoint) {
        target.append(node('p', 'empty-state', 'Витрина ещё не подключена к серверу.'));
        return true;
    }
    target.append(node('p', 'empty-state', catalogState === 'loading' ? 'Загружаем каталог…' : 'Каталог временно недоступен.'));
    if (catalogState === 'error') target.append(button('Повторить', 'btn-secondary retry-button', loadCatalog));
    return true;
}

function render() {
    const { name, query, category, product, title } = screen;
    for (const [key, id] of Object.entries(views)) visible($(id), key === name);
    visible($('search-container'), name === 'home' || query != null);
    document.body.dataset.screen = name;
    $('page-title').textContent = title ?? (name === 'home' ? 'SAKURA FLO' : name === 'favorites' ? 'Избранное' : 'Букеты');
    $('fav-count').textContent = favorites.size;
    visible($('fav-count'), favorites.size > 0);
    if (name === 'home') {
        const filters = $('category-list');
        const previousFocus = document.activeElement;
        const hadFilterFocus = filters.contains(previousFocus);
        const filterScroll = filters.scrollLeft;
        filters.replaceChildren();
        visible(filters, catalogState === 'ready' && categories.length > 0);
        const choices = [{ name: 'Все' }, ...categories];
        for (const choice of choices) {
            const pill = button(choice.name, 'category-card', () => navigate({ name: 'home', category: choice.id }, false));
            pill.setAttribute('aria-pressed', String(choice.id === category));
            filters.append(pill);
        }
        if (hadFilterFocus) filters.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
        filters.scrollLeft = filterScroll;
        renderCards(products.filter(p => category == null || p.category === category), $('home-product-list'), 'В этой подборке пока нет букетов.');
    }
    if (name === 'list') {
        const needle = query?.trim().toLocaleLowerCase('ru');
        renderCards(products.filter(p => needle ? [p.name, p.description].some(value => String(value ?? '').toLocaleLowerCase('ru').includes(needle))
            : category == null || p.category === category), $('product-list'), needle ? 'По этому запросу ничего не найдено.' : 'В этой подборке пока нет букетов.');
    }
    if (name === 'favorites') renderCards(products.filter(p => favorites.has(p.id)), $('fav-list'), 'Сохраните понравившиеся букеты сердечком в карточке.');
    if (name === 'detail') updateFavoriteButton($('btn-fav-detail'), product.id);
    updateBackButton();
}

function navigate(next, scroll = true) {
    screen = next;
    if (next.query == null) $('search-input').value = '';
    else $('search-input').value = next.query;
    render();
    if (scroll) window.scrollTo(0, 0);
}

function goBack() {
    if (modal === 'checkout') return openModal('cart');
    if (modal) return openModal(null);
    if (screen.name === 'detail') {
        const { previous, previousScroll } = screen;
        navigate(previous, false);
        window.scrollTo(0, previousScroll);
        return;
    }
    navigate({ name: 'home' });
}

function updateBackButton() {
    if (modal || screen.name !== 'home') tg?.BackButton?.show();
    else tg?.BackButton?.hide();
}

function updateFavoriteButton(element, id) {
    const saved = favorites.has(id);
    element.textContent = saved ? '♥' : '♡';
    element.setAttribute('aria-pressed', String(saved));
    element.setAttribute('aria-label', saved ? 'Убрать из избранного' : 'В избранное');
}

function pulse(element) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    element.getAnimations?.().forEach(animation => animation.cancel());
    element.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 240 });
}

function toggleFavorite(id) {
    if (!favorites.delete(id)) favorites.add(id);
    saveStorage('tg_shop_favs', [...favorites]);
    if (screen.name === 'favorites') render();
    else {
        $('fav-count').textContent = favorites.size;
        visible($('fav-count'), favorites.size > 0);
        if (screen.name === 'detail') updateFavoriteButton($('btn-fav-detail'), id);
    }
}

function renderCards(items, target, emptyMessage) {
    target.replaceChildren();
    if (catalogMessage(target)) return;
    if (!items.length) target.append(node('p', 'empty-state', emptyMessage));
    for (const p of items) {
        const card = node('article', 'product-card');
        const artwork = button(p.artwork || '', 'product-art', () => showDetails(p));
        artwork.setAttribute('aria-label', p.name);
        artwork.dataset.tone = Math.max(0, categories.findIndex(c => c.id === p.category)) % 4;
        const image = node('img', 'product-img');
        image.loading = 'lazy';
        photo(image, p.image, '', p.localPhoto);
        artwork.append(image);
        const info = node('div', 'product-info');
        const title = button(p.name, 'product-name', () => showDetails(p));
        const price = node('div', 'price-block');
        price.append(node('span', 'new-price', money.format(priceOf(p))));
        if (p.discount > 0) price.append(node('span', 'old-price', money.format(p.price)));
        info.append(title, price);
        const save = button('', 'favorite-card', () => {
            toggleFavorite(p.id);
            updateFavoriteButton(save, p.id);
            if (favorites.has(p.id)) pulse(save);
        });
        updateFavoriteButton(save, p.id);
        const buy = button('+', 'buy-btn', () => changeQty(p.id, 1));
        buy.setAttribute('aria-label', 'Добавить в корзину: ' + p.name);
        card.append(artwork, info, save, buy);
        target.append(card);
    }
}

async function showDetails(product) {
    const detail = { name: 'detail', title: 'О букете', product, previous: screen, previousScroll: window.scrollY };
    navigate(detail);
    const image = $('detail-img');
    photo(image, product.image, product.name, product.localPhoto);
    const art = $('detail-art');
    art.textContent = product.artwork ?? '';
    art.dataset.tone = Math.max(0, categories.findIndex(c => c.id === product.category)) % 4;
    art.append(image);
    $('detail-name').textContent = product.name;
    $('detail-desc').textContent = product.description ?? '';
    const price = $('detail-price');
    price.replaceChildren(node('span', 'new-price', money.format(priceOf(product))));
    if (product.discount > 0) price.append(node('span', 'old-price', money.format(product.price)));
    const list = $('reviews-list');
    list.textContent = 'Загружаем отзывы…';
    try {
        const data = await request('get_reviews', { product_id: product.id });
        if (screen !== detail) return;
        list.replaceChildren();
        if (!Array.isArray(data.reviews) || !data.reviews.length) list.textContent = 'Отзывов пока нет.';
        else for (const review of data.reviews) {
            if (!review || typeof review !== 'object') continue;
            const rating = Math.max(0, Math.min(5, Math.trunc(Number(review.rating) || 0)));
            const item = node('div', 'review-item');
            item.append(node('div', 'review-user', (review.user ?? '') + ' ' + '★'.repeat(rating)), node('p', 'review-text', review.text));
            list.append(item);
        }
    } catch {
        if (screen === detail) list.textContent = 'Отзывы временно недоступны.';
    }
}

function changeQty(id, difference) {
    if (submitting || !getProduct(id)) return;
    const qty = Math.max(0, Math.min(99, (cart.get(id) ?? 0) + difference));
    if (qty) cart.set(id, qty);
    else cart.delete(id);
    saveStorage('tg_shop_cart', Object.fromEntries(cart));
    if (modal !== 'cart') notify('Букет добавлен в корзину');
    tg?.HapticFeedback?.impactOccurred('light');
    renderCart();
    if (difference > 0) pulse($('cart-count'));
}

function renderCart() {
    const items = lineItems();
    const count = items.reduce((sum, { qty }) => sum + qty, 0);
    $('cart-count').textContent = count;
    visible($('cart-count'), count > 0);
    visible($('cart-total-block'), count > 0);
    visible($('open-checkout'), count > 0);
    visible($('promo-input').parentElement, count > 0);
    $('cart-total-price').textContent = money.format(total());
    $('open-checkout').textContent = 'Оформить · ' + money.format(total());
    $('open-checkout').disabled = promoPending || submitting || catalogState !== 'ready';
    const list = $('cart-items');
    list.replaceChildren();
    if (catalogState === 'error') {
        list.append(node('p', 'review-text', 'Не удалось обновить каталог.'), button('Повторить', 'btn-secondary retry-button', () => loadCatalog({ fresh: true })));
    }
    if (!items.length) list.append(node('p', '', catalogState === 'ready' ? 'Корзина пока пуста.' : 'Корзина появится после загрузки каталога.'));
    if (catalogState === 'ready' && items.length < cart.size) list.append(node('p', 'review-text', 'Некоторые ранее добавленные позиции сейчас недоступны.'));
    for (const { product, qty } of items) {
        const row = node('div', 'cart-item');
        const info = node('div');
        info.append(node('h4', '', product.name), node('div', 'new-price', money.format(priceOf(product) * qty)));
        const controls = node('div', 'action-btns');
        const minus = button('−', '', () => changeQty(product.id, -1));
        const plus = button('+', '', () => changeQty(product.id, 1));
        minus.setAttribute('aria-label', 'Уменьшить количество: ' + product.name);
        plus.setAttribute('aria-label', 'Увеличить количество: ' + product.name);
        plus.disabled = qty >= 99;
        controls.append(minus, node('span', '', qty), plus);
        row.append(info, controls);
        list.append(row);
    }
}

function openModal(next) {
    if (submitting) return;
    if (!modal && next) modalTrigger = document.activeElement;
    modal = next;
    for (const id of ['cart', 'checkout', 'admin']) visible($(id + '-modal'), id === modal);
    for (const element of [$('main-header'), ...Object.values(views).map($)]) element.inert = Boolean(modal);
    document.body.classList.toggle('modal-open', Boolean(modal));
    if (modal) $(modal + '-modal').querySelector('.close-btn').focus();
    else modalTrigger?.focus();
    updateBackButton();
}

async function findPromo(code) {
    const data = await request('check_promo', { code }, true);
    const discount = Number(data.discount);
    return data.status === 'success' && Number.isFinite(discount) && discount > 0 && discount <= 100 ? { code, discount } : undefined;
}

$('apply-promo-btn').onclick = async () => {
    const code = $('promo-input').value.trim();
    if (promoPending) return;
    if (!code) {
        promo = undefined;
        renderCart();
        notify('Введите промокод');
        return;
    }
    promoPending = true;
    $('apply-promo-btn').disabled = true;
    renderCart();
    try {
        const updated = await findPromo(code);
        if ($('promo-input').value.trim() !== code) return;
        promo = updated;
        notify(promo ? 'Промокод применён · скидка ' + promo.discount + '%' : 'Промокод не действует');
    } catch {
        notify('Не удалось проверить промокод');
    } finally {
        promoPending = false;
        $('apply-promo-btn').disabled = false;
        renderCart();
    }
};
$('promo-input').oninput = () => {
    if (promo && $('promo-input').value.trim() !== promo.code) {
        promo = undefined;
        renderCart();
    }
};

$('order-form').onsubmit = async event => {
    event.preventDefault();
    if (submitting || promoPending || catalogState !== 'ready' || !lineItems().length) return;
    if (!demo && (!tg?.initData || !user?.id)) return notify('Для заказа откройте магазин в Telegram.');
    const name = $('client-name').value.trim();
    const phone = $('client-phone').value.trim();
    if (!name) return notify('Укажите имя');
    if (!/^\+?[\d\s().-]+$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, ''))) return notify('Проверьте номер телефона');
    const items = lineItems().map(({ product, qty }) => ({ id: product.id, name: product.name, price: priceOf(product), qty }));
    const payload = { name, phone, items, total: total(), promo_code: promo?.code, tg_user_id: user?.id };
    const signature = JSON.stringify(payload);
    if (orderRequest?.signature !== signature) {
        orderRequest = { signature, id: globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2) };
    }
    submitting = true;
    $('submit-order').disabled = true;
    $('close-checkout').disabled = true;
    $('submit-order').textContent = 'Отправляем…';
    try {
        const result = await request('create_order', { ...payload, request_id: orderRequest.id });
        cart.clear();
        saveStorage('tg_shop_cart', {});
        orderRequest = undefined;
        promo = undefined;
        $('order-form').reset();
        $('promo-input').value = '';
        submitting = false;
        openModal(null);
        navigate({ name: 'home' });
        renderCart();
        const confirmation = demo ? 'Демо-заказ принят' : 'Заказ принят';
        notify(result.order_id ? confirmation + ' · № ' + result.order_id : confirmation);
    } catch (error) {
        if (['PRICE_CHANGED', 'INVALID_PROMO', 'ITEM_UNAVAILABLE'].includes(error.code)) {
            if (promo) promo = await findPromo(promo.code).catch(() => undefined);
            await loadCatalog({ fresh: true });
            submitting = false;
            openModal('cart');
            renderCart();
            const messages = {
                PRICE_CHANGED: 'Цена изменилась. Проверьте сумму в корзине.',
                INVALID_PROMO: 'Промокод больше не действует. Проверьте сумму в корзине.',
                ITEM_UNAVAILABLE: 'Некоторые букеты стали недоступны. Проверьте состав корзины.'
            };
            notify(messages[error.code]);
        } else {
            notify('Подтверждение не получено. Корзина сохранена.');
        }
    } finally {
        submitting = false;
        $('submit-order').disabled = false;
        $('close-checkout').disabled = false;
        $('submit-order').textContent = 'Подтвердить заказ';
    }
};

$('search-input').oninput = event => {
    const query = event.target.value;
    navigate(query.trim() ? { name: 'list', title: 'Поиск', query } : { name: 'home', query }, false);
};
$('browse-all').onclick = () => {
    $('catalog-title').focus({ preventScroll: true });
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    $('home-catalog').scrollIntoView({ behavior, block: 'start' });
};
$('fav-btn').onclick = () => navigate({ name: 'favorites' });
$('cart-icon').onclick = () => { renderCart(); openModal('cart'); };
$('open-checkout').onclick = () => { if (lineItems().length && !promoPending) openModal('checkout'); };
$('close-cart').onclick = goBack;
$('close-checkout').onclick = goBack;
$('btn-add-to-cart-detail').onclick = () => changeQty(screen.product.id, 1);
$('btn-fav-detail').onclick = () => toggleFavorite(screen.product.id);
for (const id of ['back-to-categories', 'back-from-details', 'back-from-fav']) $(id).onclick = goBack;
for (const id of ['cart', 'checkout', 'admin']) $(id + '-modal').onclick = event => {
    if (event.target === event.currentTarget) goBack();
};
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal) goBack();
    if (event.key !== 'Tab' || !modal) return;
    const focusable = [...$(modal + '-modal').querySelectorAll('button, input, textarea, select, a[href]')]
        .filter(element => !element.disabled && element.getClientRects().length);
    if (!focusable.length) return;
    const edge = event.shiftKey ? focusable[0] : focusable.at(-1);
    if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? focusable.at(-1) : focusable[0]).focus();
    }
});

tg?.ready?.();
tg?.expand?.();
if (tg?.isVersionAtLeast?.('6.1')) {
    tg.setHeaderColor?.(tg.isVersionAtLeast('6.9') ? '#f8f3ed' : 'bg_color');
    tg.setBackgroundColor?.('#f8f3ed');
}
if (tg?.initData && !tg.isFullscreen && tg.isVersionAtLeast?.('8.0')) {
    try {
        tg.requestFullscreen?.();
    } catch {
        // The mini app remains expanded if the client rejects fullscreen.
    }
}
tg?.BackButton?.onClick(goBack);
if (tg?.initData && user?.id) request('register_user', { tg_id: user.id, first_name: user.first_name, username: user.username }).catch(() => {});
if (demo) $('page-title').after(node('span', 'demo-label', 'Демо'));
loadCatalog();
renderCart();

function setupAdmin() {
    visible($('admin-btn'), true);
    if (config.spreadsheetExportUrl) {
        $('admin-export').href = config.spreadsheetExportUrl;
        visible($('admin-export'), true);
    }
    $('admin-btn').onclick = () => {
        openModal('admin');
        renderAdminCatalog();
        loadOrders();
    };
    $('close-admin').onclick = goBack;
    for (const tab of document.querySelectorAll('.admin-tab')) tab.onclick = () => {
        for (const other of document.querySelectorAll('.admin-tab')) other.classList.toggle('active', other === tab);
        for (const panel of document.querySelectorAll('.admin-tab-content')) visible(panel, panel.id === tab.dataset.tab);
    };

    async function run(control, operation) {
        if (control.disabled) return;
        control.disabled = true;
        try {
            await operation();
        } catch {
            notify('Сервер не подтвердил операцию.');
        } finally {
            control.disabled = false;
        }
    }

    async function loadOrders() {
        const target = $('admin-orders-list');
        const loading = node('p', '', 'Загружаем заказы…');
        target.replaceChildren(loading);
        try {
            const data = await request('get_orders');
            if (!Array.isArray(data.orders)) throw new Error('Invalid orders');
            if (!target.contains(loading)) return;
            target.replaceChildren();
            let revenue = 0;
            const statuses = ['Новый', 'В работе', 'Выполнен', 'Отменен'];
            const notifications = { pending: 'Уведомление ожидает отправки', sent: 'Уведомление отправлено' };
            for (const order of data.orders) {
                if (order.status !== 'Отменен') revenue += Number(order.total) || 0;
                const card = node('div', 'order-admin-card');
                const orderNumber = order.order_id ? '№ ' + order.order_id : '';
                const targetOrder = order.order_id ? { order_id: order.order_id } : { rowIndex: order.rowIndex };
                const select = node('select');
                select.setAttribute('aria-label', ['Статус заказа', orderNumber].filter(Boolean).join(' '));
                for (const status of new Set([...statuses, order.status].filter(Boolean))) select.add(new Option(status, status));
                select.value = order.status;
                select.onchange = () => run(select, async () => {
                    try {
                        await request('update_order_status', { ...targetOrder, status: select.value });
                        await loadOrders();
                    } catch (error) {
                        select.value = order.status;
                        throw error;
                    }
                });
                const details = [orderNumber, order.date, order.phone, money.format(Number(order.total) || 0), notifications[order.notification_status]];
                card.append(node('h4', '', order.name), node('p', '', details.filter(Boolean).join(' · ')), select);
                target.append(card);
            }
            if (!data.orders.length) target.textContent = 'Заказов пока нет.';
            $('admin-total-orders').textContent = String(data.orders.length);
            $('admin-total-revenue').textContent = money.format(revenue);
        } catch {
            if (target.contains(loading)) target.replaceChildren(node('p', '', 'Не удалось загрузить заказы.'), button('Повторить', 'btn-secondary', loadOrders));
        }
    }

    async function refresh() {
        await loadCatalog();
        if (catalogState === 'ready') renderAdminCatalog();
        else notify('Операция подтверждена. Обновите каталог, чтобы увидеть изменения.');
    }

    function removeButton(action, id, name) {
        const remove = button('Удалить', 'del-btn', () => {
            if (!window.confirm('Удалить «' + name + '»?')) return;
            run(remove, async () => { await request(action, { id }); await refresh(); });
        });
        return remove;
    }

    const productForm = $('admin-add-product-form');
    const categoryForm = $('admin-add-category-form');
    const fields = { id: 'edit-prod-id', name: 'new-prod-name', description: 'new-prod-desc', price: 'new-prod-price',
        discount: 'new-prod-discount', image: 'new-prod-img', category: 'new-prod-cat' };

    function edit(product = {}) {
        for (const [key, id] of Object.entries(fields)) $(id).value = product[key] ?? (key === 'discount' ? 0 : '');
        $('admin-save-btn').textContent = product.id ? 'Обновить' : 'Сохранить';
        visible(productForm, true);
        $('new-prod-name').focus();
    }

    function renderAdminCatalog() {
        const selected = $('new-prod-cat').value;
        $('new-prod-cat').replaceChildren(...categories.map(c => new Option(c.name, c.id)));
        if (categories.some(c => c.id === selected)) $('new-prod-cat').value = selected;
        $('admin-products-list').replaceChildren(...products.map(p => {
            const row = node('div', 'admin-prod-card');
            const actions = node('div');
            actions.append(button('Изменить', 'edit-btn', () => edit(p)), removeButton('delete_product', p.id, p.name));
            row.append(node('div', '', p.name + ' · ' + money.format(p.price)), actions);
            return row;
        }));
        $('admin-categories-list').replaceChildren(...categories.map(c => {
            const row = node('div', 'admin-cat-card');
            row.append(node('span', '', c.name), removeButton('delete_category', c.id, c.name));
            return row;
        }));
    }

    $('btn-show-add-product').onclick = () => edit();
    productForm.onsubmit = event => {
        event.preventDefault();
        const product = Object.fromEntries(Object.entries(fields).map(([key, id]) => [key, $(id).value.trim()]));
        if (!product.name) return notify('Укажите название товара');
        run($('admin-save-btn'), async () => {
            await request(product.id ? 'update_product' : 'add_product', product);
            productForm.reset();
            visible(productForm, false);
            await refresh();
        });
    };
    categoryForm.onsubmit = event => {
        event.preventDefault();
        const name = $('new-cat-name').value.trim();
        if (!name) return notify('Укажите название категории');
        run(categoryForm.querySelector('button'), async () => {
            await request('add_category', { name });
            categoryForm.reset();
            await refresh();
        });
    };
    const broadcast = $('btn-send-broadcast');
    broadcast.onclick = () => {
        const message = $('broadcast-text').value.trim();
        if (!message || !window.confirm('Подтвердить массовую рассылку?')) return;
        run(broadcast, async () => {
            const data = await request('broadcast', { message });
            $('broadcast-text').value = '';
            notify('Сервер подтвердил рассылку: ' + (data.count ?? 0));
        });
    };
}

// This UI shortcut does not confer privileges. The endpoint must authorize every admin action.
if (tg?.initData && config.adminTelegramId && String(user?.id) === String(config.adminTelegramId)) setupAdmin();

