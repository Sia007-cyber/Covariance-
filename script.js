(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var total = slides.length;
  var idx = 0;

  var dotsWrap = document.getElementById("dots");
  var prevBtn = document.getElementById("prevBtn");
  var nextBtn = document.getElementById("nextBtn");

  /* ---------- Persian digits ---------- */
  var toPersianDigits = function (n) {
    var map = { 0: "۰", 1: "۱", 2: "۲", 3: "۳", 4: "۴", 5: "۵", 6: "۶", 7: "۷", 8: "۸", 9: "۹" };
    return String(n)
      .split("")
      .map(function (d) {
        return map[d] !== undefined ? map[d] : d;
      })
      .join("");
  };

  /* ---------- Click-to-reveal steps ([data-s]) ----------
     هر اسلاید تعدادی عنصر data-s دارد. با هر بار next یکی ظاهر می‌شود؛
     وقتی همه ظاهر شدند، next به اسلاید بعد می‌رود. */
  var steps = slides.map(function (s) {
    return Array.prototype.slice.call(s.querySelectorAll("[data-s]"));
  });
  var shown = slides.map(function () {
    return 0;
  });

  function applySteps(i) {
    steps[i].forEach(function (el, k) {
      el.classList.toggle("shown", k < shown[i]);
    });
  }

  slides.forEach(function (s, i) {
    applySteps(i);
  });

  /* ---------- Dots ---------- */
  slides.forEach(function (s, i) {
    var d = document.createElement("div");
    d.className = "dot" + (i === 0 ? " active" : "");
    d.setAttribute("role", "button");
    d.setAttribute("aria-label", "رفتن به اسلاید " + (i + 1));
    d.addEventListener("click", function () {
      goTo(i);
    });
    dotsWrap.appendChild(d);
  });

  document.getElementById("totalNum").textContent = toPersianDigits(total);

  /* ---------- Auto stagger ([data-d]) ---------- */
  function stagger(slide) {
    var els = slide.querySelectorAll("[data-d]");
    els.forEach(function (el) {
      el.classList.remove("in");
    });
    els.forEach(function (el, i) {
      el.style.transitionDelay = i * 65 + "ms";
      requestAnimationFrame(function () {
        setTimeout(function () {
          el.classList.add("in");
        }, 30);
      });
    });
  }

  function clearStagger(slide) {
    var els = slide.querySelectorAll("[data-d]");
    els.forEach(function (el) {
      el.classList.remove("in");
      el.style.transitionDelay = "0ms";
    });
  }

  /* ---------- Auto-fit ----------
     اگر محتوای یک اسلاید از ارتفاع صفحه بیشتر شد، کل آن را کمی کوچک می‌کنیم
     تا بدون اسکرول جا شود (حداقل ۶۰٪). عنصرهای data-s هم فضایشان را از قبل
     اشغال کرده‌اند، پس با هر کلیک چیزی جابه‌جا نمی‌شود. */
  /* روی موبایل خیلی کوچک‌کردن متن خوانایی را از بین می‌برد؛ حداقل بالاتر است
     و باقی محتوا با اسکرول عمودی داخل اسلاید در دسترس می‌ماند. */
  function minZoom() {
    return window.innerWidth <= 640 ? 0.82 : 0.6;
  }

  function fitSlide(slide) {
    var inner = slide.querySelector(".slide-inner");
    if (!inner) return;
    inner.style.zoom = "";
    var cs = getComputedStyle(slide);
    var avail = slide.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var need = inner.scrollHeight;
    if (need > avail + 8) {
      inner.style.zoom = Math.max(minZoom(), avail / need).toFixed(3);
    }
  }

  function fitAll() {
    slides.forEach(fitSlide);
  }

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitAll, 120);
  });

  window.addEventListener("orientationchange", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitAll, 300);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitAll);
  }

  /* ---------- Render ---------- */
  function updateUI() {
    document.getElementById("progressFill").style.width = ((idx + 1) / total) * 100 + "%";
    document.getElementById("curNum").textContent = toPersianDigits(idx + 1);
    document.querySelectorAll(".dot").forEach(function (d, i) {
      d.classList.toggle("active", i === idx);
    });
    prevBtn.disabled = idx === 0 && shown[idx] === 0;
    nextBtn.disabled = idx === total - 1 && shown[idx] >= steps[idx].length;
  }

  function render() {
    slides.forEach(function (s, i) {
      if (i === idx) {
        s.classList.add("active");
      } else {
        s.classList.remove("active");
        clearStagger(s);
      }
    });
    var active = slides[idx];
    setTimeout(function () {
      stagger(active);
    }, 60);

    updateUI();

    if (window.history && history.replaceState) {
      history.replaceState(null, "", "#" + (idx + 1));
    }

    document.dispatchEvent(
      new CustomEvent("slideenter", { detail: { index: idx, slide: active } })
    );
  }

  /* ---------- Navigation ---------- */
  function goTo(i) {
    if (i < 0 || i >= total || i === idx) return;
    var back = i < idx;
    idx = i;
    // وقتی به عقب برمی‌گردیم همه‌ی مراحل نمایان باشند؛ وقتی جلو می‌رویم از اول
    shown[idx] = back ? steps[idx].length : 0;
    applySteps(idx);
    render();
  }

  function next() {
    if (shown[idx] < steps[idx].length) {
      shown[idx]++;
      applySteps(idx);
      updateUI();
    } else if (idx < total - 1) {
      goTo(idx + 1);
    }
  }

  function prev() {
    if (shown[idx] > 0) {
      shown[idx]--;
      applySteps(idx);
      updateUI();
    } else if (idx > 0) {
      goTo(idx - 1);
    }
  }

  nextBtn.addEventListener("click", next);
  prevBtn.addEventListener("click", prev);

  /* ---------- Keyboard ----------
     پایین / Space / PageDown / فلش چپ (در RTL یعنی جلو) = بعدی
     بالا / PageUp / فلش راست = قبلی
     Home / End = اول / آخر،  F = تمام‌صفحه */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var k = e.key;
    if (k === "ArrowDown" || k === "ArrowLeft" || k === "PageDown" || k === " " || e.code === "Space") {
      e.preventDefault();
      next();
    } else if (k === "ArrowUp" || k === "ArrowRight" || k === "PageUp") {
      e.preventDefault();
      prev();
    } else if (k === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (k === "End") {
      e.preventDefault();
      goTo(total - 1);
    } else if (k === "f" || k === "F") {
      e.preventDefault();
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
      }
    }
  });

  /* ---------- Touch swipe (عمودی) ----------
     اگر محتوای اسلاید خودش اسکرول دارد، فقط وقتی به ابتدا/انتهای آن رسیده‌ایم
     و باز هم کشیده شود، اسلاید عوض می‌شود. */
  var touchStartX = null;
  var touchStartY = null;
  var startScrollTop = 0;
  var startScrollHeight = 0;
  var startClientHeight = 0;
  var SWIPE_THRESHOLD = 46;

  document.addEventListener(
    "touchstart",
    function (e) {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      var inner = slides[idx] ? slides[idx].querySelector(".slide-inner") : null;
      if (inner) {
        startScrollTop = inner.scrollTop;
        startScrollHeight = inner.scrollHeight;
        startClientHeight = inner.clientHeight;
      } else {
        startScrollTop = 0;
        startScrollHeight = 0;
        startClientHeight = 0;
      }
    },
    { passive: true }
  );

  document.addEventListener(
    "touchend",
    function (e) {
      if (touchStartX === null) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;

      if (Math.abs(dx) > Math.abs(dy)) return;
      if (Math.abs(dy) < SWIPE_THRESHOLD) return;

      var atBottom = startScrollTop + startClientHeight >= startScrollHeight - 2;
      var atTop = startScrollTop <= 2;

      if (dy < 0 && atBottom) {
        next();
      } else if (dy > 0 && atTop) {
        prev();
      }
    },
    { passive: true }
  );

  /* ---------- Start (با پشتیبانی از #شماره در آدرس) ---------- */
  var fromHash = parseInt(window.location.hash.replace("#", ""), 10);
  if (!isNaN(fromHash) && fromHash >= 1 && fromHash <= total) {
    idx = fromHash - 1;
  }
  fitAll();
  render();
})();