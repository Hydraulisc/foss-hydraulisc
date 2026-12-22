/*  
    This is a temporary search solution using the public api
    documented at https://about.hydraulisc.net/docs/hydraulisc/
    also found on my GitHub: https://github.com/Arkarivs/ExploradorHydraulisc/
        - Arkarivs

*/
const formulario = document.getElementById("searchForm");
const usernameField = document.getElementById("userId");
const result = document.getElementById("result");
function checkResponse(response) {
    if (response.status === 204) {
        return null;
    }

    if (!response.ok) {
        if (response.status === 400) {
            throw new Error("Invalid ID.");
        }

        if (response.status === 404) {
            throw new Error("No user was found.");
        }

        if (response.status === 500) {
            throw new Error("Internal server error.");
        }

        throw new Error("Error: " + response.status);
    }

    return response.json();
}
function displayLoad() {
    const indicator = document.createElement("div");
    indicator.classList.add("indicator-carga");

    const logo = document.createElement("img");
    logo.src = "https://about.hydraulisc.net/assets/img/Foss-H-logo.png";
    logo.alt = "Hydraulisc";
    logo.classList.add("logo-carga");

    const message = document.createElement("p");
    message.textContent = "Searching for user...";

    indicator.appendChild(message);
    indicator.appendChild(logo);

    result.replaceChildren(indicator);
}
function createPost(post) {
    const card = document.createElement("div");
    card.classList.add("publication");


    const lonk = document.createElement("img");
    lonk.addEventListener("error", function() {
        const aviso = document.createElement("p");
        aviso.textContent = "Image not available.";
        lonk.replaceWith(aviso);
    });

    lonk.src = new URL(post.url, window.location.origin).href;
    lonk.classList.add("imagen-publication");
    lonk.alt = "Post image";
    card.appendChild(lonk);

    return card;
}
formulario.addEventListener("submit", function(event) {

    event.preventDefault();

    const userId = usernameField.value.trim();

    if (userId === "") {
        result.textContent = "Please enter a user ID.";
        usernameField.focus();
        return;
    }

    displayLoad();
    const minWait = new Promise(resolve => setTimeout(resolve, 100));
    const url = `${window.location.origin}/api/${userId}/posts/6`;
    const profileUrl = `${window.location.origin}/api/${userId}`;
    Promise.all([
    fetch(url).then(checkResponse),
    fetch(profileUrl).then(checkResponse),
    minWait
    ])
    .then(([data, perfil]) => {

    if (data === null) {
    data = { posts: [] };

    }
if (!perfil || typeof perfil !== "object" ||
    !perfil.user || typeof perfil.user !== "object") {
    throw new Error("Invalid user profile received from Hydraulisc.");
}

if (!data || typeof data !== "object" || !Array.isArray(data.posts)) {
    throw new Error("Invalid posts response received from Hydraulisc.");
}
const usera = perfil.user;

result.textContent = "";

const cardProfile = document.createElement("div");
cardProfile.classList.add("perfil-usera");

// Profile banner

if (usera.banner) {
    const coverp = document.createElement("img");
    coverp.addEventListener("error", function() {
        coverp.remove();
    });

    coverp.src = `${window.location.origin}${usera.banner}`;
    coverp.classList.add("coverp-usera");
    coverp.alt = "Profile banner of " + usera.username;

    cardProfile.appendChild(coverp);
}

// Profile content

const profileContent = document.createElement("div");
profileContent.classList.add("profile-content");

const avatar = document.createElement("img");
avatar.addEventListener("error", function() {
    avatar.remove();
});

avatar.src = `${window.location.origin}${usera.pfp}`;
avatar.classList.add("avatar-usera");
avatar.alt = "User avatar of " + usera.username;

const profileData = document.createElement("div");
profileData.classList.add("datos-perfil");

const profName = document.createElement("h2");
profName.classList.add("profName-usera");
profName.textContent = usera.username;

const biografia = document.createElement("p");
biografia.classList.add("biografia-usera");
biografia.textContent = usera.biography || "This user has no biography.";

profileData.appendChild(profName);
profileData.appendChild(biografia);

profileContent.appendChild(avatar);
profileContent.appendChild(profileData);

cardProfile.appendChild(profileContent);
result.appendChild(cardProfile);

            const lista = document.createElement("div");
            lista.classList.add("galeria-publicationes");

            data.posts.forEach(post => {
                lista.appendChild(createPost(post));
            });
            cardProfile.appendChild(lista);
        })

.catch(error => {
    console.error("Explore search failed:", error);

    const userMessages = [
        "Invalid ID.",
        "No user was found.",
        "Internal server error."
    ];

    if (error instanceof Error && userMessages.includes(error.message)) {
        result.textContent = error.message;
        return;
    }

    result.textContent = "A technical error occurred while processing your search. Please try again.";
});
});
