
const HISTORY_API = "https://localhost:8000";

const historyList = document.getElementById("history-list");

const totalBattlesElement = document.getElementById("total-battles");
const victoriesElement = document.getElementById("total-victories");
const defeatsElement = document.getElementById("total-defeats");
const winRateElement = document.getElementById("win-rate");

let battleHistory = [];
let monsterCatalogue = [];
let currentFilter = "ALL";

// -----------------------------
// Monster image mapping
// -----------------------------

function getHistoryMonsterImage(monster) {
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

    const filename = typeImageMap[monster.monster_type];

    if (filename) {
        return `https://localhost:8000/static/monsters/${filename}`;
    }

    return "";
}


// -----------------------------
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

    if (usernameElement) {
        usernameElement.textContent = username;
    }

    if (avatarElement) {
        // Show initial while loading
        avatarElement.textContent = username.charAt(0).toUpperCase();

        if (!token) {
            console.error("Access token not found.");
            return;
        }

        try {
            const response = await fetch(
                `${HISTORY_API}/api/users/me/profile-image`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            console.log("History profile image status:", response.status);

            if (!response.ok) {
                console.error(
                    "Failed to load profile image:",
                    response.status
                );
                return;
            }

            const imageBlob = await response.blob();

            if (imageBlob.size > 0) {
                const imageUrl = URL.createObjectURL(imageBlob);

                avatarElement.innerHTML = `
                    <img
                        src="${imageUrl}"
                        alt="Profile picture"
                    >
                `;
            }
        } catch (error) {
            console.error("Error loading profile image:", error);
        }
    }
}


// -----------------------------
// Logout
// -----------------------------

function setupHistoryLogout() {
    const logoutButton = document.getElementById("logout-button");

    if (!logoutButton) return;

    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("access_token");
        window.location.href = "login.html";
    });
}


// -----------------------------
// Load battle history
// -----------------------------

async function loadBattleHistory() {
    const playerId = localStorage.getItem("user_id");

    if (!playerId) {
        historyList.innerHTML = `
            <div class="history-empty">
                <h3>Player information missing</h3>
                <p>Please log in again.</p>
            </div>
        `;
        return;
    }

    try {
       const token = localStorage.getItem("access_token");

        if (!token) {
            throw new Error("Access token not found. Please log in again.");
        }

        const [historyResponse, monstersResponse] = await Promise.all([
            fetch(`${HISTORY_API}/api/players/${playerId}/encounters`, {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }),
            fetch(`${HISTORY_API}/api/encounters/available`)
        ]);

        if (!historyResponse.ok) {
            throw new Error("Failed to load battle history.");
        }

        if (!monstersResponse.ok) {
            throw new Error("Failed to load monster information.");
        }

        battleHistory = await historyResponse.json();
        monsterCatalogue = await monstersResponse.json();

        // Newest battles first
        battleHistory.sort((a, b) => {
            return new Date(b.created_at) - new Date(a.created_at);
        });

        updateHistoryStatistics();
        renderBattleHistory();

    } catch (error) {
        console.error("History loading error:", error);

        historyList.innerHTML = `
            <div class="history-error">
                <h3>Unable to load battle history</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}


// -----------------------------
// Statistics
// -----------------------------

function updateHistoryStatistics() {
    const total = battleHistory.length;

    const victories = battleHistory.filter(
        battle => battle.outcome === "SUCCESS"
    ).length;

    const defeats = battleHistory.filter(
        battle => battle.outcome === "FAILURE"
    ).length;

    const winRate = total > 0
        ? Math.round((victories / total) * 100)
        : 0;

    totalBattlesElement.textContent = total;
    victoriesElement.textContent = victories;
    defeatsElement.textContent = defeats;
    winRateElement.textContent = `${winRate}%`;
}


// -----------------------------
// Get monster details
// -----------------------------

function getWildMonsterDetails(monsterId) {
    return monsterCatalogue.find(
        monster =>
            Number(monster.wild_monster_id) === Number(monsterId)
    );
}


// Find a monster by ID in the catalogue.
// This supports both wild_monster_id and regular id fields.

function getTeamMonsterDetails(monsterId) {
    return monsterCatalogue.find(monster => {
        return (
            Number(monster.wild_monster_id) === Number(monsterId) ||
            Number(monster.id) === Number(monsterId)
        );
    });
}


// -----------------------------
// Render one team monster
// -----------------------------

function renderTeamMonster(monsterId) {
    const monster = getTeamMonsterDetails(monsterId);

    if (!monster) {
        return `
            <div class="history-team-monster">
                <div class="history-team-image-placeholder">🐾</div>
                <span>Unknown</span>
            </div>
        `;
    }

    const monsterName = monster.monster_name || "Unknown Monster";
    const monsterImage = getHistoryMonsterImage(monster);

    return `
        <div class="history-team-monster">
            <div class="history-team-monster-image">
                ${
                    monsterImage
                        ? `<img src="${monsterImage}" alt="${monsterName}">`
                        : `<div class="history-team-image-placeholder">🐾</div>`
                }
            </div>

            <span class="history-team-monster-name">
                ${monsterName}
            </span>
        </div>
    `;
}


// -----------------------------
// Render battle history
// -----------------------------

function renderBattleHistory() {
    historyList.innerHTML = "";

    const filteredHistory = battleHistory.filter(battle => {
        if (currentFilter === "ALL") {
            return true;
        }

        return battle.outcome === currentFilter;
    });

    if (filteredHistory.length === 0) {
        historyList.innerHTML = `
            <div class="history-empty">
                <h3>No battles found</h3>
                <p>
                    ${
                        currentFilter === "ALL"
                            ? "You haven't battled any monsters yet."
                            : "There are no battles matching this filter."
                    }
                </p>

                <a href="encounters.html" class="secondary-button">
                    Start an Encounter
                </a>
            </div>
        `;

        return;
    }

    filteredHistory.forEach(battle => {
        const wildMonster = getWildMonsterDetails(
            battle.wild_monster_id
        );

        const wildMonsterName = wildMonster
            ? wildMonster.monster_name
            : "Unknown Monster";

        const wildMonsterType = wildMonster
            ? wildMonster.monster_type
            : "Unknown Type";

        const wildMonsterImage = wildMonster
            ? getHistoryMonsterImage(wildMonster)
            : "";

        const victory = battle.outcome === "SUCCESS";

        const teamMonsterIds = Array.isArray(battle.team_monster_ids)
            ? battle.team_monster_ids
            : [];

        const teamHTML = teamMonsterIds.length > 0
            ? teamMonsterIds.map(renderTeamMonster).join("")
            : `
                <div class="history-old-battle">
                    <span>🐾</span>
                    <p>Team information unavailable</p>
                </div>
            `;

        const battleCard = document.createElement("article");

        battleCard.className = `history-card ${
            victory ? "history-victory" : "history-defeat"
        }`;

        const formattedDate = new Date(
            battle.created_at
        ).toLocaleString();

        battleCard.innerHTML = `
            <!-- YOUR TEAM -->
            <div class="history-team-column">
                <h4>Your Team</h4>

                <div class="history-team-monsters">
                    ${teamHTML}
                </div>
            </div>

            <!-- WILD MONSTER -->
            <div class="history-wild-column">
                <h4>Wild Monster</h4>

                <div class="history-wild-monster">
                    <div class="history-wild-image">
                        ${
                            wildMonsterImage
                                ? `<img src="${wildMonsterImage}" alt="${wildMonsterName}">`
                                : `<div class="history-image-placeholder">🐉</div>`
                        }
                    </div>

                    <div class="history-wild-info">
                        <strong>${wildMonsterName}</strong>
                        <span class="monster-type">${wildMonsterType}</span>
                    </div>
                </div>
            </div>

            <!-- RESULT -->
            <div class="history-result-column">
                <h4>Result</h4>

                <div class="history-outcome ${
                    victory ? "victory-badge" : "defeat-badge"
                }">
                    ${victory ? "🏆 VICTORY" : "💔 DEFEAT"}
                </div>
            </div>

            <!-- DATE -->
            <div class="history-date-column">
                <h4>Date</h4>
                <p class="history-date">${formattedDate}</p>
            </div>
        `;

        historyList.appendChild(battleCard);
    });
}


// -----------------------------
// Filters
// -----------------------------

function setupHistoryFilters() {
    const filterButtons = document.querySelectorAll(
        ".history-filter"
    );

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            filterButtons.forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            currentFilter = button.dataset.filter;

            renderBattleHistory();
        });
    });
}


// -----------------------------
// Initialize
// -----------------------------

async function initializeHistoryPage() {
    await loadHistoryPlayerInfo();
    setupHistoryLogout();
    setupHistoryFilters();

    await loadBattleHistory();
}

initializeHistoryPage();
