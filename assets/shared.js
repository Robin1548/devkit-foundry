(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("df_theme");
  const initial = saved || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  root.setAttribute("data-theme", initial);

  function toggleTheme() {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    const apply = () => {
      root.setAttribute("data-theme", next);
      localStorage.setItem("df_theme", next);
      const btn = document.getElementById("theme-toggle");
      if (btn) btn.textContent = next === "dark" ? "Light" : "Dark";
    };
    if (document.startViewTransition) document.startViewTransition(apply);
    else apply();
  }

  async function initChrome() {
    const depth = location.pathname.includes("/tools/") ? ".." : ".";
    let cfg = { siteName: "DevKit Foundry", adsensePublisherId: "", affiliates: [] };
    try {
      const res = await fetch(`${depth}/site.config.json`);
      if (res.ok) cfg = await res.json();
    } catch (_) {}

    const header = document.getElementById("site-header");
    if (header) {
      header.innerHTML = `
        <div class="container topbar-inner">
          <a class="brand" href="${depth}/index.html">
            <span class="brand-mark">DF</span>
            <span>${cfg.siteName}</span>
          </a>
          <div class="nav-actions">
            <a class="btn" href="${depth}/index.html">All Tools</a>
            <a class="btn" href="https://api.robinapi.top" target="_blank" rel="noopener">Agent API</a>
            <button id="theme-toggle" class="btn" type="button" aria-label="Toggle theme">${initial === "dark" ? "Light" : "Dark"}</button>
          </div>
        </div>`;
      const btn = document.getElementById("theme-toggle");
      if (btn) btn.addEventListener("click", toggleTheme);
    }

    const affSlot = document.getElementById("affiliate-slot");
    if (affSlot && Array.isArray(cfg.affiliates) && cfg.affiliates.length > 0) {
      const pageTags = (affSlot.dataset.tags || "").split(",").map(s => s.trim()).filter(Boolean);
      const picked = cfg.affiliates
        .slice()
        .sort((a, b) => {
          const sa = (a.tags || []).filter(t => pageTags.includes(t)).length;
          const sb = (b.tags || []).filter(t => pageTags.includes(t)).length;
          return sb - sa;
        })
        .slice(0, 2);

      affSlot.innerHTML = picked.map((item, idx) => {
        if (item.copyText) {
          return `
            <button class="affiliate-card" type="button" data-copy-idx="${idx}" style="text-align:left;cursor:pointer;font-family:inherit;color:inherit">
              <span class="badge">${item.badge || "Support"}</span>
              <strong>${item.title}</strong>
              <span style="color:var(--text-2);font-size:13px;word-break:break-all">${item.desc}</span>
              <span class="affiliate-cta">${item.cta || "Copy →"}</span>
            </button>`;
        }
        return `
          <a class="affiliate-card" href="${item.url}" target="_blank" rel="noopener sponsored">
            <span class="badge">${item.badge || "Partner"}</span>
            <strong>${item.title}</strong>
            <span style="color:var(--text-2);font-size:13px">${item.desc}</span>
            <span class="affiliate-cta">${item.cta || "Learn more →"}</span>
          </a>`;
      }).join("");
      affSlot.querySelectorAll("button[data-copy-idx]").forEach(btn => {
        const item = picked[Number(btn.dataset.copyIdx)];
        const ctaEl = btn.querySelector(".affiliate-cta");
        btn.addEventListener("click", () => window.DFCopy(item.copyText, ctaEl));
      });
    }

    if (depth === "..") {
      try {
        const mRes = await fetch("../tools-manifest.json");
        if (mRes.ok) {
          const mData = await mRes.json();
          const allTools = Array.isArray(mData.tools) ? mData.tools : [];
          const curSlug = (location.pathname.split("/").pop() || "").replace(/\.html$/i, "");
          const cur = allTools.find(t => t.slug === curSlug);
          const curTags = new Set(cur?.tags || []);
          const related = allTools
            .filter(t => t.slug !== curSlug)
            .map(t => {
              let score = t.category === cur?.category ? 2 : 0;
              for (const tag of t.tags || []) if (curTags.has(tag)) score += 1;
              return { tool: t, score };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, 4)
            .map(x => x.tool);

          if (related.length && affSlot && !document.getElementById("related-tools")) {
            const relSec = document.createElement("section");
            relSec.id = "related-tools";
            relSec.className = "related-tools";
            relSec.innerHTML = `
              <h2 class="related-heading">Related Offline Tools</h2>
              <div class="grid">
                ${related.map(t => `
                  <a class="card" href="./${t.slug}.html">
                    <span class="badge">${t.category}</span>
                    <h3>${t.title}</h3>
                    <p>${t.description}</p>
                  </a>
                `).join("")}
              </div>`;
            affSlot.parentNode.insertBefore(relSec, affSlot);
          }
        }
      } catch (_) {}
    }

    const footer = document.getElementById("site-footer");
    if (footer) {
      footer.innerHTML = `
        <div class="container footer">
          <span>© ${new Date().getFullYear()} ${cfg.siteName} · 100% client-side, zero data leaves your browser.</span>
          <span style="display:inline-flex;gap:14px;align-items:center">
            <button id="tip-usdc" class="chip" type="button" style="min-height:26px;font-size:11.5px" title="Copy Base / Arbitrum / Ethereum USDC tip address">Tip USDC (Base/ETH)</button>
            <a href="https://api.robinapi.top" target="_blank" rel="noopener">x402 API</a>
            <a href="${depth}/llms.txt">llms.txt</a>
            <a href="${depth}/sitemap.xml">Sitemap</a>
          </span>
        </div>`;
      const tipBtn = document.getElementById("tip-usdc");
      if (tipBtn) {
        tipBtn.addEventListener("click", () => window.DFCopy("0xb27a297fe9000d9bee6cf1a93aa1fd690a07912f", tipBtn));
      }
    }

    if (cfg.adsensePublisherId) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cfg.adsensePublisherId)}`;
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
    }
  }

  window.DFCopy = async function (text, button) {
    try {
      await navigator.clipboard.writeText(text);
      if (button) {
        const old = button.textContent;
        button.textContent = "Copied";
        setTimeout(() => (button.textContent = old), 1200);
      }
    } catch (_) {}
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initChrome);
  } else {
    initChrome();
  }
})();
