(() => {
  const assetPrefix = /\/ar(\/|$)/.test(location.pathname) ? "../" : "";
  const asset = (path) => `${assetPrefix}${path}`;
  const isAr = assetPrefix === "../" || document.documentElement.lang === "ar";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.toggle("js-motion", true);
  if (!document.body.classList.contains("js-motion")) {
    document.body.classList.add("js-motion");
  }

  /* —— Branded page loader (demo-style wipe + galaxy in dark mode) —— */
  const pageLoader = (() => {
    const WRITE_MS = 2000;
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
      if (!canvas || reducedMotion) return;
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
      runGalaxy(canvas);

      if (!wrap) {
        finish();
        return;
      }

      if (reducedMotion) {
        wrap.innerHTML = `<img class="page-transition__logo" src="${LOGO}" alt="" width="372" height="233" />`;
        window.setTimeout(finish, 180);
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
      Training: "التدريب",
      "Personal Brands": "العلامات الشخصية",
      Hospitals: "المستشفيات",
      Clinics: "العيادات",
      "Healthcare Products": "منتجات الرعاية الصحية",
      Developers: "المطورون",
      Construction: "الإنشاءات",
      Architecture: "العمارة",
      "Interior Design": "التصميم الداخلي",
      FMCG: "السلع الاستهلاكية",
      Beauty: "التجميل",
      Skincare: "العناية بالبشرة",
      "E-commerce": "التجارة الإلكترونية",
      Manufacturing: "التصنيع",
      "Professional Services": "الخدمات المهنية",
      "Industrial Businesses": "الأعمال الصناعية",
      Apps: "التطبيقات",
      Marketplaces: "الأسواق الرقمية",
      Technology: "التكنولوجيا",
      "Institutional Projects": "المشاريع المؤسسية",
      "Digital Services": "الخدمات الرقمية",
      "Marketing Agencies": "وكالات التسويق",
      Media: "الإعلام",
      "Creative Services": "الخدمات الإبداعية",
      all: "الكل",
    };
    return map[name] || name;
  };

  /* Logo groups mapped from portfolio PDF — home card titles stay unchanged */
  const industries = {
    "ind.high-ticket": {
      title: isAr ? "التعليم والعروض عالية القيمة" : "High-Ticket & Education",
      categories: ["Coaches", "Consultants", "Training", "Personal Brands"],
      logos: [
        { name: "Aya Mamdouh", src: "assets/client-logos/personal/aya-mamdouh.png", category: "Coaches", url: "https://www.instagram.com/aya_mamdouh_am" },
        { name: "Mohamed Roshdy", src: "assets/client-logos/personal/mohamed-roshdy.png", category: "Coaches", url: "https://www.instagram.com/shikoahmed88" },
        { name: "Noha El Batrawi", src: "assets/client-logos/personal/noha-el-batrawi.png", category: "Coaches", url: "https://www.instagram.com/noha_el_batrawi" },
        { name: "Sewar Amer", src: "assets/client-logos/personal/sewar-amer.png", category: "Coaches", url: "https://www.instagram.com/sewar.nutrition" },
        { name: "Eleonora Attar", src: "assets/client-logos/personal/eleonora-attar.png", category: "Coaches", url: "https://www.instagram.com/eleonoraattar" },
        { name: "Randa Azar", src: "assets/client-logos/personal/randa-azar.png", category: "Coaches", url: "https://www.instagram.com/randaazarjo" },
        { name: "Rajaei Bahaj", src: "assets/client-logos/personal/rajaeibahaj.png", category: "Coaches", url: "https://www.instagram.com/rajaeibahaj" },
        { name: "Nilly Shams", src: "assets/client-logos/personal/nilly-shams.png", category: "Coaches", url: "https://www.instagram.com/nillyshams" },
        { name: "Dr. Nour", src: "assets/client-logos/personal/dr-nour.png", category: "Consultants", url: "https://www.instagram.com/dr.nour.dentist" },
        { name: "Yaman Kunbargi", src: "assets/client-logos/personal/yamankunbargi25.png", category: "Consultants", url: "https://www.instagram.com/yamankunbargi25" },
        { name: "Lina Bayazid", src: "assets/client-logos/personal/lina-bayazid.png", category: "Consultants", url: "https://www.instagram.com/linabayazid" },
        { name: "Dr. Ramy Saeed", src: "assets/client-logos/personal/dr-ramy-saeed.png", category: "Consultants", url: "https://www.instagram.com/dr.ramysaeed" },
        { name: "Dr. Rami Nakhla", src: "assets/client-logos/personal/dr-rami-nakhla.png", category: "Consultants", url: "https://www.instagram.com/ramisnakhla/" },
        { name: "Dr. Abdallah Shaheer", src: "assets/client-logos/personal/dr-abdallah-shaheer.png", category: "Consultants", url: "https://www.instagram.com/dr.abdallah_shaheer/" },
        { name: "Dr. Mahmoud Sayed", src: "assets/client-logos/personal/dr-mahmoud-sayed.png", category: "Consultants", url: "https://www.instagram.com/mahmoudsayed.md" },
        { name: "Mohamed Abouelregal", src: "assets/client-logos/personal/mohamed-abouelregal.png", category: "Consultants", url: "https://www.instagram.com/dr.abualregal" },
        { name: "Luciana Habib", src: "assets/client-logos/personal/luciana-habib.png", category: "Training", url: "https://www.instagram.com/lucianahabibnlp" },
        { name: "Randa Azar", src: "assets/client-logos/personal/randa-azar.png", category: "Training", url: "https://www.instagram.com/randaazarjo" },
        { name: "Ghizlan Guenez", src: "assets/client-logos/personal/ghizlan-guenez.png", category: "Personal Brands", url: "https://www.instagram.com/ghizlan_guenez_" },
        { name: "Dr. Islam Mohamed", src: "assets/client-logos/personal/dr-islam-mohamed.png", category: "Personal Brands", url: "https://www.instagram.com/dr.islammohamed.md" },
        { name: "Dr. Karim Sayed", src: "assets/client-logos/personal/dr-karim-sayed.png", category: "Personal Brands", url: "https://www.instagram.com/dr.karimsayed" },
        { name: "Sherif Helal", src: "assets/client-logos/personal/sherif-helal.png", category: "Personal Brands", url: "https://www.instagram.com/tajdesign.sherifhelal" },
        { name: "Ahmed Darwish", src: "assets/client-logos/personal/ahmed-darwish.png", category: "Personal Brands", url: "https://www.instagram.com/ahmed.darwishdesigns" },
        { name: "Sole Fine Works", src: "assets/client-logos/personal/sole-fine-works.png", category: "Personal Brands", url: "https://www.instagram.com/solefineworks" },
      ],
    },
    "ind.healthcare": {
      title: isAr ? "الرعاية الصحية والطبية" : "Healthcare & Medical",
      categories: ["Hospitals", "Clinics", "Healthcare Products"],
      logos: [
        { name: "Almehwar Hospital", src: "assets/client-logos/healthcare/almehwar-hospital.png", category: "Hospitals" },
        { name: "El Nada Hospital", src: "assets/client-logos/healthcare/el-nada-hospital.png", category: "Hospitals" },
        { name: "Qaitbay Hospital", src: "assets/client-logos/healthcare/qaitbay-hospital.png", category: "Hospitals" },
        { name: "Rofayda Hospital", src: "assets/client-logos/healthcare/rofayda-hospital.png", category: "Hospitals" },
        { name: "My Child Center", src: "assets/client-logos/healthcare/my-child-center.png", category: "Clinics" },
        { name: "First Vet", src: "assets/client-logos/startups/first-vet.png", category: "Clinics" },
        { name: "Royal Vet Clinic", src: "assets/client-logos/startups/royal-vet-clinic.png", category: "Clinics" },
        { name: "Royal Pet", src: "assets/client-logos/startups/royal-pet.png", category: "Healthcare Products" },
      ],
    },
    "ind.real-estate": {
      title: isAr ? "العقارات والهندسة" : "Real Estate & Engineering",
      categories: ["Developers", "Construction", "Architecture", "Interior Design"],
      logos: [
        { name: "Vento", src: "assets/client-logos/real-estate/vento.png", category: "Developers" },
        { name: "H&S Real Estate", src: "assets/client-logos/real-estate/hs-real-estate.png", category: "Developers" },
        { name: "Masters", src: "assets/client-logos/real-estate/masters.png", category: "Developers" },
        { name: "Seredo", src: "assets/client-logos/real-estate/seredo.png", category: "Developers" },
        { name: "Maven", src: "assets/client-logos/real-estate/maven.png", category: "Developers" },
        { name: "Kayan", src: "assets/client-logos/real-estate/kayan.png", category: "Developers" },
        { name: "Marseille Group", src: "assets/client-logos/real-estate/marseille-group.png", category: "Developers" },
        { name: "Sole Fine Works", src: "assets/client-logos/real-estate/sole-fine-works.png", category: "Construction", url: "https://www.instagram.com/solefineworks" },
        { name: "Creative Interiors", src: "assets/client-logos/real-estate/creative-interiors.png", category: "Interior Design" },
        { name: "Ahmed Darwish", src: "assets/client-logos/personal/ahmed-darwish.png", category: "Interior Design", url: "https://www.instagram.com/ahmed.darwishdesigns" },
        { name: "Sherif Helal", src: "assets/client-logos/personal/sherif-helal.png", category: "Architecture", url: "https://www.instagram.com/tajdesign.sherifhelal" },
      ],
    },
    "ind.retail": {
      title: isAr ? "التجزئة والعلامات الاستهلاكية" : "Retail & Consumer Brands",
      categories: ["FMCG", "Beauty", "Skincare", "E-commerce"],
      logos: [
        { name: "Kitti Mom Kids", src: "assets/client-logos/care-beauty/kitti-mom-kids.png", category: "FMCG" },
        { name: "Now Egypt", src: "assets/client-logos/care-beauty/now-egypt.png", category: "FMCG" },
        { name: "Myvi", src: "assets/client-logos/care-beauty/myvi.png", category: "FMCG" },
        { name: "Alejon", src: "assets/client-logos/care-beauty/alejon.png", category: "Beauty" },
        { name: "Vabilla", src: "assets/client-logos/care-beauty/vabilla.png", category: "Beauty" },
        { name: "TS Beauty Shop", src: "assets/client-logos/care-beauty/ts-beauty-shop.png", category: "Beauty" },
        { name: "Kitti", src: "assets/client-logos/care-beauty/kitti.png", category: "Beauty" },
        { name: "Avène", src: "assets/client-logos/care-beauty/avene.png", category: "Skincare" },
        { name: "Bioderma", src: "assets/client-logos/care-beauty/bioderma.png", category: "Skincare" },
        { name: "Dear Skin Care", src: "assets/client-logos/care-beauty/dear-skin-care.png", category: "Skincare" },
        { name: "Nutrascience", src: "assets/client-logos/care-beauty/nutrascience.png", category: "Skincare" },
        { name: "TS Beauty Shop", src: "assets/client-logos/care-beauty/ts-beauty-shop.png", category: "E-commerce" },
        { name: "Vabilla", src: "assets/client-logos/care-beauty/vabilla.png", category: "E-commerce" },
        { name: "Now Egypt", src: "assets/client-logos/care-beauty/now-egypt.png", category: "E-commerce" },
      ],
    },
    "ind.corporate": {
      title: isAr ? "الشركات وقطاع الأعمال" : "Corporate & B2B",
      categories: ["Manufacturing", "Professional Services", "Industrial Businesses"],
      logos: [
        { name: "Plasti Co Pack", src: "assets/client-logos/startups/plasti-co-pack.png", category: "Manufacturing" },
        { name: "Plastihub", src: "assets/client-logos/startups/plastihub.png", category: "Manufacturing" },
        { name: "Qatar Filters", src: "assets/client-logos/startups/qatar-filters.png", category: "Manufacturing" },
        { name: "Kellogg's", src: "assets/client-logos/corporate/kelloggs.png", category: "Professional Services" },
        { name: "Lexus", src: "assets/client-logos/corporate/lexus.png", category: "Professional Services" },
        { name: "talabat", src: "assets/client-logos/corporate/talabat.png", category: "Professional Services" },
        { name: "Wuuzz", src: "assets/client-logos/corporate/wuuzz.png", category: "Professional Services" },
        { name: "Al Malakiya", src: "assets/client-logos/startups/al-malakiya.png", category: "Industrial Businesses" },
        { name: "Qatar Filters", src: "assets/client-logos/startups/qatar-filters.png", category: "Industrial Businesses" },
      ],
    },
    "ind.digital": {
      title: isAr ? "المنصات الرقمية" : "Digital Platforms",
      categories: ["Apps", "Marketplaces", "Technology"],
      logos: [
        { name: "talabat", src: "assets/client-logos/corporate/talabat.png", category: "Apps" },
        { name: "Wuuzz", src: "assets/client-logos/corporate/wuuzz.png", category: "Apps" },
        { name: "First Rider", src: "assets/client-logos/startups/first-rider.png", category: "Apps" },
        { name: "Fahim", src: "assets/client-logos/startups/fahim.png", category: "Apps" },
        { name: "Mzad Arab", src: "assets/client-logos/startups/mzad-arab.png", category: "Marketplaces" },
        { name: "Wingoo", src: "assets/client-logos/startups/wingoo.png", category: "Marketplaces" },
        { name: "Arab Downtown", src: "assets/client-logos/startups/arab-downtown.png", category: "Marketplaces" },
        { name: "Noa", src: "assets/client-logos/startups/noa.png", category: "Technology" },
        { name: "Dinamo", src: "assets/client-logos/startups/dinamo.png", category: "Technology" },
      ],
    },
    "ind.government": {
      title: isAr ? "الحكومة والقطاع العام" : "Government & Public Sector",
      categories: ["Institutional Projects", "Digital Services"],
      logos: [
        { name: "Sada Al Wadi", src: "assets/client-logos/government/sada-al-wadi.png", category: "Institutional Projects" },
        { name: "Government Partner", src: "assets/client-logos/government/government-01.png", category: "Institutional Projects" },
        { name: "Government Partner", src: "assets/client-logos/government/government-02.png", category: "Institutional Projects" },
        { name: "Government Partner", src: "assets/client-logos/government/government-03.png", category: "Digital Services" },
        { name: "Government Partner", src: "assets/client-logos/government/government-04.png", category: "Digital Services" },
        { name: "Government Partner", src: "assets/client-logos/government/government-06.png", category: "Digital Services" },
      ],
    },
    "ind.media": {
      title: isAr ? "الإعلام والصناعات الإبداعية" : "Media & Creative Industries",
      categories: ["Marketing Agencies", "Media", "Creative Services"],
      logos: [
        { name: "The Pro English", src: "assets/client-logos/startups/the-pro-english.png", category: "Marketing Agencies" },
        { name: "Arab Downtown", src: "assets/client-logos/startups/arab-downtown.png", category: "Media" },
        { name: "Sherif Helal — Taj Design", src: "assets/client-logos/personal/sherif-helal.png", category: "Creative Services", url: "https://www.instagram.com/tajdesign.sherifhelal" },
        { name: "Ahmed Darwish", src: "assets/client-logos/personal/ahmed-darwish.png", category: "Creative Services", url: "https://www.instagram.com/ahmed.darwishdesigns" },
        { name: "Sole Fine Works", src: "assets/client-logos/personal/sole-fine-works.png", category: "Creative Services", url: "https://www.instagram.com/solefineworks" },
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
      ["Nutrascience", "assets/client-logos/care-beauty/nutrascience.png"],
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

  /* Dark-mode galaxy particle field (network + mouse repel) */
  const galaxy = (() => {
    if (reducedMotion) return { sync() {} };

    let canvas = document.getElementById("galaxy-canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "galaxy-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
    }

    const ctx = canvas.getContext("2d");
    const points = [];
    let raf = 0;
    let running = false;
    const colors = ["#ed0c65", "#b5d334", "#fff5f8"];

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
          r: Math.random() * 1.5 + 0.3,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          o: Math.random() * 0.4 + 0.08,
          c: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    };

    const draw = () => {
      if (!running) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      points.forEach((p) => {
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
      for (let i = 0; i < points.length; i += 1) {
        for (let j = i + 1; j < points.length; j += 1) {
          const dx = points[i].x - points[j].x;
          const dy = points[i].y - points[j].y;
          const d = Math.hypot(dx, dy);
          if (d < 85) {
            ctx.beginPath();
            ctx.moveTo(points[i].x, points[i].y);
            ctx.lineTo(points[j].x, points[j].y);
            ctx.strokeStyle = `rgba(255, 245, 248, ${0.06 * (1 - d / 85)})`;
            ctx.lineWidth = 0.5;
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
      points.forEach((p) => {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const d = Math.hypot(dx, dy);
        if (d < 110 && d > 0.001) {
          p.vx += (dx / d) * 0.1;
          p.vy += (dy / d) * 0.1;
          const s = Math.hypot(p.vx, p.vy);
          if (s > 1.8) {
            p.vx *= 1.8 / s;
            p.vy *= 1.8 / s;
          }
        }
        p.vx *= 0.978;
        p.vy *= 0.978;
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
    navToggle.addEventListener("click", () => {
      const open = !mobileNav.classList.contains("is-open");
      mobileNav.classList.toggle("is-open", open);
      mobileNav.hidden = !open;
      navToggle.setAttribute("aria-expanded", String(open));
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
    if (reducedMotion || !("IntersectionObserver" in window)) {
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
  const animateCounter = (el) => {
    const target = Number(el.getAttribute("data-count") || 0);
    const suffix = el.getAttribute("data-suffix") || "";
    const shouldAnimate = el.getAttribute("data-animate") !== "false" && target < 1900;
    if (!shouldAnimate) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const duration = target > 100 ? 1200 : 900;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const heroCounters = document.querySelectorAll(".hero [data-count]");
  heroCounters.forEach(animateCounter);

  const deferredCounters = [...counters].filter((el) => !el.closest(".hero"));
  if (deferredCounters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            cio.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );
    deferredCounters.forEach((el) => cio.observe(el));
  } else {
    deferredCounters.forEach(animateCounter);
  }

  /* Industries popup */
  const industryModal = document.getElementById("industry-modal");
  const industryModalTitle = document.getElementById("industry-modal-title");
  const industryModalCategories = document.getElementById("industry-modal-categories");
  const industryModalLogos = document.getElementById("industry-modal-logos");
  let industryModalTrigger = null;
  let activeIndustryData = null;
  let activeCategoryFilter = "all";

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
    activeCategoryFilter = category;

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

  const openIndustryModal = (id, trigger) => {
    if (!industryModal) return;
    const data = industries[id];
    if (!data) return;

    activeIndustryData = data;
    industryModalTrigger = trigger || null;
    if (industryModalTitle) industryModalTitle.textContent = data.title;

    renderIndustryCategories();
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

  /* Trusted logo walls */
  const logoTrack = document.getElementById("logo-track");
  const logoTrackAlt = document.getElementById("logo-track-alt");

  const logoMarkup = (items) => {
    const markup = items
      .map(
        ([name, src]) =>
          `<div class="logo-item"><img src="${asset(src)}" alt="${name}" loading="lazy" width="120" height="48" /></div>`
      )
      .join("");
    return markup + markup;
  };

  const padLogoItems = (items, targetCount) => {
    if (!items.length) return [];
    const padded = [];
    while (padded.length < targetCount) {
      padded.push(...items);
    }
    return padded.slice(0, targetCount);
  };

  const consumerBrandLogos = [...(trustedLogos["Consumer Brands"] || [])];
  const remainingTrustedLogos = [
    ...(trustedLogos["Corporate Brands"] || []),
    ...(trustedLogos.Healthcare || []),
    ...(trustedLogos["High-Ticket Businesses"] || []),
    ...(trustedLogos["Real Estate"] || []),
  ];

  const trackLength = Math.max(
    consumerBrandLogos.length * 2,
    remainingTrustedLogos.length,
    12
  );

  if (logoTrack) {
    logoTrack.innerHTML = logoMarkup(padLogoItems(consumerBrandLogos, trackLength));
  }

  if (logoTrackAlt) {
    logoTrackAlt.innerHTML = logoMarkup(padLogoItems(remainingTrustedLogos, trackLength));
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
    const totalSteps = stepPanels.length || 1;
    let currentStep = Number(form.getAttribute("data-step") || 1);
    let formServices = [];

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
    const inquiryEmail = "Sohaila.a.halim@gmail.com";
    const setStatus = (message, type = "") => {
      if (!statusEl) return;
      statusEl.hidden = !message;
      statusEl.textContent = message || "";
      statusEl.classList.toggle("is-error", type === "error");
      statusEl.classList.toggle("is-pending", type === "pending");
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      for (let step = 1; step <= totalSteps; step += 1) {
        goToStep(step, { focus: false });
        if (!validateStep(step)) return;
      }

      const data = new FormData(form);
      const serviceBlock = String(data.get("selectedServicesSummary") || "").trim();
      const goals = String(data.get("projectGoals") || "").trim();
      const businessType = resolveChoice("businessType", "businessTypeOther");
      const businessRole = resolveChoice("businessRole", "businessRoleOther");
      const serviceInterest = serviceBlock
        ? serviceBlock
        : String(data.get("serviceInterest") || "").trim();
      const payload = {
        _subject: "Website Inquiry — Sohaila Halim",
        _template: "table",
        _captcha: "false",
        inquiryType: String(data.get("inquiryType") || ""),
        fullName: String(data.get("fullName") || ""),
        businessEmail: String(data.get("businessEmail") || ""),
        phoneWhatsapp: String(data.get("phoneWhatsapp") || ""),
        country: String(data.get("country") || ""),
        company: String(data.get("company") || ""),
        businessType,
        businessRole,
        serviceInterest,
        projectGoals: goals,
        replyTo: String(data.get("businessEmail") || ""),
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = isAr ? "جارٍ الإرسال..." : "Sending...";
      }
      setStatus(isAr ? "جارٍ إرسال طلبك..." : "Sending your request...", "pending");

      try {
        const response = await fetch(`https://formsubmit.co/ajax/${inquiryEmail}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.success === "false" || result.success === false) {
          throw new Error(result.message || "Unable to send the request.");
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
