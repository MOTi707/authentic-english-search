// ============================================================
// background.js — MV3 Service Worker（划词右键直搜菜单）
// ============================================================

const DEFAULT_PRIMARY_SITES = [
    { name: "The Economist", domain: "economist.com" },
    { name: "BBC", domain: "bbc.com" },
    { name: "Sixth Tone", domain: "sixthtone.com" },
    { name: "SCMP", domain: "scmp.com" }
];

const DEFAULT_SECONDARY_SITES = [
    { name: "NYT", domain: "nytimes.com" },
    { name: "Reuters", domain: "reuters.com" },
    { name: "Reddit", domain: "reddit.com" },
    { name: "Quora", domain: "quora.com" },
    { name: "Wiki", domain: "en.wikipedia.org" },
    { name: "YouTube", domain: "youtube.com" },
    { name: "Kyiv Post", domain: "kyivpost.com" },
    { name: "The Moscow Times", domain: "themoscowtimes.com" }
];

const MENU_ROOT_ID = "aes-root";
const MENU_SITE_PREFIX = "aes-site:";

let rebuildQueue = Promise.resolve();

const MENU_ROOT_TITLES = {
    zh: "地道英语搜快捷搜索",
    en: "Authentic English Quick Search",
    es: "Búsqueda rápida en inglés"
};

function detectBrowserUiLang() {
    const lang = (chrome.i18n?.getUILanguage?.() || navigator.language || "en").toLowerCase();
    if (lang.startsWith("zh")) return "zh";
    if (lang.startsWith("es")) return "es";
    return "en";
}

async function getUiLang() {
    try {
        const syncRes = await chrome.storage.sync.get("uiLang");
        if (MENU_ROOT_TITLES[syncRes.uiLang]) return syncRes.uiLang;
        const localRes = await chrome.storage.local.get("uiLang");
        if (MENU_ROOT_TITLES[localRes.uiLang]) return localRes.uiLang;
    } catch (e) {}
    return detectBrowserUiLang();
}

async function getPrimarySites() {
    try {
        const { siteLayout, primarySitesOrder, customSites } = await chrome.storage.sync.get([
            "siteLayout",
            "primarySitesOrder",
            "customSites"
        ]);
        const siteByDomain = new Map();
        [...DEFAULT_PRIMARY_SITES, ...DEFAULT_SECONDARY_SITES, ...(Array.isArray(customSites) ? customSites : [])].forEach(s => {
            if (s && s.domain && !siteByDomain.has(s.domain)) {
                siteByDomain.set(s.domain, s);
            }
        });

        if (siteLayout && Array.isArray(siteLayout.primary)) {
            return siteLayout.primary.map(d => siteByDomain.get(d)).filter(Boolean);
        }

        const primary = [...DEFAULT_PRIMARY_SITES];
        if (Array.isArray(primarySitesOrder)) {
            const orderMap = {};
            primarySitesOrder.forEach((d, i) => { orderMap[d] = i; });
            primary.sort((a, b) => (orderMap[a.domain] ?? 999) - (orderMap[b.domain] ?? 999));
        }
        return primary;
    } catch (e) {
        return [...DEFAULT_PRIMARY_SITES];
    }
}

async function getModernYear() {
    const thisYear = new Date().getFullYear();
    try {
        const syncRes = await chrome.storage.sync.get("modernYear");
        let raw = syncRes.modernYear;
        if (raw === undefined) {
            const localRes = await chrome.storage.local.get("modernYear");
            raw = localRes.modernYear;
        }
        const y = parseInt(raw, 10);
        if (y && y >= 1990 && y <= thisYear) return y;
    } catch (e) {}
    return 2020;
}

async function rebuildContextMenus() {
    const lang = await getUiLang();
    const primarySites = await getPrimarySites();

    await chrome.contextMenus.removeAll();

    chrome.contextMenus.create({
        id: MENU_ROOT_ID,
        title: MENU_ROOT_TITLES[lang] || MENU_ROOT_TITLES.en,
        contexts: ["selection"]
    });

    primarySites.forEach(site => {
        chrome.contextMenus.create({
            id: `${MENU_SITE_PREFIX}${site.domain}`,
            parentId: MENU_ROOT_ID,
            title: site.name,
            contexts: ["selection"]
        });
    });
}

function scheduleRebuild() {
    rebuildQueue = rebuildQueue.then(rebuildContextMenus).catch(() => {});
}

chrome.runtime.onInstalled.addListener(() => {
    scheduleRebuild();
});

chrome.runtime.onStartup.addListener(() => {
    scheduleRebuild();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "sync" && (changes.siteLayout || changes.primarySitesOrder || changes.customSites || changes.uiLang)) {
        scheduleRebuild();
    }
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    const menuId = String(info.menuItemId || "");
    if (!menuId.startsWith(MENU_SITE_PREFIX)) return;

    const cleaned = (info.selectionText || "").replace(/\s+/g, " ").trim();
    if (!cleaned) return;

    const siteDomain = menuId.slice(MENU_SITE_PREFIX.length);
    const query = `${cleaned} site:${siteDomain}`;

    const modernYear = await getModernYear();
    const url = new URL("https://www.google.com/search");
    url.searchParams.set("q", query);
    url.searchParams.set("tbs", `cdr:1,cd_min:1/1/${modernYear}`);

    const createProps = { url: url.toString() };
    if (tab && typeof tab.index === "number") {
        createProps.index = tab.index + 1;
    }
    await chrome.tabs.create(createProps);
});
