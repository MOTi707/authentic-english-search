// ============================================================
// ui.js — 面板 UI（createFloatingPanel）/ 初始化
// 依赖：internationalization.js → sites.js → search.js（按 manifest 顺序先加载）
// 巨型函数按段落用注释分节，后续可按需继续抽成子函数
// ============================================================

// 5. UI 创建逻辑
function createFloatingPanel() {
    if (document.getElementById('site-search-floating-panel')) return;

    // ---- 5.1 面板骨架 ----
    const panel = document.createElement('div');
    panel.id = 'site-search-floating-panel';

    // 缩小面板按钮
    const minimizeBtn = document.createElement('button');
    minimizeBtn.className = 'panel-minimize-btn';
    minimizeBtn.innerText = '−';
    minimizeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        panelExpanded = !panelExpanded;
        panel.classList.toggle('panel-collapsed', !panelExpanded);
        savePanelState();
    });
    panel.appendChild(minimizeBtn);

    // 缩小状态显示的扩展图标（fetch + blob URL 绕过 CSP）
    const collapsedIcon = document.createElement('img');
    collapsedIcon.className = 'panel-collapsed-icon';
    const iconUrl = chrome.runtime.getURL('icons/icon128.png');
    fetch(iconUrl)
        .then(r => r.blob())
        .then(blob => { collapsedIcon.src = URL.createObjectURL(blob); })
        .catch(() => {});
    panel.appendChild(collapsedIcon);

    const title = document.createElement('div');
    title.className = 'panel-title';
    title.innerText = i18n.title;
    panel.appendChild(title);

    // ---- 5.2 站点按钮 DOM 构造（含拖拽） ----
    const createBtnDOM = (site, container) => {
        const isCustom = container === 'custom';
        const btn = document.createElement('button');
        btn.className = 'site-search-btn';
        btn.dataset.domain = site.domain;
        btn.dataset.dragContainer = container;
        btn.draggable = true;

        // 高亮当前选中的站点（与"现代"按钮同色边框）
        if (site.domain.toLowerCase() === getActiveSiteDomain()) {
            btn.classList.add('site-active');
        }

        // 拖拽事件（内置 + 自定义站点均支持，可跨级移动）
        btn.addEventListener('dragstart', (e) => {
            dragSrcDomain = site.domain;
            dragSrcContainer = container;
            btn.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });
        btn.addEventListener('dragend', () => {
            btn.classList.remove('dragging');
            panel.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            dragSrcDomain = null;
            dragSrcContainer = null;
        });
        btn.addEventListener('dragover', (e) => {
            if (!dragSrcDomain) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            btn.classList.add('drag-over');
        });
        btn.addEventListener('dragleave', () => {
            btn.classList.remove('drag-over');
        });
        btn.addEventListener('drop', (e) => {
            e.preventDefault();
            btn.classList.remove('drag-over');
            if (!dragSrcDomain || dragSrcDomain === site.domain) return;
            moveSite(dragSrcContainer, container, dragSrcDomain, site.domain);
        });

        const icon = document.createElement('img');
        icon.className = 'site-icon';
        loadIconWithCache(site.domain, icon);
        btn.appendChild(icon);
        const text = document.createElement('span');
        text.innerText = site.name;
        btn.appendChild(text);

        // 自定义站点添加删除按钮（无论当前位于哪个菜单）
        if (isCustomSite(site.domain)) {
            const delBtn = document.createElement('span');
            delBtn.className = 'site-delete-btn';
            delBtn.innerText = '×';
            delBtn.title = isChinese ? '删除站点' : 'Remove site';
            btn.appendChild(delBtn);
        }
        return btn;
    };

    // ---- 5.3 拖拽移动逻辑 + 按钮重绘 ----
    // 站点拖动逻辑：同级别内部排序 + 一级↔二级↔自定义互相移动
    const getContainerArr = c => c === 'primary' ? primarySites : c === 'secondary' ? secondarySites : customContainerSites;

    const moveSite = (fromContainer, toContainer, fromDomain, toDomain) => {
        const fromArr = getContainerArr(fromContainer);
        const toArr = getContainerArr(toContainer);
        const fromIdx = fromArr.findIndex(s => s.domain === fromDomain);
        if (fromIdx === -1) return;
        const toIdx = toDomain ? toArr.findIndex(s => s.domain === toDomain) : toArr.length;
        if (toDomain && toIdx === -1) return;
        const [moved] = fromArr.splice(fromIdx, 1);
        const insertIdx = (fromContainer === toContainer && toDomain && fromIdx < toIdx) ? toIdx - 1 : toIdx;
        toArr.splice(insertIdx, 0, moved);
        renderSiteButtons();
        renderSecondaryCustomButtons();
        renderCustomSitesList();
        saveSiteOrder();
        dragSrcDomain = null;
        dragSrcContainer = null;
    };

    // 重绘一级/二级站点按钮（保持二级菜单内原有元素顺序）
    const renderSiteButtons = () => {
        panel.querySelectorAll('.site-search-btn[data-drag-container="primary"]').forEach(b => b.remove());
        primarySites.forEach(s => panel.insertBefore(createBtnDOM(s, 'primary'), searchInput));
        moreContainer.querySelectorAll('.site-search-btn[data-drag-container="secondary"]').forEach(b => b.remove());
        const refNode = moreContainer.querySelector('[data-drag-container="custom"]') || settingsBtn;
        secondarySites.forEach(s => moreContainer.insertBefore(createBtnDOM(s, 'secondary'), refNode));
    };

    primarySites.forEach(site => panel.appendChild(createBtnDOM(site, 'primary')));

    // ---- 5.4 搜索输入框 ----
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'site-search-input';
    searchInput.placeholder = i18n.searchPlaceholder;
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleNewSearch(searchInput.value.trim());
    });
    panel.appendChild(searchInput);

    // ---- 5.5 横向按钮组 A|B|C ----
    const btnGroup = document.createElement('div');
    btnGroup.className = 'btn-group';

    // A: 标题限定
    const titleBtn = document.createElement('button');
    titleBtn.className = 'site-search-btn title-search-btn';
    titleBtn.innerText = isChinese ? "标题" : "Title";
    if (isTitleSearchActive()) titleBtn.classList.add('time-filter-active');

    // B: 现代内容
    const modernBtn = document.createElement('button');
    modernBtn.className = 'site-search-btn modern-content-btn';
    modernBtn.innerText = isChinese ? "现代" : "Modern";
    if (isTimeFilterActive()) modernBtn.classList.add('time-filter-active');

    // C: 全选按钮 (永远不高亮，只作为触发器)
    const allBtn = document.createElement('button');
    allBtn.className = 'site-search-btn select-all-btn';
    allBtn.innerText = isChinese ? "全选" : "All";

    btnGroup.appendChild(titleBtn);
    btnGroup.appendChild(modernBtn);
    btnGroup.appendChild(allBtn);
    panel.appendChild(btnGroup);

    // ---- 5.6 二级菜单（moreContainer）骨架 ----
    const moreContainer = document.createElement('div');
    moreContainer.id = 'more-sites-container';
    secondarySites.forEach(site => moreContainer.appendChild(createBtnDOM(site, 'secondary')));

    // 自定义站点（搜索按钮）
    customContainerSites.forEach(site => moreContainer.appendChild(createBtnDOM(site, 'custom')));

    // 允许拖放到空的一级/二级容器
    const bindEmptyDropTarget = (el, targetContainer, canAccept) => {
        el.addEventListener('dragover', (e) => {
            if (!dragSrcDomain || !canAccept()) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });
        el.addEventListener('drop', (e) => {
            if (!dragSrcDomain || !canAccept()) return;
            if (e.target.closest('.site-search-btn[data-domain]')) return;
            e.preventDefault();
            moveSite(dragSrcContainer, targetContainer, dragSrcDomain, null);
        });
    };
    bindEmptyDropTarget(panel, 'primary', () => primarySites.length === 0);
    bindEmptyDropTarget(moreContainer, 'secondary', () => secondarySites.length === 0);

    // 设置按钮（二级菜单底部）
    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'site-search-btn toggle-btn';
    settingsBtn.id = 'site-search-settings-btn';
    settingsBtn.innerText = isChinese ? '设置' : 'Settings';
    moreContainer.appendChild(settingsBtn);

    // ---- 5.7 设置悬浮页 ----
    const settingsPanel = document.createElement('div');
    settingsPanel.id = 'site-search-settings-panel';

    // 头部：标题 + 关闭按钮
    const settingsHeader = document.createElement('div');
    settingsHeader.className = 'settings-header';
    const settingsTitle = document.createElement('span');
    settingsTitle.className = 'settings-title';
    settingsTitle.innerText = isChinese ? '设置' : 'Settings';
    const settingsCloseBtn = document.createElement('button');
    settingsCloseBtn.className = 'settings-close-btn';
    settingsCloseBtn.innerText = '×';
    settingsCloseBtn.title = isChinese ? '关闭' : 'Close';
    settingsCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        settingsPanel.classList.remove('settings-visible');
    });
    settingsHeader.appendChild(settingsTitle);
    settingsHeader.appendChild(settingsCloseBtn);
    settingsPanel.appendChild(settingsHeader);

    // 开关行构造辅助函数
    const createSwitchRow = (labelText, toggleId, initialOn, onChange) => {
        const row = document.createElement('div');
        row.className = 'setting-row';
        const label = document.createElement('span');
        label.className = 'setting-label';
        label.innerText = labelText;
        const toggle = document.createElement('button');
        toggle.className = 'switch-toggle' + (initialOn ? ' switch-on' : '');
        toggle.id = toggleId;
        toggle.setAttribute('role', 'switch');
        toggle.setAttribute('aria-checked', initialOn ? 'true' : 'false');
        let state = initialOn;
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            state = !state;
            toggle.classList.toggle('switch-on', state);
            toggle.setAttribute('aria-checked', state ? 'true' : 'false');
            onChange(state);
        });
        row.appendChild(label);
        row.appendChild(toggle);
        return row;
    };

    // 关键词跳转开关
    settingsPanel.appendChild(createSwitchRow(
        isChinese ? '关键词跳转' : 'Keyword jump',
        'site-search-keyword-toggle',
        keywordJumpEnabled,
        (next) => {
            keywordJumpEnabled = next;
            saveKeywordJumpSetting();
        }
    ));

    // 结果页高亮开关
    settingsPanel.appendChild(createSwitchRow(
        i18n.resultHighlight,
        'site-search-highlight-toggle',
        resultHighlightEnabled,
        (next) => {
            resultHighlightEnabled = next;
            saveResultHighlightSetting();
            applyResultHighlight();
        }
    ));

    // 现代内容起始年份
    const modernRow = document.createElement('div');
    modernRow.className = 'setting-row';
    const modernLabel = document.createElement('span');
    modernLabel.className = 'setting-label';
    modernLabel.innerText = isChinese ? '现代内容起始年份' : 'Modern filter since';
    const modernInput = document.createElement('input');
    modernInput.type = 'number';
    modernInput.className = 'site-search-input modern-year-input';
    modernInput.min = '1990';
    modernInput.max = String(new Date().getFullYear());
    modernInput.value = String(modernYear);
    modernInput.title = isChinese ? '只搜索该年份之后的内容' : 'Only show results after this year';
    modernInput.addEventListener('change', () => {
        const y = parseInt(modernInput.value, 10);
        const thisYear = new Date().getFullYear();
        if (!y || y < 1990 || y > thisYear) {
            modernInput.value = String(modernYear);
            return;
        }
        modernYear = y;
        saveModernYearSetting();
        applyModernYearToUrl();
    });
    modernRow.appendChild(modernLabel);
    modernRow.appendChild(modernInput);
    settingsPanel.appendChild(modernRow);

    // + 添加站点按钮
    const addSiteBtn = document.createElement('button');
    addSiteBtn.className = 'site-search-btn toggle-btn';
    addSiteBtn.innerText = isChinese ? '+ 添加站点' : '+ Add site';
    addSiteBtn.id = 'site-search-add-btn';
    settingsPanel.appendChild(addSiteBtn);

    // 添加站点表单
    const addForm = document.createElement('div');
    addForm.className = 'add-site-form';
    addForm.style.display = 'none';
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'site-search-input';
    nameInput.placeholder = isChinese ? '站点名称 (如 CNN)' : 'Site name (e.g. CNN)';
    const domainInput = document.createElement('input');
    domainInput.type = 'text';
    domainInput.className = 'site-search-input';
    domainInput.placeholder = isChinese ? '域名 (如 cnn.com)' : 'Domain (e.g. cnn.com)';
    const addFormError = document.createElement('div');
    addFormError.className = 'add-site-error';
    addFormError.style.display = 'none';
    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'site-search-btn toggle-btn';
    confirmBtn.innerText = isChinese ? '确认添加' : 'Add';
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'site-search-btn';
    cancelBtn.innerText = isChinese ? '取消' : 'Cancel';

    const clearFormError = () => {
        addFormError.style.display = 'none';
        addFormError.innerText = '';
    };
    const submitAddSiteForm = () => {
        const res = addCustomSite(nameInput.value, domainInput.value);
        if (res.ok) {
            const addedSite = customSites[customSites.length - 1];
            customContainerSites.push(addedSite);
            saveSiteOrder();
            nameInput.value = '';
            domainInput.value = '';
            clearFormError();
            addForm.style.display = 'none';
            renderSecondaryCustomButtons();
            renderCustomSitesList();
        } else {
            const msgMap = {
                empty: i18n.addSiteEmpty,
                invalid: i18n.addSiteInvalid,
                duplicate: i18n.addSiteDuplicate
            };
            addFormError.innerText = msgMap[res.reason] || i18n.addSiteInvalid;
            addFormError.style.display = 'block';
        }
    };
    const cancelAddSiteForm = () => {
        addForm.style.display = 'none';
        nameInput.value = '';
        domainInput.value = '';
        clearFormError();
    };
    [nameInput, domainInput].forEach(input => {
        input.addEventListener('input', clearFormError);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                submitAddSiteForm();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelAddSiteForm();
            }
        });
    });

    addForm.appendChild(nameInput);
    addForm.appendChild(domainInput);
    addForm.appendChild(addFormError);
    const formBtns = document.createElement('div');
    formBtns.className = 'form-btn-group';
    formBtns.appendChild(confirmBtn);
    formBtns.appendChild(cancelBtn);
    addForm.appendChild(formBtns);
    settingsPanel.appendChild(addForm);

    const customList = document.createElement('div');
    customList.id = 'site-search-custom-list';
    settingsPanel.appendChild(customList);

    // 渲染设置页内的自定义站点列表
    const renderCustomSitesList = () => {
        customList.innerHTML = '';
        if (!customSites.length) return;
        customSites.forEach(site => {
            const row = document.createElement('div');
            row.className = 'custom-site-row';
            const icon = document.createElement('img');
            icon.className = 'site-icon';
            loadIconWithCache(site.domain, icon);
            row.appendChild(icon);
            const nameSpan = document.createElement('span');
            nameSpan.className = 'custom-site-name';
            nameSpan.innerText = site.name;
            row.appendChild(nameSpan);
            const domainSpan = document.createElement('span');
            domainSpan.className = 'custom-site-domain';
            domainSpan.innerText = site.domain;
            row.appendChild(domainSpan);
            const delBtn = document.createElement('button');
            delBtn.className = 'custom-site-del-btn';
            delBtn.innerText = '×';
            delBtn.title = isChinese ? '删除站点' : 'Remove site';
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                removeCustomSite(site.domain);
                const cIdx = customContainerSites.findIndex(s => s.domain === site.domain);
                if (cIdx !== -1) customContainerSites.splice(cIdx, 1);
                renderSiteButtons();
                renderSecondaryCustomButtons();
                renderCustomSitesList();
            });
            row.appendChild(delBtn);
            customList.appendChild(row);
        });
    };

    // 渲染二级菜单中的自定义站点搜索按钮（保持在设置按钮之前）
    const renderSecondaryCustomButtons = () => {
        moreContainer.querySelectorAll('[data-drag-container="custom"]').forEach(b => b.remove());
        customContainerSites.forEach(s => moreContainer.insertBefore(createBtnDOM(s, 'custom'), settingsBtn));
    };

    // ---- 5.9 组装与事件委托 ----
    panel.appendChild(settingsPanel);
    renderCustomSitesList();

    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'site-search-btn toggle-btn';
    toggleBtn.innerText = i18n.showMore;
    toggleBtn.id = 'site-search-toggle-btn';
    panel.appendChild(toggleBtn);
    panel.appendChild(moreContainer);

    // 根据初始状态初始化面板
    if (!panelExpanded) {
        panel.classList.add('panel-collapsed');
    }

    // 事件委托
    panel.addEventListener('click', (e) => {
        // 缩小状态下点击展开面板
        if (panel.classList.contains('panel-collapsed')) {
            panelExpanded = true;
            panel.classList.remove('panel-collapsed');
            savePanelState();
            return;
        }
        if (e.target.closest('#site-search-toggle-btn')) {
            const isHidden = moreContainer.style.display === '' || moreContainer.style.display === 'none';
            if (isHidden) settingsPanel.classList.remove('settings-visible');
            moreContainer.style.display = isHidden ? 'flex' : 'none';
            toggleBtn.innerText = isHidden ? i18n.showLess : i18n.showMore;
            return;
        }
        if (e.target.closest('#site-search-settings-btn')) {
            // 打开设置悬浮页时自动收起二级菜单，避免三级面板横向叠加溢出
            const isVisible = settingsPanel.classList.toggle('settings-visible');
            if (isVisible) {
                moreContainer.style.display = 'none';
                toggleBtn.innerText = i18n.showMore;
                renderCustomSitesList();
            }
            return;
        }
        if (e.target.closest('#site-search-add-btn')) {
            const isFormHidden = addForm.style.display === 'none';
            addForm.style.display = isFormHidden ? 'flex' : 'none';
            if (isFormHidden) {
                clearFormError();
                nameInput.focus();
            }
            return;
        }
        if (e.target.closest('.add-site-form .toggle-btn')) {
            submitAddSiteForm();
            return;
        }
        if (e.target.closest('.add-site-form .site-search-btn:not(.toggle-btn)')) {
            cancelAddSiteForm();
            return;
        }
        if (e.target.closest('.site-delete-btn')) {
            // 删除自定义站点
            const delSiteBtn = e.target.closest('.site-search-btn');
            if (delSiteBtn && delSiteBtn.dataset.domain) {
                const domain = delSiteBtn.dataset.domain;
                removeCustomSite(domain);
                const cIdx = customContainerSites.findIndex(s => s.domain === domain);
                if (cIdx !== -1) customContainerSites.splice(cIdx, 1);
                renderSiteButtons();
                renderSecondaryCustomButtons();
                renderCustomSitesList();
            }
            return;
        }

        if (e.target.closest('.title-search-btn')) { toggleTitleSearch(); return; }
        if (e.target.closest('.modern-content-btn')) { toggleTimeFilter(); return; }
        if (e.target.closest('.select-all-btn')) { toggleSelectAll(); return; }

        const siteBtn = e.target.closest('.site-search-btn');
        if (siteBtn && siteBtn.dataset.domain) appendSiteToSearch(siteBtn.dataset.domain);
    });

    document.body.appendChild(panel);
}

// 8. 初始化
async function init() {
    await loadCustomSites();
    await loadSiteOrder();
    await loadPanelState();
    await loadKeywordJumpSetting();
    await loadResultHighlightSetting();
    await loadModernYearSetting();
    createFloatingPanel();
    enableAutoHighlight();
    enableResultHighlight();
    enableShortcut();
    let timeout = null;
    const observer = new MutationObserver(() => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => {
            if (!document.getElementById('site-search-floating-panel')) createFloatingPanel();
        }, 300);
    });
    observer.observe(document.body, { childList: true });
}

init().catch(console.error);
