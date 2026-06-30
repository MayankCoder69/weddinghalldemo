/* =========================================================================
   NILAYA — THE LAKE ESTATE
   Vanilla JS interactions. No frameworks, no build step.
   ========================================================================= */
(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -----------------------------------------------------------------------
     Utility
     ----------------------------------------------------------------------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  document.addEventListener("DOMContentLoaded", function () {
    initYear();
    initNav();
    initProgressBar();
    initCursor();
    initScrollReveal();
    initParallaxAndZoom();
    initCarousel({
      root: "#spacesCarousel",
      track: "#spacesTrack",
      dots: "#spacesDots",
      itemSelector: ".space-card",
      loop: false
    });
    initCarousel({
      root: "#testimonialCarousel",
      track: "#testimonialTrack",
      dots: "#testimonialDots",
      itemSelector: ".t-card",
      loop: true,
      autoplay: true
    });
    initAccordion();
    initPricingToggle();
    initStoryToggles();
    initLightbox();
    initForm();
    initNewsletter();
  });

  function initYear() {
    var el = $("#year");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* -----------------------------------------------------------------------
     Navigation — sticky style change + mobile menu
     ----------------------------------------------------------------------- */
  function initNav() {
    var nav = $("#siteNav");
    var toggle = $("#navToggle");
    var links = $("#navLinks");
    if (!nav) return;

    function onScroll() {
      nav.classList.toggle("is-scrolled", window.scrollY > 40);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (toggle && links) {
      toggle.addEventListener("click", function () {
        var open = links.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      });
      $all("a", links).forEach(function (a) {
        a.addEventListener("click", function () {
          links.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  /* -----------------------------------------------------------------------
     Scroll progress bar
     ----------------------------------------------------------------------- */
  function initProgressBar() {
    var bar = $("#progressBar");
    if (!bar) return;
    function update() {
      var h = document.documentElement;
      var scrollTop = h.scrollTop || document.body.scrollTop;
      var height = h.scrollHeight - h.clientHeight;
      var pct = height > 0 ? (scrollTop / height) * 100 : 0;
      bar.style.width = pct + "%";
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  /* -----------------------------------------------------------------------
     Custom cursor
     ----------------------------------------------------------------------- */
  function initCursor() {
    if (prefersReducedMotion) return;
    var cursor = $("#cursor");
    if (!cursor || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    var dot = $(".cursor__dot", cursor);
    var ring = $(".cursor__ring", cursor);
    var ringX = 0, ringY = 0, mouseX = 0, mouseY = 0;

    document.addEventListener("mousemove", function (e) {
      mouseX = e.clientX; mouseY = e.clientY;
      dot.style.transform = "translate(" + mouseX + "px," + mouseY + "px) translate(-50%,-50%)";
    });

    function loop() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      ring.style.transform = "translate(" + ringX + "px," + ringY + "px) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    }
    loop();

    var interactive = "a, button, input, select, textarea, [data-lightbox]";
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest(interactive)) cursor.classList.add("is-active");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest(interactive)) cursor.classList.remove("is-active");
    });
    document.addEventListener("mouseleave", function () { cursor.classList.add("is-hidden"); });
    document.addEventListener("mouseenter", function () { cursor.classList.remove("is-hidden"); });
  }

  /* -----------------------------------------------------------------------
     Scroll-triggered reveal animations (fluid easing defined in CSS)
     ----------------------------------------------------------------------- */
  function initScrollReveal() {
    var items = $all("[data-reveal]");
    var dividers = $all(".motif-divider");
    var all = items.concat(dividers);
    if (!("IntersectionObserver" in window) || all.length === 0) {
      all.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });

    all.forEach(function (el) { observer.observe(el); });
  }

  /* -----------------------------------------------------------------------
     Parallax (background imagery moves slower than foreground)
     + scroll-based image zoom on hero & key photography
     ----------------------------------------------------------------------- */
  function initParallaxAndZoom() {
    if (prefersReducedMotion) return;

    var parallaxEls = $all("[data-parallax]");
    var zoomEls = $all("[data-zoom]");
    var zoomSoftEls = $all("[data-zoom-soft]");

    if (parallaxEls.length === 0 && zoomEls.length === 0 && zoomSoftEls.length === 0) return;

    var ticking = false;

    function update() {
      var vh = window.innerHeight;

      parallaxEls.forEach(function (el) {
        var rect = el.parentElement.getBoundingClientRect();
        var speed = parseFloat(el.getAttribute("data-speed")) || 0.3;
        var offset = rect.top * speed;
        el.style.transform = "translate3d(0," + offset + "px,0)";
      });

      zoomEls.forEach(function (el) {
        var rect = el.closest(".hero__media") ? el.closest(".hero__media").getBoundingClientRect() : el.getBoundingClientRect();
        var progress = clamp(1 - rect.top / vh, 0, 1);
        var scale = 1.06 + progress * 0.1;
        el.style.transform = "scale(" + scale + ")";
      });

      zoomSoftEls.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        var center = rect.top + rect.height / 2;
        var dist = Math.abs(center - vh / 2) / vh;
        var scale = clamp(1.12 - dist * 0.18, 1, 1.12);
        el.style.transform = "scale(" + scale + ")";
      });

      ticking = false;
    }

    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  }

  /* -----------------------------------------------------------------------
     Generic horizontal drag/swipe carousel
     Used for: Spaces gallery, Testimonials
     ----------------------------------------------------------------------- */
  function initCarousel(opts) {
    var root = $(opts.root);
    var track = $(opts.track);
    var dotsHost = opts.dots ? $(opts.dots) : null;
    if (!root || !track) return;

    var viewport = track.closest(".carousel__viewport");
    var items = $all(opts.itemSelector, track);
    if (items.length === 0) return;

    var index = 0;
    var isDragging = false;
    var startX = 0;
    var startTranslate = 0;
    var currentTranslate = 0;
    var autoplayTimer = null;

    function itemWidth() {
      var style = getComputedStyle(track);
      var gap = parseFloat(style.gap) || 0;
      return items[0].getBoundingClientRect().width + gap;
    }

    function visibleCount() {
      return Math.max(1, Math.floor(viewport.clientWidth / itemWidth()));
    }

    function maxIndex() {
      return Math.max(0, items.length - visibleCount());
    }

    function buildDots() {
      if (!dotsHost) return;
      dotsHost.innerHTML = "";
      var count = maxIndex() + 1;
      for (var i = 0; i < count; i++) {
        var d = document.createElement("span");
        if (i === 0) d.classList.add("is-active");
        dotsHost.appendChild(d);
      }
    }

    function updateDots() {
      if (!dotsHost) return;
      $all("span", dotsHost).forEach(function (d, i) {
        d.classList.toggle("is-active", i === index);
      });
    }

    function goTo(i, animate) {
      index = clamp(i, 0, maxIndex());
      currentTranslate = -index * itemWidth();
      track.style.transition = animate === false ? "none" : "";
      track.style.transform = "translateX(" + currentTranslate + "px)";
      updateDots();
    }

    var prevBtn = $('[data-carousel-prev="' + opts.track.replace("#", "") + '"]');
    var nextBtn = $('[data-carousel-next="' + opts.track.replace("#", "") + '"]');
    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(index - 1); resetAutoplay(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(index + 1); resetAutoplay(); });

    /* Pointer / drag support */
    function pointerDown(e) {
      isDragging = true;
      startX = (e.touches ? e.touches[0].clientX : e.clientX);
      startTranslate = currentTranslate;
      viewport.classList.add("is-dragging");
      track.style.transition = "none";
    }
    function pointerMove(e) {
      if (!isDragging) return;
      var x = (e.touches ? e.touches[0].clientX : e.clientX);
      var delta = x - startX;
      currentTranslate = startTranslate + delta;
      track.style.transform = "translateX(" + currentTranslate + "px)";
    }
    function pointerUp(e) {
      if (!isDragging) return;
      isDragging = false;
      viewport.classList.remove("is-dragging");
      var x = (e.changedTouches ? e.changedTouches[0].clientX : e.clientX);
      var delta = x - startX;
      track.style.transition = "";
      if (Math.abs(delta) > 50) {
        goTo(delta < 0 ? index + 1 : index - 1);
      } else {
        goTo(index);
      }
      resetAutoplay();
    }

    viewport.addEventListener("mousedown", pointerDown);
    window.addEventListener("mousemove", pointerMove);
    window.addEventListener("mouseup", pointerUp);
    viewport.addEventListener("touchstart", pointerDown, { passive: true });
    viewport.addEventListener("touchmove", pointerMove, { passive: true });
    viewport.addEventListener("touchend", pointerUp);

    /* Keyboard support when carousel has focus */
    viewport.setAttribute("tabindex", "0");
    viewport.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { goTo(index + 1); resetAutoplay(); }
      if (e.key === "ArrowLeft") { goTo(index - 1); resetAutoplay(); }
    });

    function resetAutoplay() {
      if (!opts.autoplay || prefersReducedMotion) return;
      clearInterval(autoplayTimer);
      autoplayTimer = setInterval(function () {
        var next = index + 1;
        if (next > maxIndex()) next = 0;
        goTo(next);
      }, 6000);
    }

    if (opts.autoplay && !prefersReducedMotion) {
      resetAutoplay();
      root.addEventListener("mouseenter", function () { clearInterval(autoplayTimer); });
      root.addEventListener("mouseleave", resetAutoplay);
      viewport.addEventListener("focusin", function () { clearInterval(autoplayTimer); });
      viewport.addEventListener("focusout", resetAutoplay);
    }

    window.addEventListener("resize", function () {
      buildDots();
      goTo(index, false);
    });

    buildDots();
    goTo(0, false);
  }

  /* -----------------------------------------------------------------------
     FAQ accordion
     ----------------------------------------------------------------------- */
  function initAccordion() {
    $all(".accordion__item").forEach(function (item) {
      var trigger = $(".accordion__trigger", item);
      if (!trigger) return;
      trigger.addEventListener("click", function () {
        var willOpen = !item.classList.contains("is-open");
        item.classList.toggle("is-open", willOpen);
        trigger.setAttribute("aria-expanded", String(willOpen));
      });
    });
  }

  /* -----------------------------------------------------------------------
     Packages: pricing context toggle (tabs)
     ----------------------------------------------------------------------- */
  function initPricingToggle() {
    var buttons = $all(".pricing-toggle__btn");
    if (buttons.length === 0) return;
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-selected", String(b === btn));
        });
        var context = btn.getAttribute("data-context");
        var showFull = context === "full";
        $all("[data-price-full]").forEach(function (el) { el.classList.toggle("is-hidden", !showFull); });
        $all("[data-price-reception]").forEach(function (el) { el.classList.toggle("is-hidden", showFull); });
      });
    });
  }

  /* -----------------------------------------------------------------------
     Featured stories: "Read the full story" expand
     ----------------------------------------------------------------------- */
  function initStoryToggles() {
    $all("[data-story-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var more = btn.parentElement.querySelector("[data-story-more]");
        var open = more.classList.toggle("is-hidden") === false;
        btn.setAttribute("aria-expanded", String(open));
        btn.textContent = open ? "Show less" : "Read the full story";
      });
    });
  }

  /* -----------------------------------------------------------------------
     Lightbox — used by Spaces "View Space" buttons and the Real Wedding gallery
     ----------------------------------------------------------------------- */
  function initLightbox() {
    var lightbox = $("#lightbox");
    if (!lightbox) return;
    var imgEl = $("#lightboxImg");
    var titleEl = $("#lightboxTitle");
    var captionEl = $("#lightboxCaption");
    var closeBtn = $("#lightboxClose");
    var prevBtn = $("#lightboxPrev");
    var nextBtn = $("#lightboxNext");

    var allTriggers = $all("[data-lightbox]");
    var currentGroup = [];
    var currentIndex = 0;
    var lastFocused = null;

    function groupFor(trigger) {
      var galleryName = trigger.getAttribute("data-gallery");
      if (!galleryName) return [trigger];
      return allTriggers.filter(function (t) { return t.getAttribute("data-gallery") === galleryName; });
    }

    function render() {
      var trigger = currentGroup[currentIndex];
      imgEl.src = trigger.getAttribute("data-img");
      imgEl.alt = trigger.getAttribute("data-title") || "";
      titleEl.textContent = trigger.getAttribute("data-title") || "";
      captionEl.textContent = trigger.getAttribute("data-caption") || "";
      var hasMultiple = currentGroup.length > 1;
      prevBtn.style.display = hasMultiple ? "" : "none";
      nextBtn.style.display = hasMultiple ? "" : "none";
    }

    function open(trigger) {
      lastFocused = document.activeElement;
      currentGroup = groupFor(trigger);
      currentIndex = currentGroup.indexOf(trigger);
      render();
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }

    function close() {
      lightbox.hidden = true;
      document.body.style.overflow = "";
      if (lastFocused) lastFocused.focus();
    }

    function step(dir) {
      currentIndex = (currentIndex + dir + currentGroup.length) % currentGroup.length;
      render();
    }

    allTriggers.forEach(function (trigger) {
      trigger.addEventListener("click", function (e) {
        e.preventDefault();
        open(trigger);
      });
    });

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", function () { step(-1); });
    nextBtn.addEventListener("click", function () { step(1); });

    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) close();
    });

    document.addEventListener("keydown", function (e) {
      if (lightbox.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    });
  }

  /* -----------------------------------------------------------------------
     Inquiry form — vanilla validation with success state
     ----------------------------------------------------------------------- */
  function initForm() {
    var form = $("#inquireForm");
    if (!form) return;
    var fieldsWrap = $("#formFields");
    var successWrap = $("#formSuccess");

    var validators = {
      fullName: function (v) { return v.trim().length >= 2 ? "" : "Please enter your full name."; },
      email: function (v) {
        var re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(v.trim()) ? "" : "Please enter a valid email address.";
      },
      phone: function (v) {
        var digits = v.replace(/\D/g, "");
        return digits.length >= 7 ? "" : "Please enter a valid phone number.";
      },
      eventDate: function (v) {
        if (!v) return "Please select a date.";
        var chosen = new Date(v + "T00:00:00");
        var today = new Date(); today.setHours(0, 0, 0, 0);
        return chosen >= today ? "" : "Please choose a date in the future.";
      },
      guestCount: function (v) { return v ? "" : "Please select an estimated guest count."; },
      eventType: function (v) { return v ? "" : "Please select an event type."; },
      budget: function (v) { return v ? "" : "Please select a budget range."; }
    };

    function showError(name, message) {
      var input = form.elements[name];
      var errorEl = $("#err-" + name);
      var field = input.closest(".field");
      if (errorEl) errorEl.textContent = message;
      if (field) field.classList.toggle("has-error", !!message);
    }

    Object.keys(validators).forEach(function (name) {
      var input = form.elements[name];
      if (!input) return;
      input.addEventListener("blur", function () {
        showError(name, validators[name](input.value));
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var isValid = true;
      Object.keys(validators).forEach(function (name) {
        var input = form.elements[name];
        if (!input) return;
        var message = validators[name](input.value);
        showError(name, message);
        if (message) isValid = false;
      });

      if (!isValid) {
        var firstError = form.querySelector(".has-error input, .has-error select, .has-error textarea");
        if (firstError) firstError.focus();
        return;
      }

      /* No backend in this template — simulate a successful submission. */
      fieldsWrap.hidden = true;
      successWrap.hidden = false;
      successWrap.focus && successWrap.setAttribute("tabindex", "-1");
      successWrap.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
    });
  }

  /* -----------------------------------------------------------------------
     Footer newsletter / brochure signup
     ----------------------------------------------------------------------- */
  function initNewsletter() {
    var form = $("#newsletterForm");
    if (!form) return;
    var msg = $("#newsletterMsg");
    var input = $("#newsletterEmail");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(input.value.trim())) {
        msg.textContent = "Please enter a valid email address.";
        return;
      }
      msg.textContent = "Thank you — the brochure is on its way to your inbox.";
      form.reset();
    });
  }

})();
