const ENCOUNTER_API = "https://localhost:8000";

const battleTeamContainer = document.getElementById("battle-team");
const teamValidationMessage = document.getElementById("team-validation-message");
const wildMonstersGrid = document.getElementById("wild-monsters-grid");
const battleResultSection = document.getElementById("battle-result-section");
const battleResultContent = document.getElementById("battle-result-content");

const MAX_TEAM_SIZE = 3;

let playerCollection = [];
let activeTeam = [];
let wildMonsters = [];
let battleInProgress = false;


// -----------------------------
// Monster type icons
// -----------------------------

function getMonsterImageUrl(monster) {
    // Use the image URL supplied by the database/API first
    const imageUrl = monster.image_url || monster.image || monster.image_path;

    if (imageUrl) {
        if (imageUrl.startsWith("/static/")) {
            return `https://localhost:8000${imageUrl}`;
        }

        return imageUrl;
    }

    // Wild monsters don't provide image_url,
    // so use their type to determine the image filename
    const typeImageMap = {
        Fire: "flameling.png",
        Water: "aquaris.png",
        Earth: "stonehorn.png",
        Shadow: "shadowling.png",
        Nature: "nature.png",
        Electric: "electric.png",
        Ice: "ice.png",
        Wind: "wind.png",
        Lava: "lava.png",
        Light: "light.png"
    };

    const imageFilename = typeImageMap[monster.monster_type || monster.type];

    if (imageFilename) {
        return `https://localhost:8000/static/monsters/${imageFilename}`;
    }

    return "";
}

// Load player information
// -----------------------------

// Load player information and profile image
// Load player information and profile image
async function loadHistoryPlayerInfo() {
    const username = localStorage.getItem("username") || "Player";
    const token = localStorage.getItem("access_token");

    const usernameElement = document.getElementById(
        "player-badge-username"
    );

    const avatarElement = document.getElementById("sidebar-avatar");

    // Display username
    if (usernameElement) {
        usernameElement.textContent = username;
    }

    // Show initial while image loads
    if (avatarElement) {
        avatarElement.textContent = username.charAt(0).toUpperCase();

        if (!token) {
            console.error("Access token not found in localStorage.");
            return;
        }

        try {
            const response = await fetch(
                `${ENCOUNTER_API}/api/users/me/profile-image`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                console.error(
                    "Profile image request failed:",
                    response.status
                );
                return;
            }

            const imageBlob = await response.blob();

            if (imageBlob.size > 0) {
                const imageUrl = URL.createObjectURL(imageBlob);

                avatarElement.innerHTML = `
                    <img src="${imageUrl}" alt="Profile picture">
                `;
            }
        } catch (error) {
            console.error("Error loading profile image:", error);
        }
    }
}


// -----------------------------
// Load player collection
// -----------------------------

async function loadPlayerCollection() {
    const playerId = localStorage.getItem("user_id");

    if (!playerId) {
        teamValidationMessage.textContent =
            "Player information is missing. Please log in again.";

        return;
    }

    try {
        const response = await fetch(
            `${ENCOUNTER_API}/api/monsters/players/${playerId}/collection`
        );

        if (!response.ok) {
            throw new Error("Failed to load monster collection");
        }

        const data = await response.json();

        playerCollection = Array.isArray(data)
            ? data
            : data.monsters || data.items || data.results || [];

        loadActiveTeam();
        renderWildMonsters();

    } catch (error) {
        console.error("Error loading collection:", error);

        teamValidationMessage.textContent =
            "Unable to load your monster collection.";
    }
}


// -----------------------------
// Load active team from My Team
// -----------------------------

function loadActiveTeam() {
    const savedTeam = JSON.parse(
        localStorage.getItem("mythActiveTeam") || "[]"
    );

    const ownedMonsterIds = playerCollection.map(monster =>
        String(monster.id)
    );

    activeTeam = [...new Set(savedTeam.map(String))]
        .filter(id => ownedMonsterIds.includes(id))
        .slice(0, MAX_TEAM_SIZE);

    renderBattleTeam();
    validateBattleTeam();
}


// -----------------------------
// Render battle team
// -----------------------------

function renderBattleTeam() {
    battleTeamContainer.innerHTML = "";

    if (activeTeam.length === 0) {
        battleTeamContainer.innerHTML = `
            <div class="empty-team-message">
                <h3>No monsters selected</h3>
                <p>Choose monsters from My Team before starting battles.</p>
                <a href="team.html" class="secondary-button">
                    Select Your Team
                </a>
            </div>
        `;

        return;
    }

    activeTeam.forEach(monsterId => {
        const monster = playerCollection.find(
            item => String(item.id) === String(monsterId)
        );

        if (!monster) return;

        const card = document.createElement("div");
        card.className = "battle-team-card";

        card.innerHTML = `
    <div class="battle-monster-image">
        <img
            src="${getMonsterImageUrl(monster)}"
            alt="${monster.name}"
        >
    </div>

    <div class="battle-monster-info">
        <h4>${monster.name}</h4>
        <span class="monster-type">${monster.type || "Unknown Type"}</span>
    </div>
`;

        battleTeamContainer.appendChild(card);
    });
}


// -----------------------------
// Team validation
// -----------------------------

function validateBattleTeam() {
    if (activeTeam.length < MAX_TEAM_SIZE) {
        teamValidationMessage.className =
            "encounter-message validation-error";

        teamValidationMessage.textContent =
            `You need 3 monsters to battle. Currently selected: ${activeTeam.length}/3.`;

        return false;
    }

    teamValidationMessage.className =
        "encounter-message validation-success";

    teamValidationMessage.textContent =
        "Your team is ready for battle!";

    return true;
}


// -----------------------------
// Load wild monsters
// -----------------------------

async function loadWildMonsters() {
    try {
        const response = await fetch(
            `${ENCOUNTER_API}/api/encounters/available`
        );

        if (!response.ok) {
            throw new Error("Failed to load wild monsters");
        }

        wildMonsters = await response.json();

        renderWildMonsters();

    } catch (error) {
        console.error("Error loading wild monsters:", error);

        wildMonstersGrid.innerHTML = `
            <p class="error-message">
                Unable to load wild monsters.
            </p>
        `;
    }
}


// -----------------------------
// Render wild monsters
// -----------------------------

function renderWildMonsters() {
    wildMonstersGrid.innerHTML = "";

    // Get IDs of monsters the player already owns
    const ownedMonsterIds = playerCollection.map(monster =>
        Number(monster.id)
    );

    // Only show monsters that are NOT already in the player's collection
    const availableToBattle = wildMonsters.filter(monster =>
        !ownedMonsterIds.includes(Number(monster.wild_monster_id))
    );

    if (availableToBattle.length === 0) {
        wildMonstersGrid.innerHTML = `
            <div class="empty-monsters-message">
                <h3>🎉 All monsters collected!</h3>
                <p>You already own every monster currently available.</p>
            </div>
        `;
        return;
    }

    availableToBattle.forEach(monster => {
        const card = document.createElement("div");
        card.className = "wild-monster-card";

        card.innerHTML = `
            <div class="wild-monster-image">
            <img
                src="${getMonsterImageUrl(monster)}"
                alt="${monster.monster_name}"
            >
        </div>

            <div class="wild-monster-details">
                <h3>${monster.monster_name}</h3>

                <span class="monster-type">
                    ${monster.monster_type}
                </span>

                <div class="monster-difficulty">
                    <span>Difficulty</span>
                    <strong>${monster.difficulty}</strong>
                </div>
            </div>

            <button
                class="attack-button"
                data-monster-id="${monster.wild_monster_id}"
            >
                ⚔️ Attack
            </button>
        `;

        const attackButton = card.querySelector(".attack-button");

        attackButton.addEventListener("click", () => {
            startBattle(monster.wild_monster_id);
        });

        wildMonstersGrid.appendChild(card);
    });
}


// -----------------------------
// Start battle
// -----------------------------

async function startBattle(wildMonsterId) {
    if (battleInProgress) return;

    if (!validateBattleTeam()) {
        alert("You need exactly 3 monsters in your active team to battle!");

        return;
    }

    const playerId = localStorage.getItem("user_id");

    if (!playerId) {
        alert("Player ID not found. Please log in again.");

        return;
    }

    battleInProgress = true;

    const attackButtons = document.querySelectorAll(".attack-button");

    attackButtons.forEach(button => {
        button.disabled = true;
        button.textContent = "Battling...";
    });

    showBattleLoading();

    try {
        const response = await fetch(
            `${ENCOUNTER_API}/api/encounters`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    player_id: Number(playerId),
                    team_monster_ids: activeTeam.map(Number),
                    wild_monster_id: Number(wildMonsterId)
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Battle request failed"
            );
        }

        showBattleModal(result, wildMonsterId);

    } catch (error) {
        closeBattleModal();

        alert(`Battle error: ${error.message}`);
        
    } finally {
        battleInProgress = false;

        attackButtons.forEach(button => {
            button.disabled = false;
            button.textContent = "⚔️ Attack";
        });
    }
}


// -----------------------------
// Display battle result
// -----------------------------

function displayBattleResult(result, wildMonsterId) {
    const wildMonster = wildMonsters.find(
        monster => Number(monster.wild_monster_id) === Number(wildMonsterId)
    );

    const victory = result.outcome === "SUCCESS";

    const monsterName = wildMonster
        ? wildMonster.monster_name
        : "Wild Monster";

    if (victory) {
        battleResultContent.innerHTML = `
            <div class="battle-victory">
                <div class="battle-result-icon">🏆</div>

                <h2>VICTORY!</h2>

                <p>Your team defeated <strong>${monsterName}</strong>!</p>

                <div class="battle-stats">
                    <div>
                        <span>Your Team Power</span>
                        <strong>${result.team_power}</strong>
                    </div>

                    <div>
                        <span>Battle Difficulty</span>
                        <strong>${result.difficulty}</strong>
                    </div>
                </div>

                <div class="battle-reward">
                    <h3>🎉 Monster Acquired!</h3>
                    <p>${monsterName} has been added to your collection.</p>
                </div>
            </div>
        `;

        // Refresh collection after victory
        loadPlayerCollection();

    } else {
        battleResultContent.innerHTML = `
            <div class="battle-defeat">
                <div class="battle-result-icon">💔</div>

                <h2>DEFEAT</h2>

                <p>Your team was defeated by <strong>${monsterName}</strong>.</p>

                <div class="battle-stats">
                    <div>
                        <span>Your Team Power</span>
                        <strong>${result.team_power}</strong>
                    </div>

                    <div>
                        <span>Battle Difficulty</span>
                        <strong>${result.difficulty}</strong>
                    </div>
                </div>

                <p class="battle-tip">
                    Try changing your team or choosing another wild monster!
                </p>
            </div>
        `;
    }
}

// -----------------------------
// Battle loading modal
// -----------------------------

function showBattleLoading() {
    let modal = document.getElementById("battle-modal");

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "battle-modal";
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div class="battle-modal-overlay">
            <div class="battle-modal-content battle-loading-modal">
                <div class="battle-spinner"></div>
                <h2>⚔️ Battle in Progress!</h2>
                <p>Your team is fighting the wild monster...</p>
                <div class="battle-loading-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        </div>
    `;

    modal.classList.remove("hidden");
}

function showBattleModal(result, wildMonsterId) {
    let modal = document.getElementById("battle-modal");

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "battle-modal";
        document.body.appendChild(modal);
    }

    const wildMonster = wildMonsters.find(
        monster =>
            Number(monster.wild_monster_id) === Number(wildMonsterId)
    );

    const victory = result.outcome === "SUCCESS";
    const monsterName = wildMonster
        ? wildMonster.monster_name
        : "Wild Monster";

    modal.innerHTML = `
        <div class="battle-modal-overlay">
            <div class="battle-modal-content ${victory ? "modal-victory" : "modal-defeat"}">

                <div class="battle-modal-icon">
                    ${victory ? "🏆" : "💔"}
                </div>

                <h2>${victory ? "VICTORY!" : "DEFEAT"}</h2>

                <p>
                    ${
                        victory
                            ? `Your team defeated <strong>${monsterName}</strong>!`
                            : `Your team was defeated by <strong>${monsterName}</strong>.`
                    }
                </p>

                <div class="battle-modal-stats">
                    <div class="battle-modal-stat">
                        <span>Your Team Power</span>
                        <strong>${result.team_power}</strong>
                    </div>

                    <div class="battle-modal-stat">
                        <span>Battle Difficulty</span>
                        <strong>${result.difficulty}</strong>
                    </div>
                </div>

                ${
                    victory
                        ? `
                            <div class="battle-modal-reward">
                                🎉 <strong>Monster Acquired!</strong>
                                <p>${monsterName} has joined your collection!</p>
                            </div>
                        `
                        : `
                            <p class="battle-modal-tip">
                                Try changing your team or choosing another wild monster!
                            </p>
                        `
                }

                <button class="battle-modal-close" onclick="closeBattleModal()">
                    ${victory ? "Awesome!" : "Try Again"}
                </button>

            </div>
        </div>
    `;

    modal.classList.remove("hidden");
}

function closeBattleModal() {
    const modal = document.getElementById("battle-modal");

    if (modal) {
        modal.classList.add("hidden");
        modal.innerHTML = "";
    }
}


// -----------------------------
// Initialize page
// -----------------------------

async function initializeEncounters() {
    await loadHistoryPlayerInfo();
    await loadPlayerCollection();
    await loadWildMonsters();
}

initializeEncounters();

const encountersLogoutButton = document.getElementById("logout-button");

if (encountersLogoutButton) {
    encountersLogoutButton.addEventListener("click", () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user_id");
        localStorage.removeItem("username");
        localStorage.removeItem("user_email");

        window.location.href = "login.html";
    });
}