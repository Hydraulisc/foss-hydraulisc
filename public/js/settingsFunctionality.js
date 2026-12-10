const themeSelect = document.getElementById("theme-select");
const customApply = document.getElementById("apply-custom");
const cssOverrideInput = document.getElementById("css-override-input");
const cssOverrideStatus = document.getElementById("css-override-status");
cssOverrideInput.value = JSON.parse(document.getElementById("saved-css-override").textContent);

function changePfpModal() {
    document.getElementById("avatar").click();
}

document.getElementById("avatar").addEventListener("change", function(event) {
    const file = event.target.files[0];
    if (file) {
        const formData = new FormData();
        formData.append('avatar', file);

        fetch('/api/avatarUpdate', {
            method: 'POST',
            body: formData
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return;
        })
        .then(data => {
            console.log(data); // Log the response data
            
            // Reload the page after successfully updating the avatar
            location.reload();
        })
        .catch(error => {
            console.error('There was a problem with the fetch operation:', error);
        });
        console.log("ass")
    }
})

function changeBannerModal() {
    document.getElementById("banner").click();
}

document.getElementById("banner").addEventListener("change", function(event) {
    const file = event.target.files[0];
    if (file) {
        const formData = new FormData();
        formData.append('banner', file);

        fetch('/api/bannerUpdate', {
            method: 'POST',
            body: formData
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return;
        })
        .then(data => {
            console.log(data); // Log the response data
            
            // Reload the page after successfully updating the avatar
            location.reload();
        })
        .catch(error => {
            console.error('There was a problem with the fetch operation:', error);
        });
        console.log("ass")
    }
})

// real-time updates?
themeSelect.addEventListener("change", (e) => {
    document.documentElement.setAttribute("data-theme", e.target.value);
    localStorage.setItem("theme", e.target.value);
    location.reload()
});

// custom themes
customApply.addEventListener("click", () => {
    const vars = {
        "background-primary": document.getElementById("custom-bg-color").value,
        "background-secondary": document.getElementById("custom-bg-secondary").value,
        "background-tertiary": document.getElementById("custom-bg-tertiary").value,
        "background-highlight": document.getElementById("custom-bg-highlight").value,
        "accent-primary": document.getElementById("custom-accent-color").value,
        "accent-secondary": document.getElementById("custom-accent-secondary").value,
        "accent-tertiary": document.getElementById("custom-accent-tertiary").value,
        "accent-highlight": document.getElementById("custom-accent-highlight").value,
        "text-primary": document.getElementById("custom-text-color").value,
        "text-secondary": document.getElementById("custom-text-secondary").value,
        "text-tertiary": document.getElementById("custom-text-tertiary").value,
    };

    // Apply to document
    for (let key in vars) {
        document.documentElement.style.setProperty(`--${key}`, vars[key]);
    }

    // mark it as "custom"
    localStorage.setItem("theme", "custom");
    localStorage.setItem("customTheme", JSON.stringify(vars));
});

async function saveCssOverride(css) {
    cssOverrideStatus.textContent = "Saving...";
    try {
        const response = await fetch("/api/cssOverride", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ css })
        });
        if (!response.ok) throw new Error("Unable to save CSS override.");
        const result = await response.json();
        if (typeof result.css !== "string") throw new Error("Invalid CSS override response.");
        cssOverrideInput.value = result.css;
        window.applyUserCssOverride(result.css);
        cssOverrideStatus.textContent = result.css.length ? "CSS override saved." : "CSS override cleared.";
    } catch (error) {
        console.error("Unable to save CSS override.", error);
        cssOverrideStatus.textContent = "Unable to save CSS override. Please try again.";
    }
}
document.getElementById("save-css-override").addEventListener("click", () =>
    saveCssOverride(cssOverrideInput.value)
);
document.getElementById("clear-css-override").addEventListener("click", () =>
    saveCssOverride("")
);

// EXPORT: Convert saved customTheme to JSON and trigger download
function exportTheme() {
    const theme = JSON.parse(localStorage.getItem("customTheme"));
    if (!theme) return alert("No custom theme saved to export.");

    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hydraulisc-theme.json";
    a.click();
    URL.revokeObjectURL(url);
}