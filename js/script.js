
document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

  const loader = $("#pageLoader");
  const header = $("#mainHeader");
  const menuBtn = $("#mobileMenuBtn");
  const mobileNav = $("#mainNav");
  const searchOverlay = $("#searchOverlay");
  const searchInput = $("#searchInput");
  const cartOverlay = $("#cartOverlay");
  const cartDrawer = $("#cartDrawer");
  const cartItems = $("#cartItems");
  const cartTotal = $("#cartTotal");
  const toast = $("#toastNotification");
  const toastMessage = $("#toastMessage");

  let cart = [];
  let wishlist = [];
  let toastTimer;

  // SAFE LOCAL STORAGE
  try {
    cart = JSON.parse(localStorage.getItem("shopnova-cart")) || [];
    wishlist = JSON.parse(localStorage.getItem("shopnova-wishlist")) || [];
  } catch {
    cart = [];
    wishlist = [];
  }

  // PAGE LOADER
  window.addEventListener("load", () => {
    setTimeout(() => loader?.classList.add("loaded"), 500);
  });

  // Fallback in case the load event already fired
  if (document.readyState === "complete") {
    setTimeout(() => loader?.classList.add("loaded"), 500);
  }

  // HEADER SCROLL EFFECT
  function handleScroll() {
    header?.classList.toggle("scrolled", window.scrollY > 30);
    $("#backToTop")?.classList.toggle("visible", window.scrollY > 500);
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  // SCROLL REVEAL
  const revealElements = $$(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });

    revealElements.forEach(element => revealObserver.observe(element));
  } else {
    revealElements.forEach(element => element.classList.add("visible"));
  }

  // TOAST MESSAGE
  function showToast(message) {
    if (!toast || !toastMessage) return;

    toastMessage.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2300);
  }

  // MOBILE NAVIGATION
  menuBtn?.addEventListener("click", () => {
    const isOpen = mobileNav.classList.toggle("open");
    menuBtn.classList.toggle("active", isOpen);
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  $$("#mainNav a").forEach(link => {
    link.addEventListener("click", () => {
      mobileNav?.classList.remove("open");
      menuBtn?.classList.remove("active");
      menuBtn?.setAttribute("aria-expanded", "false");
    });
  });

  // SEARCH OVERLAY
  function openSearch() {
    searchOverlay?.classList.add("open");
    document.body.classList.add("locked");
    setTimeout(() => searchInput?.focus(), 250);
  }

  function closeSearch() {
    searchOverlay?.classList.remove("open");
    document.body.classList.remove("locked");
  }

  $("#searchToggle")?.addEventListener("click", openSearch);
  $("#searchClose")?.addEventListener("click", closeSearch);

  searchOverlay?.addEventListener("click", event => {
    if (event.target === searchOverlay) closeSearch();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeSearch();
      closeCart();
    }
  });

  // PRODUCT FILTERS
  const products = $$(".product-card");
  const filterButtons = $$(".filter-btn");
  const emptyProducts = $("#emptyProducts");

  function filterProducts(category) {
    let visibleCount = 0;

    products.forEach(product => {
      const matches = category === "all" ||
        product.dataset.category === category;

      product.classList.toggle("hidden", !matches);

      if (matches) visibleCount++;
    });

    if (emptyProducts) {
      emptyProducts.style.display = visibleCount ? "none" : "block";
    }

    filterButtons.forEach(button => {
      button.classList.toggle("active", button.dataset.filter === category);
    });
  }

  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      filterProducts(button.dataset.filter);
    });
  });

  // COLLECTION SHORTCUTS
  $$(".collection-card").forEach(card => {
    card.addEventListener("click", () => {
      const category = card.dataset.collection;

      if (category) filterProducts(category);
    });
  });

  // SEARCH PRODUCTS
  $("#searchForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const query = searchInput.value.trim().toLowerCase();
    if (!query) return;

    let count = 0;

    products.forEach(product => {
      const name = product.dataset.name.toLowerCase();
      const category = product.dataset.category.toLowerCase();
      const matches = name.includes(query) || category.includes(query);

      product.classList.toggle("hidden", !matches);

      if (matches) count++;
    });

    filterButtons.forEach(button => button.classList.remove("active"));

    if (emptyProducts) {
      emptyProducts.style.display = count ? "none" : "block";
    }

    closeSearch();
    document.querySelector("#new-arrivals").scrollIntoView({
      behavior: "smooth"
    });

    showToast(count ? `${count} product(s) found` : "No matching products found");
  });

  // WISHLIST
  function saveWishlist() {
    localStorage.setItem("shopnova-wishlist", JSON.stringify(wishlist));
    updateWishlistCount();
  }

  function updateWishlistCount() {
    $$(".wishlist-count").forEach(element => {
      element.textContent = wishlist.length;
    });

    products.forEach(product => {
      const button = $(".product-wishlist", product);
      if (!button) return;

      const isSaved = wishlist.includes(product.dataset.productId);
      button.classList.toggle("active", isSaved);
      button.textContent = isSaved ? "♥" : "♡";
    });
  }

  products.forEach(product => {
    const button = $(".product-wishlist", product);
    if (!button) return;

    button.addEventListener("click", () => {
      const id = product.dataset.productId;

      if (wishlist.includes(id)) {
        wishlist = wishlist.filter(item => item !== id);
        showToast("Removed from wishlist");
      } else {
        wishlist.push(id);
        showToast("Added to wishlist");
      }

      saveWishlist();
    });
  });

  // WISHLIST HEADER SHORTCUT
  $$(".wishlist-toggle").forEach(button => {
    button.addEventListener("click", () => {
      filterProducts("all");

      products.forEach(product => {
        product.classList.toggle(
          "hidden",
          !wishlist.includes(product.dataset.productId)
        );
      });

      filterButtons.forEach(item => item.classList.remove("active"));

      const count = wishlist.length;
      if (emptyProducts) {
        emptyProducts.style.display = count ? "none" : "block";
        if (!count) emptyProducts.textContent = "Your wishlist is empty.";
        else emptyProducts.textContent = "No products found.";
      }

      $("#new-arrivals").scrollIntoView({ behavior: "smooth" });
      showToast(count ? `${count} saved item(s)` : "Your wishlist is empty");
    });
  });

  // CART HELPERS
  function saveCart() {
    localStorage.setItem("shopnova-cart", JSON.stringify(cart));
    renderCart();
  }

  function updateCartCount() {
    const count = cart.reduce((total, item) => total + item.quantity, 0);

    $$(".cart-count").forEach(element => {
      element.textContent = count;
    });
  }

  function addToCart(product) {
    const id = product.dataset.productId;
    const existing = cart.find(item => item.id === id);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id,
        name: product.dataset.name,
        price: Number(product.dataset.price),
        image: product.dataset.image,
        quantity: 1
      });
    }

    saveCart();
    showToast("Added to your bag");
  }

  // ADD TO BAG BUTTONS
  products.forEach(product => {
    $$(".quick-add, [data-add-to-cart]", product).forEach(button => {
      button.addEventListener("click", event => {
        event.preventDefault();
        addToCart(product);
      });
    });
  });

  // CART RENDER
  function renderCart() {
    if (!cartItems || !cartTotal) return;

    updateCartCount();

    if (!cart.length) {
      cartItems.innerHTML = '<div class="cart-empty">Your bag is currently empty.</div>';
      cartTotal.textContent = "$0.00";
      return;
    }

    cartItems.innerHTML = cart.map(item => `
      <div class="cart-item" data-cart-id="${item.id}">
        <img src="${item.image}" alt="${item.name}">
        <div>
          <h4>${item.name}</h4>
          <p>$${item.price.toFixed(2)}</p>
          <div class="quantity-control">
            <button type="button" data-quantity="minus" aria-label="Decrease quantity">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-quantity="plus" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button type="button" class="remove-item" data-remove-item>Remove</button>
      </div>
    `).join("");

    const subtotal = cart.reduce(
      (total, item) => total + item.price * item.quantity, 0
    );

    cartTotal.textContent = `$${subtotal.toFixed(2)}`;
  }

  // CART QUANTITY AND REMOVE ACTIONS
  cartItems?.addEventListener("click", event => {
    const cartRow = event.target.closest("[data-cart-id]");
    if (!cartRow) return;

    const id = cartRow.dataset.cartId;
    const item = cart.find(product => product.id === id);

    if (!item) return;

    if (event.target.closest("[data-quantity]")) {
      const action = event.target.closest("[data-quantity]").dataset.quantity;

      if (action === "plus") item.quantity++;
      if (action === "minus") item.quantity--;

      if (item.quantity <= 0) {
        cart = cart.filter(product => product.id !== id);
      }

      saveCart();
    }

    if (event.target.closest("[data-remove-item]")) {
      cart = cart.filter(product => product.id !== id);
      saveCart();
      showToast("Item removed");
    }
  });

  // OPEN AND CLOSE CART
  function openCart() {
    cartOverlay?.classList.add("open");
    cartDrawer?.classList.add("open");
    document.body.classList.add("locked");
  }

  function closeCart() {
    cartOverlay?.classList.remove("open");
    cartDrawer?.classList.remove("open");
    document.body.classList.remove("locked");
  }

  $$(".cart-toggle").forEach(button => {
    button.addEventListener("click", openCart);
  });

  $(".cart-close")?.addEventListener("click", closeCart);
  cartOverlay?.addEventListener("click", closeCart);

  // DEMO CHECKOUT
  $(".checkout-btn")?.addEventListener("click", () => {
    if (!cart.length) {
      showToast("Your bag is empty");
      return;
    }

    showToast("Demo store: checkout is not connected yet");
  });

  // NEWSLETTER DEMO
  $("#newsletterForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const email = $("#newsletterEmail").value.trim();

    if (!email) return;

    $("#newsletterMessage").textContent =
      "Thank you! Newsletter signup is currently a demo feature.";

    $("#newsletterEmail").value = "";
    showToast("Thank you for subscribing");
  });

  // BACK TO TOP
  $("#backToTop")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // INITIAL STATE
  updateWishlistCount();
  renderCart();
});
/* PREMIUM DYNAMIC CURSOR GLOW */

const cursorGlow = document.getElementById("cursorGlow");

if (cursorGlow && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  let mouseX = 0;
  let mouseY = 0;
  let glowX = 0;
  let glowY = 0;

  document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    const element = document.elementFromPoint(mouseX, mouseY);

    if (element) {
      const surface = getComputedStyle(element).backgroundColor;
      const rgb = surface.match(/\d+/g);

      if (rgb && rgb.length >= 3) {
        const [r, g, b] = rgb.map(Number);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;

        cursorGlow.classList.toggle("light-surface", brightness > 150);
      }
    }
  });

  function animateCursorGlow() {
    glowX += (mouseX - glowX) * 0.16;
    glowY += (mouseY - glowY) * 0.16;

    cursorGlow.style.transform =
      `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;

    requestAnimationFrame(animateCursorGlow);
  }

  animateCursorGlow();
}