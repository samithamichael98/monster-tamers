const TEAM_API_BASE_URL = "https://localhost:8000";

const teamSlots = document.getElementById("team-slots");
const teamCount = document.getElementById("team-count");
const availableMonsters = document.getElementById("available-monsters");

let allMonsters = [];
let activeTeam = JSON.parse(localStorage.getItem("mythActiveTeam") || "[]");

const MAX_TEAM_SIZE = 3;

// Load monsters from the backend
async function loadMonsters() {
    const playerId = localStorage.getItem("user_id");

    if (!playerId) {
        availableMonsters.innerHTML = `
            <p class="error-message">
                Player ID not found. Please log in again.
            </p>
        `;
        return;
    }

    try {
        const response = await fetch(
            `${TEAM_API_BASE_URL}/api/monsters/players/${playerId}/collection`
        );

        if (!response.ok) {
            throw new Error("Failed to load your monster collection.");
        }

        const data = await response.json();

        allMonsters = Array.isArray(data)
    ? data
    : data.monsters || data.items || data.results || [];

        allMonsters = Array.isArray(data)
            ? data
            : data.monsters || data.items || data.results || [];

        // Keep only monsters the player actually owns
        const ownedMonsterIds = allMonsters.map(monster => String(monster.id));

        activeTeam = [...new Set(activeTeam.map(String))]
            .filter(id => ownedMonsterIds.includes(id))
            .slice(0, MAX_TEAM_SIZE);

        // Save the cleaned team
        saveTeam();

        renderTeam();
    
        renderAvailableMonsters();

    } catch (error) {
        console.error("Error loading collection:", error);

        availableMonsters.innerHTML = `
            <p class="error-message">
                Could not load your monsters. Please try again.
            </p>
        `;
    }
}

// Render the three team slots
function renderTeam() {
    teamSlots.innerHTML = "";

    for (let i = 0; i < MAX_TEAM_SIZE; i++) {
        const monsterId = activeTeam[i];

        const monster = allMonsters.find(
            item => String(item.id) === String(monsterId)
        );

        const slot = document.createElement("div");
        slot.className = "team-slot";

        if (monster) {
            let imageUrl = monster.image_url || monster.image || monster.image_path;

            if (imageUrl && imageUrl.startsWith("/static/")) {
                imageUrl = `https://localhost:8000${imageUrl}`;
            }

            slot.innerHTML = `
                <div class="team-slot-image">
                    ${imageUrl
                        ? `<img src="${imageUrl}" alt="${monster.name}"
                             onerror="this.style.display='none'">`
                        : `<div class="monster-image-placeholder">🐉</div>`
                    }
                </div>

                <div class="team-slot-content">
                    <h3>${monster.name}</h3>
                    <span class="monster-type">
                        ${monster.type || monster.element || "Unknown"}
                    </span>

                    <div class="monster-stats">
                        <div class="monster-stat">
                            <span>ATK</span>
                            <strong>${monster.attack ?? monster.attack_power ?? 0}</strong>
                        </div>

                        <div class="monster-stat">
                            <span>DEF</span>
                            <strong>${monster.defense ?? monster.defense_power ?? 0}</strong>
                        </div>
                    </div>

                    <button class="remove-team-button"
                        onclick="removeFromTeam(${monster.id})">
                        Remove
                    </button>
                </div>
            `;
        } else {
            slot.innerHTML = `
                <div class="empty-team-slot">
                    <div class="empty-slot-icon">＋</div>
                    <h3>Empty Slot</h3>
                    <p>Add a monster from below</p>
                </div>
            `;
        }

        teamSlots.appendChild(slot);
    }

    teamCount.textContent = `${activeTeam.length} / ${MAX_TEAM_SIZE}`;
}

// Render monsters available to add
function renderAvailableMonsters() {
    const available = allMonsters.filter(
    monster => !activeTeam.some(
        teamId => String(teamId) === String(monster.id)
    )
);

    if (available.length === 0) {
        availableMonsters.innerHTML = `
            <div class="monster-empty">
                <h3>All monsters are in your team!</h3>
                <p>Remove a monster from your team to add another.</p>
            </div>
        `;
        return;
    }

    availableMonsters.innerHTML = available.map(monster => {
        const name = monster.name || "Unknown Monster";
        const type = monster.type || monster.element || "Unknown";
        const attack = monster.attack ?? monster.attack_power ?? 0;
        const defense = monster.defense ?? monster.defense_power ?? 0;

        let imageUrl = monster.image_url || monster.image || monster.image_path;

        if (imageUrl && imageUrl.startsWith("/static/")) {
            imageUrl = `https://localhost:8000${imageUrl}`;
        }

        return `
            <article class="monster-card">
                <div class="monster-image">
                    ${
                        imageUrl
                        ? `<img src="${imageUrl}" alt="${name}"
                             onerror="this.style.display='none'">`
                        : `<div class="monster-image-placeholder">🐉</div>`
                    }
                </div>

                <div class="monster-card-content">
                    <h3>${name}</h3>

                    <span class="monster-type">${type}</span>

                    <div class="monster-stats">
                        <div class="monster-stat">
                            <span>ATK</span>
                            <strong>${attack}</strong>
                        </div>

                        <div class="monster-stat">
                            <span>DEF</span>
                            <strong>${defense}</strong>
                        </div>
                    </div>

                    <button class="add-team-button"
                        onclick="addToTeam(${monster.id})">
                        + Add to Team
                    </button>
                </div>
            </article>
        `;
    }).join("");
}

// Add a monster to the team
function addToTeam(monsterId) {
    if (activeTeam.length >= MAX_TEAM_SIZE) {
        alert("Your team is full! Remove a monster first.");
        return;
    }

    if (activeTeam.includes(monsterId)) {
        alert("This monster is already in your team!");
        return;
    }

    activeTeam.push(monsterId);

    saveTeam();
    renderTeam();
    renderAvailableMonsters();
}

// Remove a monster from the team
function removeFromTeam(monsterId) {
    activeTeam = activeTeam.filter(
        id => String(id) !== String(monsterId)
    );

    saveTeam();
    renderTeam();
    renderAvailableMonsters();
}

// Save team to browser storage
function saveTeam() {
    localStorage.setItem("mythActiveTeam", JSON.stringify(activeTeam));
}

// Automatically load owned monsters when the page opens
loadMonsters();
