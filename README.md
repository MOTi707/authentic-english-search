<a id="chinese"></a>

# Authentic English Search - 地道英语搜

> 一键在权威外刊中查询单词/短语的真实用法，告别中式英语。
> **当前版本 v1.41** · 更新于 2026-12-12

<p align="center">
  <a href="#english">
    <img src="https://img.shields.io/badge/English-1a73e8?style=for-the-badge" alt="English" height="36">
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="#chinese">
    <img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-1a73e8?style=for-the-badge" alt="简体中文" height="36">
  </a>
</p>

---

## 解决什么问题？

学英语最大的瓶颈之一，不是词汇量，而是**不知道一个词在真实语境中怎么用**。

词典给的例句往往生硬过时，Google 搜索又淹没在海量无关结果里。你想知道 `compelling` 在《经济学人》里怎么搭配、`break the ice` 在 BBC 报道中出现在什么语境——以前你需要手动输入 `"compelling" site:economist.com`，现在只需**点一下按钮**。

本扩展专为这类需求设计：在 Google 搜索页自动生成右侧栏，让你一键将搜索限定到全球顶级英语刊物，**1 秒内找到地道用法**。

![image.png](assets/image-20261212122548786.png)

---

## 典型使用场景

**场景 1：查单词搭配**
你在写作时不确定 `nuanced` 怎么用地道。在 Google 搜索 `nuanced`，面板出现后点击 **The Economist** → 立刻看到经济学人文章中 `nuanced` 的真实搭配和上下文。

**场景 2：查短语语境**
你想学会 `push the envelope` 这个表达。搜索后点击 **BBC** → 看到 BBC 记者如何在真实报道中使用这个短语。

**场景 3：外刊阅读时划词直搜**
在任意英文网页阅读时遇到不确定的表达，选中词组 → 右键 **「地道英语搜快捷搜索」** → 选择 **The Economist** 或 **BBC** → 立刻在新标签页打开该词在权威外刊中的近期例句。

**场景 4：精准查最新文章**
搜索 `resilience`，点击面板上的 **「全选」** → 自动限定标题包含该词 + 只看 2020 年后的内容 → 找到最新、最相关的深度文章。

---

## 安装方法

1. 点击浏览器右上角 `⋮` → **更多工具** → **扩展程序**（或地址栏输入 `chrome://extensions`）
2. 打开右上角的 **开发者模式** 开关
3. 点击 **加载已解压的扩展程序**
4. 选择本项目文件夹（包含 `manifest.json` 的目录）
5. 完成。在 Google 搜索任意英文词，右侧栏或浮动面板会自动出现

> 重装电脑后重新加载即可，站点排序偏好通过 Chrome 账号自动同步。

---

## 更新日志

### v1.41（2026-12-12）
- **Google 右侧栏新模式（默认）**：嵌入搜索结果右侧并支持粘性吸顶、2 列站点网格全量展示与栏内设置切换，可在设置中切回经典悬浮窗
- **多语言 UI 与双语文档**：支持简体中文 / English / Español（首次使用自动根据浏览器语言配置，可在设置中随时切换），README 同页提供中英文双语说明
- **划词右键直搜**：新增 MV3 Service Worker（`background.js`）与右键菜单「地道英语搜快捷搜索」，在任意网页选中词组可直达常用刊物并同步套用现代年份过滤
- **检索与交互优化**：取消默认双引号并新增独立的「精确匹配（`"xxx"`）」按钮（悬浮模式为「精确」），移除组合搜索；仅在 Google「全部」选项卡展示，支持面板改词后直接点击站点/过滤生效
- **内置站点更新**：新增 `Reddit`、`Quora`、`Wiki`、`YouTube`、`Kyiv Post`、`The Moscow Times`，精简部分冗余站点，`The New York Times` 简称为 `NYT`
- **稳定性与适配**：适配暗黑模式，修复 `-site:` 高亮误判、原生 `#rhs` 宽度溢出、搜索下拉遮挡、跨菜单拖拽持久化、查询过滤正则及锚点高亮问题

### v1.3.1（2026-08-19）
- 修复组合查询与高亮正则边界问题

### v1.3（2026-08-19）
- 新增设置悬浮页、自定义站点、跨菜单拖拽排序、年份可配置与代码模块化拆分

### v1.2（2026-07-07）
- 初始发布：一键限定权威站点、标题限定、现代过滤、快捷搜索与中英文切换

---

## 作者

**Milton Lee**  
[GitHub](https://github.com/MOTi707)

---

<a id="english"></a>

# Authentic English Search (English)

> Search real-world usage of English words and phrases across top publications and communities in one click.
> **Current Version v1.41** · Updated 2026-12-12

<p align="center">
  <a href="#english">
    <img src="https://img.shields.io/badge/English-1a73e8?style=for-the-badge" alt="English" height="36">
  </a>
  &nbsp;&nbsp;&nbsp;
  <a href="#chinese">
    <img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-1a73e8?style=for-the-badge" alt="简体中文" height="36">
  </a>
</p>

---

## What Problem Does It Solve?

One of the biggest bottlenecks in mastering English isn't vocabulary size — it's **knowing how a word is actually used in authentic context**.

Dictionary examples often feel stiff or dated, while general Google results get buried in irrelevant noise. If you want to see how `compelling` collocates in *The Economist*, or how `break the ice` appears in a *BBC* report, you used to have to type `compelling site:economist.com` manually. Now it takes **a single click**.

This extension automatically renders a clean right-hand sidebar (or floating panel) on Google Search, letting you scope your search to top English publications and communities in under a second.

---

## Typical Use Cases

**Case 1: Check natural collocations**
Unsure how `nuanced` is naturally used in writing? Search `nuanced` on Google and click **The Economist** → immediately see real collocations and context from *The Economist* articles.

**Case 2: Learn idioms in real news**
Want to master `push the envelope`? Search it and click **BBC** → see how BBC journalists use the phrase in real reporting.

**Case 3: Quick lookup while reading any webpage**
Spot an unfamiliar expression while reading an English article? Highlight the phrase → right-click **"Authentic English Quick Search"** → choose **The Economist** or **BBC** → opens a new tab with recent usage examples (with your modern year filter applied).

**Case 4: Find fresh, in-depth articles**
Search `resilience` and click **All** on the panel → automatically restricts results to titles containing the word and articles published after 2020.

---

## Installation

1. Open Chrome menu `⋮` → **Extensions** → **Manage Extensions** (or visit `chrome://extensions`)
2. Enable **Developer mode** in the top-right corner
3. Click **Load unpacked**
4. Select this project folder (the directory containing `manifest.json`)
5. Done — search any English term on Google Search (All tab) and the sidebar or floating panel will appear automatically.

> Your site order, custom sites, display mode, and language preferences sync automatically via your Chrome profile.

---

## Changelog

### v1.41 (2026-12-12)
- **Google Sidebar Mode (Default)**: Docked right-hand panel with sticky scrolling, 2-column site grid, and in-panel Settings view (can switch back to classic Floating mode anytime)
- **Multi-language UI & Bilingual Docs**: Added 简体中文 / English / Español UI support (auto-detected on first launch from browser language and switchable in Settings) and bilingual sections in `README.md`
- **Selection Context Menu**: Added MV3 Service Worker (`background.js`) for right-click quick search on any webpage with modern year filter synced
- **Refined Search & Tab Scoping**: Disabled automatic double-quoting by default and added an independent **Exact match (`"xxx"`)** button (and **Exact** in floating mode); removed multi-site combo slots; scoped display strictly to the Google "All" tab and enabled instant search after editing keywords inside the panel
- **Built-in Site Updates**: Added `Reddit`, `Quora`, `Wiki`, `YouTube`, `Kyiv Post`, `The Moscow Times`; trimmed redundant sites and shortened `The New York Times` to `NYT`
- **Stability & Dark Mode**: Added dark mode support; fixed `-site:` highlight false positive, `#rhs` overflow, autocomplete overlap, cross-menu drag persistence, filter regex edge cases, and Text Fragment anchor formatting

### v1.3.1 (2026-08-19)
- Fixed combined site query corruption and highlight regex boundary matching

### v1.3 (2026-08-19)
- Added Settings panel, custom sites, cross-menu drag-and-drop sorting, configurable modern filter year, and modularized content scripts

### v1.2 (2026-07-07)
- Initial release: one-click site search, title filter, modern date filter, Select All, quick search input, keyword jump highlight, and EN/ZH switching

---

## Author

**Milton Lee**  
[GitHub](https://github.com/MOTi707)
