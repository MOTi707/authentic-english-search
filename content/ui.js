// ============================================================
// ui.js — 面板 UI（Google 右侧栏新风格模式 + 经典悬浮模式）/ 初始化
// 依赖：internationalization.js → sites.js → search.js（按 manifest 顺序先加载）
// ============================================================

function loadExtensionIcon(imgEl) {
    const iconUrl = chrome.runtime.getURL('icons/icon128.png');
    fetch(iconUrl)
        .then(r => r.blob())
        .then(blob => { imgEl.src = URL.createObjectURL(blob); })
        .catch(() => { imgEl.src = iconUrl; });
}

function getContainerArr(container) {
    return container === 'primary'
        ? primarySites
        : container === 'secondary'
            ? secondarySites
            : customContainerSites;
}

function moveSiteData(fromContainer, toContainer, fromDomain, toDomain) {
    const fromArr = getContainerArr(fromContainer);
    const toArr = getContainerArr(toContainer);
    const fromIdx = fromArr.findIndex(s => s.domain === fromDomain);
    if (fromIdx === -1) return false;
    const toIdx = toDomain ? toArr.findIndex(s => s.domain === toDomain) : toArr.length;
    if (toDomain && toIdx === -1) return false;
    const [moved] = fromArr.splice(fromIdx, 1);
    const insertIdx = (fromContainer === toContainer && toDomain && fromIdx < toIdx) ? toIdx - 1 : toIdx;
    toArr.splice(insertIdx, 0, moved);
    saveSiteOrder();
    dragSrcDomain = null;
    dragSrcContainer = null;
    return true;
}

function createSiteBtnDOM(site, container, rootEl, onMoved, extraClass) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = extraClass ? `site-search-btn ${extraClass}` : 'site-search-btn';
    btn.dataset.domain = site.domain;
    btn.dataset.dragContainer = container;
    btn.draggable = true;
    btn.title = `${site.name} (${site.domain})`;

    if (site.domain.toLowerCase() === getActiveSiteDomain()) {
        btn.classList.add('site-active');
    }

    btn.addEventListener('dragstart', (e) => {
        dragSrcDomain = site.domain;
        dragSrcContainer = container;
        btn.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
    });
    btn.addEventListener('dragend', () => {
        btn.classList.remove('dragging');
        rootEl.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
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
        if (moveSiteData(dragSrcContainer, container, dragSrcDomain, site.domain)) {
            onMoved();
        }
    });

    const icon = document.createElement('img');
    icon.className = 'site-icon';
    loadIconWithCache(site.domain, icon);
    btn.appendChild(icon);

    const text = document.createElement('span');
    text.className = 'site-btn-label';
    text.innerText = site.name;
    btn.appendChild(text);

    if (isCustomSite(site.domain)) {
        const delBtn = document.createElement('span');
        delBtn.className = 'site-delete-btn';
        delBtn.innerText = '×';
        delBtn.title = i18n.removeSite;
        btn.appendChild(delBtn);
    }
    return btn;
}

function bindEmptyDropTarget(el, targetContainer, canAccept, onMoved) {
    el.addEventListener('dragover', (e) => {
        if (!dragSrcDomain || !canAccept()) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    });
    el.addEventListener('drop', (e) => {
        if (!dragSrcDomain || !canAccept()) return;
        if (e.target.closest('.site-search-btn[data-domain]')) return;
        e.preventDefault();
        if (moveSiteData(dragSrcContainer, targetContainer, dragSrcDomain, null)) {
            onMoved();
        }
    });
}

function createSwitchRow(labelText, toggleId, initialOn, onChange) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const label = document.createElement('span');
    label.className = 'setting-label';
    label.innerText = labelText;
    const toggle = document.createElement('button');
    toggle.type = 'button';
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
}

function createDisplayModeRow(onModeChange) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const label = document.createElement('span');
    label.className = 'setting-label';
    label.innerText = i18n.displayMode;

    const segment = document.createElement('div');
    segment.className = 'aes-mode-segment';

    const makeOption = (modeVal, text) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'aes-mode-opt' + (uiMode === modeVal ? ' aes-mode-active' : '');
        btn.innerText = text;
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (uiMode === modeVal) return;
            uiMode = modeVal;
            saveUiModeSetting();
            onModeChange(modeVal);
        });
        return btn;
    };

    segment.appendChild(makeOption('floating', i18n.modeFloating));
    segment.appendChild(makeOption('sidebar', i18n.modeSidebar));
    row.appendChild(label);
    row.appendChild(segment);
    return row;
}

function createLanguageRow(onLangChange) {
    const row = document.createElement('div');
    row.className = 'setting-row aes-lang-row';
    const label = document.createElement('span');
    label.className = 'setting-label';
    label.innerText = `🌐 ${i18n.language}`;

    const segment = document.createElement('div');
    segment.className = 'aes-mode-segment aes-lang-segment';

    const makeOption = (langCode, text) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'aes-mode-opt' + (uiLang === langCode ? ' aes-mode-active' : '');
        btn.innerText = text;
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (uiLang === langCode) return;
            applyUiLanguage(langCode);
            saveUiLangSetting();
            onLangChange(langCode);
        });
        return btn;
    };

    segment.appendChild(makeOption('zh', '简体中文'));
    segment.appendChild(makeOption('en', 'English'));
    segment.appendChild(makeOption('es', 'Español'));
    row.appendChild(label);
    row.appendChild(segment);
    return row;
}

function createSettingsBody({ onModeChange, onLangChange, onSitesChanged }) {
    const wrap = document.createElement('div');
    wrap.className = 'aes-settings-body';

    // 显示模式 & 界面语言
    wrap.appendChild(createDisplayModeRow(onModeChange));
    wrap.appendChild(createLanguageRow(onLangChange));

    // 关键词跳转开关
    wrap.appendChild(createSwitchRow(
        i18n.keywordJump,
        'site-search-keyword-toggle',
        keywordJumpEnabled,
        (next) => {
            keywordJumpEnabled = next;
            saveKeywordJumpSetting();
        }
    ));

    // 现代内容起始年份
    const modernRow = document.createElement('div');
    modernRow.className = 'setting-row';
    const modernLabel = document.createElement('span');
    modernLabel.className = 'setting-label';
    modernLabel.innerText = i18n.modernYearLabel;
    const modernInput = document.createElement('input');
    modernInput.type = 'number';
    modernInput.className = 'site-search-input modern-year-input';
    modernInput.min = '1990';
    modernInput.max = String(new Date().getFullYear());
    modernInput.value = String(modernYear);
    modernInput.title = i18n.modernYearTooltip;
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
    wrap.appendChild(modernRow);

    // + 添加站点按钮
    const addSiteBtn = document.createElement('button');
    addSiteBtn.type = 'button';
    addSiteBtn.className = 'site-search-btn toggle-btn';
    addSiteBtn.innerText = i18n.addSiteBtn;
    addSiteBtn.id = 'site-search-add-btn';
    wrap.appendChild(addSiteBtn);

    // 添加站点表单
    const addForm = document.createElement('div');
    addForm.className = 'add-site-form';
    addForm.style.display = 'none';
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'site-search-input';
    nameInput.placeholder = i18n.siteNamePlaceholder;
    const domainInput = document.createElement('input');
    domainInput.type = 'text';
    domainInput.className = 'site-search-input';
    domainInput.placeholder = i18n.siteDomainPlaceholder;
    const addFormError = document.createElement('div');
    addFormError.className = 'add-site-error';
    addFormError.style.display = 'none';
    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'site-search-btn toggle-btn';
    confirmBtn.innerText = i18n.confirmAdd;
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'site-search-btn';
    cancelBtn.innerText = i18n.cancel;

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
            renderCustomSitesList();
            onSitesChanged();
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

    addSiteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isFormHidden = addForm.style.display === 'none';
        addForm.style.display = isFormHidden ? 'flex' : 'none';
        if (isFormHidden) {
            clearFormError();
            nameInput.focus();
        }
    });
    confirmBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        submitAddSiteForm();
    });
    cancelBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        cancelAddSiteForm();
    });

    addForm.appendChild(nameInput);
    addForm.appendChild(domainInput);
    addForm.appendChild(addFormError);
    const formBtns = document.createElement('div');
    formBtns.className = 'form-btn-group';
    formBtns.appendChild(confirmBtn);
    formBtns.appendChild(cancelBtn);
    addForm.appendChild(formBtns);
    wrap.appendChild(addForm);

    const customList = document.createElement('div');
    customList.id = 'site-search-custom-list';
    wrap.appendChild(customList);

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
            delBtn.type = 'button';
            delBtn.className = 'custom-site-del-btn';
            delBtn.innerText = '×';
            delBtn.title = i18n.removeSite;
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                removeCustomSite(site.domain);
                const cIdx = customContainerSites.findIndex(s => s.domain === site.domain);
                if (cIdx !== -1) customContainerSites.splice(cIdx, 1);
                renderCustomSitesList();
                onSitesChanged();
            });
            row.appendChild(delBtn);
            customList.appendChild(row);
        });
    };

    renderCustomSitesList();
    return { element: wrap, renderCustomSitesList };
}

// ============================================================
// 模式一：经典悬浮面板
// ============================================================
function createFloatingPanel(openSettingsOnMount = false) {
    if (document.getElementById('site-search-floating-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'site-search-floating-panel';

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

    const collapsedIcon = document.createElement('img');
    collapsedIcon.className = 'panel-collapsed-icon';
    loadExtensionIcon(collapsedIcon);
    panel.appendChild(collapsedIcon);

    const title = document.createElement('div');
    title.className = 'panel-title';
    title.innerText = i18n.title;
    panel.appendChild(title);

    const refreshAllButtons = () => {
        renderSiteButtons();
        renderSecondaryCustomButtons();
        settingsCtrl.renderCustomSitesList();
    };

    const renderSiteButtons = () => {
        panel.querySelectorAll('.site-search-btn[data-drag-container="primary"]').forEach(b => b.remove());
        primarySites.forEach(s => panel.insertBefore(createSiteBtnDOM(s, 'primary', panel, refreshAllButtons), searchInput));
        moreContainer.querySelectorAll('.site-search-btn[data-drag-container="secondary"]').forEach(b => b.remove());
        const refNode = moreContainer.querySelector('[data-drag-container="custom"]') || settingsBtn;
        secondarySites.forEach(s => moreContainer.insertBefore(createSiteBtnDOM(s, 'secondary', panel, refreshAllButtons), refNode));
    };

    const renderSecondaryCustomButtons = () => {
        moreContainer.querySelectorAll('[data-drag-container="custom"]').forEach(b => b.remove());
        customContainerSites.forEach(s => moreContainer.insertBefore(createSiteBtnDOM(s, 'custom', panel, refreshAllButtons), settingsBtn));
    };

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'site-search-input';
    searchInput.placeholder = i18n.searchPlaceholder;
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleNewSearch(searchInput.value.trim());
    });

    primarySites.forEach(site => panel.appendChild(createSiteBtnDOM(site, 'primary', panel, refreshAllButtons)));
    panel.appendChild(searchInput);

    // 横向按钮组：标题 | 精确 | 现代 | 全选
    const btnGroup = document.createElement('div');
    btnGroup.className = 'btn-group';

    const titleBtn = document.createElement('button');
    titleBtn.className = 'site-search-btn title-search-btn';
    titleBtn.innerText = i18n.titleShort;
    if (isTitleSearchActive()) titleBtn.classList.add('time-filter-active');

    const exactBtn = document.createElement('button');
    exactBtn.className = 'site-search-btn exact-match-btn';
    exactBtn.innerText = i18n.exactShort;
    exactBtn.title = i18n.exactTooltip;
    if (isExactMatchActive()) exactBtn.classList.add('time-filter-active');

    const modernBtn = document.createElement('button');
    modernBtn.className = 'site-search-btn modern-content-btn';
    modernBtn.innerText = i18n.modernShort;
    if (isTimeFilterActive()) modernBtn.classList.add('time-filter-active');

    const allBtn = document.createElement('button');
    allBtn.className = 'site-search-btn select-all-btn';
    allBtn.innerText = i18n.allShort;

    btnGroup.appendChild(titleBtn);
    btnGroup.appendChild(exactBtn);
    btnGroup.appendChild(modernBtn);
    btnGroup.appendChild(allBtn);
    panel.appendChild(btnGroup);

    // 二级菜单
    const moreContainer = document.createElement('div');
    moreContainer.id = 'more-sites-container';
    secondarySites.forEach(site => moreContainer.appendChild(createSiteBtnDOM(site, 'secondary', panel, refreshAllButtons)));
    customContainerSites.forEach(site => moreContainer.appendChild(createSiteBtnDOM(site, 'custom', panel, refreshAllButtons)));

    bindEmptyDropTarget(panel, 'primary', () => primarySites.length === 0, refreshAllButtons);
    bindEmptyDropTarget(moreContainer, 'secondary', () => secondarySites.length === 0, refreshAllButtons);

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'site-search-btn toggle-btn';
    settingsBtn.id = 'site-search-settings-btn';
    settingsBtn.innerText = i18n.settings;
    moreContainer.appendChild(settingsBtn);

    // 设置悬浮页
    const settingsPanel = document.createElement('div');
    settingsPanel.id = 'site-search-settings-panel';

    const settingsHeader = document.createElement('div');
    settingsHeader.className = 'settings-header';
    const settingsTitle = document.createElement('span');
    settingsTitle.className = 'settings-title';
    settingsTitle.innerText = i18n.settings;
    const settingsCloseBtn = document.createElement('button');
    settingsCloseBtn.className = 'settings-close-btn';
    settingsCloseBtn.innerText = '×';
    settingsCloseBtn.title = i18n.close;
    settingsCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        settingsPanel.classList.remove('settings-visible');
    });
    settingsHeader.appendChild(settingsTitle);
    settingsHeader.appendChild(settingsCloseBtn);
    settingsPanel.appendChild(settingsHeader);

    const settingsCtrl = createSettingsBody({
        onModeChange: () => mountActiveUI(true),
        onLangChange: () => mountActiveUI(true),
        onSitesChanged: () => {
            renderSiteButtons();
            renderSecondaryCustomButtons();
        }
    });
    settingsPanel.appendChild(settingsCtrl.element);
    panel.appendChild(settingsPanel);

    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'site-search-btn toggle-btn';
    toggleBtn.innerText = i18n.showMore;
    toggleBtn.id = 'site-search-toggle-btn';
    panel.appendChild(toggleBtn);
    panel.appendChild(moreContainer);

    if (!panelExpanded) {
        panel.classList.add('panel-collapsed');
    }
    if (openSettingsOnMount) {
        panelExpanded = true;
        panel.classList.remove('panel-collapsed');
        settingsPanel.classList.add('settings-visible');
    }

    panel.addEventListener('click', (e) => {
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
            const isVisible = settingsPanel.classList.toggle('settings-visible');
            if (isVisible) {
                moreContainer.style.display = 'none';
                toggleBtn.innerText = i18n.showMore;
                settingsCtrl.renderCustomSitesList();
            }
            return;
        }
        if (e.target.closest('.site-delete-btn')) {
            const delSiteBtn = e.target.closest('.site-search-btn');
            if (delSiteBtn && delSiteBtn.dataset.domain) {
                const domain = delSiteBtn.dataset.domain;
                removeCustomSite(domain);
                const cIdx = customContainerSites.findIndex(s => s.domain === domain);
                if (cIdx !== -1) customContainerSites.splice(cIdx, 1);
                refreshAllButtons();
            }
            return;
        }
        if (e.target.closest('.title-search-btn')) { toggleTitleSearch(); return; }
        if (e.target.closest('.exact-match-btn')) { toggleExactMatch(); return; }
        if (e.target.closest('.modern-content-btn')) { toggleTimeFilter(); return; }
        if (e.target.closest('.select-all-btn')) { toggleSelectAll(); return; }

        const siteBtn = e.target.closest('.site-search-btn');
        if (siteBtn && siteBtn.dataset.domain) appendSiteToSearch(siteBtn.dataset.domain);
    });

    document.body.appendChild(panel);
}

// ============================================================
// 模式二：Google 右侧栏新风格模式（嵌入式 + 粘性吸顶 + 内切设置页）
// ============================================================
var sidebarPositionCleanup = null;

function canMountSidebar() {
    return window.innerWidth >= 1120
        && !!document.getElementById('rcnt')
        && !!document.getElementById('center_col');
}

function positionSidebarHost(rhsHost, anchorEl) {
    if (!rhsHost || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const panelWidth = rhsHost.offsetWidth || 380;
    const anchorRight = Math.min(rect.right, rect.left + 660);
    const desiredLeft = Math.round(anchorRight + 180);
    const maxLeft = Math.max(20, window.innerWidth - panelWidth - 24);
    const left = Math.min(desiredLeft, maxLeft);
    const initialDocTop = Math.max(84, Math.round(rect.top + window.scrollY));
    const currentTop = Math.max(84, initialDocTop - window.scrollY);
    rhsHost.style.left = `${left}px`;
    rhsHost.style.top = `${currentTop}px`;
}

function createSidebarPanel(openSettingsOnMount = false) {
    if (document.getElementById('site-search-sidebar-panel')) return;
    if (!canMountSidebar()) {
        createFloatingPanel(openSettingsOnMount);
        return;
    }

    const rcnt = document.getElementById('rcnt');
    const centerCol = document.getElementById('center_col');
    const existingRhs = document.getElementById('rhs');

    const panel = document.createElement('aside');
    panel.id = 'site-search-sidebar-panel';
    panel.setAttribute('aria-label', i18n.title);

    // ---- 顶栏 Header ----
    const header = document.createElement('div');
    header.className = 'aes-sb-header';

    const brand = document.createElement('div');
    brand.className = 'aes-sb-brand';
    const brandIcon = document.createElement('img');
    brandIcon.className = 'aes-sb-logo';
    loadExtensionIcon(brandIcon);
    const brandTitle = document.createElement('span');
    brandTitle.className = 'aes-sb-title';
    brandTitle.innerText = i18n.brandName;
    brand.appendChild(brandIcon);
    brand.appendChild(brandTitle);

    const headerActions = document.createElement('div');
    headerActions.className = 'aes-sb-actions';

    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = 'aes-icon-btn';
    settingsBtn.title = i18n.settings;
    settingsBtn.innerText = '⚙';

    const collapseBtn = document.createElement('button');
    collapseBtn.type = 'button';
    collapseBtn.className = 'aes-icon-btn';
    collapseBtn.title = i18n.collapseToggle;

    headerActions.appendChild(settingsBtn);
    headerActions.appendChild(collapseBtn);
    header.appendChild(brand);
    header.appendChild(headerActions);
    panel.appendChild(header);

    // ---- 主视图（搜索 + 过滤 + 2列网格 + 原地展开） ----
    const mainView = document.createElement('div');
    mainView.className = 'aes-sb-main';

    // 搜索框（自动回显当前纯净词条 + 清空按钮）
    const searchWrap = document.createElement('div');
    searchWrap.className = 'aes-search-wrap';
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'site-search-input aes-sb-search-input';
    searchInput.placeholder = i18n.searchPlaceholder;
    searchInput.value = getHighlightKeyword();

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'aes-search-clear';
    clearBtn.innerText = '×';
    clearBtn.title = i18n.clearSearch;
    clearBtn.style.display = searchInput.value ? 'flex' : 'none';

    searchInput.addEventListener('input', () => {
        clearBtn.style.display = searchInput.value ? 'flex' : 'none';
    });
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleNewSearch(searchInput.value.trim());
    });
    clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        searchInput.value = '';
        clearBtn.style.display = 'none';
        searchInput.focus();
    });

    searchWrap.appendChild(searchInput);
    searchWrap.appendChild(clearBtn);
    mainView.appendChild(searchWrap);

    // 过滤药丸条：[ 标题匹配 ] [ 精确匹配 ] [ 现代匹配 ] [ 全选 ] [ ↺ ]
    const filterBar = document.createElement('div');
    filterBar.className = 'aes-filter-bar';

    const titleChip = document.createElement('button');
    titleChip.type = 'button';
    titleChip.className = 'aes-chip title-search-btn';
    titleChip.innerText = i18n.titleMatch;
    if (isTitleSearchActive()) titleChip.classList.add('time-filter-active');

    const exactChip = document.createElement('button');
    exactChip.type = 'button';
    exactChip.className = 'aes-chip exact-match-btn';
    exactChip.innerText = i18n.exactMatch;
    exactChip.title = i18n.exactTooltip;
    if (isExactMatchActive()) exactChip.classList.add('time-filter-active');

    const modernChip = document.createElement('button');
    modernChip.type = 'button';
    modernChip.className = 'aes-chip modern-content-btn';
    modernChip.innerText = i18n.modernMatch;
    modernChip.title = i18n.modernTooltipPrefix.replace('{year}', String(modernYear));
    if (isTimeFilterActive()) modernChip.classList.add('time-filter-active');

    const preciseChip = document.createElement('button');
    preciseChip.type = 'button';
    preciseChip.className = 'aes-chip select-all-btn';
    preciseChip.innerText = i18n.selectAll;
    if (isTitleSearchActive() && isTimeFilterActive()) preciseChip.classList.add('time-filter-active');

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'aes-chip aes-reset-btn';
    resetBtn.innerText = '↺';
    resetBtn.title = i18n.resetFilters;

    filterBar.appendChild(titleChip);
    filterBar.appendChild(exactChip);
    filterBar.appendChild(modernChip);
    filterBar.appendChild(preciseChip);
    filterBar.appendChild(resetBtn);
    mainView.appendChild(filterBar);

    // 常用站点标签 + 2 列网格
    const primaryLabel = document.createElement('div');
    primaryLabel.className = 'aes-section-label';
    primaryLabel.innerText = i18n.commonSites;
    mainView.appendChild(primaryLabel);

    const primaryGrid = document.createElement('div');
    primaryGrid.className = 'aes-sites-grid';
    mainView.appendChild(primaryGrid);

    // 更多站点（直接展开展示，不显示折叠按钮）
    const secondaryLabel = document.createElement('div');
    secondaryLabel.className = 'aes-section-label aes-secondary-label';
    secondaryLabel.innerText = i18n.moreSites;
    mainView.appendChild(secondaryLabel);

    const secondaryGrid = document.createElement('div');
    secondaryGrid.className = 'aes-sites-grid';
    mainView.appendChild(secondaryGrid);

    const renderSidebarGrids = () => {
        primaryGrid.innerHTML = '';
        primarySites.forEach(s => {
            primaryGrid.appendChild(createSiteBtnDOM(s, 'primary', panel, renderSidebarGrids, 'aes-grid-btn'));
        });
        secondaryGrid.innerHTML = '';
        secondarySites.forEach(s => {
            secondaryGrid.appendChild(createSiteBtnDOM(s, 'secondary', panel, renderSidebarGrids, 'aes-grid-btn'));
        });
        customContainerSites.forEach(s => {
            secondaryGrid.appendChild(createSiteBtnDOM(s, 'custom', panel, renderSidebarGrids, 'aes-grid-btn'));
        });
        const hasExtra = secondarySites.length + customContainerSites.length > 0;
        secondaryLabel.style.display = hasExtra ? 'block' : 'none';
    };

    bindEmptyDropTarget(primaryGrid, 'primary', () => primarySites.length === 0, renderSidebarGrids);
    bindEmptyDropTarget(secondaryGrid, 'secondary', () => secondarySites.length === 0, renderSidebarGrids);

    panel.appendChild(mainView);

    // ---- 右侧栏内部切换的设置视图 ----
    const settingsView = document.createElement('div');
    settingsView.className = 'aes-sb-settings';
    settingsView.style.display = 'none';

    const settingsHeader = document.createElement('div');
    settingsHeader.className = 'aes-sb-settings-header';
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'aes-back-btn';
    backBtn.innerText = i18n.back;
    const settingsTitle = document.createElement('span');
    settingsTitle.className = 'aes-sb-settings-title';
    settingsTitle.innerText = i18n.settings;
    settingsHeader.appendChild(backBtn);
    settingsHeader.appendChild(settingsTitle);
    settingsView.appendChild(settingsHeader);

    const settingsCtrl = createSettingsBody({
        onModeChange: () => mountActiveUI(true),
        onLangChange: () => mountActiveUI(true),
        onSitesChanged: renderSidebarGrids
    });
    settingsView.appendChild(settingsCtrl.element);
    panel.appendChild(settingsView);

    let inSettingsView = false;
    const setSettingsView = (show) => {
        inSettingsView = show;
        if (show) {
            sidebarExpanded = true;
            mainView.style.display = 'none';
            settingsView.style.display = 'flex';
            header.style.display = 'none';
            settingsCtrl.renderCustomSitesList();
        } else {
            settingsView.style.display = 'none';
            header.style.display = 'flex';
            mainView.style.display = sidebarExpanded ? 'flex' : 'none';
            renderSidebarGrids();
        }
    };

    const syncCollapseUI = () => {
        collapseBtn.innerText = sidebarExpanded ? '▴' : '▾';
        if (!inSettingsView) {
            mainView.style.display = sidebarExpanded ? 'flex' : 'none';
        }
        panel.classList.toggle('aes-sb-collapsed', !sidebarExpanded);
    };

    collapseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sidebarExpanded = !sidebarExpanded;
        saveSidebarState();
        syncCollapseUI();
    });
    settingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setSettingsView(true);
    });
    backBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setSettingsView(false);
        syncCollapseUI();
    });

    panel.addEventListener('click', (e) => {
        if (e.target.closest('.site-delete-btn')) {
            const delSiteBtn = e.target.closest('.site-search-btn');
            if (delSiteBtn && delSiteBtn.dataset.domain) {
                const domain = delSiteBtn.dataset.domain;
                removeCustomSite(domain);
                const cIdx = customContainerSites.findIndex(s => s.domain === domain);
                if (cIdx !== -1) customContainerSites.splice(cIdx, 1);
                renderSidebarGrids();
                settingsCtrl.renderCustomSitesList();
            }
            return;
        }
        if (e.target.closest('.title-search-btn')) { toggleTitleSearch(); return; }
        if (e.target.closest('.exact-match-btn')) { toggleExactMatch(); return; }
        if (e.target.closest('.modern-content-btn')) { toggleTimeFilter(); return; }
        if (e.target.closest('.select-all-btn')) { toggleSelectAll(); return; }
        if (e.target.closest('.aes-reset-btn')) { resetSearchFilters(); return; }

        const siteBtn = e.target.closest('.site-search-btn');
        if (siteBtn && siteBtn.dataset.domain) appendSiteToSearch(siteBtn.dataset.domain);
    });

    renderSidebarGrids();
    syncCollapseUI();
    if (openSettingsOnMount) {
        setSettingsView(true);
    }

    // 挂载到 Google 右侧栏（仅当原生 #rhs 有可见高度时插到其顶部；否则锚定结果区右侧留出适中空白）
    if (existingRhs && existingRhs.offsetHeight > 40) {
        panel.classList.add('aes-sb-in-rhs');
        existingRhs.prepend(panel);
    } else {
        const rhsHost = document.createElement('div');
        rhsHost.id = 'site-search-rhs-host';
        rhsHost.className = 'aes-rhs-host';
        rhsHost.appendChild(panel);
        document.body.appendChild(rhsHost);

        const updatePos = () => positionSidebarHost(rhsHost, document.getElementById('rso') || centerCol);
        updatePos();
        requestAnimationFrame(updatePos);

        const onScrollOrResize = () => updatePos();
        window.addEventListener('scroll', onScrollOrResize, { passive: true });
        window.addEventListener('resize', onScrollOrResize, { passive: true });
        sidebarPositionCleanup = () => {
            window.removeEventListener('scroll', onScrollOrResize);
            window.removeEventListener('resize', onScrollOrResize);
        };
    }
}

// ============================================================
// 挂载与生命周期管理
// ============================================================
function unmountAllPanels() {
    if (sidebarPositionCleanup) {
        sidebarPositionCleanup();
        sidebarPositionCleanup = null;
    }
    document.getElementById('site-search-floating-panel')?.remove();
    document.getElementById('site-search-sidebar-panel')?.remove();
    document.getElementById('site-search-rhs-host')?.remove();
}

function mountActiveUI(openSettingsOnMount = false) {
    unmountAllPanels();
    if (!isAllSearchTab()) return;
    if (uiMode === 'sidebar') {
        createSidebarPanel(openSettingsOnMount);
    } else {
        createFloatingPanel(openSettingsOnMount);
    }
}

// 8. 初始化
async function init() {
    await loadCustomSites();
    await loadSiteOrder();
    await loadPanelState();
    await loadSidebarState();
    await loadUiModeSetting();
    await loadUiLangSetting();
    await loadKeywordJumpSetting();
    await loadModernYearSetting();
    mountActiveUI();
    enableAutoHighlight();
    enableShortcut();

    const syncPanelWithTab = () => {
        const hasActive = document.getElementById('site-search-floating-panel')
            || document.getElementById('site-search-sidebar-panel');
        if (!isAllSearchTab()) {
            if (hasActive) unmountAllPanels();
            return;
        }
        if (!hasActive) mountActiveUI();
    };

    let domTimer = null;
    const scheduleSync = () => {
        if (domTimer) clearTimeout(domTimer);
        domTimer = setTimeout(syncPanelWithTab, 250);
    };

    const observer = new MutationObserver(scheduleSync);
    observer.observe(document.body, { childList: true });
    const rcntParent = document.getElementById('rcnt')?.parentElement;
    if (rcntParent && rcntParent !== document.body) {
        observer.observe(rcntParent, { childList: true });
    }

    window.addEventListener('popstate', scheduleSync);
    window.navigation?.addEventListener('navigatesuccess', scheduleSync);
    document.addEventListener('click', (e) => {
        if (e.target.closest('[role="navigation"], #hdtb')) {
            setTimeout(syncPanelWithTab, 250);
        }
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        if (uiMode !== 'sidebar' || !isAllSearchTab()) return;
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            const shouldUseSidebar = canMountSidebar();
            const hasSidebar = !!document.getElementById('site-search-sidebar-panel');
            if (shouldUseSidebar !== hasSidebar) {
                mountActiveUI();
            }
        }, 200);
    });
}

init().catch(console.error);
