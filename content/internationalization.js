// ============================================================
// internationalization.js — 多语言适配（国际化）
// 注意：MV3 内容脚本多文件按序拼接加载，跨文件共享的顶层状态
// 必须用 var 声明（let/const 仅限各自文件内可见；function 全局可见）
// ============================================================
var isChinese = navigator.language.toLowerCase().includes('zh');
var i18n = {
    title: isChinese ? "一键指定站点" : "Quick Site Search",
    showMore: isChinese ? "显示更多 »" : "Show More »",
    showLess: isChinese ? "收起 «" : "Show Less «",
    searchPlaceholder: isChinese ? "搜索" : "Search",
    addSiteEmpty: isChinese ? "请输入站点名称和域名" : "Please enter both name and domain",
    addSiteInvalid: isChinese ? "请输入有效的域名（如 cnn.com）" : "Please enter a valid domain (e.g. cnn.com)",
    addSiteDuplicate: isChinese ? "该站点域名已存在" : "This domain already exists",
    resultHighlight: isChinese ? "结果页高亮" : "Result highlight",
    displayMode: isChinese ? "显示模式" : "Display mode",
    modeFloating: isChinese ? "悬浮窗" : "Floating",
    modeSidebar: isChinese ? "右侧栏" : "Sidebar",
    moreSites: isChinese ? "更多站点" : "More sites",
    titleMatch: isChinese ? "标题匹配" : "Title match",
    modernMatch: isChinese ? "现代匹配" : "Modern match",
    preciseMatch: isChinese ? "精准匹配" : "Precise match",
    resetFilters: isChinese ? "重置所有过滤条件" : "Reset filters",
    clearSearch: isChinese ? "清空" : "Clear",
    back: isChinese ? "← 返回" : "← Back",
    commonSites: isChinese ? "常用站点" : "Featured"
};
