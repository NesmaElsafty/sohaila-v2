(() => {
  const assetPrefix = /\/ar(\/|$)/.test(location.pathname) ? "../" : "";
  const asset = (path) => `${assetPrefix}${path}`;
  const isAr = assetPrefix === "../" || document.documentElement.lang === "ar";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobilePerf =
    window.matchMedia("(max-width: 900px)").matches ||
    (window.matchMedia("(pointer: coarse)").matches && window.innerWidth <= 1200) ||
    (typeof navigator !== "undefined" && navigator.maxTouchPoints > 1 && window.innerWidth <= 1024);
  document.documentElement.classList.toggle("js-motion", true);
  document.documentElement.classList.toggle("is-mobile-perf", isMobilePerf);
  if (!document.body.classList.contains("js-motion")) {
    document.body.classList.add("js-motion");
  }

  /* Ambient motion graphic canvas (sitewide) — skip on mobile for performance */
  if (!reducedMotion && !isMobilePerf && !document.querySelector(".motion-canvas")) {
    const canvas = document.createElement("div");
    canvas.className = "motion-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.innerHTML = `
      <span class="motion-canvas__orb motion-canvas__orb--a" data-orb="a"></span>
      <span class="motion-canvas__orb motion-canvas__orb--b" data-orb="b"></span>
      <span class="motion-canvas__orb motion-canvas__orb--c" data-orb="c"></span>
      <span class="motion-canvas__grid"></span>
    `;
    document.body.prepend(canvas);

    const orbs = [...canvas.querySelectorAll("[data-orb]")];
    let mx = 0.5;
    let my = 0.5;
    let raf = 0;
    const renderOrbs = () => {
      raf = 0;
      orbs.forEach((orb, index) => {
        const strength = (index + 1) * 8;
        const x = (mx - 0.5) * strength;
        const y = (my - 0.5) * strength;
        orb.style.translate = `${x}px ${y}px`;
      });
    };
    window.addEventListener(
      "pointermove",
      (event) => {
        mx = event.clientX / Math.max(1, window.innerWidth);
        my = event.clientY / Math.max(1, window.innerHeight);
        if (!raf) raf = requestAnimationFrame(renderOrbs);
      },
      { passive: true }
    );
  }

  /* —— Branded page loader (demo-style wipe + galaxy in dark mode) —— */
  const pageLoader = (() => {
    const WRITE_MS = 600;
    const EXIT_MS = 420;
    const LOGO = asset("assets/logos/logo-reveal-fuchsia.png");
    let overlay = null;
    let revealRaf = 0;
    let galaxyRaf = 0;
    let galaxyPoints = [];

    const lerp = (a, b, t) => a + (b - a) * t;
    const sampleKeyframes = (times, values, t) => {
      if (t <= times[0]) return values[0];
      if (t >= times[times.length - 1]) return values[values.length - 1];
      for (let i = 0; i < times.length - 1; i += 1) {
        if (t >= times[i] && t <= times[i + 1]) {
          const local = (t - times[i]) / (times[i + 1] - times[i]);
          return lerp(values[i], values[i + 1], local);
        }
      }
      return values[values.length - 1];
    };

    const ensure = () => {
      if (overlay?.isConnected) return overlay;
      overlay = document.getElementById("page-loader");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "page-loader";
        overlay.className = "page-transition";
        overlay.setAttribute("aria-hidden", "true");
        overlay.innerHTML =
          '<div class="page-transition__veil"></div><canvas class="page-transition__galaxy" aria-hidden="true"></canvas><div class="page-transition__logo-wrap"></div>';
        document.body.appendChild(overlay);
      } else if (!overlay.querySelector(".page-transition__logo-wrap")) {
        overlay.innerHTML =
          '<div class="page-transition__veil"></div><canvas class="page-transition__galaxy" aria-hidden="true"></canvas><div class="page-transition__logo-wrap"></div>';
      }
      return overlay;
    };

    const applyRevealProgress = (wrap, progress) => {
      const upper = sampleKeyframes([0, 0.07, 0.64, 1], [0, 0, 100, 100], progress);
      const signature = sampleKeyframes([0, 0.64, 0.83, 1], [0, 0, 100, 100], progress);
      const english = sampleKeyframes([0, 0.83, 0.96, 1], [0, 0, 100, 100], progress);
      wrap.style.setProperty("--reveal-upper", `${upper.toFixed(2)}%`);
      wrap.style.setProperty("--reveal-signature", `${signature.toFixed(2)}%`);
      wrap.style.setProperty("--reveal-english", `${english.toFixed(2)}%`);
    };

    const stopReveal = () => {
      if (revealRaf) cancelAnimationFrame(revealRaf);
      revealRaf = 0;
    };

    const startReveal = (wrap) => {
      stopReveal();
      applyRevealProgress(wrap, 0);
      const start = performance.now();
      const frame = (now) => {
        const progress = Math.min(1, (now - start) / WRITE_MS);
        applyRevealProgress(wrap, progress);
        if (progress < 1) revealRaf = requestAnimationFrame(frame);
        else revealRaf = 0;
      };
      revealRaf = requestAnimationFrame(frame);
    };

    const stopGalaxy = () => {
      if (galaxyRaf) cancelAnimationFrame(galaxyRaf);
      galaxyRaf = 0;
    };

    const runGalaxy = (canvas) => {
      stopGalaxy();
      if (!canvas || reducedMotion || isMobilePerf) return;
      if (document.documentElement.getAttribute("data-theme") !== "dark") return;
      const ctx = canvas.getContext("2d");
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();
      galaxyPoints = Array.from({ length: Math.min(55, Math.floor((canvas.width * canvas.height) / 22000)) }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.4 + 0.3,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        o: Math.random() * 0.45 + 0.1,
        c: ["#ed0c65", "#b5d334", "#fff5f8"][Math.floor(Math.random() * 3)],
      }));
      const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        galaxyPoints.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = canvas.width;
          if (p.x > canvas.width) p.x = 0;
          if (p.y < 0) p.y = canvas.height;
          if (p.y > canvas.height) p.y = 0;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.c;
          ctx.globalAlpha = p.o;
          ctx.fill();
          ctx.globalAlpha = 1;
        });
        for (let i = 0; i < galaxyPoints.length; i += 1) {
          for (let j = i + 1; j < galaxyPoints.length; j += 1) {
            const dx = galaxyPoints[i].x - galaxyPoints[j].x;
            const dy = galaxyPoints[i].y - galaxyPoints[j].y;
            const d = Math.hypot(dx, dy);
            if (d < 90) {
              ctx.beginPath();
              ctx.moveTo(galaxyPoints[i].x, galaxyPoints[i].y);
              ctx.lineTo(galaxyPoints[j].x, galaxyPoints[j].y);
              ctx.strokeStyle = `rgba(255,245,248,${0.07 * (1 - d / 90)})`;
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          }
        }
        galaxyRaf = requestAnimationFrame(draw);
      };
      draw();
    };

    const boot = () => {
      const el = ensure();
      const wrap = el.querySelector(".page-transition__logo-wrap");
      const canvas = el.querySelector(".page-transition__galaxy");
      document.body.classList.add("is-loading");
      el.classList.add("is-booting");
      el.setAttribute("aria-busy", "true");

      // Mobile: skip animated loader entirely — biggest startup hitch
      if (reducedMotion || isMobilePerf) {
        if (wrap) {
          wrap.innerHTML = `<img class="page-transition__logo" src="${LOGO}" alt="" width="372" height="233" />`;
        }
        window.setTimeout(finish, isMobilePerf ? 60 : 180);
        return;
      }

      runGalaxy(canvas);

      if (!wrap) {
        finish();
        return;
      }

      wrap.classList.add("is-revealing");
      applyRevealProgress(wrap, 0);
      wrap.innerHTML = `<img class="page-transition__logo" src="${LOGO}" alt="" width="372" height="233" decoding="async" />`;
      const img = wrap.querySelector("img");
      const go = () => {
        startReveal(wrap);
        window.setTimeout(finish, WRITE_MS + 120);
      };
      if (img.complete && img.naturalWidth) go();
      else {
        img.addEventListener("load", go, { once: true });
        img.addEventListener("error", () => window.setTimeout(finish, 200), { once: true });
      }
    };

    const finish = () => {
      const el = ensure();
      stopReveal();
      el.classList.remove("is-booting");
      el.classList.add("is-exiting");
      el.setAttribute("aria-busy", "false");
      window.setTimeout(() => {
        el.classList.remove("is-exiting", "is-active");
        document.body.classList.remove("is-loading");
        document.body.classList.add("is-ready");
        stopGalaxy();
        document.dispatchEvent(new CustomEvent("sh:loader-done"));
      }, EXIT_MS);
    };

    return { boot };
  })();

  pageLoader.boot();

  const categoryLabel = (name) => {
    if (!isAr) return name;
    const map = {
      Coaches: "المدربون",
      Consultants: "المستشارون",
      Doctors: "الأطباء",
      "Personal Brands": "العلامات الشخصية",
      Hospitals: "المستشفيات",
      Clinics: "العيادات",
      Developers: "المطورون",
      Construction: "الإنشاءات",
      "Interior Design": "التصميم الداخلي",
      FMCG: "السلع الاستهلاكية",
      Beauty: "التجميل",
      Skincare: "العناية بالبشرة",
      "Corporate Brands": "العلامات المؤسسية",
      "Government Entities": "الجهات الحكومية",
      "Digital Platforms": "المنصات الرقمية",
      Technology: "التكنولوجيا",
      Marketplaces: "الأسواق الرقمية",
      Services: "الخدمات",
      all: "الكل",
    };
    return map[name] || name;
  };

  /* Logo groups mapped from portfolio PDF pages 11–13 — one brand, one category */
  const industries = {
    "ind.high-ticket": {
      title: isAr ? "العلامات الشخصية والعروض عالية القيمة" : "Personal Brands & High-Ticket",
      categories: ["Coaches", "Consultants", "Doctors", "Personal Brands"],
      logos: [
        { name: "Aya Mamdouh", src: "assets/client-logos/personal/aya-mamdouh.png", category: "Coaches", url: "https://www.instagram.com/aya_mamdouh_am" },
        { name: "Mohamed Roshdy", src: "assets/client-logos/personal/mohamed-roshdy.png", category: "Coaches", url: "https://www.instagram.com/shikoahmed88" },
        { name: "Noha El Batrawi", src: "assets/client-logos/personal/noha-el-batrawi.png", category: "Coaches", url: "https://www.instagram.com/noha_el_batrawi" },
        { name: "Sewar Amer", src: "assets/client-logos/personal/sewar-amer.png", category: "Coaches", url: "https://www.instagram.com/sewar.nutrition" },
        { name: "Eleonora Attar", src: "assets/client-logos/personal/eleonora-attar.png", category: "Coaches", url: "https://www.instagram.com/eleonoraattar" },
        { name: "Randa Azar", src: "assets/client-logos/personal/randa-azar.png", category: "Coaches", url: "https://www.instagram.com/randaazarjo" },
        { name: "Rajaei Bahaj", src: "assets/client-logos/personal/rajaeibahaj.png", category: "Coaches", url: "https://www.instagram.com/rajaeibahaj" },
        { name: "Nilly Shams", src: "assets/client-logos/personal/nilly-shams.png", category: "Coaches", url: "https://www.instagram.com/nillyshams" },
        { name: "Yaman Kunbargi", src: "assets/client-logos/personal/yamankunbargi25.png", category: "Consultants", url: "https://www.instagram.com/yamankunbargi25" },
        { name: "Lina Bayazid", src: "assets/client-logos/personal/lina-bayazid.png", category: "Consultants", url: "https://www.instagram.com/linabayazid" },
        { name: "Luciana Habib", src: "assets/client-logos/personal/luciana-habib.png", category: "Consultants", url: "https://www.instagram.com/lucianahabibnlp" },
        { name: "Dr. Nour", src: "assets/client-logos/personal/dr-nour.png", category: "Doctors", url: "https://www.instagram.com/dr.nour.dentist" },
        { name: "Dr. Ramy Saeed", src: "assets/client-logos/personal/dr-ramy-saeed.png", category: "Doctors", url: "https://www.instagram.com/dr.ramysaeed" },
        { name: "Dr. Rami Nakhla", src: "assets/client-logos/personal/dr-rami-nakhla.png", category: "Doctors", url: "https://www.instagram.com/ramisnakhla/" },
        { name: "Dr. Abdallah Shaheer", src: "assets/client-logos/personal/dr-abdallah-shaheer.png", category: "Doctors", url: "https://www.instagram.com/dr.abdallah_shaheer/" },
        { name: "Dr. Mahmoud Sayed", src: "assets/client-logos/personal/dr-mahmoud-sayed.png", category: "Doctors", url: "https://www.instagram.com/mahmoudsayed.md" },
        { name: "Mohamed Abouelregal", src: "assets/client-logos/personal/mohamed-abouelregal.png", category: "Doctors", url: "https://www.instagram.com/dr.abualregal" },
        { name: "Ghizlan Guenez", src: "assets/client-logos/personal/ghizlan-guenez.png", category: "Personal Brands", url: "https://www.instagram.com/ghizlan_guenez_" },
        { name: "Dr. Islam Mohamed", src: "assets/client-logos/personal/dr-islam-mohamed.png", category: "Personal Brands", url: "https://www.instagram.com/dr.islammohamed.md" },
        { name: "Dr. Karim Sayed", src: "assets/client-logos/personal/dr-karim-sayed.png", category: "Personal Brands", url: "https://www.instagram.com/dr.karimsayed" },
        { name: "Sherif Helal", src: "assets/client-logos/personal/sherif-helal.png", category: "Personal Brands", url: "https://www.instagram.com/tajdesign.sherifhelal" },
        { name: "Ahmed Darwish", src: "assets/client-logos/personal/ahmed-darwish.png", category: "Personal Brands", url: "https://www.instagram.com/ahmed.darwishdesigns" },
      ],
    },
    "ind.corporate": {
      title: isAr ? "العلامات المؤسسية" : "Corporate Brands",
      categories: ["Corporate Brands"],
      logos: [
        { name: "Kellogg's", src: "assets/client-logos/corporate/kelloggs.png", category: "Corporate Brands" },
        { name: "Lexus", src: "assets/client-logos/corporate/lexus.png", category: "Corporate Brands" },
        { name: "talabat", src: "assets/client-logos/corporate/talabat.png", category: "Corporate Brands" },
        { name: "Wuuzz", src: "assets/client-logos/corporate/wuuzz.png", category: "Corporate Brands" },
      ],
    },
    "ind.care-beauty": {
      title: isAr ? "علامات العناية والتجميل" : "Care & Beauty Brands",
      categories: ["Beauty", "Skincare", "FMCG"],
      logos: [
        { name: "Alejon", src: "assets/client-logos/care-beauty/alejon.png", category: "Beauty" },
        { name: "Vabilla", src: "assets/client-logos/care-beauty/vabilla.png", category: "Beauty" },
        { name: "TS Beauty Shop", src: "assets/client-logos/care-beauty/ts-beauty-shop.png", category: "Beauty" },
        { name: "Kitti", src: "assets/client-logos/care-beauty/kitti.png", category: "Beauty" },
        { name: "Avène", src: "assets/client-logos/care-beauty/avene.png", category: "Skincare" },
        { name: "Bioderma", src: "assets/client-logos/care-beauty/bioderma.png", category: "Skincare" },
        { name: "Dear Skin Care", src: "assets/client-logos/care-beauty/dear-skin-care.png", category: "Skincare" },
        { name: "Nutrascience", src: "assets/client-logos/care-beauty/nutrascience.png", category: "Skincare" },
        { name: "Kitti Mom Kids", src: "assets/client-logos/care-beauty/kitti-mom-kids.png", category: "FMCG" },
        { name: "Now Egypt", src: "assets/client-logos/care-beauty/now-egypt.png", category: "FMCG" },
        { name: "Myvi", src: "assets/client-logos/care-beauty/myvi.png", category: "FMCG" },
      ],
    },
    "ind.healthcare": {
      title: isAr ? "الرعاية الصحية والمؤسسات الطبية" : "Healthcare & Medical Institutions",
      categories: ["Hospitals", "Clinics"],
      logos: [
        { name: "Almehwar Hospital", src: "assets/client-logos/healthcare/almehwar-hospital.png", category: "Hospitals" },
        { name: "El Nada Hospital", src: "assets/client-logos/healthcare/el-nada-hospital.png", category: "Hospitals" },
        { name: "Qaitbay Hospital", src: "assets/client-logos/healthcare/qaitbay-hospital.png", category: "Hospitals" },
        { name: "Rofayda Hospital", src: "assets/client-logos/healthcare/rofayda-hospital.png", category: "Hospitals" },
        { name: "Medical Institution", src: "assets/client-logos/healthcare/healthcare-01.png", category: "Hospitals" },
        { name: "Medical Institution", src: "assets/client-logos/healthcare/healthcare-07.png", category: "Hospitals" },
        { name: "My Child Center", src: "assets/client-logos/healthcare/my-child-center.png", category: "Clinics" },
      ],
    },
    "ind.real-estate": {
      title: isAr ? "العقارات والإنشاءات والهندسة" : "Real Estate, Construction & Engineering",
      categories: ["Developers", "Construction", "Interior Design"],
      logos: [
        { name: "Vento", src: "assets/client-logos/real-estate/vento.png", category: "Developers" },
        { name: "H&S Real Estate", src: "assets/client-logos/real-estate/hs-real-estate.png", category: "Developers" },
        { name: "Masters", src: "assets/client-logos/real-estate/masters.png", category: "Developers" },
        { name: "Seredo", src: "assets/client-logos/real-estate/seredo.png", category: "Developers" },
        { name: "Maven", src: "assets/client-logos/real-estate/maven.png", category: "Developers" },
        { name: "Kayan", src: "assets/client-logos/real-estate/kayan.png", category: "Developers" },
        { name: "Marseille Group", src: "assets/client-logos/real-estate/marseille-group.png", category: "Developers" },
        { name: "D", src: "assets/client-logos/real-estate/d-logo.png", category: "Developers" },
        { name: "Sole Fine Works", src: "assets/client-logos/real-estate/sole-fine-works.png", category: "Construction", url: "https://www.instagram.com/solefineworks" },
        { name: "Creative Interiors", src: "assets/client-logos/real-estate/creative-interiors.png", category: "Interior Design" },
      ],
    },
    "ind.government": {
      title: isAr ? "الجهات الحكومية والمنصات الرقمية" : "Government Entities & Digital Platforms",
      categories: ["Government Entities", "Digital Platforms"],
      logos: [
        { name: "Sada Al Wadi", src: "assets/client-logos/government/sada-al-wadi.png", category: "Government Entities" },
        { name: "Government Partner", src: "assets/client-logos/government/government-06.png", category: "Government Entities" },
        { name: "Al-Mashhad", src: "assets/client-logos/government/government-01.png", category: "Digital Platforms" },
        { name: "Frame", src: "assets/client-logos/government/government-02.png", category: "Digital Platforms" },
        { name: "Madraj", src: "assets/client-logos/government/government-03.png", category: "Digital Platforms" },
        { name: "Germa Platform", src: "assets/client-logos/government/government-04.png", category: "Digital Platforms" },
      ],
    },
    "ind.startups": {
      title: isAr ? "الشركات الناشئة" : "Start-ups",
      categories: ["Technology", "Marketplaces", "Services"],
      logos: [
        { name: "Dinamo", src: "assets/client-logos/startups/dinamo.png", category: "Technology" },
        { name: "Noa", src: "assets/client-logos/startups/noa.png", category: "Technology" },
        { name: "Plastihub", src: "assets/client-logos/startups/plastihub.png", category: "Technology" },
        { name: "Plasti Co Pack", src: "assets/client-logos/startups/plasti-co-pack.png", category: "Technology" },
        { name: "Qatar Filters", src: "assets/client-logos/startups/qatar-filters.png", category: "Technology" },
        { name: "First Rider", src: "assets/client-logos/startups/first-rider.png", category: "Technology" },
        { name: "Wingoo", src: "assets/client-logos/startups/wingoo.png", category: "Marketplaces" },
        { name: "Mzad Arab", src: "assets/client-logos/startups/mzad-arab.png", category: "Marketplaces" },
        { name: "Arab Downtown", src: "assets/client-logos/startups/arab-downtown.png", category: "Marketplaces" },
        { name: "Fahim", src: "assets/client-logos/startups/fahim.png", category: "Marketplaces" },
        { name: "Al Malakiya", src: "assets/client-logos/startups/al-malakiya.png", category: "Services" },
        { name: "The Pro English", src: "assets/client-logos/startups/the-pro-english.png", category: "Services" },
        { name: "Masarat+", src: "assets/client-logos/startups/startup-13.png", category: "Services" },
        { name: "Al-Falia", src: "assets/client-logos/startups/startup-08.png", category: "Services" },
        { name: "Royal Pet", src: "assets/client-logos/startups/royal-pet.png", category: "Services" },
        { name: "First Vet", src: "assets/client-logos/startups/first-vet.png", category: "Services" },
        { name: "Royal Vet Clinic", src: "assets/client-logos/startups/royal-vet-clinic.png", category: "Services" },
      ],
    },
  };

  const trustedLogos = {
    "Corporate Brands": [
      ["Kellogg's", "assets/client-logos/corporate/kelloggs.png"],
      ["Lexus", "assets/client-logos/corporate/lexus.png"],
      ["talabat", "assets/client-logos/corporate/talabat.png"],
      ["Wuuzz", "assets/client-logos/corporate/wuuzz.png"],
    ],
    Healthcare: [
      ["Almehwar Hospital", "assets/client-logos/healthcare/almehwar-hospital.png"],
      ["El Nada Hospital", "assets/client-logos/healthcare/el-nada-hospital.png"],
      ["My Child Center", "assets/client-logos/healthcare/my-child-center.png"],
      ["Qaitbay Hospital", "assets/client-logos/healthcare/qaitbay-hospital.png"],
      ["Rofayda Hospital", "assets/client-logos/healthcare/rofayda-hospital.png"],
    ],
    "High-Ticket Businesses": [
      ["Aya Mamdouh", "assets/client-logos/personal/aya-mamdouh.png"],
      ["Dr. Nour", "assets/client-logos/personal/dr-nour.png"],
      ["Mohamed Roshdy", "assets/client-logos/personal/mohamed-roshdy.png"],
      ["Noha El Batrawi", "assets/client-logos/personal/noha-el-batrawi.png"],
      ["Randa Azar", "assets/client-logos/personal/randa-azar.png"],
      ["Sewar Amer", "assets/client-logos/personal/sewar-amer.png"],
    ],
    "Real Estate": [
      ["Vento", "assets/client-logos/real-estate/vento.png"],
      ["H&S Real Estate", "assets/client-logos/real-estate/hs-real-estate.png"],
      ["Masters", "assets/client-logos/real-estate/masters.png"],
      ["Seredo", "assets/client-logos/real-estate/seredo.png"],
      ["Maven", "assets/client-logos/real-estate/maven.png"],
      ["Kayan", "assets/client-logos/real-estate/kayan.png"],
    ],
    "Consumer Brands": [
      ["Alejon", "assets/client-logos/care-beauty/alejon.png"],
      ["Avène", "assets/client-logos/care-beauty/avene.png"],
      ["Bioderma", "assets/client-logos/care-beauty/bioderma.png"],
      ["Dear Skin Care", "assets/client-logos/care-beauty/dear-skin-care.png"],
      ["Kitti", "assets/client-logos/care-beauty/kitti.png"],
      ["Kitti Mom Kids", "assets/client-logos/care-beauty/kitti-mom-kids.png"],
      ["Myvi", "assets/client-logos/care-beauty/myvi.png"],
      ["Now Egypt", "assets/client-logos/care-beauty/now-egypt.png"],
      ["Nutrascience", "assets/client-logos/care-beauty/nutrascience.png"],
      ["TS Beauty Shop", "assets/client-logos/care-beauty/ts-beauty-shop.png"],
      ["Vabilla", "assets/client-logos/care-beauty/vabilla.png"],
    ],
  };

  const root = document.documentElement;
  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Theme — default dark; honor saved preference when present */
  const savedTheme = localStorage.getItem("sh-theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    root.setAttribute("data-theme", savedTheme);
  } else {
    root.setAttribute("data-theme", "dark");
  }

  const syncLogos = () => {
    const theme = root.getAttribute("data-theme") || "dark";
    document.querySelectorAll("[data-logo-light]").forEach((img) => {
      const next = theme === "dark" ? img.getAttribute("data-logo-dark") : img.getAttribute("data-logo-light");
      if (next) img.setAttribute("src", next);
    });
  };
  syncLogos();

  /* Dark-mode galaxy particle field (network + mouse repel) — desktop only */
  const galaxy = (() => {
    if (reducedMotion || isMobilePerf) {
      const existing = document.getElementById("galaxy-canvas");
      if (existing) existing.remove();
      return { sync() {} };
    }

    let canvas = document.getElementById("galaxy-canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "galaxy-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
    }

    const ctx = canvas.getContext("2d", { alpha: true });
    const points = [];
    let raf = 0;
    let running = false;
    let frame = 0;
    const colors = ["#ed0c65", "#b5d334", "#fff5f8", "#ff6aa0"];
    let pointer = { x: -9999, y: -9999 };

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const seed = () => {
      points.length = 0;
      const count = Math.min(70, Math.floor((window.innerWidth * window.innerHeight) / 18000));
      for (let i = 0; i < count; i += 1) {
        points.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: Math.random() * 2.1 + 0.35,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          o: Math.random() * 0.55 + 0.12,
          c: colors[Math.floor(Math.random() * colors.length)],
          pulse: Math.random() * Math.PI * 2,
        });
      }
    };

    const draw = () => {
      if (!running) return;
      frame += 1;
      // Skip alternate frames when tab is busy / large screens still ok at ~30fps feel
      if (frame % 2 === 0) {
        raf = requestAnimationFrame(draw);
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (pointer.x > -100) {
        const bloom = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 180);
        bloom.addColorStop(0, "rgba(237, 12, 101, 0.16)");
        bloom.addColorStop(0.45, "rgba(181, 211, 52, 0.08)");
        bloom.addColorStop(1, "transparent");
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      points.forEach((p) => {
        p.pulse += 0.02;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        const radius = p.r * (1 + Math.sin(p.pulse) * 0.25);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = p.o;
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      // Spatial hash-ish: only check nearby pairs via step sampling to cut O(n²) cost
      const linkDist = 110;
      for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
          const dx = points[i].x - points[j].x;
          if (dx > linkDist || dx < -linkDist) continue;
          const dy = points[i].y - points[j].y;
          if (dy > linkDist || dy < -linkDist) continue;
          const d = Math.hypot(dx, dy);
          if (d < linkDist) {
            const t = 1 - d / linkDist;
            ctx.beginPath();
            ctx.moveTo(points[i].x, points[i].y);
            ctx.lineTo(points[j].x, points[j].y);
            ctx.strokeStyle =
              points[i].c === "#b5d334" || points[j].c === "#b5d334"
                ? `rgba(181, 211, 52, ${0.14 * t})`
                : `rgba(237, 12, 101, ${0.12 * t})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running) return;
      running = true;
      resize();
      if (!points.length) seed();
      draw();
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    window.addEventListener("resize", () => {
      if (!running) return;
      resize();
      seed();
    });

    document.addEventListener("mousemove", (e) => {
      if (!running) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      points.forEach((p) => {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const d = Math.hypot(dx, dy);
        if (d < 150 && d > 0.001) {
          p.vx += (-dy / d) * 0.08 + (-dx / d) * 0.04;
          p.vy += (dx / d) * 0.08 + (-dy / d) * 0.04;
          const s = Math.hypot(p.vx, p.vy);
          if (s > 2.2) {
            p.vx *= 2.2 / s;
            p.vy *= 2.2 / s;
          }
        }
        p.vx *= 0.982;
        p.vy *= 0.982;
      });
    });

    return {
      sync() {
        if (root.getAttribute("data-theme") === "dark") start();
        else stop();
      },
    };
  })();

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("sh-theme", next);
      syncLogos();
      galaxy.sync();
    });
  });

  galaxy.sync();

  /* Mobile nav */
  const mobileNav = document.getElementById("mobile-nav");
  const navToggle = document.querySelector("[data-nav-toggle]");
  if (mobileNav && navToggle) {
    const closeMobileNav = () => {
      mobileNav.classList.remove("is-open");
      mobileNav.hidden = true;
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", () => {
      const open = !mobileNav.classList.contains("is-open");
      mobileNav.classList.toggle("is-open", open);
      mobileNav.hidden = !open;
      navToggle.setAttribute("aria-expanded", String(open));
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileNav);
    });
  }

  /* Reveal on scroll — staggered directions across sections */
  const revealEls = [...document.querySelectorAll("[data-reveal]")];
  const assignRevealRhythm = () => {
    const patterns = ["up", "left", "right", "fade", "scale"];
    let i = 0;
    document.querySelectorAll("main > .section, main > section").forEach((section, sectionIndex) => {
      const items = [...section.querySelectorAll("[data-reveal]")];
      items.forEach((el, index) => {
        if (!el.getAttribute("data-reveal") || el.getAttribute("data-reveal") === "") {
          const pattern =
            section.classList.contains("hero")
              ? index === 0
                ? "left"
                : "right"
              : patterns[(sectionIndex + index) % patterns.length];
          el.setAttribute("data-reveal", pattern === "up" ? "up" : pattern);
        }
        if (!el.style.getPropertyValue("--reveal-delay")) {
          const delay = Math.min(index * 90, 360) + (section.classList.contains("hero") ? 80 : 0);
          el.style.setProperty("--reveal-delay", `${delay}ms`);
        }
        i += 1;
      });
    });
    return i;
  };
  assignRevealRhythm();

  const startReveals = () => {
    if (reducedMotion || isMobilePerf || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -10% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  };

  if (document.body.classList.contains("is-loading")) {
    document.addEventListener("sh:loader-done", startReveals, { once: true });
  } else {
    startReveals();
  }

  /* Counters */
  const counters = document.querySelectorAll("[data-count]");
  const animateCounter = (el, delay = 0) => {
    const raw = el.getAttribute("data-count") || "0";
    const target = Number(raw);
    const suffix = el.getAttribute("data-suffix") || "";
    const decimals = Math.min(2, (String(raw).split(".")[1] || "").length);
    const format = (value) =>
      decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
    const forceStatic = el.getAttribute("data-animate") === "false";
    if (forceStatic || reducedMotion || !Number.isFinite(target)) {
      el.textContent = `${format(target)}${suffix}`;
      return;
    }

    const fromAttr = el.getAttribute("data-count-from");
    const from = fromAttr != null && fromAttr !== "" ? Number(fromAttr) : 0;
    const startValue = Number.isFinite(from) ? from : 0;
    const duration = target >= 1000 ? 1400 : target > 100 ? 1200 : 900;

    const run = () => {
      el.textContent = `${format(startValue)}${suffix}`;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
        const value = startValue + (target - startValue) * eased;
        el.textContent = `${format(value)}${suffix}`;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

    if (delay > 0) {
      window.setTimeout(run, delay);
    } else {
      run();
    }
  };

  const startCounters = () => {
  const heroCounters = document.querySelectorAll(".hero [data-count]");
    heroCounters.forEach((el, index) => animateCounter(el, index * 120));

  const deferredCounters = [...counters].filter((el) => !el.closest(".hero"));
    if (!deferredCounters.length) return;

    const playDeferred = (el) => {
      const card = el.closest(".stat-card, .experience-counter, .impact-stat, .float-card");
      const siblings = card?.parentElement
        ? [...card.parentElement.children].filter((node) =>
            node.matches(".stat-card, .experience-counter, .impact-stat, .float-card")
          )
        : [];
      const delay = siblings.length ? Math.max(0, siblings.indexOf(card)) * 140 : 0;
      animateCounter(el, delay);
    };

    if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            playDeferred(entry.target);
            cio.unobserve(entry.target);
        });
      },
        { threshold: 0.35, rootMargin: "0px 0px -8% 0px" }
    );
    deferredCounters.forEach((el) => cio.observe(el));
  } else {
      deferredCounters.forEach(playDeferred);
    }
  };

  if (document.body.classList.contains("is-loading")) {
    document.addEventListener("sh:loader-done", startCounters, { once: true });
  } else {
    startCounters();
  }

  /* Industries popup */
  const industryModal = document.getElementById("industry-modal");
  const industryModalTitle = document.getElementById("industry-modal-title");
  /* Subcategory filter chips — uncomment with #industry-modal-categories markup to restore
  const industryModalCategories = document.getElementById("industry-modal-categories");
  */
  const industryModalLogos = document.getElementById("industry-modal-logos");
  let industryModalTrigger = null;
  let activeIndustryData = null;
  // let activeCategoryFilter = "all";

  const closeIndustryModal = () => {
    if (!industryModal) return;
    industryModal.hidden = true;
    document.body.style.overflow = "";
    document.querySelectorAll(".industry-card[data-industry]").forEach((b) => {
      b.classList.remove("is-active");
    });
    if (industryModalTrigger) {
      industryModalTrigger.focus();
      industryModalTrigger = null;
    }
  };

  const renderIndustryLogos = (category = "all") => {
    if (!industryModalLogos || !activeIndustryData) return;
    // activeCategoryFilter = category;

    const logos =
      category === "all"
        ? activeIndustryData.logos
        : activeIndustryData.logos.filter((item) => item.category === category);

    if (!logos.length) {
      industryModalLogos.innerHTML = `<p class="industry-modal__empty">${isAr ? "لا توجد شعارات عملاء لهذه الفئة بعد." : "No client logos for this category yet."}</p>`;
      return;
    }

    industryModalLogos.innerHTML = logos
      .map((item) => {
        const img = `<span class="industry-modal__logo-media"><img src="${asset(item.src)}" alt="${item.name}" loading="lazy" width="96" height="96" /></span><span class="industry-modal__logo-name">${item.name}</span>`;
        if (item.url) {
          return `<a class="industry-modal__logo is-link" href="${item.url}" target="_blank" rel="noopener noreferrer">${img}</a>`;
        }
        return `<div class="industry-modal__logo">${img}</div>`;
      })
      .join("");
  };

  /* Subcategory filter chips renderer — uncomment to restore
  const renderIndustryCategories = () => {
    if (!industryModalCategories || !activeIndustryData) return;

    const chips = [
      `<li><button class="industry-modal__chip is-active" type="button" data-category-filter="all">${categoryLabel("all")}</button></li>`,
      ...activeIndustryData.categories.map(
        (name) =>
          `<li><button class="industry-modal__chip" type="button" data-category-filter="${name}">${categoryLabel(name)}</button></li>`
      ),
    ];
    industryModalCategories.innerHTML = chips.join("");

    industryModalCategories.querySelectorAll("[data-category-filter]").forEach((chip) => {
      chip.addEventListener("click", () => {
        industryModalCategories.querySelectorAll(".industry-modal__chip").forEach((btn) => {
          btn.classList.toggle("is-active", btn === chip);
        });
        renderIndustryLogos(chip.getAttribute("data-category-filter") || "all");
      });
    });
  };
  */

  const openIndustryModal = (id, trigger) => {
    if (!industryModal) return;
    const data = industries[id];
    if (!data) return;

    activeIndustryData = data;
    industryModalTrigger = trigger || null;
    if (industryModalTitle) industryModalTitle.textContent = data.title;

    // renderIndustryCategories(); // subcategory chips hidden — uncomment to restore
    renderIndustryLogos("all");

    industryModal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = industryModal.querySelector("[data-industry-close].industry-modal__close");
    if (closeBtn) closeBtn.focus();
  };

  document.querySelectorAll(".industry-card[data-industry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".industry-card[data-industry]").forEach((b) => {
        b.classList.remove("is-active");
      });
      btn.classList.add("is-active");
      openIndustryModal(btn.getAttribute("data-industry"), btn);
    });
  });

  if (industryModal) {
    industryModal.querySelectorAll("[data-industry-close]").forEach((el) => {
      el.addEventListener("click", closeIndustryModal);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !industryModal.hidden) closeIndustryModal();
    });
  }

  /* Services preview carousel + details modal + multi-select */
  const servicesTrack = document.getElementById("services-carousel-track");
  const servicesPrev = document.querySelector("[data-services-prev]");
  const servicesNext = document.querySelector("[data-services-next]");
  const serviceModal = document.getElementById("service-modal");
  const serviceModalLabel = document.getElementById("service-modal-label");
  const serviceModalTitle = document.getElementById("service-modal-title");
  const serviceModalSummary = document.getElementById("service-modal-summary");
  const serviceModalIncludesLabel = document.getElementById("service-modal-includes-label");
  const serviceModalList = document.getElementById("service-modal-list");
  const serviceModalOutcome = document.getElementById("service-modal-outcome");
  const serviceModalPrice = document.getElementById("service-modal-price");
  const serviceModalChoose = document.querySelector("[data-service-choose]");
  const servicesCheckoutBtn = document.querySelector("[data-services-checkout]");
  const previewCards = [...document.querySelectorAll("[data-service-preview]")];
  let serviceModalTrigger = null;
  let activePreviewId = null;

  const servicePreviewDetails = {
    "svc-consult": {
      label: isAr ? "01 · استشارة فردية" : "01 · One-to-One Advisory",
      title: isAr ? "استشارة تسويق استراتيجية" : "Strategic Marketing Consultation",
      summary: isAr
        ? "احصل على توجيه استراتيجي متخصص لمعالجة أبرز تحديات التسويق والأعمال لديك."
        : "Get expert strategic direction to address your most pressing marketing and business challenges.",
      includes: isAr
        ? ["تقييم الأعمال والتسويق", "تمركز العلامة وفرص النمو", "توصيات وأولويات استراتيجية", "إرشاد عملي للخطوات التالية"]
        : ["Business & marketing assessment", "Brand positioning and growth opportunities", "Strategic recommendations and priorities", "Actionable next-step guidance"],
      outcome: isAr
        ? "النتيجة المتوقعة: وضوح واتجاه وخريطة عملية لقراراتك القادمة."
        : "Expected Outcome: Clarity, direction, and a practical roadmap for your next decisions.",
      price: "$60",
    },
    "svc-strategy": {
      label: isAr ? "02 · تعاون قائم على مشروع" : "02 · Project-Based Engagement",
      title: isAr ? "تطوير استراتيجية العلامة والتسويق" : "Brand & Marketing Strategy Development",
      summary: isAr
        ? "ابنِ استراتيجية شاملة تربط علامتك وجهودك التسويقية وأهدافك التجارية."
        : "Build a comprehensive strategy that connects your brand, marketing efforts, and commercial objectives.",
      includes: isAr
        ? ["بحث السوق والتحليل التنافسي", "تمركز العلامة والرسائل", "استراتيجية تسويق رقمي متكاملة", "رحلة العميل ومسار التحويل وخريطة النمو"]
        : ["Market research & competitive analysis", "Brand positioning & messaging", "Integrated digital marketing strategy", "Customer journey, funnel & growth roadmap"],
      outcome: isAr
        ? "النتيجة المتوقعة: خطة استراتيجية منظمة وجاهزة للتنفيذ ومتوافقة مع أهداف عملك."
        : "Expected Outcome: A structured, execution-ready strategic plan aligned with your business goals.",
      price: "$400",
    },
    "svc-retainer": {
      label: isAr ? "03 · شراكة استراتيجية شهرية" : "03 · Monthly Strategic Retainer",
      title: isAr ? "شراكة مستمرة للتسويق والنمو" : "Ongoing Marketing & Growth Partnership",
      summary: isAr
        ? "احصل على دعم استراتيجي مستمر لقيادة مبادرات التسويق وتحسين الأداء وتسريع النمو."
        : "Access continuous strategic support to lead marketing initiatives, optimize performance, and accelerate growth.",
      includes: isAr
        ? ["تخطيط وتوجيه تسويقي شهري", "تطوير الحملات والإشراف عليها", "تحليل الأداء والتحسين", "مبادرات نمو واستشارات استراتيجية"]
        : ["Monthly marketing planning & direction", "Campaign development and oversight", "Performance analysis & optimization", "Growth initiatives & strategic advisory"],
      outcome: isAr
        ? "النتيجة المتوقعة: توجيه استراتيجي مستمر، وتنفيذ منسّق، وتحسين أداء متواصل."
        : "Expected Outcome: Consistent strategic direction, coordinated execution, and ongoing performance improvement.",
      price: isAr ? "$600/شهريًا" : "$600/month",
    },
    "svc-fractional": {
      label: isAr ? "04 · شراكة على مستوى تنفيذي" : "04 · Executive-Level Partnership",
      title: isAr ? "قيادة تسويقية جزئية" : "Fractional Marketing Leadership",
      summary: isAr
        ? "أضف قيادة تسويقية استراتيجية رفيعة إلى عملك دون توظيف تنفيذي بدوام كامل."
        : "Bring senior-level strategic marketing leadership into your business without hiring a full-time executive.",
      includes: isAr
        ? ["قيادة تسويقية وتخطيط استراتيجي", "توجيه الفريق والمواءمة عبر الوظائف", "الإشراف على الميزانية والأداء", "استراتيجية نمو واستشارات تنفيذية"]
        : ["Marketing leadership & strategic planning", "Team direction and cross-functional alignment", "Budget and performance oversight", "Growth strategy & executive advisory"],
      outcome: isAr
        ? "النتيجة المتوقعة: قيادة تسويقية أقوى، ومساءلة أوضح، ومواءمة مع أهداف العمل."
        : "Expected Outcome: Stronger marketing leadership, accountability, and alignment with business objectives.",
      price: "$1,000",
    },
    "svc-copy": {
      label: isAr ? "05 · الرسائل والتحويل" : "05 · Messaging & Conversion",
      title: isAr ? "كتابة مبيعات للعروض عالية القيمة" : "High-Ticket Sales Copywriting",
      summary: isAr
        ? "نصوص إقناع تركّز على التحويل لتموضع العروض المميزة، وتوضيح القيمة، ودفع العملاء المؤهلين نحو قرار الشراء."
        : "Persuasive, conversion-focused copy designed to position premium offers, communicate value, and drive qualified prospects toward purchase decisions.",
      includes: isAr
        ? ["نصوص الفيديو وصفحات البيع", "صفحات الهبوط ورسائل العرض", "تسلسلات بيع عبر البريد وواتساب", "نصوص إعلانات مدفوعة ونسخ تحويل"]
        : ["VSL Scripts & Sales Pages", "Landing Pages & Offer Messaging", "Email & WhatsApp Sales Sequences", "Paid Ad Scripts & Conversion Copy"],
      outcome: "",
      price: "$500",
    },
    "svc-funnel": {
      label: isAr ? "06 · استراتيجية وهيكل المسارات" : "06 · Funnel Strategy & Architecture",
      title: isAr ? "تطوير مسارات بيع عالية القيمة" : "High-Ticket Funnel Development",
      summary: isAr
        ? "مسارات استحواذ وتحويل مصممة لتحويل اهتمام الجمهور إلى عملاء محتملين مؤهلين ومكالمات محجوزة وفرص بيع عالية القيمة."
        : "Strategic customer acquisition and conversion funnels designed to turn audience interest into qualified leads, booked calls, and high-value sales opportunities.",
      includes: isAr
        ? ["مسارات من عروض منخفضة إلى عالية القيمة", "مسارات الويبينار والتحديات", "مسارات المغناطيس التسويقي والتقييم", "رحلات الحجز والبيع الإضافي والمتابعة"]
        : ["Low-Ticket to High-Ticket Funnels", "Webinar & Challenge Funnels", "Lead Magnet & Assessment Funnels", "Booking, Upsell & Follow-Up Journeys"],
      outcome: "",
      price: "$1,000",
    },
    "svc-ads": {
      label: isAr ? "07 · تسويق الأداء" : "07 · Performance Marketing",
      title: isAr ? "حملات إعلانية عالية القيمة" : "High-Ticket Advertising Campaigns",
      summary: isAr
        ? "حملات إعلانية استراتيجية لجذب العملاء المؤهلين وتوليد الطلب على العروض المميزة وتحسين أداء الاستحواذ."
        : "Strategic advertising campaigns built to attract qualified prospects, generate demand for premium offers, and optimize acquisition performance.",
      includes: isAr
        ? ["استراتيجية الحملات وتقسيم الجمهور", "زوايا إبداعية ونصوص إعلانية", "إعادة الاستهداف وتأهيل العملاء المحتملين", "أداء الحملات وتحسين المسارات"]
        : ["Campaign Strategy & Audience Segmentation", "Creative Angles & Advertising Scripts", "Retargeting & Lead Qualification", "Campaign Performance & Funnel Optimization"],
      outcome: "",
      price: "$800",
    },
    "svc-brand-ads": {
      label: isAr ? "08 · العلامة والأداء" : "08 · Brand & Performance",
      title: isAr ? "إعلان ونمو علامة الأعمال" : "Business Brand Advertising & Growth",
      summary: isAr
        ? "حلول إعلانية متكاملة لتعزيز ظهور العلامة واستحواذ العملاء ودعم نمو أعمال قابل للقياس."
        : "Integrated advertising solutions designed to strengthen brand visibility, acquire customers, and support measurable business growth.",
      includes: isAr
        ? ["استراتيجية الوسائط المدفوعة وتخطيط الحملات", "الوعي بالعلامة وتوليد العملاء المحتملين", "تطوير حملات متعددة المنصات", "تحليل الأداء والتحسين"]
        : ["Paid Media Strategy & Campaign Planning", "Brand Awareness & Lead Generation", "Multi-Platform Campaign Development", "Performance Analysis & Optimization"],
      outcome: "",
      price: "$800",
    },
    "svc-offer": {
      label: isAr ? "09 · استراتيجية العرض" : "09 · Offer Strategy",
      title: isAr ? "تطوير منتجات وعروض عالية القيمة" : "High-Ticket Product & Offer Development",
      summary: isAr
        ? "حوّل الخبرة المهنية إلى عروض عالية القيمة مموضعة استراتيجيًا ومدعومة بمنظومة منتجات واضحة ورحلة عميل متكاملة."
        : "Transform professional expertise into strategically positioned, high-value offers supported by a clear product ecosystem and customer journey.",
      includes: isAr
        ? ["تموضع العرض المميز", "سلم المنتجات واستراتيجية التسعير", "عرض القيمة وهيكلة العرض", "استراتيجية البيع التصاعدي من عروض منخفضة إلى عالية القيمة"]
        : ["Premium Offer Positioning", "Product Ladder & Pricing Strategy", "Value Proposition & Offer Architecture", "Low-Ticket to High-Ticket Upsell Strategy"],
      outcome: "",
      price: "$2,000",
    },
  };

  const selectedPreviewServices = () =>
    previewCards
      .filter((card) => card.classList.contains("is-selected"))
      .map((card) => ({
        name: card.getAttribute("data-service-name") || "",
        price: Number(card.getAttribute("data-service-price") || 0),
        billing: card.getAttribute("data-service-billing") || "once",
      }));

  const syncPreviewCheckoutCta = () => {
    const count = selectedPreviewServices().length;
    if (servicesCheckoutBtn) servicesCheckoutBtn.hidden = count === 0;
  };

  const syncChooseButton = (card) => {
    if (!serviceModalChoose) return;
    const selected = !!card?.classList.contains("is-selected");
    serviceModalChoose.textContent = selected
      ? isAr
        ? "مختار"
        : "Selected"
      : isAr
        ? "اختيار"
        : "Choose";
    serviceModalChoose.classList.toggle("btn--primary", true);
    serviceModalChoose.setAttribute("aria-pressed", String(selected));
  };

  const setPreviewSelected = (card, selected) => {
    if (!card) return;
    card.classList.toggle("is-selected", selected);
    card.setAttribute("aria-pressed", String(selected));
    syncPreviewCheckoutCta();
  };

  const scrollTrack = (track, direction) => {
    if (!track) return;
    const amount = Math.max(track.clientWidth * 0.95, 280);
    const rtl = document.documentElement.getAttribute("dir") === "rtl";
    const delta = direction * amount * (rtl ? -1 : 1);
    track.scrollBy({ left: delta, behavior: "smooth" });
  };

  if (servicesPrev) servicesPrev.addEventListener("click", () => scrollTrack(servicesTrack, -1));
  if (servicesNext) servicesNext.addEventListener("click", () => scrollTrack(servicesTrack, 1));

  const industriesTrack = document.getElementById("industries-carousel-track");
  const industriesPrev = document.querySelector("[data-industries-prev]");
  const industriesNext = document.querySelector("[data-industries-next]");
  const industriesCarousel = document.querySelector(".industries-carousel");

  const scrollIndustries = (direction) => {
    if (!industriesTrack) return;
    const rtl = document.documentElement.getAttribute("dir") === "rtl";
    const maxScroll = industriesTrack.scrollWidth - industriesTrack.clientWidth;
    if (maxScroll <= 4) return;

    const card = industriesTrack.querySelector(".industry-card");
    const styles = window.getComputedStyle(industriesTrack);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "16") || 16;
    const amount = card ? card.getBoundingClientRect().width + gap : 220;

    const scrolled = Math.abs(industriesTrack.scrollLeft);
    const nearEnd = scrolled >= maxScroll - 12;
    const nearStart = scrolled <= 12;
    const startLeft = 0;
    const endLeft = industriesTrack.scrollLeft < 0 ? -maxScroll : maxScroll;

    if (direction > 0 && nearEnd) {
      industriesTrack.scrollTo({ left: startLeft, behavior: "smooth" });
      return;
    }
    if (direction < 0 && nearStart) {
      industriesTrack.scrollTo({ left: endLeft, behavior: "smooth" });
      return;
    }

    const delta = direction * amount * (rtl ? -1 : 1);
    industriesTrack.scrollBy({ left: delta, behavior: "smooth" });
  };

  if (industriesPrev) industriesPrev.addEventListener("click", () => scrollIndustries(-1));
  if (industriesNext) industriesNext.addEventListener("click", () => scrollIndustries(1));

  if (industriesTrack && !reducedMotion && !isMobilePerf) {
    let industriesTimer = 0;
    let industriesPaused = false;
    let industriesInView = true;
    const industriesInterval = 3800;

    const stopIndustriesAuto = () => {
      if (industriesTimer) {
        window.clearInterval(industriesTimer);
        industriesTimer = 0;
      }
    };

    const startIndustriesAuto = () => {
      stopIndustriesAuto();
      if (industriesPaused || !industriesInView) return;
      industriesTimer = window.setInterval(() => {
        if (document.hidden || industriesPaused || !industriesInView) return;
        if (industryModal && !industryModal.hidden) return;
        scrollIndustries(1);
      }, industriesInterval);
    };

    const pauseIndustriesAuto = () => {
      industriesPaused = true;
      stopIndustriesAuto();
    };

    const resumeIndustriesAuto = () => {
      industriesPaused = false;
      startIndustriesAuto();
    };

    if ("IntersectionObserver" in window && industriesCarousel) {
      const io = new IntersectionObserver(
        (entries) => {
          industriesInView = entries.some((entry) => entry.isIntersecting);
          if (industriesInView) startIndustriesAuto();
          else stopIndustriesAuto();
        },
        { threshold: 0.2 }
      );
      io.observe(industriesCarousel);
    }

    industriesCarousel?.addEventListener("pointerenter", pauseIndustriesAuto);
    industriesCarousel?.addEventListener("pointerleave", resumeIndustriesAuto);
    industriesCarousel?.addEventListener("focusin", pauseIndustriesAuto);
    industriesCarousel?.addEventListener("focusout", (event) => {
      if (!industriesCarousel.contains(event.relatedTarget)) resumeIndustriesAuto();
    });
    industriesTrack.addEventListener(
      "pointerdown",
      () => {
        pauseIndustriesAuto();
      },
      { passive: true }
    );
    industriesTrack.addEventListener(
      "pointerup",
      () => {
        window.setTimeout(resumeIndustriesAuto, 1600);
      },
      { passive: true }
    );
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopIndustriesAuto();
      else if (!industriesPaused) startIndustriesAuto();
    });

    startIndustriesAuto();
  }

  const closeServiceModal = () => {
    if (!serviceModal) return;
    serviceModal.hidden = true;
    document.body.style.overflow = "";
    activePreviewId = null;
    if (serviceModalTrigger) {
      serviceModalTrigger.focus();
      serviceModalTrigger = null;
    }
  };

  const openServiceModal = (id, trigger) => {
    if (!serviceModal) return;
    const data = servicePreviewDetails[id];
    if (!data) return;

    activePreviewId = id;
    serviceModalTrigger = trigger || null;
    if (serviceModalLabel) serviceModalLabel.textContent = data.label;
    if (serviceModalTitle) serviceModalTitle.textContent = data.title;
    if (serviceModalSummary) serviceModalSummary.textContent = data.summary;
    if (serviceModalIncludesLabel) {
      serviceModalIncludesLabel.textContent = isAr ? "ما الذي يتضمنه" : "What's Included";
    }
    if (serviceModalList) {
      serviceModalList.innerHTML = data.includes.map((item) => `<li>${item}</li>`).join("");
    }
    if (serviceModalOutcome) {
      serviceModalOutcome.textContent = data.outcome || "";
      serviceModalOutcome.hidden = !data.outcome;
    }
    if (serviceModalPrice) serviceModalPrice.textContent = data.price;
    syncChooseButton(trigger);

    serviceModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (serviceModalChoose) serviceModalChoose.focus();
    else {
      const closeBtn = serviceModal.querySelector("[data-service-close].service-modal__close");
      if (closeBtn) closeBtn.focus();
    }
  };

  previewCards.forEach((card) => {
    card.addEventListener("click", () => {
      openServiceModal(card.getAttribute("data-service-preview"), card);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openServiceModal(card.getAttribute("data-service-preview"), card);
      }
    });
  });

  if (serviceModalChoose) {
    serviceModalChoose.addEventListener("click", () => {
      const card =
        serviceModalTrigger ||
        previewCards.find((item) => item.getAttribute("data-service-preview") === activePreviewId);
      if (!card) return;
      const next = !card.classList.contains("is-selected");
      setPreviewSelected(card, next);
      syncChooseButton(card);
      if (next) closeServiceModal();
    });
  }

  if (servicesCheckoutBtn) {
    servicesCheckoutBtn.addEventListener("click", () => {
      const items = selectedPreviewServices();
      if (!items.length) return;
      const payload = {
        services: items,
        totalLabel: (() => {
          const once = items.filter((i) => i.billing !== "month").reduce((s, i) => s + i.price, 0);
          const month = items.filter((i) => i.billing === "month").reduce((s, i) => s + i.price, 0);
          const money = (n) => `$${n.toLocaleString("en-US")}`;
          const monthSuffix = isAr ? "/شهريًا" : "/month";
          if (once && month) return `${money(once)} + ${money(month)}${monthSuffix}`;
          if (month) return `${money(month)}${monthSuffix}`;
          return money(once);
        })(),
        onceTotal: items.filter((i) => i.billing !== "month").reduce((s, i) => s + i.price, 0),
        monthTotal: items.filter((i) => i.billing === "month").reduce((s, i) => s + i.price, 0),
      };
      sessionStorage.setItem("sh-selected-services", JSON.stringify(payload));
      window.location.href = `${assetPrefix}checkout.html`;
    });
  }

  syncPreviewCheckoutCta();

  if (serviceModal) {
    serviceModal.querySelectorAll("[data-service-close]").forEach((el) => {
      el.addEventListener("click", closeServiceModal);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !serviceModal.hidden) closeServiceModal();
    });
  }

  /* Hero proof brand dots — shuffle 3 logos on each refresh */
  const heroBrandDots = document.getElementById("hero-brand-dots");
  if (heroBrandDots) {
    const pool = Object.values(trustedLogos).flat();
    const seen = new Set();
    const unique = pool.filter(([name, src]) => {
      if (seen.has(src)) return false;
      seen.add(src);
      return true;
    });

    for (let i = unique.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [unique[i], unique[j]] = [unique[j], unique[i]];
    }

    heroBrandDots.innerHTML = unique
      .slice(0, 3)
      .map(
        ([name, src]) =>
          `<img src="${asset(src)}" alt="${name}" width="34" height="34" />`
      )
      .join("");
  }

  /* Trusted logo walls — unique logos once, then one seamless marquee copy */
  const logoTrack = document.getElementById("logo-track");
  const logoTrackAlt = document.getElementById("logo-track-alt");

  const dedupeLogos = (items) => {
    const seen = new Set();
    return items.filter(([, src]) => {
      if (seen.has(src)) return false;
      seen.add(src);
      return true;
    });
  };

  const logoMarkup = (items) => {
    const unique = dedupeLogos(items);
    const markup = unique
      .map(
        ([name, src]) =>
          `<div class="logo-item"><img src="${asset(src)}" alt="${name}" loading="lazy" decoding="async" width="120" height="48" /></div>`
      )
      .join("");
    // Second copy is for seamless infinite scroll only (CSS translates -50%)
    return markup + markup;
  };

  const consumerBrandLogos = [...(trustedLogos["Consumer Brands"] || [])];
  const remainingTrustedLogos = [
    ...(trustedLogos["Corporate Brands"] || []),
    ...(trustedLogos.Healthcare || []),
    ...(trustedLogos["High-Ticket Businesses"] || []),
    ...(trustedLogos["Real Estate"] || []),
  ];

  if (logoTrack) {
    logoTrack.innerHTML = logoMarkup(consumerBrandLogos);
  }

  if (logoTrackAlt) {
    logoTrackAlt.innerHTML = logoMarkup(remainingTrustedLogos);
  }

  /* Service selection + checkout (Work With Me) */
  const serviceCards = [...document.querySelectorAll("[data-service-select]")];
  const checkoutBar = document.getElementById("service-checkout");
  const checkoutCount = document.querySelector("[data-checkout-count]");
  const checkoutTotal = document.querySelector("[data-checkout-total]");
  const checkoutBtn = document.querySelector("[data-service-checkout]");
  const money = (n) => `$${n.toLocaleString("en-US")}`;

  const selectedServices = () =>
    serviceCards
      .filter((card) => card.classList.contains("is-selected"))
      .map((card) => ({
        name: card.getAttribute("data-service-name") || "",
        price: Number(card.getAttribute("data-service-price") || 0),
        billing: card.getAttribute("data-service-billing") || "once",
      }));

  const monthSuffix = isAr ? "/شهريًا" : "/month";
  const formatTotal = (items) => {
    const once = items.filter((i) => i.billing !== "month").reduce((s, i) => s + Number(i.price || 0), 0);
    const month = items.filter((i) => i.billing === "month").reduce((s, i) => s + Number(i.price || 0), 0);
    if (once && month) return `${money(once)} + ${money(month)}${monthSuffix}`;
    if (month) return `${money(month)}${monthSuffix}`;
    return money(once);
  };

  const syncCheckout = () => {
    if (!checkoutBar) return;
    const items = selectedServices();
    const count = items.length;
    checkoutBar.hidden = count === 0;
    document.body.classList.toggle("has-service-checkout", count > 0);
    if (checkoutCount) {
      checkoutCount.textContent = isAr
        ? `${count} ${count === 1 ? "خدمة مختارة" : "خدمات مختارة"}`
        : `${count} service${count === 1 ? "" : "s"} selected`;
    }
    if (checkoutTotal) checkoutTotal.textContent = formatTotal(items);
    if (checkoutBtn) checkoutBtn.disabled = count === 0;
  };

  const toggleService = (card) => {
    const selected = card.classList.toggle("is-selected");
    card.setAttribute("aria-pressed", String(selected));
    const btn = card.querySelector("[data-service-toggle]");
    if (btn) {
      btn.textContent = selected ? (isAr ? "مختار" : "Selected") : isAr ? "اختيار" : "Select";
      btn.classList.toggle("btn--primary", selected);
      btn.classList.toggle("btn--ghost", !selected);
    }
    syncCheckout();
  };

  serviceCards.forEach((card) => {
    card.addEventListener("click", (event) => {
      if (event.target.closest("a")) return;
      toggleService(card);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleService(card);
      }
    });
  });

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      const items = selectedServices();
      if (!items.length) return;
      const payload = {
        services: items,
        totalLabel: formatTotal(items),
        onceTotal: items.filter((i) => i.billing !== "month").reduce((s, i) => s + i.price, 0),
        monthTotal: items.filter((i) => i.billing === "month").reduce((s, i) => s + i.price, 0),
      };
      sessionStorage.setItem("sh-selected-services", JSON.stringify(payload));
      window.location.href = `${assetPrefix}checkout.html`;
    });
  }

  syncCheckout();

  /* Checkout page */
  const checkoutPage = document.querySelector("[data-checkout-page]");
  if (checkoutPage) {
    const list = checkoutPage.querySelector("[data-checkout-list]");
    const totalEl = checkoutPage.querySelector("[data-checkout-page-total]");
    const emptyEl = checkoutPage.querySelector("[data-checkout-empty]");
    const continueBtn = checkoutPage.querySelector("[data-checkout-continue]");
    const priceLabel = (item) =>
      `$${Number(item.price || 0).toLocaleString("en-US")}${item.billing === "month" ? (isAr ? "/شهريًا" : "/month") : ""}`;

    const readPayload = () => {
      try {
        const raw = sessionStorage.getItem("sh-selected-services");
        if (!raw) return { services: [] };
        const payload = JSON.parse(raw);
        return {
          services: Array.isArray(payload.services) ? payload.services : [],
        };
      } catch (_) {
        return { services: [] };
      }
    };

    const writePayload = (services) => {
      const payload = {
        services,
        totalLabel: formatTotal(services),
        onceTotal: services.filter((i) => i.billing !== "month").reduce((s, i) => s + Number(i.price || 0), 0),
        monthTotal: services.filter((i) => i.billing === "month").reduce((s, i) => s + Number(i.price || 0), 0),
      };
      sessionStorage.setItem("sh-selected-services", JSON.stringify(payload));
      return payload;
    };

    let services = readPayload().services;

    const render = () => {
      if (!list || !totalEl || !continueBtn) return;
      const hasItems = services.length > 0;
      if (emptyEl) emptyEl.hidden = hasItems;
      continueBtn.disabled = !hasItems;
      list.innerHTML = services
        .map(
          (item, index) => `
        <li class="selected-services__item">
          <span class="selected-services__name">${item.name}</span>
          <span class="selected-services__price">${priceLabel(item)}</span>
          <button class="selected-services__remove" type="button" data-checkout-remove="${index}" aria-label="Remove ${item.name}">×</button>
        </li>`
        )
        .join("");
      totalEl.textContent = formatTotal(services);
      writePayload(services);
    };

    list?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-checkout-remove]");
      if (!btn) return;
      const index = Number(btn.getAttribute("data-checkout-remove"));
      if (Number.isNaN(index)) return;
      services.splice(index, 1);
      render();
    });

    continueBtn?.addEventListener("click", () => {
      if (!services.length) return;
      writePayload(services);
      window.location.href = `${assetPrefix}index.html#contact`;
    });

    render();
  }

  /* Contact form */
  const form = document.getElementById("contact-form");
  document.querySelectorAll("[data-inquiry]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-inquiry]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const input = document.getElementById("inquiryType");
      if (input) input.value = btn.getAttribute("data-inquiry") || "request-service";
    });
  });

  if (form) {
    const inquiryType = document.getElementById("inquiryType");
    const helpBlock = document.getElementById("help-block");
    const serviceInterestField = document.getElementById("service-interest-field");
    const serviceInterest = document.getElementById("serviceInterest");
    const selectedList = document.querySelector("[data-selected-services-list]");
    const selectedTotal = document.querySelector("[data-selected-services-total]");
    const selectedSummary = document.getElementById("selectedServicesSummary");
    const stepPanels = [...form.querySelectorAll("[data-step-panel]")];
    const stepIndicators = [...form.querySelectorAll("[data-step-indicator]")];
    const prevBtn = form.querySelector("[data-step-prev]");
    const nextBtn = form.querySelector("[data-step-next]");
    const submitBtn = form.querySelector("[data-step-submit]");
    const countryRoot = form.querySelector("[data-country-select]");
    const countryInput = form.querySelector("#country");
    const countryToggle = form.querySelector("[data-country-toggle]");
    const countryLabelEl = form.querySelector("[data-country-label]");
    const countryPanel = form.querySelector("[data-country-panel]");
    const countrySearch = form.querySelector("[data-country-search]");
    const countryList = form.querySelector("[data-country-list]");
    const phoneCodeRoot = form.querySelector("[data-phone-code]");
    const phoneCodeInput = form.querySelector("#phoneCountryCode");
    const phoneCodeToggle = form.querySelector("[data-phone-code-toggle]");
    const phoneCodeLabel = form.querySelector("[data-phone-code-label]");
    const phoneCodePanel = form.querySelector("[data-phone-code-panel]");
    const phoneCodeSearch = form.querySelector("[data-phone-code-search]");
    const phoneCodeList = form.querySelector("[data-phone-code-list]");
    const phoneInput = form.querySelector("#phoneWhatsapp");
    const totalSteps = stepPanels.length || 1;
    let currentStep = Number(form.getAttribute("data-step") || 1);
    let formServices = [];
    const countryPlaceholder = isAr ? "اختاري الدولة" : "Select country";

    const countries = [
      { code: "EG", dial: "+20", en: "Egypt", ar: "مصر" },
      { code: "SA", dial: "+966", en: "Saudi Arabia", ar: "السعودية" },
      { code: "AE", dial: "+971", en: "United Arab Emirates", ar: "الإمارات" },
      { code: "KW", dial: "+965", en: "Kuwait", ar: "الكويت" },
      { code: "QA", dial: "+974", en: "Qatar", ar: "قطر" },
      { code: "BH", dial: "+973", en: "Bahrain", ar: "البحرين" },
      { code: "OM", dial: "+968", en: "Oman", ar: "عُمان" },
      { code: "JO", dial: "+962", en: "Jordan", ar: "الأردن" },
      { code: "LB", dial: "+961", en: "Lebanon", ar: "لبنان" },
      { code: "IQ", dial: "+964", en: "Iraq", ar: "العراق" },
      { code: "PS", dial: "+970", en: "Palestine", ar: "فلسطين" },
      { code: "SY", dial: "+963", en: "Syria", ar: "سوريا" },
      { code: "MA", dial: "+212", en: "Morocco", ar: "المغرب" },
      { code: "DZ", dial: "+213", en: "Algeria", ar: "الجزائر" },
      { code: "TN", dial: "+216", en: "Tunisia", ar: "تونس" },
      { code: "LY", dial: "+218", en: "Libya", ar: "ليبيا" },
      { code: "SD", dial: "+249", en: "Sudan", ar: "السودان" },
      { code: "TR", dial: "+90", en: "Turkey", ar: "تركيا" },
      { code: "US", dial: "+1", en: "United States", ar: "الولايات المتحدة" },
      { code: "CA", dial: "+1", en: "Canada", ar: "كندا" },
      { code: "GB", dial: "+44", en: "United Kingdom", ar: "المملكة المتحدة" },
      { code: "DE", dial: "+49", en: "Germany", ar: "ألمانيا" },
      { code: "FR", dial: "+33", en: "France", ar: "فرنسا" },
      { code: "IT", dial: "+39", en: "Italy", ar: "إيطاليا" },
      { code: "ES", dial: "+34", en: "Spain", ar: "إسبانيا" },
      { code: "NL", dial: "+31", en: "Netherlands", ar: "هولندا" },
      { code: "SE", dial: "+46", en: "Sweden", ar: "السويد" },
      { code: "CH", dial: "+41", en: "Switzerland", ar: "سويسرا" },
      { code: "AU", dial: "+61", en: "Australia", ar: "أستراليا" },
      { code: "IN", dial: "+91", en: "India", ar: "الهند" },
      { code: "PK", dial: "+92", en: "Pakistan", ar: "باكستان" },
      { code: "PH", dial: "+63", en: "Philippines", ar: "الفلبين" },
      { code: "SG", dial: "+65", en: "Singapore", ar: "سنغافورة" },
      { code: "MY", dial: "+60", en: "Malaysia", ar: "ماليزيا" },
      { code: "ZA", dial: "+27", en: "South Africa", ar: "جنوب أفريقيا" },
      { code: "NG", dial: "+234", en: "Nigeria", ar: "نيجيريا" },
      { code: "BR", dial: "+55", en: "Brazil", ar: "البرازيل" },
      { code: "MX", dial: "+52", en: "Mexico", ar: "المكسيك" },
      { code: "OTHER", dial: "+", en: "Other", ar: "أخرى" },
    ];

    const countryLabel = (item) => (isAr ? item.ar : item.en);
    const dialCountries = countries.filter((item) => item.code !== "OTHER");

    const matchesCountryQuery = (item, query) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        countryLabel(item).toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.dial.includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.ar.includes(query.trim())
      );
    };

    const setPhoneCode = (dial) => {
      if (!phoneCodeInput || !phoneCodeLabel) return;
      phoneCodeInput.value = dial;
      phoneCodeLabel.textContent = dial;
    };

    const setCountryValue = (item) => {
      if (!countryInput || !countryLabelEl) return;
      const label = countryLabel(item);
      countryInput.value = label;
      countryLabelEl.textContent = label;
      countryLabelEl.classList.remove("is-placeholder");
      countryInput.setCustomValidity("");
      if (item.dial) setPhoneCode(item.dial);
    };

    const closeCountrySelect = () => {
      if (!countryRoot || !countryPanel || !countryToggle) return;
      countryPanel.hidden = true;
      countryRoot.classList.remove("is-open");
      countryToggle.setAttribute("aria-expanded", "false");
    };

    const openCountrySelect = () => {
      if (!countryRoot || !countryPanel || !countryToggle) return;
      closePhoneCode();
      countryPanel.hidden = false;
      countryRoot.classList.add("is-open");
      countryToggle.setAttribute("aria-expanded", "true");
      if (countrySearch) {
        countrySearch.value = "";
        renderCountryList("");
        countrySearch.focus();
      }
    };

    const closePhoneCode = () => {
      if (!phoneCodeRoot || !phoneCodePanel || !phoneCodeToggle) return;
      phoneCodePanel.hidden = true;
      phoneCodeRoot.classList.remove("is-open");
      phoneCodeToggle.setAttribute("aria-expanded", "false");
    };

    const openPhoneCode = () => {
      if (!phoneCodeRoot || !phoneCodePanel || !phoneCodeToggle) return;
      closeCountrySelect();
      phoneCodePanel.hidden = false;
      phoneCodeRoot.classList.add("is-open");
      phoneCodeToggle.setAttribute("aria-expanded", "true");
      if (phoneCodeSearch) {
        phoneCodeSearch.value = "";
        renderPhoneCodeList("");
        phoneCodeSearch.focus();
      }
    };

    const renderCountryList = (query = "") => {
      if (!countryList) return;
      const matches = countries.filter((item) => matchesCountryQuery(item, query));
      if (!matches.length) {
        countryList.innerHTML = `<li class="country-select__empty">${isAr ? "لا توجد نتائج" : "No results"}</li>`;
        return;
      }
      countryList.innerHTML = matches
        .map((item) => {
          const label = countryLabel(item);
          const active = countryInput?.value === label ? " is-active" : "";
          return `<li>
            <button class="country-select__option${active}" type="button" data-country-code="${item.code}" data-dial="${item.dial}" data-country-name="${label}" role="option" aria-selected="${active ? "true" : "false"}">
              <span class="country-select__option-name">${label}</span>
              <span class="country-select__option-meta">${item.code}${item.dial !== "+" ? ` · ${item.dial}` : ""}</span>
            </button>
          </li>`;
        })
        .join("");
    };

    const renderPhoneCodeList = (query = "") => {
      if (!phoneCodeList) return;
      const matches = dialCountries.filter((item) => matchesCountryQuery(item, query));
      if (!matches.length) {
        phoneCodeList.innerHTML = `<li class="phone-code__empty">${isAr ? "لا توجد نتائج" : "No results"}</li>`;
        return;
      }
      phoneCodeList.innerHTML = matches
        .map((item) => {
          const active = phoneCodeInput?.value === item.dial ? " is-active" : "";
          return `<li>
            <button class="phone-code__option${active}" type="button" data-dial="${item.dial}" role="option" aria-selected="${active ? "true" : "false"}">
              <span class="phone-code__option-dial">${item.dial}</span>
              <span class="phone-code__option-name">${countryLabel(item)} · ${item.code}</span>
            </button>
          </li>`;
        })
        .join("");
    };

    if (countryLabelEl) {
      countryLabelEl.textContent = countryPlaceholder;
      countryLabelEl.classList.add("is-placeholder");
    }
    if (countryInput) {
      countryInput.setCustomValidity(isAr ? "اختاري الدولة" : "Please select a country");
    }
    setPhoneCode("+20");
    // Defer heavy country lists until first open (major mobile DOM cost)
    let countryListsReady = false;
    const ensureCountryLists = () => {
      if (countryListsReady) return;
      renderCountryList("");
      renderPhoneCodeList("");
      countryListsReady = true;
    };
    if (!isMobilePerf) ensureCountryLists();

    if (countryToggle) {
      countryToggle.addEventListener("click", () => {
        if (countryPanel?.hidden) {
          ensureCountryLists();
          openCountrySelect();
        } else closeCountrySelect();
      });
    }

    if (countrySearch) {
      countrySearch.addEventListener("input", () => renderCountryList(countrySearch.value));
      countrySearch.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          closeCountrySelect();
          countryToggle?.focus();
        }
      });
    }

    if (countryList) {
      countryList.addEventListener("click", (event) => {
        const option = event.target.closest("[data-country-code]");
        if (!option) return;
        const code = option.getAttribute("data-country-code");
        const item = countries.find((entry) => entry.code === code);
        if (!item) return;
        setCountryValue(item);
        closeCountrySelect();
        phoneCodeToggle?.focus();
      });
    }

    if (phoneCodeToggle) {
      phoneCodeToggle.addEventListener("click", () => {
        if (phoneCodePanel?.hidden) {
          ensureCountryLists();
          openPhoneCode();
        } else closePhoneCode();
      });
    }

    if (phoneCodeSearch) {
      phoneCodeSearch.addEventListener("input", () => renderPhoneCodeList(phoneCodeSearch.value));
      phoneCodeSearch.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          closePhoneCode();
          phoneCodeToggle?.focus();
        }
      });
    }

    if (phoneCodeList) {
      phoneCodeList.addEventListener("click", (event) => {
        const option = event.target.closest("[data-dial]");
        if (!option) return;
        setPhoneCode(option.getAttribute("data-dial") || "+20");
        closePhoneCode();
        phoneInput?.focus();
      });
    }

    document.addEventListener("click", (event) => {
      if (countryRoot && !countryPanel?.hidden && !countryRoot.contains(event.target)) {
        closeCountrySelect();
      }
      if (phoneCodeRoot && !phoneCodePanel?.hidden && !phoneCodeRoot.contains(event.target)) {
        closePhoneCode();
      }
    });

    if (phoneInput) {
      phoneInput.addEventListener("input", () => {
        phoneInput.value = phoneInput.value.replace(/[^\d\s()-]/g, "");
      });
    }

    const priceLabel = (item) =>
      `$${Number(item.price || 0).toLocaleString("en-US")}${item.billing === "month" ? monthSuffix : ""}`;

    const formTotalLabel = (items) => {
      const once = items.filter((i) => i.billing !== "month").reduce((s, i) => s + Number(i.price || 0), 0);
      const month = items.filter((i) => i.billing === "month").reduce((s, i) => s + Number(i.price || 0), 0);
      if (once && month) return `${money(once)} + ${money(month)}${monthSuffix}`;
      if (month) return `${money(month)}${monthSuffix}`;
      return money(once);
    };

    const syncOtherField = (select) => {
      const targetId = select.getAttribute("data-other-target");
      if (!targetId) return;
      const otherInput = document.getElementById(targetId);
      const otherField = document.getElementById(`${targetId}-field`);
      if (!otherInput || !otherField) return;
      const isOther = select.value === "Other";
      otherField.hidden = !isOther;
      otherInput.required = isOther;
      if (!isOther) otherInput.value = "";
      if (isOther) otherInput.focus();
    };

    form.querySelectorAll("select[data-other-target]").forEach((select) => {
      syncOtherField(select);
      select.addEventListener("change", () => syncOtherField(select));
    });

    const resolveChoice = (selectName, otherName) => {
      const value = String(form.querySelector(`[name="${selectName}"]`)?.value || "").trim();
      if (value !== "Other") return value;
      const other = String(form.querySelector(`[name="${otherName}"]`)?.value || "").trim();
      return other ? `Other — ${other}` : "Other";
    };

    const getStepPanel = (step) => form.querySelector(`[data-step-panel="${step}"]`);

    const validateStep = (step) => {
      const panel = getStepPanel(step);
      if (!panel) return true;
      const fields = [...panel.querySelectorAll("input, select, textarea")].filter((el) => {
        if (el.disabled || el.type === "hidden") return false;
        let node = el.parentElement;
        while (node && node !== panel) {
          if (node.hidden) return false;
          node = node.parentElement;
        }
        return true;
      });
      for (const field of fields) {
        if (!field.checkValidity()) {
          field.reportValidity();
          field.focus();
          return false;
        }
      }
      return true;
    };

    const goToStep = (step, { focus = true } = {}) => {
      currentStep = Math.min(Math.max(step, 1), totalSteps);
      form.setAttribute("data-step", String(currentStep));
      stepPanels.forEach((panel) => {
        const n = Number(panel.getAttribute("data-step-panel"));
        const active = n === currentStep;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
      });
      stepIndicators.forEach((item) => {
        const n = Number(item.getAttribute("data-step-indicator"));
        item.classList.toggle("is-active", n === currentStep);
        item.classList.toggle("is-complete", n < currentStep);
      });
      if (prevBtn) prevBtn.hidden = currentStep === 1;
      if (nextBtn) nextBtn.hidden = currentStep === totalSteps;
      if (submitBtn) submitBtn.hidden = currentStep !== totalSteps;
      if (!focus) return;
      const activePanel = getStepPanel(currentStep);
      const focusable = activePanel?.querySelector("input:not([type='hidden']), select, textarea");
      if (focusable) focusable.focus({ preventScroll: true });
    };

    if (prevBtn) {
      prevBtn.addEventListener("click", () => goToStep(currentStep - 1));
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (!validateStep(currentStep)) return;
        goToStep(currentStep + 1);
      });
    }
    stepIndicators.forEach((item) => {
      item.style.cursor = "pointer";
      item.addEventListener("click", () => {
        const target = Number(item.getAttribute("data-step-indicator"));
        if (Number.isNaN(target) || target === currentStep) return;
        if (target < currentStep) {
          goToStep(target);
          return;
        }
        for (let step = currentStep; step < target; step += 1) {
          if (!validateStep(step)) return;
        }
        goToStep(target);
      });
    });

    const syncFormServices = () => {
      if (!helpBlock || !selectedList || !selectedTotal) return;
      const hasSelected = formServices.length > 0;
      helpBlock.hidden = !hasSelected;
      if (serviceInterestField) serviceInterestField.hidden = hasSelected;
      if (serviceInterest) {
        serviceInterest.required = !hasSelected;
        if (hasSelected) serviceInterest.value = "";
      }
      selectedList.innerHTML = formServices
        .map(
          (item, index) => `
        <li class="selected-services__item">
          <span class="selected-services__name">${item.name}</span>
          <span class="selected-services__price">${priceLabel(item)}</span>
          <button class="selected-services__remove" type="button" data-remove-service="${index}" aria-label="Remove ${item.name}">×</button>
        </li>`
        )
        .join("");
      selectedTotal.textContent = formTotalLabel(formServices);
      if (selectedSummary) {
        selectedSummary.value = formServices.length
          ? [
              "Selected services:",
              ...formServices.map((s) => `- ${s.name} (${priceLabel(s)})`),
              `Total: ${formTotalLabel(formServices)}`,
            ].join("\n")
          : "";
      }
    };

    if (selectedList) {
      selectedList.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-remove-service]");
        if (!btn) return;
        const index = Number(btn.getAttribute("data-remove-service"));
        if (Number.isNaN(index)) return;
        formServices.splice(index, 1);
        syncFormServices();
      });
    }

    try {
      const raw = sessionStorage.getItem("sh-selected-services");
      if (raw) {
        const payload = JSON.parse(raw);
        formServices = Array.isArray(payload.services) ? [...payload.services] : [];
        syncFormServices();
        if (inquiryType) inquiryType.value = "request-service";
        document.querySelectorAll("[data-inquiry]").forEach((b) => {
          b.classList.toggle("is-active", b.getAttribute("data-inquiry") === "request-service");
        });
        sessionStorage.removeItem("sh-selected-services");
      }
    } catch (_) {
      /* ignore bad payload */
    }

    goToStep(currentStep, { focus: false });

    const statusEl = document.getElementById("form-status");
    const inquiryEmail = "nesmaelsaftysm@gmail.com";
    const setStatus = (message, type = "") => {
      if (!statusEl) return;
      statusEl.hidden = !message;
      statusEl.textContent = message || "";
      statusEl.classList.toggle("is-error", type === "error");
      statusEl.classList.toggle("is-pending", type === "pending");
    };

    const fileInputs = [...form.querySelectorAll('input[type="file"][data-max-mb]')];

    const validateFileInput = (input) => {
      const file = input.files?.[0];
      if (!file) {
        input.setCustomValidity("");
        return true;
      }
      const maxMb = Number(input.getAttribute("data-max-mb") || 10);
      const maxBytes = maxMb * 1024 * 1024;
      if (file.size > maxBytes) {
        input.setCustomValidity(
          isAr
            ? `حجم الملف أكبر من ${maxMb}MB. اختاري ملفًا أصغر.`
            : `File is larger than ${maxMb}MB. Please choose a smaller file.`
        );
        return false;
      }
      input.setCustomValidity("");
      return true;
    };

    fileInputs.forEach((input) => {
      input.addEventListener("change", () => {
        if (!validateFileInput(input)) {
          input.reportValidity();
          input.value = "";
        }
      });
    });

    const ensureHidden = (name, value) => {
      let input = form.querySelector(`input[data-fs-field="${name}"]`);
      if (!input) {
        input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.setAttribute("data-fs-field", name);
        form.appendChild(input);
      }
      input.name = name;
      input.value = value;
      return input;
    };

    const detachName = (selector) => {
      const el = form.querySelector(selector);
      if (el && el.name) {
        el.setAttribute("data-fs-original-name", el.name);
        el.removeAttribute("name");
      }
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      for (let step = 1; step <= totalSteps; step += 1) {
        goToStep(step, { focus: false });
        if (!validateStep(step)) return;
      }

      for (const input of fileInputs) {
        if (!validateFileInput(input)) {
          goToStep(4);
          input.reportValidity();
          input.focus();
          return;
        }
      }

      const data = new FormData(form);
      const serviceBlock = String(data.get("selectedServicesSummary") || "").trim();
      const goals = String(data.get("projectGoals") || "").trim();
      const businessType = resolveChoice("businessType", "businessTypeOther");
      const businessRole = resolveChoice("businessRole", "businessRoleOther");
      const serviceInterest = serviceBlock
        ? serviceBlock
        : String(data.get("serviceInterest") || "").trim();
      const phoneCode = String(data.get("phoneCountryCode") || "").trim();
      const phoneLocal = String(data.get("phoneWhatsapp") || "").trim().replace(/\s+/g, " ");
      const phoneFull = `${phoneCode} ${phoneLocal}`.trim();

      const cvFile = data.get("cv");
      const portfolioFile = data.get("portfolio");
      const hasCv = cvFile instanceof File && cvFile.size > 0;
      const hasPortfolio = portfolioFile instanceof File && portfolioFile.size > 0;
      const filesTotal = (hasCv ? cvFile.size : 0) + (hasPortfolio ? portfolioFile.size : 0);
      if (filesTotal > 10 * 1024 * 1024) {
        goToStep(4);
        setStatus(
          isAr
            ? "إجمالي المرفقات يجب ألا يتجاوز 10MB."
            : "Combined attachments must be 10MB or less.",
          "error"
        );
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = isAr ? "جارٍ الإرسال..." : "Sending...";
      }
      setStatus(isAr ? "جارٍ إرسال طلبك..." : "Sending your request...", "pending");

      // FormSubmit AJAX drops file attachments — use classic multipart POST when files exist
      if (hasCv || hasPortfolio) {
        const thankYouUrl = new URL(`${assetPrefix}thank-you.html`, window.location.href).href;
        ensureHidden("_subject", "Website Inquiry — Sohaila Halim");
        ensureHidden("_template", "table");
        ensureHidden("_captcha", "false");
        ensureHidden("_next", thankYouUrl);
        ensureHidden("_replyto", String(data.get("email") || ""));
        ensureHidden("businessType", businessType);
        ensureHidden("businessRole", businessRole);
        ensureHidden("serviceInterest", serviceInterest);
        ensureHidden("phoneWhatsapp", phoneFull);
        ensureHidden("projectGoals", goals);

        detachName("#businessType");
        detachName("#businessRole");
        detachName("#serviceInterest");
        detachName("#phoneWhatsapp");
        detachName("#businessTypeOther");
        detachName("#businessRoleOther");
        detachName("#projectGoals");
        detachName("#selectedServicesSummary");

        form.setAttribute("action", `https://formsubmit.co/${inquiryEmail}`);
        form.setAttribute("method", "POST");
        form.setAttribute("enctype", "multipart/form-data");
        HTMLFormElement.prototype.submit.call(form);
        return;
      }

      const payload = new FormData();
      payload.append("_subject", "Website Inquiry — Sohaila Halim");
      payload.append("_template", "table");
      payload.append("_captcha", "false");
      payload.append("inquiryType", String(data.get("inquiryType") || ""));
      payload.append("fullName", String(data.get("fullName") || ""));
      payload.append("email", String(data.get("email") || ""));
      payload.append("phoneWhatsapp", phoneFull);
      payload.append("phoneCountryCode", phoneCode);
      payload.append("country", String(data.get("country") || ""));
      payload.append("company", String(data.get("company") || ""));
      payload.append("businessType", businessType);
      payload.append("businessRole", businessRole);
      payload.append("serviceInterest", serviceInterest);
      payload.append("projectGoals", goals);
      payload.append("_replyto", String(data.get("email") || ""));

      try {
        const response = await fetch(`https://formsubmit.co/ajax/${inquiryEmail}`, {
          method: "POST",
          headers: {
            Accept: "application/json",
          },
          body: payload,
        });
        const result = await response.json().catch(() => ({}));
        const resultMessage = String(result.message || result.error || "");
        const needsActivation = /activate form|activation|confirm your email/i.test(resultMessage);

        if (needsActivation) {
          setStatus(
            isAr
              ? "النموذج يحتاج تفعيلًا لمرة واحدة. افتحي بريد nesmaelsaftysm@gmail.com واضغطي رابط Activate Form، ثم أعيدي الإرسال."
              : "This form needs a one-time activation. Open the inbox for nesmaelsaftysm@gmail.com, click the “Activate Form” link, then submit again.",
            "pending"
          );
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = isAr ? "تجهيز طلب الخدمة" : "Prepare Service Request";
          }
          return;
        }

        if (!response.ok || result.success === "false" || result.success === false) {
          throw new Error(resultMessage || "Unable to send the request.");
        }
        window.location.href = `${assetPrefix}thank-you.html`;
      } catch (error) {
        setStatus(
          error?.message ||
            (isAr
              ? "حدث خطأ أثناء الإرسال. حاول مرة أخرى أو راسلني مباشرة."
              : "Something went wrong while sending. Please try again or email directly."),
          "error"
        );
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = isAr ? "تجهيز طلب الخدمة" : "Prepare Service Request";
        }
      }
    });
  }
})();
