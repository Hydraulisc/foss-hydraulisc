const savedTheme = localStorage.getItem("theme") || "dark";

if (savedTheme === "custom") {
  try {
    const customTheme = JSON.parse(localStorage.getItem("customTheme"));
    if (customTheme && typeof customTheme === "object") {
      Object.entries(customTheme).forEach(([key, value]) => {
        document.documentElement.style.setProperty(`--${key}`, value);
        const input = document.getElementById(key);
        if (input) input.value = value;
      });
    }
  } catch (err) {
    console.warn("Invalid theme data, reverting to dark mode.");
    localStorage.setItem("theme", "dark");
  }
} else {
  document.documentElement.setAttribute("data-theme", savedTheme);
}

let cssOverrideVersion = 0;
function applyUserCssOverride(css) {
  if (typeof css !== "string") {
    throw new TypeError("CSS override must be a string.");
  }
  cssOverrideVersion += 1;
  const existingStyle = document.getElementById("user-css-override");
  if (css.length === 0) {
    existingStyle?.remove();
    return;
  }
  const style = existingStyle || document.createElement("style");
  style.id = "user-css-override";
  style.textContent = css;
  if (!existingStyle) document.head.appendChild(style);
}
window.applyUserCssOverride = applyUserCssOverride;
const initialCssOverrideVersion = cssOverrideVersion;
fetch("/api/cssOverride")
  .then((response) => {
    if (response.status === 401) return null;
    if (!response.ok) throw new Error("Unable to load saved CSS override.");
    return response.json();
  })
  .then((result) => {
    if (result === null) return;
    if (typeof result.css !== "string") throw new Error("Invalid CSS override response.");
    if (cssOverrideVersion === initialCssOverrideVersion) {
      applyUserCssOverride(result.css);
    }
  })
  .catch((error) => {
    console.error("Unable to load saved CSS override.", error);
  });
  