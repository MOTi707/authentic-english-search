// ============================================================
// internationalization.js — 多语言适配（中文 / English / Español）
// 注意：MV3 内容脚本多文件按序拼接加载，跨文件共享的顶层状态
// 必须用 var 声明（let/const 仅限各自文件内可见；function 全局可见）
// ============================================================

var SUPPORTED_UI_LANGS = ['zh', 'en', 'es'];

function detectBrowserUiLang() {
    const lang = (navigator.language || 'en').toLowerCase();
    if (lang.startsWith('zh')) return 'zh';
    if (lang.startsWith('es')) return 'es';
    return 'en';
}

var I18N_DICTIONARY = {
    zh: {
        brandName: "地道英语搜",
        title: "一键指定站点",
        showMore: "显示更多 »",
        showLess: "收起 «",
        searchPlaceholder: "搜索",
        clearSearch: "清空",
        titleShort: "标题",
        exactShort: "精确",
        modernShort: "现代",
        allShort: "全选",
        titleMatch: "标题匹配",
        exactMatch: "精确匹配",
        modernMatch: "现代匹配",
        selectAll: "全选",
        exactTooltip: '精确匹配 ("xxx")',
        modernTooltipPrefix: "只看 {year} 年之后",
        resetFilters: "重置所有过滤条件",
        commonSites: "常用站点",
        moreSites: "更多站点",
        settings: "设置",
        close: "关闭",
        back: "← 返回",
        collapseToggle: "折叠/展开",
        displayMode: "显示模式",
        modeFloating: "悬浮窗",
        modeSidebar: "右侧栏",
        language: "界面语言",
        keywordJump: "关键词跳转",
        modernYearLabel: "现代内容起始年份",
        modernYearTooltip: "只搜索该年份之后的内容",
        addSiteBtn: "+ 添加站点",
        siteNamePlaceholder: "站点名称 (如 CNN)",
        siteDomainPlaceholder: "域名 (如 cnn.com)",
        confirmAdd: "确认添加",
        cancel: "取消",
        removeSite: "删除站点",
        addSiteEmpty: "请输入站点名称和域名",
        addSiteInvalid: "请输入有效的域名（如 cnn.com）",
        addSiteDuplicate: "该站点域名已存在"
    },
    en: {
        brandName: "Authentic English",
        title: "Quick Site Search",
        showMore: "Show More »",
        showLess: "Show Less «",
        searchPlaceholder: "Search",
        clearSearch: "Clear",
        titleShort: "Title",
        exactShort: "Exact",
        modernShort: "Modern",
        allShort: "All",
        titleMatch: "Title",
        exactMatch: "Exact",
        modernMatch: "Modern",
        selectAll: "All",
        exactTooltip: 'Exact match ("xxx")',
        modernTooltipPrefix: "Since {year}",
        resetFilters: "Reset filters",
        commonSites: "Featured",
        moreSites: "More sites",
        settings: "Settings",
        close: "Close",
        back: "← Back",
        collapseToggle: "Collapse/Expand",
        displayMode: "Display mode",
        modeFloating: "Floating",
        modeSidebar: "Sidebar",
        language: "Language",
        keywordJump: "Keyword jump",
        modernYearLabel: "Modern filter since",
        modernYearTooltip: "Only show results after this year",
        addSiteBtn: "+ Add site",
        siteNamePlaceholder: "Site name (e.g. CNN)",
        siteDomainPlaceholder: "Domain (e.g. cnn.com)",
        confirmAdd: "Add",
        cancel: "Cancel",
        removeSite: "Remove site",
        addSiteEmpty: "Please enter both name and domain",
        addSiteInvalid: "Please enter a valid domain (e.g. cnn.com)",
        addSiteDuplicate: "This domain already exists"
    },
    es: {
        brandName: "Inglés Auténtico",
        title: "Búsqueda rápida",
        showMore: "Ver más »",
        showLess: "Ocultar «",
        searchPlaceholder: "Buscar",
        clearSearch: "Limpiar",
        titleShort: "Título",
        exactShort: "Exacto",
        modernShort: "Moderno",
        allShort: "Todo",
        titleMatch: "Título",
        exactMatch: "Exacto",
        modernMatch: "Reciente",
        selectAll: "Todo",
        exactTooltip: 'Coincidencia exacta ("xxx")',
        modernTooltipPrefix: "Desde {year}",
        resetFilters: "Restablecer filtros",
        commonSites: "Destacados",
        moreSites: "Más sitios",
        settings: "Ajustes",
        close: "Cerrar",
        back: "← Volver",
        collapseToggle: "Contraer/Expandir",
        displayMode: "Modo de vista",
        modeFloating: "Flotante",
        modeSidebar: "Lateral",
        language: "Idioma",
        keywordJump: "Salto a palabra",
        modernYearLabel: "Filtrar desde el año",
        modernYearTooltip: "Solo mostrar resultados desde este año",
        addSiteBtn: "+ Añadir sitio",
        siteNamePlaceholder: "Nombre (ej. CNN)",
        siteDomainPlaceholder: "Dominio (ej. cnn.com)",
        confirmAdd: "Añadir",
        cancel: "Cancelar",
        removeSite: "Eliminar sitio",
        addSiteEmpty: "Introduce nombre y dominio",
        addSiteInvalid: "Introduce un dominio válido (ej. cnn.com)",
        addSiteDuplicate: "Este dominio ya existe"
    }
};

var uiLang = detectBrowserUiLang();
var isChinese = uiLang === 'zh';
var i18n = { ...I18N_DICTIONARY[uiLang] };

function applyUiLanguage(lang) {
    const resolved = SUPPORTED_UI_LANGS.includes(lang) ? lang : detectBrowserUiLang();
    uiLang = resolved;
    isChinese = resolved === 'zh';
    i18n = { ...I18N_DICTIONARY[resolved] };
    return resolved;
}
