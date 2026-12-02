(function () {
  try {
    const th = localStorage.getItem("th") || "auto";
    const dark =
      th === "dark" ||
      (th === "auto" &&
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch (_) {}
})();
