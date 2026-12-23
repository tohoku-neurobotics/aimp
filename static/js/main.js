/* AI-MP project page: progressive enhancements, no dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Supplementary video (YouTube ID in data-youtube) */
  var embed = document.querySelector(".video-embed");
  var yt = embed && (embed.getAttribute("data-youtube") || "").trim();
  if (yt) {
    var ytOrigin = "https://www.youtube-nocookie.com";
    var ytSrc = ytOrigin + "/embed/" + encodeURIComponent(yt) + "?rel=0&playsinline=1";
    var iframe = document.createElement("iframe");
    iframe.title = "AI-MP supplementary video";
    iframe.allow = "autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    embed.innerHTML = "";
    embed.appendChild(iframe);

    if (reduceMotion) {
      iframe.loading = "lazy";
      iframe.src = ytSrc;
    } else {
      // Browsers autoplay only muted video, and YouTube only once more than half the player is
      // visible. Start it muted at three quarters visible, pause it below half, resume it on
      // return, and stop steering it once the visitor clicks into it (to unmute, seek, ...).
      var takenOver = false;
      var ytCommand = function (func) {
        iframe.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: [] }), ytOrigin);
      };
      // A click into the player moves focus into the iframe, which blurs this window.
      window.addEventListener("blur", function () {
        setTimeout(function () { if (document.activeElement === iframe) takenOver = true; }, 0);
      });
      new IntersectionObserver(function (entries) {
        // Compare with 0.7, not 0.75: a reported ratio can fall just short of its threshold.
        var r = entries[entries.length - 1].intersectionRatio;
        if (!iframe.getAttribute("src")) {
          if (r > 0.7) iframe.src = ytSrc + "&autoplay=1&mute=1&enablejsapi=1";
        } else if (!takenOver && (r > 0.7 || r < 0.5)) {
          ytCommand(r > 0.7 ? "playVideo" : "pauseVideo");
        }
      }, { threshold: [0.5, 0.75] }).observe(iframe);
    }
  }

  /* Header links: an empty href grays the link out as "soon" */
  document.querySelectorAll(".links a").forEach(function (a) {
    var href = (a.getAttribute("href") || "").trim();
    if (!href) {
      a.removeAttribute("href");
      a.classList.add("soon");
      a.setAttribute("aria-disabled", "true");
      a.title = "Coming soon";
      var tag = document.createElement("span");
      tag.className = "soon-tag";
      tag.textContent = "soon";
      a.appendChild(tag);
    } else if (/^https?:/.test(href)) {
      a.target = "_blank";
      a.rel = "noopener";
    }
  });

  /* Posters: browsers fetch every poster at page load, so clips below the first screen name theirs
     in data-poster, attached about one screen ahead. The first screen then loads only the hero. */
  var po = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (!e.isIntersecting) return;
      if (!v.poster) v.poster = v.getAttribute("data-poster");   // a tab or style button may have set one
      po.unobserve(v);
    });
  }, { rootMargin: "100% 0px" });
  document.querySelectorAll("video[data-poster]").forEach(function (v) { po.observe(v); });

  /* Looping clips: play only while on screen */
  function tryPlay(v) {
    v.play().catch(function () { /* autoplay blocked: the poster stays */ });
  }

  var clips = document.querySelectorAll("video.autoplay");
  if (reduceMotion) {
    clips.forEach(function (v) {
      v.removeAttribute("autoplay");
      v.pause();
      v.controls = true;
    });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        v._inView = e.isIntersecting;
        if (e.isIntersecting) tryPlay(v);
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.2 });
    clips.forEach(function (v) { io.observe(v); });
  }

  // Show clip NAME (static/videos/NAME.mp4, poster static/videos/posters/BASENAME.jpg) in VIDEO.
  function showClip(video, name) {
    video.querySelector("source").src = "static/videos/" + name + ".mp4";
    video.poster = "static/videos/posters/" + name.split("/").pop() + ".jpg";
    video.load();
    if (!reduceMotion && video._inView !== false) tryPlay(video);
  }

  // Button groups: pressing a button marks it pressed and runs onPress(button).
  function buttonGroup(root, onPress) {
    var buttons = root.querySelectorAll(".options button");
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        onPress(b);
      });
    });
  }

  /* Terrain viewer: one style on all three terrains */
  var viewer = document.getElementById("terrain-viewer");
  if (viewer) {
    buttonGroup(viewer, function (b) {
      viewer.querySelectorAll("[data-terrain]").forEach(function (fig) {
        showClip(fig.querySelector("video"), "sim/" + fig.getAttribute("data-terrain") + "_" + b.getAttribute("data-gait"));
      });
    });
  }

  /* Stair crossing tabs */
  var tabs = document.getElementById("stairs-tabs");
  if (tabs) {
    buttonGroup(tabs, function (b) { showClip(tabs.querySelector("video"), b.getAttribute("data-clip")); });
  }

  /* BibTeX copy */
  var copyBtn = document.querySelector(".bibtex .copy");
  if (copyBtn) {
    var code = document.querySelector(".bibtex code");
    copyBtn.addEventListener("click", function () {
      var copied = function () {
        copyBtn.textContent = "Copied";
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1600);
      };
      // Without clipboard access (plain http), select the entry for a manual copy.
      var select = function () { window.getSelection().selectAllChildren(code); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code.innerText).then(copied, select);
      else select();
    });
  }
})();
