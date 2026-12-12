// ============================================================
// sites.js — 站点数据 / 共享状态 / storage 持久化 / 图标缓存
// ============================================================

// 2. 站点数据
var defaultPrimarySites = [
    { name: "The Economist", domain: "economist.com" },
    { name: "BBC", domain: "bbc.com" },
    { name: "Sixth Tone", domain: "sixthtone.com" },
    { name: "SCMP", domain: "scmp.com" }
];

var defaultSecondarySites = [
    { name: "NYT", domain: "nytimes.com" },
    { name: "Reuters", domain: "reuters.com" },
    { name: "Reddit", domain: "reddit.com" },
    { name: "Quora", domain: "quora.com" },
    { name: "Wiki", domain: "en.wikipedia.org" },
    { name: "YouTube", domain: "youtube.com" },
    { name: "Kyiv Post", domain: "kyivpost.com" },
    { name: "The Moscow Times", domain: "themoscowtimes.com" }
];

var primarySites = [...defaultPrimarySites];
var secondarySites = [...defaultSecondarySites];
var customSites = [];

// 2.5 站点布局与设置持久化（chrome.storage.sync）
var dragSrcDomain = null;
var dragSrcContainer = null;
var panelExpanded = true;
var sidebarExpanded = true;
var uiMode = 'sidebar'; // 'sidebar' | 'floating'
var keywordJumpEnabled = true;
var modernYear = 2020;

async function getSettingWithFallback(key) {
    try {
        const syncRes = await chrome.storage.sync.get(key);
        if (syncRes[key] !== undefined) return syncRes[key];
        const localRes = await chrome.storage.local.get(key);
        if (localRes[key] !== undefined) {
            chrome.storage.sync.set({ [key]: localRes[key] }).catch(() => {});
            return localRes[key];
        }
    } catch (e) {}
    return undefined;
}

async function loadPanelState() {
    const val = await getSettingWithFallback('panelExpanded');
    if (typeof val === 'boolean') panelExpanded = val;
}

function savePanelState() {
    try {
        chrome.storage.sync.set({ panelExpanded: panelExpanded });
    } catch (e) {}
}

async function loadSidebarState() {
    const val = await getSettingWithFallback('sidebarExpanded');
    if (typeof val === 'boolean') sidebarExpanded = val;
}

function saveSidebarState() {
    try {
        chrome.storage.sync.set({ sidebarExpanded: sidebarExpanded });
    } catch (e) {}
}

async function loadUiModeSetting() {
    const val = await getSettingWithFallback('uiMode');
    if (val === 'floating' || val === 'sidebar') uiMode = val;
}

function saveUiModeSetting() {
    try {
        chrome.storage.sync.set({ uiMode: uiMode });
    } catch (e) {}
}

async function loadUiLangSetting() {
    const val = await getSettingWithFallback('uiLang');
    if (SUPPORTED_UI_LANGS.includes(val)) {
        applyUiLanguage(val);
    } else {
        applyUiLanguage(detectBrowserUiLang());
        saveUiLangSetting();
    }
}

function saveUiLangSetting() {
    try {
        chrome.storage.sync.set({ uiLang: uiLang });
    } catch (e) {}
}

async function loadKeywordJumpSetting() {
    const val = await getSettingWithFallback('keywordJumpEnabled');
    if (typeof val === 'boolean') keywordJumpEnabled = val;
}

function saveKeywordJumpSetting() {
    try {
        chrome.storage.sync.set({ keywordJumpEnabled: keywordJumpEnabled });
    } catch (e) {}
}

async function loadModernYearSetting() {
    const val = await getSettingWithFallback('modernYear');
    const y = parseInt(val, 10);
    const thisYear = new Date().getFullYear();
    if (y && y >= 1990 && y <= thisYear) {
        modernYear = y;
    }
}

function saveModernYearSetting() {
    try {
        chrome.storage.sync.set({ modernYear: modernYear });
    } catch (e) {}
}

function isCustomSite(domain) {
    return customSites.some(s => s.domain === domain);
}

function getAllSites() {
    return [...primarySites, ...secondarySites, ...customSites];
}

async function loadCustomSites() {
    try {
        const result = await chrome.storage.sync.get('customSites');
        if (result.customSites && Array.isArray(result.customSites)) {
            customSites = result.customSites;
        }
    } catch (e) {}
}

function saveCustomSites() {
    try {
        chrome.storage.sync.set({ customSites: customSites });
    } catch (e) {}
}

function addCustomSite(name, domain) {
    const trimmedName = name.trim();
    const cleanedDomain = domain.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    if (!trimmedName || !cleanedDomain) return { ok: false, reason: 'empty' };
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleanedDomain)) return { ok: false, reason: 'invalid' };
    if (getAllSites().some(s => s.domain.toLowerCase() === cleanedDomain)) {
        return { ok: false, reason: 'duplicate' };
    }
    customSites.push({ name: trimmedName, domain: cleanedDomain });
    saveCustomSites();
    saveSiteOrder();
    return { ok: true };
}

function removeCustomSite(domain) {
    const removeByDomain = (arr) => {
        const idx = arr.findIndex(s => s.domain === domain);
        if (idx !== -1) arr.splice(idx, 1);
    };
    removeByDomain(customSites);
    removeByDomain(primarySites);
    removeByDomain(secondarySites);
    saveCustomSites();
    saveSiteOrder();
    try {
        chrome.storage.local.remove(`site_icon_${domain}`);
    } catch (e) {}
}

async function loadSiteOrder() {
    try {
        const result = await chrome.storage.sync.get(['siteLayout', 'primarySitesOrder', 'secondarySitesOrder']);
        if (result.siteLayout && Array.isArray(result.siteLayout.primary) && Array.isArray(result.siteLayout.secondary)) {
            const siteByDomain = new Map();
            [...defaultPrimarySites, ...defaultSecondarySites, ...customSites].forEach(s => {
                if (!siteByDomain.has(s.domain)) siteByDomain.set(s.domain, s);
            });
            const placed = new Set();
            const pickSites = (domains) => (domains || [])
                .map(d => siteByDomain.get(d))
                .filter(s => s && !placed.has(s.domain) && (placed.add(s.domain), true));

            primarySites = pickSites(result.siteLayout.primary);
            secondarySites = pickSites(result.siteLayout.secondary);
            const remainingCustom = pickSites(result.siteLayout.custom);

            defaultPrimarySites.forEach(s => { if (!placed.has(s.domain)) { primarySites.push(s); placed.add(s.domain); } });
            defaultSecondarySites.forEach(s => { if (!placed.has(s.domain)) { secondarySites.push(s); placed.add(s.domain); } });
            customSites.forEach(s => { if (!placed.has(s.domain)) { remainingCustom.push(s); placed.add(s.domain); } });

            // customSites 数组仅保留仍在自定义区未移入一级/二级的站点用于列表展示；
            // 为保持“自定义站点可删除”的语义，保留完整 customSites 列表用于管理，容器内按 layout 过滤
            customContainerSites = remainingCustom;
            return;
        }

        // 兼容旧版仅保存排序的存储结构
        if (result.primarySitesOrder && Array.isArray(result.primarySitesOrder)) {
            const orderMap = {};
            result.primarySitesOrder.forEach((domain, i) => orderMap[domain] = i);
            primarySites.sort((a, b) => (orderMap[a.domain] ?? 999) - (orderMap[b.domain] ?? 999));
        }
        if (result.secondarySitesOrder && Array.isArray(result.secondarySitesOrder)) {
            const orderMap = {};
            result.secondarySitesOrder.forEach((domain, i) => orderMap[domain] = i);
            secondarySites.sort((a, b) => (orderMap[a.domain] ?? 999) - (orderMap[b.domain] ?? 999));
        }
        customContainerSites = [...customSites];
    } catch (e) {
        customContainerSites = [...customSites];
    }
}

var customContainerSites = [];

function saveSiteOrder() {
    try {
        chrome.storage.sync.set({
            siteLayout: {
                primary: primarySites.map(s => s.domain),
                secondary: secondarySites.map(s => s.domain),
                custom: customContainerSites.map(s => s.domain)
            }
        });
    } catch (e) {}
}

// 3. 核心功能：带 Base64 本地缓存的图标加载
async function loadIconWithCache(domain, imgElement) {
    const cacheKey = `site_icon_${domain}`;
    try {
        const cached = await chrome.storage.local.get(cacheKey);
        if (cached[cacheKey]) {
            imgElement.src = cached[cacheKey];
            return;
        }
    } catch (e) {}
    const defaultUrl = `https://www.google.com/s2/favicons?sz=32&domain=${domain}`;
    imgElement.src = defaultUrl;
    try {
        const response = await fetch(defaultUrl);
        if (!response.ok) return;
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64data = reader.result;
            if (typeof base64data === 'string' && base64data.startsWith('data:image/')) {
                try { chrome.storage.local.set({ [cacheKey]: base64data }); } catch (e) {}
            }
        };
        reader.readAsDataURL(blob);
    } catch (error) {}
}
