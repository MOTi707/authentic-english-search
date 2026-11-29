// ============================================================
// search.js — 状态检测 / 查询切换 / 搜索执行 / 高亮 / 快捷键
// ============================================================

// ============================================================
// 辅助：site: 操作符的提取 / 重建 / 移除（兼容手动输入的 (site:A OR site:B) 组合）
// 注意：域名正则必须排除括号，否则组合查询 "site:scmp.com)" 中的 ")" 会被吞进域名
// ============================================================
function extractSiteDomains(q) {
    const matches = (q || '').match(/site:([^\s"()]+)/gi) || [];
    return matches.map(m => m.replace(/site:/i, ''));
}

function buildSitePart(domains) {
    if (!domains || !domains.length) return '';
    if (domains.length === 1) return `site:${domains[0]}`;
    return '(' + domains.map(d => `site:${d}`).join(' OR ') + ')';
}

// 从查询中完整移除 site: 限制，保留其余关键词（不会误删英文单词 "or" 与 "-site:" 排除写法）
function stripSiteFilters(q) {
    return (q || '')
        .replace(/(^|[\s(])\s*\(?\s*site:[^\s"()]+(?:\s+OR\s+site:[^\s"()]+)*\s*\)?/gi, '$1')
        .replace(/\(\s*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

// 统一提交搜索表单并同步 tbs 时间过滤参数
function submitSearchForm(searchBox, tbsValue) {
    const form = searchBox.closest('form');
    if (!form) {
        searchBox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
        return;
    }
    const existingTbs = form.querySelector('input[name="tbs"]');
    const resolvedTbs = tbsValue === undefined
        ? new URLSearchParams(window.location.search).get('tbs')
        : tbsValue;
    if (resolvedTbs) {
        if (existingTbs) {
            existingTbs.value = resolvedTbs;
        } else {
            const i = document.createElement('input');
            i.type = 'hidden';
            i.name = 'tbs';
            i.value = resolvedTbs;
            form.appendChild(i);
        }
    } else if (existingTbs) {
        existingTbs.remove();
    }
    form.submit();
}

// 4. 状态检测逻辑
function getTimeFilterTbs() {
    return `cdr:1,cd_min:1/1/${modernYear}`;
}

function isTimeFilterActive() {
    const urlParams = new URLSearchParams(window.location.search);
    const host = window.location.host;
    if (host.includes('google')) return urlParams.get('tbs') === getTimeFilterTbs();
    return false;
}

// 读取当前 URL 中已激活的 site: 域名（与"现代"按钮同色高亮选中站点用）
function getActiveSiteDomain() {
    const urlParams = new URLSearchParams(window.location.search);
    const q = urlParams.get('q') || '';
    const m = q.match(/site:([^\s"()]+)/i);
    return m ? m[1].toLowerCase() : null;
}

// 读取当前 URL 中所有已激活的 site: 域名（组合搜索高亮用）
function getActiveSiteDomains() {
    const urlParams = new URLSearchParams(window.location.search);
    const q = urlParams.get('q') || '';
    const matches = q.match(/site:([^\s"()]+)/gi) || [];
    return matches.map(m => m.replace(/site:/i, '').toLowerCase());
}

// 修改起始年份后，将已激活的 URL 过滤参数同步为新年份（不触发跳转）
function applyModernYearToUrl() {
    const url = new URL(window.location.href);
    const tbs = url.searchParams.get('tbs');
    if (tbs && tbs.startsWith('cdr:1,cd_min:')) {
        url.searchParams.set('tbs', getTimeFilterTbs());
        window.history.replaceState(null, '', url.toString());
    }
    const modernBtn = document.querySelector('.modern-content-btn');
    if (modernBtn) {
        modernBtn.classList.toggle('time-filter-active', isTimeFilterActive());
    }
}

function isTitleSearchActive() {
    const searchBox = document.querySelector('textarea[name="q"], input[name="q"]');
    if (searchBox && /intitle:/i.test(searchBox.value)) return true;
    const urlParams = new URLSearchParams(window.location.search);
    const q = urlParams.get('q') || '';
    return /intitle:/i.test(q);
}

// 6. 切换逻辑
function toggleSelectAll() {
    const titleActive = isTitleSearchActive();
    const timeActive = isTimeFilterActive();
    const searchBox = document.querySelector('textarea[name="q"], input[name="q"]');
    if (!searchBox) return;
    
    const url = new URL(window.location.href);
    const val = searchBox.value.trim();
    const sitePart = buildSitePart(extractSiteDomains(val));
    let core = stripSiteFilters(val).replace(/intitle:/gi, '').trim();
    
    if (titleActive && timeActive) {
        // 全部关闭
        url.searchParams.delete('tbs');
    } else {
        // 全部开启
        if (core && /\s/.test(core) && !/^".+"$/.test(core)) core = `"${core}"`;
        if (core) core = `intitle:${core}`;
        url.searchParams.set('tbs', getTimeFilterTbs());
    }
    
    url.searchParams.set('q', [core, sitePart].filter(Boolean).join(' '));
    window.location.href = url.toString();
}

function toggleTimeFilter() {
    const url = new URL(window.location.href);
    const isActive = isTimeFilterActive();
    isActive ? url.searchParams.delete('tbs') : url.searchParams.set('tbs', getTimeFilterTbs());
    window.location.href = url.toString();
}

function toggleTitleSearch() {
    const searchBox = document.querySelector('textarea[name="q"], input[name="q"]');
    if (!searchBox) return;
    const val = searchBox.value.trim();
    if (!val) return;
    
    const sitePart = buildSitePart(extractSiteDomains(val));
    let core = stripSiteFilters(val).replace(/intitle:/gi, '').trim();
    
    if (!/intitle:/i.test(val) && core) {
        if (/\s/.test(core) && !/^".+"$/.test(core)) core = `"${core}"`;
        core = `intitle:${core}`;
    }
    
    searchBox.value = [core, sitePart].filter(Boolean).join(' ');
    submitSearchForm(searchBox);
}

// 7. 执行搜索逻辑
function handleNewSearch(newKeyword) {
    if (!newKeyword) return;
    const searchBox = document.querySelector('textarea[name="q"], input[name="q"]');
    if (!searchBox) return;

    const sitePart = buildSitePart(extractSiteDomains(searchBox.value));
    const titleActive = document.querySelector('.title-search-btn')?.classList.contains('time-filter-active');

    let nextQuery = newKeyword;
    if (titleActive) {
        const quoted = /\s/.test(nextQuery) && !/^".+"$/.test(nextQuery) ? `"${nextQuery}"` : nextQuery;
        nextQuery = `intitle:${quoted}`;
    }
    if (sitePart) nextQuery = `${nextQuery} ${sitePart}`;

    searchBox.value = nextQuery;
    submitSearchForm(searchBox);
}

function appendSiteToSearch(domain) {
    const searchBox = document.querySelector('textarea[name="q"], input[name="q"]');
    if (!searchBox) return;
    const val = stripSiteFilters(searchBox.value);
    searchBox.value = val ? `${val} site:${domain}` : `site:${domain}`;
    submitSearchForm(searchBox);
}

function resetSearchFilters() {
    const searchBox = document.querySelector('textarea[name="q"], input[name="q"]');
    const url = new URL(window.location.href);
    const raw = searchBox ? searchBox.value : (url.searchParams.get('q') || '');
    const core = stripSiteFilters(raw).replace(/intitle:/gi, '').trim();
    url.searchParams.delete('tbs');
    if (core) {
        url.searchParams.set('q', core);
    } else {
        url.searchParams.delete('q');
    }
    window.location.href = url.toString();
}

// 8b. 快捷键与高亮
function enableShortcut() {
    document.addEventListener('keydown', (e) => {
        if (e.altKey && e.key.toLowerCase() === 'm') {
            e.preventDefault();
            const floating = document.getElementById('site-search-floating-panel');
            if (floating) {
                panelExpanded = !panelExpanded;
                floating.classList.toggle('panel-collapsed', !panelExpanded);
                savePanelState();
                return;
            }
            const sidebar = document.getElementById('site-search-sidebar-panel');
            if (sidebar) {
                const collapseBtn = sidebar.querySelector('.aes-sb-actions .aes-icon-btn:last-child');
                if (collapseBtn) collapseBtn.click();
            }
        }
    });
}

function getHighlightKeyword() {
    const searchBox = document.querySelector('textarea[name="q"], input[name="q"]');
    const raw = searchBox ? searchBox.value : (new URLSearchParams(window.location.search).get('q') || '');
    return stripSiteFilters(raw).replace(/intitle:/gi, '').replace(/^"|"$/g, '').trim();
}

function applyResultHighlight() {
    if (typeof CSS === 'undefined' || !CSS.highlights) return;
    if (!resultHighlightEnabled) {
        CSS.highlights.delete('aes-keyword');
        return;
    }
    const rso = document.getElementById('rso');
    const query = getHighlightKeyword();
    if (!rso || !query) {
        CSS.highlights.delete('aes-keyword');
        return;
    }

    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const startBound = /^[A-Za-z0-9_]/.test(query) ? '(?<![A-Za-z0-9_])' : '';
    const endBound = /[A-Za-z0-9_]$/.test(query) ? '(?![A-Za-z0-9_])' : '';
    const regex = new RegExp(`${startBound}${escaped}${endBound}`, 'gi');

    const walker = document.createTreeWalker(rso, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const parent = node.parentElement;
            if (!parent) return NodeFilter.FILTER_REJECT;
            const tag = parent.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT') {
                return NodeFilter.FILTER_REJECT;
            }
            return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
    });

    const ranges = [];
    let current;
    while ((current = walker.nextNode())) {
        regex.lastIndex = 0;
        let match;
        while ((match = regex.exec(current.nodeValue)) !== null) {
            const range = new Range();
            range.setStart(current, match.index);
            range.setEnd(current, match.index + match[0].length);
            ranges.push(range);
        }
    }

    if (ranges.length) {
        CSS.highlights.set('aes-keyword', new Highlight(...ranges));
    } else {
        CSS.highlights.delete('aes-keyword');
    }
}

function enableResultHighlight() {
    applyResultHighlight();
    const rso = document.getElementById('rso');
    if (!rso) return;
    let timer = null;
    const rsoObserver = new MutationObserver(() => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(applyResultHighlight, 200);
    });
    rsoObserver.observe(rso, { childList: true, subtree: true });
}

function enableAutoHighlight() {
    document.addEventListener('click', function(e) {
        if (!keywordJumpEnabled) return;
        const targetLink = e.target.closest('a');
        // 仅作用于搜索结果区（#rso）内的链接，避免干扰页面其他链接
        if (targetLink && targetLink.href && targetLink.href.startsWith('http') && targetLink.closest('#rso')) {
            const query = getHighlightKeyword();
            if (query && !targetLink.href.includes(':~:text=')) {
                const encoded = encodeURIComponent(query);
                const suffix = targetLink.href.includes('#') ? `:~:text=${encoded}` : `#:~:text=${encoded}`;
                targetLink.href = `${targetLink.href}${suffix}`;
            }
        }
    }, true); 
}
