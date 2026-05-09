const ringableUsers = [
  {
    id: 1,
    name: "Maya Haddad",
    phone: "+15550101001",
    email: "maya@example.com",
    status: "available",
    note: "Free for a quick catch-up",
    color: "#2f8f68",
  },
  {
    id: 2,
    name: "Andre Wallace",
    phone: "+15550101002",
    email: "andre@example.com",
    status: "available",
    note: "Walking home",
    color: "#3a78aa",
  },
  {
    id: 3,
    name: "Lena Park",
    phone: "+15550101003",
    email: "lena@example.com",
    status: "unavailable",
    note: "In focus mode",
    color: "#e86f55",
  },
  {
    id: 4,
    name: "Omar Saleh",
    phone: "+15550101004",
    email: "omar@example.com",
    status: "available",
    note: "Open until 4:30",
    color: "#d79a2b",
  },
];

const state = {
  synced: false,
  syncing: false,
  selectedContacts: [],
  friends: [],
  userAvailable: true,
};

const friendList = document.querySelector("#friendList");
const friendCount = document.querySelector("#friendCount");
const listTitle = document.querySelector("#listTitle");
const statusToggle = document.querySelector("#statusToggle");
const statusCopy = document.querySelector("#statusCopy");
const statusPanel = document.querySelector(".status-panel");
const syncPanel = document.querySelector("#syncPanel");
const syncButton = document.querySelector("#syncButton");
const syncCopy = document.querySelector("#syncCopy");

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function normalizePhone(value) {
  return String(value || "").replace(/[^\d+]/g, "");
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function contactValues(contact, field) {
  const value = contact[field];
  if (!value) return [];

  return Array.isArray(value) ? value : [value];
}

function matchRingableUsers(contacts) {
  const selectedPhones = new Set();
  const selectedEmails = new Set();

  contacts.forEach((contact) => {
    contactValues(contact, "tel")
      .map(normalizePhone)
      .filter(Boolean)
      .forEach((phone) => selectedPhones.add(phone));

    contactValues(contact, "email")
      .map(normalizeEmail)
      .filter(Boolean)
      .forEach((email) => selectedEmails.add(email));
  });

  return ringableUsers.filter((user) => {
    return selectedPhones.has(normalizePhone(user.phone)) || selectedEmails.has(normalizeEmail(user.email));
  });
}

function setSyncMessage(message) {
  syncCopy.textContent = message;
}

function setSyncing(isSyncing) {
  state.syncing = isSyncing;
  syncButton.disabled = isSyncing;
  syncButton.textContent = isSyncing ? "Syncing" : "Sync";
}

async function pickContacts() {
  if (!("contacts" in navigator) || typeof navigator.contacts.select !== "function") {
    throw new Error("unsupported");
  }

  const supportedProperties =
    typeof navigator.contacts.getProperties === "function"
      ? await navigator.contacts.getProperties()
      : ["name", "tel", "email"];
  const properties = ["name", "tel", "email"].filter((property) => supportedProperties.includes(property));

  if (properties.length === 0) {
    throw new Error("unsupported");
  }

  return navigator.contacts.select(properties, { multiple: true });
}

async function syncContacts() {
  setSyncing(true);
  setSyncMessage("Choose contacts to match with Ringable.");

  try {
    const contacts = await pickContacts();
    state.selectedContacts = contacts;
    state.friends = matchRingableUsers(contacts);
    state.synced = true;
    syncPanel.classList.add("synced");
    renderFriends();
  } catch (error) {
    if (error.name === "AbortError") {
      setSyncMessage("Contact sync was cancelled.");
    } else {
      setSyncMessage("This browser cannot read contacts. Try Chrome on Android, or move this prototype to a native wrapper.");
    }
  } finally {
    setSyncing(false);
  }
}

function renderFriends() {
  listTitle.textContent = "Available now";

  if (!state.synced) {
    friendCount.textContent = 0;
    friendList.innerHTML = '<p class="empty-state">Sync contacts to find friends who are already sharing call availability.</p>';
    return;
  }

  const availableFriends = state.friends.filter((friend) => friend.status === "available");
  friendCount.textContent = availableFriends.length;

  if (state.friends.length === 0) {
    friendList.innerHTML = '<p class="empty-state">No selected contacts are on Ringable yet.</p>';
    return;
  }

  if (availableFriends.length === 0) {
    friendList.innerHTML = '<p class="empty-state">None of your Ringable contacts are available right now.</p>';
    return;
  }

  friendList.innerHTML = availableFriends
    .map((friend) => {
      const phoneHref = "tel:" + normalizePhone(friend.phone);

      return [
        '<article class="friend-card">',
        '<div class="avatar" style="background:' + friend.color + '">' + initials(friend.name) + "</div>",
        '<div class="friend-main">',
        '<p class="friend-name">' + friend.name + "</p>",
        '<p class="friend-meta">',
        '<span class="dot available"></span>',
        "<span>" + friend.note + "</span>",
        "</p>",
        "</div>",
        '<a class="call-button" href="' + phoneHref + '" aria-label="Call ' + friend.name + '">',
        "☎",
        "</a>",
        "</article>",
      ].join("");
    })
    .join("");
}

function renderStatus() {
  statusCopy.textContent = state.userAvailable ? "Available to friends" : "Unavailable";
  statusPanel.classList.toggle("available", state.userAvailable);
  statusToggle.checked = state.userAvailable;
}

statusToggle.addEventListener("change", (event) => {
  state.userAvailable = event.target.checked;
  renderStatus();
});

syncButton.addEventListener("click", syncContacts);

renderStatus();
renderFriends();
