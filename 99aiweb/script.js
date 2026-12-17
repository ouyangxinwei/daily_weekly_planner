(() => {
  const categories = window.AI_TOOL_CATEGORIES || [];
  const tools = window.AI_TOOLS || [];
  const categoryList = document.getElementById("category-list");
  const toolList = document.getElementById("tool-list");
  const searchInput = document.getElementById("tool-search");
  const clearSearch = document.getElementById("clear-search");
  const resultCount = document.getElementById("result-count");
  const activeFilter = document.getElementById("active-filter");
  const activeFilterLabel = document.getElementById("active-filter-label");
  const emptyState = document.getElementById("empty-state");
  let selectedCategory = "all";
  let query = "";

  const categoryById = id => categories.find(item => item.id === id);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);

  function renderCategories() {
    if (!categoryList) return;
    categoryList.innerHTML = categories.map(category => {
      const count = category.id === "all" ? tools.length : tools.filter(tool => tool.category === category.id).length;
      return `<button class="category-card" type="button" data-category="${escapeHtml(category.id)}" aria-pressed="${selectedCategory === category.id}">
        <span class="category-icon" aria-hidden="true">${escapeHtml(category.icon)}</span>
        <strong>${escapeHtml(category.name)}</strong>
        <small>${count} ツール</small>
      </button>`;
    }).join("");
  }

  function getVisibleTools() {
    return tools.filter(tool => {
      const matchesCategory = selectedCategory === "all" || tool.category === selectedCategory;
      const categoryName = categoryById(tool.category)?.name || "";
      const haystack = [tool.name, categoryName, tool.description, ...(tool.useCases || []), ...(tool.keywords || [])].join(" ").toLocaleLowerCase("ja");
      return matchesCategory && (!query || haystack.includes(query));
    });
  }

  function renderTools() {
    const visible = getVisibleTools();
    if (!toolList) return;
    toolList.innerHTML = visible.map(tool => {
      const category = categoryById(tool.category);
      const symbol = tool.name.split(/\s+/).map(part => part[0]).slice(0,2).join("").toUpperCase();
      const tags = (tool.useCases || []).slice(0,3).map(tag => `<span>${escapeHtml(tag)}</span>`).join("");
      return `<article class="tool-card">
        <div class="tool-card-top"><span class="tool-symbol" aria-hidden="true">${escapeHtml(symbol)}</span><span class="tool-category">${escapeHtml(category?.name || "AIツール")}</span></div>
        <h3>${escapeHtml(tool.name)}</h3>
        <p class="tool-description">${escapeHtml(tool.description)}</p>
        <div class="tool-tags">${tags}</div>
        <div class="tool-card-bottom"><span class="pricing-label">${escapeHtml(tool.pricingLabel)}</span><a class="official-link" href="${escapeHtml(tool.officialUrl)}" target="_blank" rel="noopener noreferrer">公式サイトを見る <span aria-hidden="true">↗</span></a></div>
      </article>`;
    }).join("");
    resultCount.textContent = `${visible.length} / ${tools.length} ツール`;
    emptyState.hidden = visible.length !== 0;
    toolList.hidden = visible.length === 0;
    const category = categoryById(selectedCategory);
    activeFilter.hidden = selectedCategory === "all" && !query;
    activeFilterLabel.textContent = [category?.id !== "all" ? category?.name : "", query ? `「${query}」` : ""].filter(Boolean).join(" ・ ");
    clearSearch.hidden = !query;
    renderCategories();
  }

  function resetFilters() {
    selectedCategory = "all";
    query = "";
    searchInput.value = "";
    renderTools();
  }

  categoryList?.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    selectedCategory = button.dataset.category;
    renderTools();
    document.getElementById("tools")?.scrollIntoView({behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block:"start"});
  });
  searchInput?.addEventListener("input", () => {
    query = searchInput.value.trim().toLocaleLowerCase("ja");
    renderTools();
  });
  document.getElementById("search-form")?.addEventListener("submit", event => {
    event.preventDefault();
    query = searchInput.value.trim().toLocaleLowerCase("ja");
    renderTools();
    document.getElementById("tools")?.scrollIntoView({behavior:"smooth",block:"start"});
  });
  clearSearch?.addEventListener("click", () => {
    searchInput.value = "";
    query = "";
    renderTools();
    searchInput.focus();
  });
  document.getElementById("reset-filters")?.addEventListener("click", resetFilters);
  document.getElementById("empty-reset")?.addEventListener("click", resetFilters);

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("is-open", !expanded);
    });
    nav.addEventListener("click", event => {
      if (event.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });
  }
  const year = document.getElementById("current-year");
  if (year) year.textContent = String(new Date().getFullYear());
  renderTools();
})();
