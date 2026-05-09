const friends = [
  {
    id: 1,
    name: "Maya Haddad",
    status: "available",
    note: "Free for a quick catch-up",
    favorite: true,
    color: "#2f8f68",
  },
  {
    id: 2,
    name: "Andre Wallace",
    status: "available",
    note: "Walking home",
    favorite: false,
    color: "#3a78aa",
  },
  {
    id: 3,
    name: "Lena Park",
    status: "unavailable",
    note: "In focus mode",
    favorite: true,
    color: "#e86f55",
  },
  {
    id: 4,
    name: "Omar Saleh",
    status: "available",
    note: "Open until 4:30",
    favorite: true,
    color: "#d79a2b",
  },
  {
    id: 5,
    name: "Nina Brooks",
    status: "unavailable",
    note: "At work",
    favorite: false,
    color: "#7a6fb0",
  },
  {
    id: 6,
    name: "Chris Morgan",
    status: "available",
    note: "Coffee break",
    favorite: false,
    color: "#576f72",
  },
];

const state = {
  filter: "available",
  query: "",
  synced: false,
  userAvailable: true,
};

const friendList = document.querySelector("#friendList");
const friendCount = document.querySelector("#friendCount");
const listTitle = document.querySelector("#listTitle");
const searchInput = document.querySelector("#searchInput");
const statusToggle = document.querySelector("#statusToggle");
const statusCopy = document.querySelector("#statusCopy");
const statusPanel = document.querySelector(".status-panel");
const syncPanel = document.querySelector("#syncPanel");
const syncButton = document.querySelector("#syncButton");
const settingsButton = document.querySelector("#settingsButton");
const settingsDialog = document.querySelector("#settingsDialog");

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function filteredFriends() {
  return friends.filter((friend) => {
    const matchesQuery = friend.name.toLowerCase().includes(state.query.toLowerCase());
    const matchesFilter =
      state.filter === "all" ||
      (state.filter === "available" && friend.status === "available") ||
      (state.filter === "favorites" && friend.favorite);

    return matchesQuery && matchesFilter;
  });
}

function setListTitle() {
  const titles = {
    available: "Available now",
    favorites: "Favorite friends",
    all: "All matched contacts",
  };

  listTitle.textContent = titles[state.filter];
}

function renderFriends() {
  const visibleFriends = filteredFriends();
  setListTitle();

  if (!state.synced) {
    friendCount.textContent = 0;
    friendList.innerHTML = '<p class="empty-state">Sync contacts to find friends who are already sharing call availability.</p>';
    return;
  }

  friendCount.textContent = visibleFriends.length;

  if (visibleFriends.length === 0) {
    friendList.innerHTML = '<p class="empty-state">No friends match this view right now.</p>';
    return;
  }

  friendList.innerHTML = visibleFriends
    .map((friend) => {
      const available = friend.status === "available";
      const favoriteLabel = friend.favorite ? "Remove favorite" : "Add favorite";
      const callLabel = available ? `Call ${friend.name}` : `${friend.name} is unavailable`;

      return `
        <article class="friend-card">
          <div class="avatar" style="background:${friend.color}">${initials(friend.name)}</div>
          <div class="friend-main">
            <p class="friend-name">${friend.name}</p>
            <p class="friend-meta">
              <span class="dot ${available ? "available" : "busy"}"></span>
              <span>${friend.note}</span>
            </p>
          </div>
          <button class="favorite-button ${friend.favorite ? "active" : ""}" data-favorite="${friend.id}" aria-label="${favoriteLabel}">
            ★
          </button>
          <button class="call-button" ${available ? "" : "disabled"} aria-label="${callLabel}">
            ☎
          </button>
        </article>
      `;
    })
    .join("");
}

function renderStatus() {
  statusCopy.textContent = state.userAvailable ? "Available to friends" : "Unavailable";
  statusPanel.classList.toggle("available", state.userAvailable);
  statusToggle.checked = state.userAvailable;
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelector(".tab.active").classList.remove("active");
    tab.classList.add("active");
    state.filter = tab.dataset.filter;
    renderFriends();
  });
});

searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderFriends();
});

statusToggle.addEventListener("change", (event) => {
  state.userAvailable = event.target.checked;
  renderStatus();
});

syncButton.addEventListener("click", () => {
  state.synced = true;
  syncPanel.classList.add("synced");
  renderFriends();
});

friendList.addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");

  if (!favoriteButton) return;

  const friend = friends.find((item) => item.id === Number(favoriteButton.dataset.favorite));
  friend.favorite = !friend.favorite;
  renderFriends();
});

settingsButton.addEventListener("click", () => {
  settingsDialog.showModal();
});

renderStatus();
renderFriends();
