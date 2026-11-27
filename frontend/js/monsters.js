
const MONSTER_API_URL = "https://localhost:8000/api/monsters";

const monsterGrid = document.getElementById("monster-grid");
const monsterSearch = document.getElementById("monster-search");

let allMonsters = [];

async function loadMonsters() {
    try {
        monsterGrid.innerHTML = `
            <div class="monster-empty">
                <h3>Loading monsters...</h3>
                <p>Discovering creatures from the Myth.exe world.</p>
            </div>
        `;

        const response = await fetch(MONSTER_API_URL);

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        const data = await response.json();

        // Support common API response formats
        allMonsters = Array.isArray(data)
            ? data
            : data.monsters || data.items || data.results || [];

        displayMonsters(allMonsters);

    } catch (error) {
        console.error("Error loading monsters:", error);

        monsterGrid.innerHTML = `
            <div class="monster-empty">
                <h3>Unable to load monsters</h3>
                <p>Check that the backend services are running.</p>
            </div>
        `;
    }
}

function displayMonsters(monsters) {
    if (!monsters || monsters.length === 0) {
        monsterGrid.innerHTML = `
            <div class="monster-empty">
                <h3>No monsters found</h3>
                <p>Try changing your search or filter.</p>
            </div>
        `;
        return;
    }

    monsterGrid.innerHTML = monsters.map(monster => {
        const name = monster.name || "Unknown Monster";
        const type = monster.type || monster.element || "Unknown";
        const attack = monster.attack ?? monster.attack_power ?? 0;
        const defense = monster.defense ?? monster.defense_power ?? 0;
        const hp = monster.hp ?? monster.health ?? monster.max_hp ?? 0;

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

                    <span class="monster-type">
                        ${type}
                    </span>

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
                </div>
            </article>
        `;
    }).join("");
}

// Search monsters by name
// Search monsters by name
function filterMonsters() {
    const searchTerm = monsterSearch.value.toLowerCase().trim();

    const filteredMonsters = allMonsters.filter(monster => {
        const name = (monster.name || "").toLowerCase();
        return name.includes(searchTerm);
    });

    displayMonsters(filteredMonsters);
}


// Event listeners
monsterSearch.addEventListener("input", filterMonsters);

// Load monsters when page opens
loadMonsters();
