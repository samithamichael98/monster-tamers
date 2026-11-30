const API_BASE_URL = "https://localhost:8000";

const profileToken = localStorage.getItem("access_token");
let currentUsername = "Player";
let profileImageExists = false;

// ------------------------------
// PROFILE
// ------------------------------

async function loadPlayerProfile() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/users/me`, {
            headers: {
                "Authorization": `Bearer ${profileToken}`,
            },
        });

        if (!response.ok) {
            localStorage.removeItem("access_token");
            window.location.href = "login.html";
            return;
        }

        const player = await response.json();

        currentUsername = player.username;

        localStorage.setItem("user_id", player.id);
        localStorage.setItem("username", player.username);
        localStorage.setItem("user_email", player.email);

        await loadCollectedMonsterCount(player.id);
        await retryPendingRewards(player.id);
        await loadEncounterStatistics(player.id);

        console.log("Logged-in player:", player);

        // Dashboard username
        const usernameElement = document.getElementById("player-username");

        if (usernameElement) {
            usernameElement.textContent = player.username;
        }

        // Sidebar username
        const badgeUsername = document.getElementById("player-badge-username");

        if (badgeUsername) {
            badgeUsername.textContent = player.username;
        }

        // Update avatar initials
        updateAvatarInitials(player.username);

        // Load saved profile image
        await loadProfileImage();

        // Enable avatar upload
        setupProfileImageUpload();

    } catch (error) {
        console.error("Error loading player profile:", error);
    }
}


// ------------------------------
// AVATAR INITIALS
// ------------------------------

function updateAvatarInitials(username) {
    const initial = username?.charAt(0).toUpperCase() || "P";

    const avatars = document.querySelectorAll(
        ".sidebar-player-badge .avatar, #sidebar-avatar, .avatar"
    );

    avatars.forEach(avatar => {
        if (!avatar.querySelector(".profile-avatar-image")) {
            avatar.textContent = initial;
        }
    });
}


// ------------------------------
// PROFILE IMAGE
// ------------------------------

async function loadProfileImage() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/users/me/profile-image`,
            {
                headers: {
                    "Authorization": `Bearer ${profileToken}`,
                },
            }
        );

        // 404 means the user has no profile image yet
        if (!response.ok) {
            profileImageExists = false;
            return;
        }

        const imageBlob = await response.blob();
        const imageURL = URL.createObjectURL(imageBlob);

        profileImageExists = true;
        displayProfileImage(imageURL);

    } catch (error) {
        console.error("Error loading profile image:", error);
    }
}


function displayProfileImage(imageURL) {
    const avatars = document.querySelectorAll(
        ".sidebar-player-badge .avatar, #sidebar-avatar, .avatar"
    );

    avatars.forEach(avatar => {
        let image = avatar.querySelector(".profile-avatar-image");

        if (!image) {
            image = document.createElement("img");
            image.className = "profile-avatar-image";
            image.alt = "Profile image";

            avatar.appendChild(image);
        }

        image.src = imageURL;
        image.style.display = "block";

        // Hide the initial letter when the image is displayed
        avatar.style.color = "transparent";
    });
}


// ------------------------------
// PROFILE IMAGE UPLOAD
// ------------------------------

function setupProfileImageUpload() {
    // Create hidden file input
    let fileInput = document.getElementById("profile-image-input");

    if (!fileInput) {
        fileInput = document.createElement("input");

        fileInput.id = "profile-image-input";
        fileInput.type = "file";
        fileInput.accept = "image/jpeg,image/png,image/webp";
        fileInput.style.display = "none";

        document.body.appendChild(fileInput);
    }

    const avatars = document.querySelectorAll(
        ".sidebar-player-badge .avatar, #sidebar-avatar, .avatar"
    );

    avatars.forEach(avatar => {
        avatar.style.cursor = "pointer";
        avatar.title = "Click to change profile picture";

        avatar.onclick = () => {
            fileInput.click();
        };
    });

    fileInput.onchange = async () => {
        const file = fileInput.files[0];

        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            alert("Image must be smaller than 5 MB.");
            fileInput.value = "";
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Please select a JPG, PNG, or WebP image.");
            fileInput.value = "";
            return;
        }

        await uploadProfileImage(file);

        // Reset input so the same image can be selected again
        fileInput.value = "";
    };
}


async function uploadProfileImage(file) {
    try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(
            `${API_BASE_URL}/api/users/me/profile-image`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${profileToken}`,
                },
                body: formData,
            }
        );

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));

            throw new Error(
                errorData.detail || "Failed to upload profile image."
            );
        }

        // Display uploaded image immediately
        const imageURL = URL.createObjectURL(file);

        profileImageExists = true;
        displayProfileImage(imageURL);

        alert("Profile picture updated successfully!");

    } catch (error) {
        console.error("Profile image upload error:", error);
        alert(error.message || "Could not upload profile picture.");
    }
}


// ------------------------------
// REMOVE PROFILE IMAGE
// ------------------------------

async function removeProfileImage() {
    if (!profileImageExists) {
        alert("You don't have a profile picture to remove.");
        return;
    }

    const confirmRemoval = confirm(
        "Are you sure you want to remove your profile picture?"
    );

    if (!confirmRemoval) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/users/me/profile-image`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${profileToken}`,
                },
            }
        );

        if (!response.ok) {
            throw new Error("Failed to remove profile image.");
        }

        profileImageExists = false;

        // Restore initial letters
        const avatars = document.querySelectorAll(
            ".sidebar-player-badge .avatar, #sidebar-avatar, .avatar"
        );

        avatars.forEach(avatar => {
            const image = avatar.querySelector(".profile-avatar-image");

            if (image) {
                image.remove();
            }

            avatar.style.color = "";
            avatar.textContent = currentUsername.charAt(0).toUpperCase();
        });

        alert("Profile picture removed successfully!");

    } catch (error) {
        console.error("Profile image removal error:", error);
        alert(error.message);
    }
}


// ------------------------------
// MONSTER COLLECTION COUNT
// ------------------------------

async function loadCollectedMonsterCount(playerId) {
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/monsters/players/${playerId}/collection`
        );

        if (!response.ok) {
            throw new Error("Failed to load monster collection.");
        }

        const monsters = await response.json();

        const countElement = document.getElementById(
            "collected-monsters-count"
        );

        if (countElement) {
            countElement.textContent = monsters.length;
        }

    } catch (error) {
        console.error("Error loading monster count:", error);
    }
}


// ------------------------------
// ENCOUNTER STATISTICS
// ------------------------------

async function loadEncounterStatistics(playerId) {
    try {
        const token = localStorage.getItem("access_token");

        if (!token) {
            throw new Error("Access token not found. Please log in again.");
        }

        const response = await fetch(
            `${API_BASE_URL}/api/players/${playerId}/encounters`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Failed to load encounter statistics.");
        }

        const encounters = await response.json();

        const totalEncounters = encounters.length;

        const victories = encounters.filter(
            encounter => encounter.outcome === "SUCCESS"
        ).length;

        const encountersElement = document.getElementById(
            "encounters-count"
        );

        const victoriesElement = document.getElementById(
            "victories-count"
        );

        if (encountersElement) {
            encountersElement.textContent = totalEncounters;
        }

        if (victoriesElement) {
            victoriesElement.textContent = victories;
        }

        console.log("Encounter statistics:", {
            totalEncounters,
            victories
        });

    } catch (error) {
        console.error("Error loading encounter statistics:", error);
    }
}


// ------------------------------
// LOGOUT
// ------------------------------

const logoutButton = document.getElementById("logout-button");

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        console.log("Logging out...");

        localStorage.removeItem("access_token");
        localStorage.removeItem("user_id");
        localStorage.removeItem("username");
        localStorage.removeItem("user_email");

        window.location.href = "login.html";
    });

    console.log("Logout handler attached successfully!");
} else {
    console.error("Logout button not found!");
}

// ------------------------------
// AUTOMATIC PENDING REWARD RECOVERY
// ------------------------------

async function retryPendingRewards(playerId) {
    const token = localStorage.getItem("access_token");

    if (!token) {
        console.warn("No access token. Skipping reward recovery.");
        return;
    }

    try {
        // Fetch the player's encounter history
        const response = await fetch(
            `${API_BASE_URL}/api/players/${playerId}/encounters`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Could not fetch encounters for reward recovery.");
        }

        const encounters = await response.json();

        // Find successful encounters whose rewards are still pending
        const pendingRewards = encounters.filter(
            encounter =>
                encounter.outcome === "SUCCESS" &&
                encounter.reward_status === "PENDING"
        );

        if (pendingRewards.length === 0) {
            console.log("No pending rewards found.");
            return;
        }

        console.log(
            `Found ${pendingRewards.length} pending reward(s). Retrying...`
        );

        // Retry each pending reward
        for (const encounter of pendingRewards) {
            try {
                const retryResponse = await fetch(
                    `${API_BASE_URL}/api/encounters/${encounter.id}/retry-reward`,
                    {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }
                );

                if (!retryResponse.ok) {
                    console.warn(
                        `Reward retry failed for encounter ${encounter.id}:`,
                        retryResponse.status
                    );
                    continue;
                }

                const updatedEncounter = await retryResponse.json();

                console.log(
                    `Reward recovered for encounter ${updatedEncounter.id}:`,
                    updatedEncounter.reward_status
                );

            } catch (retryError) {
                console.error(
                    `Error retrying reward for encounter ${encounter.id}:`,
                    retryError
                );
            }
        }

    } catch (error) {
        // Reward recovery must not prevent the dashboard from loading
        console.error("Automatic reward recovery failed:", error);
    }
}

// ------------------------------
// INITIALIZATION
// ------------------------------

loadPlayerProfile();

// Make remove function available for a Remove Photo button
window.removeProfileImage = removeProfileImage;