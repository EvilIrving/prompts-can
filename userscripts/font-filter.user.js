// ==UserScript==
// @name         Free Font Filter
// @namespace    http://tampermonkey.net/
// @version      1.2
// @description  为 Free Font 网站添加搜索、类型筛选和字体大小筛选功能
// @author       You
// @match        https://wangchujiang.com/free-font/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    // 等待页面加载完成
    setTimeout(init, 500);

    function init() {
        const main = document.querySelector('main');
        if (!main) return;

        // 创建控制面板容器
        const controlPanel = document.createElement('div');
        controlPanel.id = 'font-filter-panel';
        controlPanel.innerHTML = `
            <div class="filter-header">
                <div class="search-box">
                    <input type="text" id="font-search" placeholder="搜索字体名称...">
                    <button id="search-btn">搜索</button>
                </div>
                <div class="size-slider-box">
                    <label>字体大小 ≤</label>
                    <input type="range" id="size-slider" min="0" max="100" value="100" step="1">
                    <span class="size-info" id="size-info">100%</span>
                </div>
            </div>
            <div class="tags-container">
                <div class="tags-header" id="tags-header">
                    <span>类型筛选</span>
                    <span class="license-help" id="license-help" title="查看许可证说明">?</span>
                    <button id="toggle-tags" class="toggle-btn" style="display:none;">展开</button>
                </div>
                <div class="tags-list" id="tags-list"></div>
            </div>
        `;

        // 插入到 main 前面
        main.parentElement.insertBefore(controlPanel, main);

        // 悬浮窗显示/隐藏
        const licenseHelp = document.getElementById('license-help');
        licenseHelp.addEventListener('mouseenter', () => {
            document.getElementById('license-tooltip').classList.add('show');
        });
        licenseHelp.addEventListener('mouseleave', () => {
            document.getElementById('license-tooltip').classList.remove('show');
        });

        // 获取所有字体卡片
        const fontCards = Array.from(main.querySelectorAll('div:has(a.button)'));

        // 从导航栏提取当前页面的字体类型
        const navLinks = document.querySelectorAll('nav a');
        let currentPageType = '';
        navLinks.forEach(link => {
            if (link.classList.contains('active')) {
                const typeMatch = link.textContent.match(/(黑体 | 楷体 | 宋体 | 艺术体 | 手绘体 | 英文字体 | 开源字体)/);
                if (typeMatch) {
                    currentPageType = typeMatch[1];
                }
            }
        });

        // 收集所有唯一的许可证类型
        const licenseSet = new Set();

        fontCards.forEach(card => {
            const licenseSpan = card.querySelector('.license');
            if (licenseSpan) {
                // 获取许可证 span 内的第一个 i 标签文本
                const licenseI = licenseSpan.querySelector('i');
                const licenseText = licenseI ? licenseI.textContent.trim() : '';

                // 只添加非空且不是空的许可证
                if (licenseText && licenseText.length > 0) {
                    licenseSet.add(licenseText);
                }
            }
        });

        // 计算最大字体大小作为 100% 基准
        let maxSize = 0;
        // 为每个字体卡片添加数据属性
        fontCards.forEach(card => {
            const titleEl = card.querySelector('p span:first-child');
            const licenseSpan = card.querySelector('.license');
            const sizeEl = card.querySelector('.size');

            if (titleEl) {
                card.dataset.name = titleEl.textContent.toLowerCase();
                card.dataset.title = titleEl.textContent;
            }
            if (licenseSpan) {
                const licenseText = licenseSpan.querySelector('i').textContent.trim();
                card.dataset.license = licenseText;
            }
            if (sizeEl) {
                const sizeText = sizeEl.textContent;
                const sizeNum = parseFloat(sizeText);

                // 统一单位为 MB
                let sizeInMB;
                if (sizeText.includes('kB')) {
                    sizeInMB = sizeNum / 1024;
                } else {
                    sizeInMB = sizeNum;
                }

                card.dataset.sizeMB = sizeInMB.toFixed(2);
                if (sizeInMB > maxSize) {
                    maxSize = sizeInMB;
                }
            }

            // 存储当前页面类型
            card.dataset.type = currentPageType;
        });

        // 动态生成 tag 列表 HTML
        const licenseTags = Array.from(licenseSet).sort();

        // 生成类型 tag（只有当 currentPageType 有效时才添加）
        const typeTagHTML = currentPageType ?
            `<button class="tag" data-tag="${currentPageType}" data-type="type">${currentPageType}</button>` : '';

        const tagsListHTML = `
            <button class="tag active" data-tag="all" data-type="all">全部</button>
            ${typeTagHTML}
            ${licenseTags.map(lic => `<button class="tag" data-tag="${lic}" data-type="license">${lic}</button>`).join('')}
        `;

        // 更新 tags-list 内容
        document.getElementById('tags-list').innerHTML = tagsListHTML;

        // 创建许可证说明悬浮窗（根据实际存在的许可证动态生成说明）
        const licenseDescriptions = {
            'OFL': '开源字体许可证，允许免费商用、修改和分发，衍生作品也必须使用 OFL 发布。',
            'OFL-1.1': '开源字体许可证，允许免费商用、修改和分发，衍生作品也必须使用 OFL 发布。',
            'MIT': '宽松的开源许可证，允许免费商用、修改和分发，只需保留原许可证声明。',
            'CC BY-NC': '知识共享 - 署名 - 非商业使用，允许个人使用，但禁止商业用途。',
            'CC BY-NC 4.0': '知识共享 - 署名 - 非商业使用，允许个人使用，但禁止商业用途。',
            '商免': '免费商用许可证，允许商业项目免费使用，具体限制请查看字体详情页。',
            '个人免费': '仅限个人使用，禁止商业用途。',
            'AGPL-3.0': 'GNU Affero 通用公共许可证，开源许可证，要求网络服务也开放源码。',
            'AGPL': 'GNU Affero 通用公共许可证，开源许可证，要求网络服务也开放源码。',
            'BSD': 'BSD 许可证，宽松的开源许可证，允许自由使用和修改。',
            'BSD-3-Clause': '三条款 BSD 许可证，宽松的开源许可证，允许自由使用和修改。',
            'Apache': 'Apache 许可证 2.0，开源许可证，允许自由使用和修改，提供专利授权。',
            'Apache-2.0': 'Apache 许可证 2.0，开源许可证，允许自由使用和修改，提供专利授权。',
            'IPA': 'IPA 字体许可证，日本 IPA 基金会发布的开源字体许可证。',
            'IPA-1.0': 'IPA 字体许可证 1.0，日本 IPA 基金会发布的开源字体许可证。',
            'Unsplash': 'Unsplash 许可证，允许免费商用和个人使用。'
        };

        // 存储最大字体大小
        const maxFontSize = maxSize;

        // 当前筛选状态
        const filterState = {
            search: '',
            sizePercent: 100,
            tag: 'all',
            tagType: 'all' // 'all', 'type', 'license'
        };

        // 统一的筛选函数
        function applyFilters() {
            const keyword = filterState.search.toLowerCase();
            const filterMaxSize = maxFontSize * (filterState.sizePercent / 100);
            const activeTag = filterState.tag;
            const activeTagType = filterState.tagType;

            fontCards.forEach(card => {
                const name = card.dataset.name || '';
                const cardSize = parseFloat(card.dataset.sizeMB || '0');
                const cardType = card.dataset.type || '';
                const license = card.dataset.license || '';

                // 搜索筛选
                let matchSearch = keyword === '' || name.includes(keyword);

                // 大小筛选
                let matchSize = cardSize <= filterMaxSize;

                // 类型筛选
                let matchTag = true;
                if (activeTagType === 'type') {
                    matchTag = cardType === activeTag;
                } else if (activeTagType === 'license') {
                    matchTag = license === activeTag;
                }

                // 所有条件都满足才显示
                if (matchSearch && matchSize && matchTag) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
        }

        // 搜索功能
        const searchInput = document.getElementById('font-search');
        const searchBtn = document.getElementById('search-btn');

        function doSearch() {
            filterState.search = searchInput.value.trim();
            applyFilters();
        }

        searchBtn.addEventListener('click', doSearch);
        searchInput.addEventListener('input', doSearch);
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') doSearch();
        });

        // 字体大小滑杆功能
        const sizeSlider = document.getElementById('size-slider');
        const sizeInfo = document.getElementById('size-info');

        function updateSizeFilter() {
            filterState.sizePercent = sizeSlider.value;
            const filterMaxSize = maxFontSize * (filterState.sizePercent / 100);

            sizeInfo.textContent = `${filterState.sizePercent}% (${filterMaxSize.toFixed(1)}MB)`;
            applyFilters();
        }

        sizeSlider.addEventListener('input', updateSizeFilter);
        updateSizeFilter(); // 初始化

        // Tag 展开/收起功能
        const toggleBtn = document.getElementById('toggle-tags');
        const tagsList = document.getElementById('tags-list');
        const tagsHeader = document.getElementById('tags-header');

        // 检测是否需要展开按钮（内容是否超出一行）
        function checkTagsOverflow() {
            const tagsRect = Array.from(tagsList.querySelectorAll('.tag')).map(tag => {
                const rect = tag.getBoundingClientRect();
                return { top: rect.top };
            });

            // 如果所有 tag 都在同一行，则不需要展开按钮
            const firstTagTop = tagsRect[0]?.top;
            const lastTagTop = tagsRect[tagsRect.length - 1]?.top;

            if (firstTagTop !== lastTagTop) {
                // 多行，显示展开按钮
                toggleBtn.style.display = 'block';
            } else {
                // 单行，隐藏展开按钮，显示全部
                toggleBtn.style.display = 'none';
                tagsList.classList.add('expanded');
            }
        }

        let isExpanded = true; // 默认展开

        toggleBtn.addEventListener('click', () => {
            isExpanded = !isExpanded;
            if (isExpanded) {
                tagsList.classList.add('expanded');
                toggleBtn.textContent = '收起';
            } else {
                tagsList.classList.remove('expanded');
                toggleBtn.textContent = '展开';
            }
        });

        // 窗口大小改变时重新检测
        window.addEventListener('resize', checkTagsOverflow);
        setTimeout(checkTagsOverflow, 100);

        // 动态生成许可证说明悬浮窗内容
        const licenseTooltip = document.createElement('div');
        licenseTooltip.id = 'license-tooltip';

        // 根据实际存在的许可证生成说明
        const existingLicenses = licenseTags.filter(lic => licenseDescriptions[lic]);
        const tooltipHTML = `
            <div class="tooltip-content">
                <h4>字体许可证说明</h4>
                <dl>
                    ${existingLicenses.map(lic => `
                        <dt>${lic}</dt>
                        <dd>${licenseDescriptions[lic]}</dd>
                    `).join('')}
                </dl>
            </div>
        `;
        licenseTooltip.innerHTML = tooltipHTML;
        document.body.appendChild(licenseTooltip);

        // Tag 筛选功能
        const tags = document.querySelectorAll('.tag');

        tags.forEach(tag => {
            tag.addEventListener('click', () => {
                tags.forEach(t => t.classList.remove('active'));
                tag.classList.add('active');
                filterState.tag = tag.dataset.tag;
                filterState.tagType = tag.dataset.type;
                applyFilters();
            });
        });

        // 添加样式
        const style = document.createElement('style');
        style.textContent = `
            #font-filter-panel {
                background: #3a3a3a8f;
                backdrop-filter: saturate(180%) blur(0.4rem);
                padding: 15px 20px;
                margin: 20px auto;
                max-width: 1200px;
                border-radius: 8px;
                border: 1px solid #ffffff1a;
            }

            .filter-header {
                display: flex;
                flex-wrap: wrap;
                gap: 15px;
                align-items: center;
                margin-bottom: 15px;
            }

            .search-box {
                display: flex;
                gap: 8px;
                width: 30%;
                min-width: 200px;
            }

            .search-box input {
                flex: 1;
                padding: 8px 12px;
                border: 1px solid #555;
                border-radius: 4px;
                font-size: 14px;
                background: #262626;
                color: #fff;
            }

            .search-box input::placeholder {
                color: #888;
            }

            .search-box input:focus {
                outline: none;
                border-color: #62bce5;
            }

            .search-box button {
                padding: 8px 16px;
                background: #3d3d3d;
                color: #a1a1a1;
                border: 1px solid #555;
                border-radius: 4px;
                cursor: pointer;
                transition: all 0.3s;
            }

            .search-box button:hover {
                background: #2c87b1;
                color: white;
                border-color: #2c87b1;
            }

            .size-slider-box {
                display: flex;
                align-items: center;
                gap: 10px;
                flex: 1;
                min-width: 200px;
            }

            .size-slider-box label {
                font-size: 14px;
                white-space: nowrap;
                color: #a1a1a1;
            }

            .size-slider-box .size-info {
                font-size: 12px;
                color: #62bce5;
                white-space: nowrap;
            }

            .size-slider-box input[type="range"] {
                flex: 1;
                min-width: 150px;
                accent-color: #62bce5;
            }

            .tags-container {
                border-top: 1px solid #ffffff1a;
                padding-top: 10px;
            }

            .tags-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 14px;
                color: #a1a1a1;
                margin-bottom: 8px;
                position: relative;
            }

            .license-help {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 18px;
                height: 18px;
                background: #454545;
                border-radius: 50%;
                font-size: 12px;
                color: #62bce5;
                cursor: help;
                margin-left: 8px;
                transition: all 0.3s;
            }

            .license-help:hover {
                background: #62bce5;
                color: #fff;
            }

            .toggle-btn {
                background: #3d3d3d;
                border: 1px solid #555;
                padding: 3px 10px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
                color: #a1a1a1;
                transition: all 0.3s;
            }

            .toggle-btn:hover {
                background: #2c87b1;
                color: white;
            }

            .tags-list {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                max-height: 36px;
                overflow: hidden;
                transition: max-height 0.3s ease;
            }

            .tags-list.expanded {
                max-height: 500px;
            }

            .tag {
                padding: 5px 12px;
                background: #ffffff0d;
                border: 1px solid #ffffff1a;
                border-radius: 20px;
                cursor: pointer;
                font-size: 13px;
                color: #a1a1a1;
                transition: all 0.3s;
                white-space: nowrap;
            }

            .tag:hover {
                background: #333;
                border-color: #ffffff3b;
            }

            .tag.active {
                background: #454545;
                border-color: #454545;
                color: #c3c3c3;
            }

            /* 许可证说明悬浮窗 */
            #license-tooltip {
                position: absolute;
                top: 60px;
                left: 50%;
                transform: translateX(-50%);
                background: #262626;
                border: 1px solid #ffffff1a;
                border-radius: 8px;
                padding: 25px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.5);
                z-index: 9999;
                opacity: 0;
                visibility: hidden;
                transition: all 0.3s;
                max-width: 600px;
                min-height: 600px;
                width: 95%;
            }

            #license-tooltip.show {
                opacity: 1;
                visibility: visible;
            }

            #license-tooltip .tooltip-content h4 {
                margin: 0 0 15px 0;
                font-size: 16px;
                color: #62bce5;
                border-bottom: 1px solid #ffffff1a;
                padding-bottom: 10px;
            }

            #license-tooltip .tooltip-content dl {
                margin: 0;
            }

            #license-tooltip .tooltip-content dt {
                font-weight: bold;
                color: #c3c3c3;
                margin-top: 12px;
                font-size: 14px;
            }

            #license-tooltip .tooltip-content dt:first-child {
                margin-top: 0;
            }

            #license-tooltip .tooltip-content dd {
                margin: 6px 0 0 0;
                font-size: 13px;
                color: #a1a1a1;
                line-height: 1.6;
            }
        `;
        document.head.appendChild(style);
    }
})();
