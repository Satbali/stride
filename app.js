(() => {
  "use strict";

  const STORAGE_KEYS = {
    userShoes: "stride_user_shoes_v1",
    shoeOverrides: "stride_overrides_v1",
    cart: "stride_cart_v1",
    wishlist: "stride_wishlist_v1",
    currency: "stride_currency_v1"
  };

  const USD_RATE = 84;
  const FREE_SHIP_INR = 6999;
  const SHIPPING_FEE_INR = 399;
  const PROMO_CODES = {
    RAHUL10: { discountPct: 10, label: "10% off welcome code" },
    STRIDE15: { discountPct: 15, label: "15% off drop bonus" }
  };

  const state = {
    shoes: [],
    cart: [],
    wishlist: [],
    currency: "INR",
    category: "All",
    condition: "All",
    sort: "featured",
    search: "",
    onlyUserListed: false,
    promo: null,
    activeModal: null,
    selectedShoeId: null,
    selectedSize: null,
    sellImage: window.STRIDE_PRESET_IMAGES[0].src,
    sellUploadedData: null,
    howMode: "buy"
  };

  // Safe localStorage helpers
  const loadJSON = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const saveJSON = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      toast("Browser storage is full (try a smaller uploaded photo).", "accent");
    }
  };

  // Formatting helpers
  const formatPrice = (inrAmount) => {
    if (state.currency === "USD") {
      const usd = Math.round(inrAmount / USD_RATE);
      return `$${usd.toLocaleString("en-US")}`;
    }
    return `₹${Math.round(inrAmount).toLocaleString("en-IN")}`;
  };

  const escapeHTML = (str = "") =>
    String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const getDiscountPct = (shoe) => {
    if (!shoe.retailINR || shoe.retailINR <= shoe.priceINR) return 0;
    return Math.round(((shoe.retailINR - shoe.priceINR) / shoe.retailINR) * 100);
  };

  const getShoeById = (id) => state.shoes.find((s) => s.id === id);

  // Hydrate initial state
  function initState() {
    const savedUserShoes = loadJSON(STORAGE_KEYS.userShoes, []);
    const overrides = loadJSON(STORAGE_KEYS.shoeOverrides, {});
    const seeded = window.STRIDE_SEED_SHOES.map((shoe) => ({
      ...shoe,
      ...(overrides[shoe.id] || {})
    }));
    state.shoes = [...savedUserShoes, ...seeded];
    state.cart = loadJSON(STORAGE_KEYS.cart, []);
    state.wishlist = loadJSON(STORAGE_KEYS.wishlist, []);
    state.currency = loadJSON(STORAGE_KEYS.currency, "INR");
  }

  function persistUserShoes() {
    const userShoes = state.shoes.filter((s) => s.userListed);
    saveJSON(STORAGE_KEYS.userShoes, userShoes);
  }

  function persistCart() {
    saveJSON(STORAGE_KEYS.cart, state.cart);
  }

  function persistWishlist() {
    saveJSON(STORAGE_KEYS.wishlist, state.wishlist);
  }

  // DOM shorthand
  const $ = (sel, parent = document) => parent.querySelector(sel);
  const $$ = (sel, parent = document) => [...parent.querySelectorAll(sel)];

  // Toast notifications
  function toast(message, variant = "default") {
    const stack = $("#toast-stack");
    const el = document.createElement("div");
    el.className = `toast ${variant}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      el.addEventListener("animationend", () => el.remove(), { once: true });
    }, 3000);
  }

  // Confetti burst for checkout celebration
  function launchConfetti() {
    const canvas = $("#confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ["#FF4D1C", "#111110", "#16A34A", "#F59E0B", "#3B82F6", "#FFFFFF"];
    const pieces = Array.from({ length: 110 }, () => ({
      x: window.innerWidth * 0.5 + (Math.random() - 0.5) * 260,
      y: window.innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 14 - 5,
      size: Math.random() * 8 + 4,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));

    const start = performance.now();
    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = false;
      for (const p of pieces) {
        p.vy += 0.36;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life = Math.max(0, 1 - elapsed / 2200);
        if (p.life > 0 && p.y < window.innerHeight + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.life;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
          ctx.restore();
        }
      }
      if (alive) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }
    requestAnimationFrame(frame);
  }

  // Update badges & currency label
  function updateCounters() {
    const cartTotalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const cartDot = $("#cart-count");
    cartDot.textContent = cartTotalQty;
    cartDot.hidden = cartTotalQty === 0;

    const wishDot = $("#wishlist-count");
    wishDot.textContent = state.wishlist.length;
    wishDot.hidden = state.wishlist.length === 0;

    const userCount = state.shoes.filter((s) => s.userListed).length;
    const navBadge = $("#my-listings-count");
    navBadge.textContent = userCount;
    navBadge.hidden = userCount === 0;

    const liveStat = $("#stat-live-listings");
    if (liveStat) {
      const activeCount = state.shoes.filter((s) => !s.sold).length;
      liveStat.dataset.count = String(activeCount);
      if (liveStat.dataset.animated === "true") {
        liveStat.textContent = activeCount.toLocaleString("en-IN");
      }
    }

    $("#currency-label").textContent = state.currency === "INR" ? "₹ INR" : "$ USD";
    const heroShoe = getShoeById("shoe-1");
    if (heroShoe) {
      $("#hero-price-label").textContent = formatPrice(heroShoe.priceINR);
    }
  }

  // Filtered & sorted shoes
  function getFilteredShoes() {
    const q = state.search.trim().toLowerCase();
    let list = state.shoes.filter((shoe) => {
      if (state.category !== "All" && shoe.category !== state.category) return false;
      if (state.condition !== "All" && shoe.condition !== state.condition) return false;
      if (state.onlyUserListed && !shoe.userListed) return false;
      if (q) {
        const hay = `${shoe.brand} ${shoe.name} ${shoe.category} ${shoe.colorway} ${shoe.condition}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (state.sort) {
      case "newest":
        list.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case "price-asc":
        list.sort((a, b) => a.priceINR - b.priceINR);
        break;
      case "price-desc":
        list.sort((a, b) => b.priceINR - a.priceINR);
        break;
      case "discount":
        list.sort((a, b) => getDiscountPct(b) - getDiscountPct(a));
        break;
      default:
        list.sort((a, b) => Number(b.userListed) - Number(a.userListed) || Number(b.featured) - Number(a.featured));
    }
    return list;
  }

  // Render single shoe card markup
  function buildShoeCardHTML(shoe, isPreview = false) {
    const wished = state.wishlist.includes(shoe.id);
    const discount = getDiscountPct(shoe);
    const conditionChip =
      shoe.condition === "Brand New"
        ? `<span class="chip chip-dark">DS NEW</span>`
        : `<span class="chip chip-soft">${escapeHTML(shoe.condition)}</span>`;
    const userBadge = shoe.userListed
      ? `<span class="chip chip-accent">YOUR LISTING</span>`
      : "";
    const sizesText =
      shoe.sizes.length === 1
        ? `UK ${shoe.sizes[0]}`
        : `UK ${Math.min(...shoe.sizes)}–${Math.max(...shoe.sizes)}`;

    return `
      <article class="shoe-card ${shoe.sold ? "is-sold" : ""}" data-id="${escapeHTML(shoe.id)}">
        <div class="card-media" ${isPreview ? "" : `data-action="open-product" data-id="${escapeHTML(shoe.id)}"`}>
          <img src="${escapeHTML(shoe.image)}" alt="${escapeHTML(shoe.brand)} ${escapeHTML(shoe.name)}" loading="lazy" />
          <div class="card-sheen" aria-hidden="true"></div>
          <div class="card-badges">
            ${userBadge}
            ${conditionChip}
          </div>
          ${
            isPreview
              ? ""
              : `<button class="wish-btn ${wished ? "active" : ""}" type="button" data-action="toggle-wish" data-id="${escapeHTML(shoe.id)}" aria-label="Save to wishlist">
                  <svg viewBox="0 0 24 24" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2">
                    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21.1l7.7-7.7 1.1-1a5.5 5.5 0 0 0 0-7.8z"/>
                  </svg>
                </button>`
          }
          ${
            shoe.sold
              ? `<div class="sold-ribbon"><span>SOLD</span></div>`
              : isPreview
              ? ""
              : `<button class="card-quick-add" type="button" data-action="quick-add" data-id="${escapeHTML(shoe.id)}">+ Quick Add (UK ${shoe.sizes[0]})</button>`
          }
        </div>
        <div class="card-body">
          <div class="card-meta-row">
            <span class="card-brand">${escapeHTML(shoe.brand)}</span>
            <span class="card-size mono">${sizesText}</span>
          </div>
          <h3 class="card-title" ${isPreview ? "" : `data-action="open-product" data-id="${escapeHTML(shoe.id)}"`}>${escapeHTML(shoe.name)}</h3>
          <div class="card-colorway">${escapeHTML(shoe.colorway || shoe.category)}</div>
          <div class="card-footer">
            <div class="price-wrap">
              <strong class="card-price mono">${formatPrice(shoe.priceINR)}</strong>
              ${discount > 0 ? `<span class="card-retail mono">${formatPrice(shoe.retailINR)}</span>` : ""}
            </div>
            ${discount > 0 ? `<span class="discount-tag">-${discount}%</span>` : ""}
          </div>
        </div>
      </article>
    `;
  }

  // Render Marketplace Grid
  function renderGrid(highlightId = null) {
    const grid = $("#product-grid");
    const empty = $("#empty-state");
    const list = getFilteredShoes();
    $("#results-count").textContent = `${list.length} ${list.length === 1 ? "pair" : "pairs"}`;

    if (list.length === 0) {
      grid.innerHTML = "";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    grid.innerHTML = list
      .map((shoe, idx) =>
        buildShoeCardHTML(shoe).replace(
          'class="shoe-card',
          `style="animation-delay:${Math.min(idx * 45, 280)}ms" class="shoe-card${shoe.id === highlightId ? " highlight-pulse" : ""}`
        )
      )
      .join("");

    bindCardTilt(grid);
  }

  // Sliding Category Tab Indicator
  function moveTabIndicator() {
    const tabs = $("#category-tabs");
    const active = $(".tab-btn.active", tabs);
    const indicator = $("#tab-indicator");
    if (!active || !indicator) return;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translateX(${active.offsetLeft - 5}px)`;
  }

  // 3D Tilt + Sheen on Product Cards
  function bindCardTilt(container) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    $$(".shoe-card", container).forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - y) * 6;
        const ry = (x - 0.5) * 6;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  // Hero Stage Parallax
  function initHeroParallax() {
    const stage = $("#hero-stage");
    const card = $("#hero-parallax-card");
    const pills = $$(".float-pill", stage);
    if (!stage || !card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    stage.addEventListener("mousemove", (e) => {
      const rect = stage.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
      pills.forEach((pill) => {
        const d = Number(pill.dataset.depth || 20);
        pill.style.transform = `translate3d(${x * d}px, ${y * d}px, 0)`;
      });
    });

    stage.addEventListener("mouseleave", () => {
      card.style.transform = "";
      pills.forEach((pill) => (pill.style.transform = ""));
    });
  }

  // Magnetic hover buttons
  function initMagneticButtons() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.2;
        const y = (e.clientY - r.top - r.height / 2) * 0.2;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "";
      });
    });
  }

  // Render How It Works steps
  function renderHowSteps() {
    const grid = $("#steps-grid");
    const sw = $(".mode-switch");
    sw.dataset.mode = state.howMode;
    $$(".mode-btn").forEach((b) => {
      const isActive = b.dataset.mode === state.howMode;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-selected", String(isActive));
    });
    const steps = window.STRIDE_HOW_STEPS[state.howMode];
    grid.innerHTML = steps
      .map(
        (s, i) => `
      <div class="step-card" style="animation-delay:${i * 75}ms">
        <div class="step-num">${s.num}</div>
        <h3>${escapeHTML(s.title)}</h3>
        <p>${escapeHTML(s.desc)}</p>
      </div>
    `
      )
      .join("");
  }

  // Payout Calculator Banner
  function updateCalculator() {
    const slider = $("#calc-slider");
    const val = Number(slider.value);
    const pct = ((val - Number(slider.min)) / (Number(slider.max) - Number(slider.min))) * 100;
    slider.style.setProperty("--fill", `${pct}%`);
    const fee = Math.round(val * 0.05);
    const payout = val - fee;
    $("#calc-ask-display").textContent = formatPrice(val);
    $("#calc-fee-display").textContent = `-${formatPrice(fee)}`;
    $("#calc-payout-display").textContent = formatPrice(payout);
    $("#calc-min-label").textContent = formatPrice(Number(slider.min));
    $("#calc-max-label").textContent = formatPrice(Number(slider.max));
  }

  // Render My Listings Seller Studio
  function renderMyListings() {
    const container = $("#my-listings-container");
    const mine = state.shoes.filter((s) => s.userListed);

    if (mine.length === 0) {
      container.innerHTML = `
        <div class="listings-empty">
          <div style="font-size:2.4rem">📦</div>
          <h3>No listings published yet</h3>
          <p>Ready to flip an unworn pair? Publish your first listing in under 60 seconds and watch it appear live in the store.</p>
          <button class="btn btn-primary" type="button" id="empty-studio-sell">+ List Your First Pair</button>
        </div>
      `;
      const btn = $("#empty-studio-sell");
      if (btn) btn.addEventListener("click", () => openSellModal());
      return;
    }

    container.innerHTML = `
      <div class="listings-table-grid">
        ${mine
          .map(
            (shoe) => `
          <div class="listing-manage-card">
            <img src="${escapeHTML(shoe.image)}" alt="${escapeHTML(shoe.name)}" />
            <div class="listing-manage-info">
              <span class="chip ${shoe.sold ? "chip-dark" : "chip-success"}">${shoe.sold ? "SOLD" : "LIVE"}</span>
              <h4>${escapeHTML(shoe.brand)} &bull; ${escapeHTML(shoe.name)}</h4>
              <div class="listing-manage-meta mono">${formatPrice(shoe.priceINR)} &bull; UK ${shoe.sizes[0]} &bull; ${escapeHTML(shoe.condition)}</div>
              <div class="listing-manage-actions">
                <button class="mini-btn" type="button" data-manage="toggle-sold" data-id="${escapeHTML(shoe.id)}">${shoe.sold ? "Relist" : "Mark Sold"}</button>
                <button class="mini-btn" type="button" data-manage="edit-price" data-id="${escapeHTML(shoe.id)}">Edit Price</button>
                <button class="mini-btn danger" type="button" data-manage="delete" data-id="${escapeHTML(shoe.id)}">Remove</button>
              </div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  // Modal & Drawer helpers
  function openOverlay(id) {
    closeAllOverlays(false);
    const el = $(`#${id}`);
    const backdrop = $("#backdrop");
    if (!el) return;
    backdrop.hidden = false;
    el.hidden = false;
    document.body.classList.add("locked");
    state.activeModal = id;
  }

  function closeAllOverlays(unlock = true) {
    ["product-modal", "sell-modal", "search-modal", "cart-drawer", "wishlist-drawer"].forEach((id) => {
      const el = $(`#${id}`);
      if (el) el.hidden = true;
    });
    $("#backdrop").hidden = true;
    if (unlock) document.body.classList.remove("locked");
    state.activeModal = null;
  }

  // Open Product Quick-View Modal
  function openProductModal(id) {
    const shoe = getShoeById(id);
    if (!shoe) return;
    state.selectedShoeId = id;
    state.selectedSize = shoe.sizes[0];

    const wished = state.wishlist.includes(shoe.id);
    const discount = getDiscountPct(shoe);
    const initials = (shoe.seller?.name || "S")
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    $("#pm-content").innerHTML = `
      <div class="pm-media">
        <div class="card-badges" style="top:38px;left:38px">
          ${shoe.userListed ? '<span class="chip chip-accent">YOUR LISTING</span>' : ""}
          <span class="chip ${shoe.condition === "Brand New" ? "chip-dark" : "chip-soft"}">${escapeHTML(shoe.condition)}</span>
        </div>
        <img src="${escapeHTML(shoe.image)}" alt="${escapeHTML(shoe.brand)} ${escapeHTML(shoe.name)}" />
      </div>
      <div class="pm-details">
        <div>
          <p class="section-kicker">${escapeHTML(shoe.brand)} &bull; ${escapeHTML(shoe.category)}</p>
          <h2 id="pm-title">${escapeHTML(shoe.name)}</h2>
          <p class="card-colorway" style="margin:4px 0 0">${escapeHTML(shoe.colorway || "")} &bull; SKU <span class="mono">${escapeHTML(shoe.sku || "ST-USER")}</span></p>
        </div>

        <div class="pm-price-row">
          <strong class="pm-price mono">${formatPrice(shoe.priceINR)}</strong>
          ${discount > 0 ? `<span class="card-retail mono">${formatPrice(shoe.retailINR)}</span><span class="discount-tag">Save ${discount}%</span>` : ""}
        </div>

        <p class="pm-desc">${escapeHTML(shoe.description)}</p>

        <div>
          <div class="size-picker-label">
            <span>Select Size (UK)</span>
            <span class="muted" style="color:var(--muted)">True to size</span>
          </div>
          <div class="size-grid" style="margin-top:8px">
            ${shoe.sizes
              .map(
                (sz) => `<button type="button" class="size-chip ${sz === state.selectedSize ? "active" : ""}" data-size="${sz}">UK ${sz}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="seller-box">
          <div class="seller-avatar">${escapeHTML(initials)}</div>
          <div class="seller-meta">
            <strong>${escapeHTML(shoe.seller.name)}</strong>
            <span>${escapeHTML(shoe.seller.city)} &bull; ★ ${shoe.seller.rating} (${shoe.seller.sales} sales)</span>
          </div>
          <span class="chip chip-success">✓ Verified</span>
        </div>

        <div class="pm-actions">
          <button class="btn btn-primary btn-lg" id="pm-add-btn" type="button" ${shoe.sold ? "disabled" : ""}>
            ${shoe.sold ? "Already Sold" : `Add to Bag — ${formatPrice(shoe.priceINR)}`}
          </button>
          <button class="icon-btn wish-toggle-pm ${wished ? "active" : ""}" id="pm-wish-btn" type="button" style="width:52px;height:52px;${wished ? "color:var(--accent);border-color:var(--accent)" : ""}" aria-label="Save pair">
            <svg viewBox="0 0 24 24" fill="${wished ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2">
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21.1l7.7-7.7 1.1-1a5.5 5.5 0 0 0 0-7.8z"/>
            </svg>
          </button>
        </div>

        ${
          !shoe.sold && !shoe.userListed
            ? `
        <div class="offer-panel">
          <span class="size-picker-label">Make a Private Offer (INR)</span>
          <form class="offer-form" id="offer-form">
            <input type="number" id="offer-input" min="500" step="100" value="${Math.round((shoe.priceINR * 0.9) / 100) * 100}" required aria-label="Offer amount in INR" />
            <button class="btn btn-dark btn-sm" type="submit">Send Offer</button>
          </form>
          <div id="offer-feedback"></div>
        </div>`
            : ""
        }
      </div>
    `;

    $$(".size-chip", $("#pm-content")).forEach((chip) => {
      chip.addEventListener("click", () => {
        state.selectedSize = Number(chip.dataset.size);
        $$(".size-chip", $("#pm-content")).forEach((c) => c.classList.toggle("active", c === chip));
      });
    });

    $("#pm-add-btn").addEventListener("click", () => {
      addToCart(shoe.id, state.selectedSize, shoe.priceINR);
      closeAllOverlays();
      openCartDrawer();
    });

    $("#pm-wish-btn").addEventListener("click", () => {
      toggleWishlist(shoe.id);
      openProductModal(shoe.id);
    });

    const offerForm = $("#offer-form");
    if (offerForm) {
      offerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const offer = Number($("#offer-input").value);
        const fb = $("#offer-feedback");
        const ratio = offer / shoe.priceINR;

        if (ratio >= 0.9 && offer > 0) {
          fb.className = "offer-feedback accepted";
          fb.innerHTML = `Offer accepted at ${formatPrice(offer)}! <button type="button" class="remove-link" id="accept-offer-add" style="color:var(--success);font-weight:700;margin-left:6px">Add to bag at this price</button>`;
          $("#accept-offer-add").addEventListener("click", () => {
            addToCart(shoe.id, state.selectedSize, offer);
            closeAllOverlays();
            openCartDrawer();
          });
          toast("Seller accepted your offer!", "success");
        } else if (ratio >= 0.78) {
          const counter = Math.round((shoe.priceINR * 0.92) / 100) * 100;
          fb.className = "offer-feedback counter";
          fb.textContent = `Seller countered at ${formatPrice(counter)}. Try offering closer to asking price.`;
        } else {
          fb.className = "offer-feedback counter";
          fb.textContent = `Offer too low for this condition. Minimum instant review starts near ${formatPrice(Math.round((shoe.priceINR * 0.8) / 100) * 100)}.`;
        }
      });
    }

    openOverlay("product-modal");
  }

  // Cart & Wishlist Actions
  function addToCart(id, size, customPriceINR = null) {
    const shoe = getShoeById(id);
    if (!shoe || shoe.sold) return;
    const priceINR = customPriceINR ?? shoe.priceINR;
    const key = `${id}__${size}__${priceINR}`;
    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ key, id, size, priceINR, qty: 1 });
    }
    persistCart();
    updateCounters();
    toast(`Added ${shoe.name} (UK ${size}) to bag`, "success");
  }

  function toggleWishlist(id) {
    const shoe = getShoeById(id);
    if (!shoe) return;
    const idx = state.wishlist.indexOf(id);
    if (idx > -1) {
      state.wishlist.splice(idx, 1);
      toast(`Removed ${shoe.name} from saved pairs`);
    } else {
      state.wishlist.push(id);
      toast(`Saved ${shoe.name} to wishlist`, "accent");
    }
    persistWishlist();
    updateCounters();
    renderGrid();
  }

  function renderCart() {
    const body = $("#cart-body");
    const foot = $("#cart-foot");
    const totalQty = state.cart.reduce((s, i) => s + i.qty, 0);
    $("#cart-drawer-sub").textContent = `${totalQty} ${totalQty === 1 ? "item" : "items"}`;

    if (state.cart.length === 0) {
      body.innerHTML = `
        <div class="drawer-empty">
          <div style="font-size:2.6rem">🛍️</div>
          <h4>Your bag is empty</h4>
          <p>Explore authenticated sneakers or try code <strong class="mono">RAHUL10</strong> on your first order.</p>
          <button class="btn btn-dark btn-sm" id="cart-shop-btn" type="button">Browse Collection</button>
        </div>
      `;
      foot.innerHTML = "";
      $("#cart-shop-btn").addEventListener("click", closeAllOverlays);
      return;
    }

    let subtotal = 0;
    body.innerHTML = state.cart
      .map((item) => {
        const shoe = getShoeById(item.id);
        if (!shoe) return "";
        subtotal += item.priceINR * item.qty;
        return `
        <div class="cart-item">
          <img src="${escapeHTML(shoe.image)}" alt="${escapeHTML(shoe.name)}" />
          <div class="cart-item-info">
            <h4>${escapeHTML(shoe.name)}</h4>
            <div class="cart-item-sub">${escapeHTML(shoe.brand)} &bull; UK ${item.size} &bull; ${escapeHTML(shoe.condition)}</div>
            <div class="cart-item-controls">
              <div class="qty-stepper">
                <button type="button" data-cart-op="dec" data-key="${escapeHTML(item.key)}" aria-label="Decrease quantity">−</button>
                <span>${item.qty}</span>
                <button type="button" data-cart-op="inc" data-key="${escapeHTML(item.key)}" aria-label="Increase quantity">+</button>
              </div>
              <strong class="mono">${formatPrice(item.priceINR * item.qty)}</strong>
              <button class="remove-link" type="button" data-cart-op="remove" data-key="${escapeHTML(item.key)}">Remove</button>
            </div>
          </div>
        </div>
      `;
      })
      .join("");

    const discountAmt = state.promo ? Math.round((subtotal * PROMO_CODES[state.promo].discountPct) / 100) : 0;
    const afterDiscount = subtotal - discountAmt;
    const shipping = afterDiscount >= FREE_SHIP_INR ? 0 : SHIPPING_FEE_INR;
    const total = afterDiscount + shipping;

    foot.innerHTML = `
      <form class="promo-row" id="promo-form">
        <input type="text" id="promo-input" placeholder="Promo code (RAHUL10)" value="${state.promo || ""}" aria-label="Promo code" />
        <button class="btn btn-outline btn-sm" type="submit">${state.promo ? "Applied" : "Apply"}</button>
      </form>
      <div class="summary-row"><span>Subtotal</span><span class="mono">${formatPrice(subtotal)}</span></div>
      ${
        discountAmt > 0
          ? `<div class="summary-row" style="color:var(--success)"><span>Discount (${state.promo})</span><span class="mono">-${formatPrice(discountAmt)}</span></div>`
          : ""
      }
      <div class="summary-row"><span>Insured Shipping</span><span class="mono">${shipping === 0 ? "FREE" : formatPrice(shipping)}</span></div>
      <div class="summary-row total"><span>Total</span><span class="mono">${formatPrice(total)}</span></div>
      <button class="btn btn-primary btn-lg w-full" id="checkout-btn" type="button">Checkout Now</button>
    `;

    $("#promo-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const code = $("#promo-input").value.trim().toUpperCase();
      if (PROMO_CODES[code]) {
        state.promo = code;
        toast(`Promo ${code} applied — ${PROMO_CODES[code].discountPct}% off!`, "success");
        renderCart();
      } else {
        state.promo = null;
        toast("Invalid code. Try RAHUL10 or STRIDE15.", "accent");
        renderCart();
      }
    });

    $("#checkout-btn").addEventListener("click", () => {
      const orderNum = `STR-${Math.floor(100000 + Math.random() * 900000)}`;
      const paidTotal = formatPrice(total);
      state.cart = [];
      state.promo = null;
      persistCart();
      updateCounters();
      launchConfetti();
      body.innerHTML = `
        <div class="checkout-success">
          <div class="success-badge">✓</div>
          <h3>Order Confirmed!</h3>
          <p style="color:var(--muted)">Thank you, Rahul! Your verified sneakers are being queued for express dispatch.</p>
          <p class="mono" style="margin:14px 0;font-weight:700">Order #${orderNum} &bull; ${paidTotal}</p>
          <button class="btn btn-dark" type="button" id="done-shopping-btn">Continue Exploring</button>
        </div>
      `;
      foot.innerHTML = "";
      $("#cart-drawer-sub").textContent = "Order placed";
      $("#done-shopping-btn").addEventListener("click", closeAllOverlays);
    });
  }

  function openCartDrawer() {
    renderCart();
    openOverlay("cart-drawer");
  }

  function renderWishlist() {
    const body = $("#wishlist-body");
    const items = state.wishlist.map((id) => getShoeById(id)).filter(Boolean);
    $("#wishlist-drawer-sub").textContent = `${items.length} ${items.length === 1 ? "pair" : "pairs"}`;

    if (items.length === 0) {
      body.innerHTML = `
        <div class="drawer-empty">
          <div style="font-size:2.4rem">♡</div>
          <h4>No saved pairs yet</h4>
          <p>Tap the heart icon on any sneaker to keep track of drops and price changes.</p>
        </div>
      `;
      return;
    }

    body.innerHTML = items
      .map(
        (shoe) => `
      <div class="cart-item">
        <img src="${escapeHTML(shoe.image)}" alt="${escapeHTML(shoe.name)}" />
        <div class="cart-item-info">
          <h4>${escapeHTML(shoe.name)}</h4>
          <div class="cart-item-sub">${escapeHTML(shoe.brand)} &bull; ${formatPrice(shoe.priceINR)}</div>
          <div class="cart-item-controls">
            <button class="btn btn-dark btn-sm" type="button" data-wish-move="${escapeHTML(shoe.id)}">${shoe.sold ? "Sold" : "Move to Bag"}</button>
            <button class="remove-link" type="button" data-wish-remove="${escapeHTML(shoe.id)}">Remove</button>
          </div>
        </div>
      </div>
    `
      )
      .join("");
  }

  function openWishlistDrawer() {
    renderWishlist();
    openOverlay("wishlist-drawer");
  }

  // Sell Modal & Live Preview
  function renderPresetThumbs() {
    const wrap = $("#preset-thumbs");
    wrap.innerHTML = window.STRIDE_PRESET_IMAGES.map(
      (p) => `
      <button type="button" class="preset-thumb ${state.sellImage === p.src && !state.sellUploadedData ? "active" : ""}" data-src="${escapeHTML(p.src)}" title="${escapeHTML(p.label)}">
        <img src="${escapeHTML(p.src)}" alt="${escapeHTML(p.label)}" />
      </button>
    `
    ).join("");

    $$(".preset-thumb", wrap).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sellUploadedData = null;
        state.sellImage = btn.dataset.src;
        $("#dropzone-text").textContent = "Click to upload or drag a sneaker image here";
        renderPresetThumbs();
        updateSellPreview();
      });
    });
  }

  function updateSellPreview() {
    const price = Math.max(0, Number($("#sell-price").value) || 0);
    const retail = Number($("#sell-retail").value) || 0;
    const fee = Math.round(price * 0.05);
    const payout = Math.max(0, price - fee);

    $("#sell-fee-out").textContent = `-${formatPrice(fee)}`;
    $("#sell-payout-out").textContent = formatPrice(payout);

    const previewShoe = {
      id: "preview",
      brand: $("#sell-brand").value.trim() || "YOUR BRAND",
      name: $("#sell-name").value.trim() || "Your Sneaker Model",
      category: $("#sell-category").value,
      condition: $("#sell-condition").value,
      priceINR: price || 8500,
      retailINR: retail,
      sizes: [Number($("#sell-size").value)],
      colorway: $("#sell-colorway").value.trim() || $("#sell-category").value,
      image: state.sellUploadedData || state.sellImage,
      sold: false,
      userListed: true
    };
    $("#sell-live-preview").innerHTML = buildShoeCardHTML(previewShoe, true);
  }

  function openSellModal(prefillPrice = null) {
    if (prefillPrice) $("#sell-price").value = prefillPrice;
    renderPresetThumbs();
    updateSellPreview();
    openOverlay("sell-modal");
  }

  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      toast("Please choose a valid image file.", "accent");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.sellUploadedData = reader.result;
      $("#dropzone-text").textContent = `Loaded: ${file.name}`;
      renderPresetThumbs();
      updateSellPreview();
    };
    reader.readAsDataURL(file);
  }

  // Search Command Modal
  function renderModalSearch(query = "") {
    const q = query.trim().toLowerCase();
    const matches = state.shoes.filter((s) =>
      !q
        ? true
        : `${s.brand} ${s.name} ${s.category} ${s.colorway}`.toLowerCase().includes(q)
    );
    const wrap = $("#modal-search-results");
    if (matches.length === 0) {
      wrap.innerHTML = `<p style="padding:24px;text-align:center;color:var(--muted)">No sneakers match "${escapeHTML(query)}"</p>`;
      return;
    }
    wrap.innerHTML = matches
      .slice(0, 7)
      .map(
        (s) => `
      <button type="button" class="search-item" data-search-pick="${escapeHTML(s.id)}">
        <img src="${escapeHTML(s.image)}" alt="${escapeHTML(s.name)}" />
        <div class="search-item-info">
          <strong>${escapeHTML(s.brand)} — ${escapeHTML(s.name)}</strong>
          <span>${escapeHTML(s.category)} &bull; ${escapeHTML(s.condition)}</span>
        </div>
        <strong class="mono">${formatPrice(s.priceINR)}</strong>
      </button>
    `
      )
      .join("");
  }

  // Scroll Animations & Counters
  function initScrollFX() {
    const progress = $("#scroll-progress");
    const navbar = $("#navbar");

    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = h > 0 ? `${(window.scrollY / h) * 100}%` : "0%";
      navbar.classList.toggle("scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: "0px 0px -20px 0px" }
    );
    $$(".reveal").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        el.classList.add("is-visible");
      } else {
        revealObserver.observe(el);
      }
    });

    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.dataset.animated === "true") return;
          el.dataset.animated = "true";
          const target = Number(el.dataset.count || 0);
          const suffix = el.dataset.suffix || "";
          const duration = 1100;
          const start = performance.now();

          const tick = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = `${Math.round(target * eased).toLocaleString("en-IN")}${suffix}`;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          counterObserver.unobserve(el);
        });
      },
      { threshold: 0.4 }
    );
    $$(".stat-number").forEach((el) => counterObserver.observe(el));
  }

  // Event Binding
  function bindEvents() {
    // Currency switch
    $("#currency-toggle").addEventListener("click", () => {
      state.currency = state.currency === "INR" ? "USD" : "INR";
      saveJSON(STORAGE_KEYS.currency, state.currency);
      updateCounters();
      renderGrid();
      updateCalculator();
      renderMyListings();
      if (!$("#sell-modal").hidden) updateSellPreview();
      toast(`Prices switched to ${state.currency}`);
    });

    // Mobile menu
    $("#mobile-menu-btn").addEventListener("click", () => {
      const m = $("#mobile-nav");
      m.hidden = !m.hidden;
    });
    $$(".mobile-nav-link").forEach((link) =>
      link.addEventListener("click", () => ($("#mobile-nav").hidden = true))
    );

    // Sell triggers
    ["#nav-sell-btn", "#hero-sell-btn", "#inline-sell-btn", "#empty-sell-btn", "#studio-new-listing-btn", "#mobile-sell-btn"].forEach(
      (sel) => {
        const el = $(sel);
        if (el) el.addEventListener("click", () => {
          $("#mobile-nav").hidden = true;
          openSellModal();
        });
      }
    );
    $("#banner-sell-btn").addEventListener("click", () => {
      openSellModal(Number($("#calc-slider").value));
    });

    // Hero inspect
    $("#hero-inspect-btn").addEventListener("click", () => openProductModal("shoe-1"));

    // Cart, Wishlist, Search triggers
    $("#open-cart-btn").addEventListener("click", openCartDrawer);
    $("#open-wishlist-btn").addEventListener("click", openWishlistDrawer);
    $("#open-search-btn").addEventListener("click", () => {
      openOverlay("search-modal");
      const inp = $("#modal-search-input");
      inp.value = "";
      renderModalSearch("");
      setTimeout(() => inp.focus(), 60);
    });

    // Backdrop & close buttons
    $("#backdrop").addEventListener("click", () => closeAllOverlays());
    document.addEventListener("click", (e) => {
      const closeBtn = e.target.closest("[data-close]");
      if (closeBtn) closeAllOverlays();
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openOverlay("search-modal");
        const inp = $("#modal-search-input");
        inp.value = "";
        renderModalSearch("");
        setTimeout(() => inp.focus(), 60);
      } else if (e.key === "Escape" && state.activeModal) {
        closeAllOverlays();
      }
    });

    // Category tabs
    $$(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.category;
        $$(".tab-btn").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        moveTabIndicator();
        renderGrid();
      });
    });
    window.addEventListener("resize", moveTabIndicator);

    // Condition chips
    $$(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.condition = chip.dataset.condition;
        $$(".filter-chip").forEach((c) => c.classList.toggle("active", c === chip));
        renderGrid();
      });
    });

    // User-listed toggle
    $("#only-user-listed").addEventListener("change", (e) => {
      state.onlyUserListed = e.target.checked;
      renderGrid();
    });

    // Search & sort
    $("#search-input").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderGrid();
    });
    $("#sort-select").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderGrid();
    });

    // Reset filters
    $("#reset-filters-btn").addEventListener("click", () => {
      state.category = "All";
      state.condition = "All";
      state.search = "";
      state.sort = "featured";
      state.onlyUserListed = false;
      $("#search-input").value = "";
      $("#sort-select").value = "featured";
      $("#only-user-listed").checked = false;
      $$(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.category === "All"));
      $$(".filter-chip").forEach((c) => c.classList.toggle("active", c.dataset.condition === "All"));
      moveTabIndicator();
      renderGrid();
    });

    // Delegated Product Grid clicks
    $("#product-grid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === "open-product") {
        openProductModal(id);
      } else if (action === "toggle-wish") {
        e.stopPropagation();
        toggleWishlist(id);
      } else if (action === "quick-add") {
        e.stopPropagation();
        const shoe = getShoeById(id);
        if (shoe) addToCart(shoe.id, shoe.sizes[0]);
      }
    });

    // Delegated Cart Drawer ops
    $("#cart-body").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cart-op]");
      if (!btn) return;
      const { cartOp, key } = btn.dataset;
      const item = state.cart.find((i) => i.key === key);
      if (!item) return;
      if (cartOp === "inc") item.qty += 1;
      else if (cartOp === "dec") {
        item.qty -= 1;
        if (item.qty <= 0) state.cart = state.cart.filter((i) => i.key !== key);
      } else if (cartOp === "remove") {
        state.cart = state.cart.filter((i) => i.key !== key);
      }
      persistCart();
      updateCounters();
      renderCart();
    });

    // Delegated Wishlist Drawer ops
    $("#wishlist-body").addEventListener("click", (e) => {
      const move = e.target.closest("[data-wish-move]");
      const rem = e.target.closest("[data-wish-remove]");
      if (move) {
        const shoe = getShoeById(move.dataset.wishMove);
        if (shoe && !shoe.sold) {
          addToCart(shoe.id, shoe.sizes[0]);
          closeAllOverlays();
          openCartDrawer();
        }
      } else if (rem) {
        toggleWishlist(rem.dataset.wishRemove);
        renderWishlist();
      }
    });

    // Modal search input & pick
    $("#modal-search-input").addEventListener("input", (e) => renderModalSearch(e.target.value));
    $("#modal-search-results").addEventListener("click", (e) => {
      const pick = e.target.closest("[data-search-pick]");
      if (pick) openProductModal(pick.dataset.searchPick);
    });

    // How it works toggle
    $$(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.howMode = btn.dataset.mode;
        renderHowSteps();
      });
    });

    // Payout calculator slider
    $("#calc-slider").addEventListener("input", updateCalculator);

    // Sell form live updates
    ["#sell-brand", "#sell-name", "#sell-category", "#sell-condition", "#sell-price", "#sell-retail", "#sell-size", "#sell-colorway"].forEach(
      (sel) => $(sel).addEventListener("input", updateSellPreview)
    );

    // Dropzone upload
    const dz = $("#photo-dropzone");
    const fileInput = $("#sell-photo-input");
    dz.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => handlePhotoFile(e.target.files[0]));
    dz.addEventListener("dragover", (e) => {
      e.preventDefault();
      dz.classList.add("dragover");
    });
    dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("dragover");
      handlePhotoFile(e.dataTransfer.files[0]);
    });

    // Sell form submit
    $("#sell-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const brand = $("#sell-brand").value.trim();
      const name = $("#sell-name").value.trim();
      const priceINR = Number($("#sell-price").value);

      if (!brand || !name || !priceINR || priceINR < 500) {
        toast("Please enter a brand, model name, and valid price (min ₹500).", "accent");
        return;
      }

      const retailRaw = Number($("#sell-retail").value);
      const newShoe = {
        id: `user-${Date.now()}`,
        brand: brand.toUpperCase(),
        name,
        sku: `USR-${String(Math.floor(100 + Math.random() * 900))}`,
        category: $("#sell-category").value,
        condition: $("#sell-condition").value,
        priceINR,
        retailINR: retailRaw > priceINR ? retailRaw : Math.round(priceINR * 1.25 / 100) * 100,
        sizes: [Number($("#sell-size").value)],
        colorway: $("#sell-colorway").value.trim() || "Custom Edition",
        image: state.sellUploadedData || state.sellImage,
        description:
          $("#sell-description").value.trim() ||
          "Listed directly by a verified STRIDE community seller. Ready to ship within 48 hours.",
        seller: {
          name: "Rahul (You)",
          city: $("#sell-city").value.trim() || "Mumbai",
          rating: 5.0,
          sales: state.shoes.filter((s) => s.userListed).length + 1
        },
        featured: true,
        createdAt: Date.now(),
        sold: false,
        userListed: true
      };

      state.shoes.unshift(newShoe);
      persistUserShoes();
      updateCounters();
      renderMyListings();

      // Switch filter to All so new listing is immediately visible
      state.category = "All";
      state.condition = "All";
      state.onlyUserListed = false;
      state.search = "";
      $("#search-input").value = "";
      $("#only-user-listed").checked = false;
      $$(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.category === "All"));
      $$(".filter-chip").forEach((c) => c.classList.toggle("active", c.dataset.condition === "All"));
      moveTabIndicator();
      renderGrid(newShoe.id);

      // Reset form cleanly
      $("#sell-form").reset();
      $("#sell-city").value = "Mumbai";
      state.sellUploadedData = null;
      $("#dropzone-text").textContent = "Click to upload or drag a sneaker image here";
      closeAllOverlays();

      toast(`"${newShoe.name}" is now LIVE on STRIDE!`, "success");
      $("#shop").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Manage My Listings actions
    $("#my-listings-container").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-manage]");
      if (!btn) return;
      const { manage, id } = btn.dataset;
      const shoe = getShoeById(id);
      if (!shoe) return;

      if (manage === "toggle-sold") {
        shoe.sold = !shoe.sold;
        persistUserShoes();
        updateCounters();
        renderGrid();
        renderMyListings();
        toast(shoe.sold ? `Marked "${shoe.name}" as sold.` : `Relisted "${shoe.name}"!`);
      } else if (manage === "edit-price") {
        const next = prompt(`Enter new asking price in INR for ${shoe.name}:`, String(shoe.priceINR));
        const parsed = Number(next);
        if (next !== null && parsed >= 500) {
          shoe.priceINR = Math.round(parsed);
          persistUserShoes();
          renderGrid(shoe.id);
          renderMyListings();
          toast(`Updated price to ${formatPrice(shoe.priceINR)}`, "success");
        }
      } else if (manage === "delete") {
        state.shoes = state.shoes.filter((s) => s.id !== id);
        state.cart = state.cart.filter((i) => i.id !== id);
        state.wishlist = state.wishlist.filter((w) => w !== id);
        persistUserShoes();
        persistCart();
        persistWishlist();
        updateCounters();
        renderGrid();
        renderMyListings();
        toast(`Removed "${shoe.name}" from marketplace`);
      }
    });

    // Newsletter signup
    $("#newsletter-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("#newsletter-email").value.trim();
      if (!email) return;
      $("#newsletter-note").textContent = `You're in! Drop alerts sent to ${email}.`;
      $("#newsletter-note").style.color = "var(--success)";
      e.target.reset();
      toast("Subscribed to STRIDE drop alerts!", "success");
    });
  }

  // Boot
  function boot() {
    initState();
    updateCounters();
    renderGrid();
    renderHowSteps();
    updateCalculator();
    renderMyListings();
    initHeroParallax();
    initMagneticButtons();
    initScrollFX();
    bindEvents();
    requestAnimationFrame(moveTabIndicator);
    window.addEventListener("load", moveTabIndicator);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
