"use strict";

const profileStorageKey = "evelynPersonalDashboardProfile";
const actionsStorageKey = "evelynPersonalDashboardActions";
const defaultProfile = {
    name: "Evelyn Schweiker",
    email: "schweikere@gmail.com",
    color: "#d4af37"
};
const priorityOrder = { High: 0, Medium: 1, Low: 2 };

const profileForm = document.querySelector("#profileForm");
const nameInput = document.querySelector("#nameInput");
const emailInput = document.querySelector("#emailInput");
const colorInput = document.querySelector("#colorInput");
const displayName = document.querySelector("#displayName");
const displayEmail = document.querySelector("#displayEmail");
const displayColor = document.querySelector("#displayColor");
const profileInitials = document.querySelector("#profileInitials");
const statusMessage = document.querySelector("#statusMessage");
const resetButton = document.querySelector("#resetButton");

const actionForm = document.querySelector("#actionForm");
const actionTitle = document.querySelector("#actionTitle");
const actionCategory = document.querySelector("#actionCategory");
const actionPriority = document.querySelector("#actionPriority");
const actionDueDate = document.querySelector("#actionDueDate");
const actionError = document.querySelector("#actionError");
const actionSearch = document.querySelector("#actionSearch");
const actionFilter = document.querySelector("#actionFilter");
const actionCategoryFilter = document.querySelector("#actionCategoryFilter");
const actionSort = document.querySelector("#actionSort");
const actionList = document.querySelector("#actionList");
const actionCount = document.querySelector("#actionCount");
const actionStatus = document.querySelector("#actionStatus");
const importActions = document.querySelector("#importActions");
const serverGreeting = document.querySelector("#serverGreeting");
const addActionButton = actionForm.querySelector('button[type="submit"]');
let apiAvailable = false;
let serverSyncQueue = Promise.resolve();
const actionCategories = [
    "Personal",
    "Work",
    "Learning",
    "Powerlifting",
    "Information Systems",
    "Coding & Development",
    "Artificial Intelligence",
    "Career Growth",
    "Calligraphy"
];

// Keep the actions private while allowing the page to update them predictably.
function createActionManager(initialActions) {
    let actions = initialActions;

    return {
        getAll() {
            return actions.map((action) => ({ ...action }));
        },
        add(action) {
            actions = [action, ...actions];
        },
        toggle(id) {
            actions = actions.map((action) =>
                action.id === id ? { ...action, completed: !action.completed } : action
            );
        },
        remove(id) {
            actions = actions.filter((action) => action.id !== id);
        },
        replace(nextActions) {
            actions = nextActions;
        }
    };
}

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
}

function getColorLabel(hexColor) {
    const colorNames = [
        { name: "Red", red: 220, green: 50, blue: 47 },
        { name: "Orange", red: 245, green: 145, blue: 40 },
        { name: "Gold", red: 212, green: 175, blue: 55 },
        { name: "Yellow", red: 245, green: 220, blue: 60 },
        { name: "Green", red: 55, green: 170, blue: 85 },
        { name: "Blue", red: 55, green: 125, blue: 220 },
        { name: "Purple", red: 145, green: 80, blue: 190 },
        { name: "Pink", red: 230, green: 105, blue: 165 },
        { name: "White", red: 245, green: 245, blue: 245 },
        { name: "Black", red: 20, green: 20, blue: 20 }
    ];
    const red = parseInt(hexColor.slice(1, 3), 16);
    const green = parseInt(hexColor.slice(3, 5), 16);
    const blue = parseInt(hexColor.slice(5, 7), 16);

    return colorNames.reduce((closestColor, color) => {
        const distance = Math.hypot(red - color.red, green - color.green, blue - color.blue);
        return distance < closestColor.distance
            ? { name: color.name, distance }
            : closestColor;
    }, { name: "Color", distance: Infinity }).name;
}

function updateProfile(profile) {
    nameInput.value = profile.name;
    emailInput.value = profile.email;
    colorInput.value = profile.color;
    displayName.textContent = profile.name;
    displayEmail.textContent = profile.email;
    displayColor.textContent = getColorLabel(profile.color);
    profileInitials.textContent = getInitials(profile.name);
    document.documentElement.style.setProperty("--accent-color", profile.color);
}

function showProfileStatus(message, isError = false) {
    statusMessage.classList.toggle("error", isError);
    statusMessage.textContent = message;
}

function isValidProfile(profile) {
    return Boolean(
        profile &&
        typeof profile.name === "string" &&
        profile.name.trim() &&
        typeof profile.email === "string" &&
        profile.email.trim() &&
        typeof profile.color === "string" &&
        /^#[0-9a-f]{6}$/i.test(profile.color)
    );
}

function isValidDate(date) {
    if (date === "") return true;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const parsed = new Date(`${date}T00:00:00`);
    return !Number.isNaN(parsed.getTime()) &&
        parsed.getFullYear() === Number(date.slice(0, 4)) &&
        parsed.getMonth() + 1 === Number(date.slice(5, 7)) &&
        parsed.getDate() === Number(date.slice(8, 10));
}

function isValidAction(action) {
    return Boolean(
        action &&
        typeof action === "object" &&
        typeof action.id === "string" &&
        action.id.length > 0 &&
        typeof action.title === "string" &&
        action.title.trim().length > 0 &&
        action.title.trim().length <= 80 &&
        actionCategories.includes(action.category) &&
        ["Low", "Medium", "High"].includes(action.priority) &&
        isValidDate(action.dueDate) &&
        typeof action.completed === "boolean" &&
        typeof action.createdAt === "string" &&
        !Number.isNaN(Date.parse(action.createdAt))
    );
}

function readSavedActions() {
    const savedActions = localStorage.getItem(actionsStorageKey);
    if (!savedActions) return [];

    const parsedActions = JSON.parse(savedActions);
    if (
        !Array.isArray(parsedActions) ||
        !parsedActions.every(isValidAction) ||
        new Set(parsedActions.map((action) => action.id)).size !== parsedActions.length
    ) {
        throw new Error("Saved actions do not match the expected format.");
    }
    return parsedActions;
}

let initialActions = [];
try {
    initialActions = readSavedActions();
} catch (error) {
    console.error("Could not load saved actions:", error);
    actionStatus.classList.add("error");
    actionStatus.textContent = "Saved actions could not be read. You can still add new actions.";
}
const actionManager = createActionManager(initialActions);

try {
    const savedProfile = localStorage.getItem(profileStorageKey);
    if (savedProfile) {
        const parsedProfile = JSON.parse(savedProfile);
        if (!isValidProfile(parsedProfile)) {
            throw new Error("Saved profile does not match the expected format.");
        }
        updateProfile(parsedProfile);
    }
} catch (error) {
    console.error("Could not load saved profile:", error);
    showProfileStatus("Your saved profile could not be loaded. You can update it below.", true);
}

profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const profile = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        color: colorInput.value
    };

    if (!profile.name) {
        showProfileStatus("Please enter your name.", true);
        nameInput.focus();
        return;
    }
    if (!emailInput.validity.valid) {
        showProfileStatus("Please enter a valid email address.", true);
        emailInput.focus();
        return;
    }

    updateProfile(profile);
    try {
        localStorage.setItem(profileStorageKey, JSON.stringify(profile));
        showProfileStatus("Profile updated successfully.");
    } catch (error) {
        console.error("Could not save profile:", error);
        showProfileStatus("Profile updated, but could not be saved on this device.", true);
    }
});

profileForm.addEventListener("invalid", (event) => {
    showProfileStatus(event.target === nameInput ? "Please enter your name." : "Please enter a valid email address.", true);
}, true);

profileForm.addEventListener("input", () => {
    statusMessage.classList.remove("error");
    statusMessage.textContent = "";
});

resetButton.addEventListener("click", () => {
    updateProfile(defaultProfile);
    try {
        localStorage.setItem(profileStorageKey, JSON.stringify(defaultProfile));
        showProfileStatus("Profile reset to the default settings.");
    } catch (error) {
        console.error("Could not save the reset profile:", error);
        showProfileStatus("Profile reset for this visit, but could not be saved on this device.", true);
    }
});

function saveActions() {
    try {
        localStorage.setItem(actionsStorageKey, JSON.stringify(actionManager.getAll()));
        return true;
    } catch (error) {
        console.error("Could not save actions:", error);
        actionStatus.classList.add("error");
        actionStatus.textContent = "Your change is visible, but could not be saved on this device.";
        return false;
    }
}

function announceAction(message, isError = false) {
    actionStatus.classList.toggle("error", isError);
    actionStatus.textContent = message;
}

async function requestJson(url, options) {
    let response;
    try {
        response = await fetch(url, options);
    } catch (error) {
        throw new Error("Could not connect to the dashboard server.");
    }

    let result;
    try {
        result = await response.json();
    } catch (error) {
        throw new Error("The dashboard server returned an invalid response.");
    }
    if (!response.ok) {
        throw new Error(result.error || "The dashboard request failed.");
    }
    return result;
}

function syncServerItems() {
    if (!apiAvailable) return Promise.resolve();

    serverSyncQueue = serverSyncQueue.then(async () => {
        if (!apiAvailable) return;
        try {
            await requestJson("/api/items", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ items: actionManager.getAll() })
            });
        } catch (error) {
            console.error("Could not sync actions with the server:", error);
            apiAvailable = false;
            announceAction("Server sync failed. Your changes are saved on this device only.", true);
        }
    });
    return serverSyncQueue;
}

async function loadDashboardApi() {
    addActionButton.disabled = true;
    actionList.setAttribute("aria-busy", "true");
    announceAction("Loading actions from the dashboard server...");

    try {
        const [itemsResult, messageResult] = await Promise.all([
            requestJson("/api/items"),
            requestJson("/api/message")
        ]);
        if (
            !itemsResult ||
            !Array.isArray(itemsResult.items) ||
            !itemsResult.items.every(isValidAction) ||
            new Set(itemsResult.items.map((item) => item.id)).size !== itemsResult.items.length ||
            !messageResult ||
            typeof messageResult.message !== "string"
        ) {
            throw new Error("The dashboard server returned data in an unexpected format.");
        }

        serverGreeting.textContent = messageResult.message;
        let serverItems = itemsResult.items;
        if (serverItems.length === 0 && actionManager.getAll().length > 0) {
            const seededResult = await requestJson("/api/items", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ items: actionManager.getAll() })
            });
            serverItems = seededResult.items;
        }

        actionManager.replace(serverItems);
        apiAvailable = true;
        saveActions();
        renderActions();
        announceAction(`Connected to the Express API. ${serverItems.length} ${serverItems.length === 1 ? "action" : "actions"} loaded.`);
    } catch (error) {
        console.error("Could not load dashboard data from the server:", error);
        serverGreeting.textContent = "Server unavailable; dashboard actions are stored on this device.";
        announceAction("Could not load server actions. Showing saved actions from this device.", true);
        renderActions();
    } finally {
        actionList.removeAttribute("aria-busy");
        addActionButton.disabled = false;
    }
}

function formatDueDate(date) {
    if (!date) return "No due date";
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" })
        .format(new Date(`${date}T00:00:00`));
}

function makeActionItem(action) {
    const item = document.createElement("li");
    item.className = `action-item${action.completed ? " completed" : ""}`;

    const main = document.createElement("div");
    main.className = "action-main";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = action.completed;
    checkbox.setAttribute("aria-label", `${action.completed ? "Mark as to do" : "Mark as completed"}: ${action.title}`);
    checkbox.addEventListener("change", () => {
        actionManager.toggle(action.id);
        saveActions();
        renderActions();
        syncServerItems();
    });

    const text = document.createElement("div");
    const title = document.createElement("strong");
    title.className = "action-title";
    title.textContent = action.title;
    const meta = document.createElement("div");
    meta.className = "action-meta";
    meta.textContent = `${action.category} · Due ${formatDueDate(action.dueDate)}`;
    text.append(title, meta);
    main.append(checkbox, text);

    const rightSide = document.createElement("div");
    rightSide.className = "action-main";
    const priority = document.createElement("span");
    priority.className = `priority priority-${action.priority.toLowerCase()}`;
    priority.textContent = action.priority;
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "secondary";
    removeButton.textContent = "Delete";
    removeButton.setAttribute("aria-label", `Delete action: ${action.title}`);
    removeButton.addEventListener("click", () => {
        actionManager.remove(action.id);
        const saved = saveActions();
        renderActions();
        syncServerItems();
        if (saved) announceAction("Action deleted.");
    });
    rightSide.append(priority, removeButton);

    item.append(main, rightSide);
    return item;
}

function getVisibleActions() {
    let actions = actionManager.getAll();
    const filter = actionFilter.value;
    const query = actionSearch.value.trim().toLocaleLowerCase();

    if (filter === "active") actions = actions.filter((action) => !action.completed);
    if (filter === "completed") actions = actions.filter((action) => action.completed);
    if (actionCategoryFilter.value !== "all") {
        actions = actions.filter((action) => action.category === actionCategoryFilter.value);
    }
    if (query) {
        actions = actions.filter((action) =>
            `${action.title} ${action.category} ${action.priority}`.toLocaleLowerCase().includes(query)
        );
    }

    return actions.sort((first, second) => {
        if (actionSort.value === "priority") {
            return priorityOrder[first.priority] - priorityOrder[second.priority] ||
                first.title.localeCompare(second.title);
        }
        if (actionSort.value === "dueDate") {
            return (first.dueDate || "9999-12-31").localeCompare(second.dueDate || "9999-12-31");
        }
        return second.createdAt.localeCompare(first.createdAt);
    });
}

function renderActions() {
    const actions = actionManager.getAll();
    const visibleActions = getVisibleActions();
    const remaining = actions.filter((action) => !action.completed).length;

    actionList.replaceChildren();
    if (visibleActions.length) {
        visibleActions.forEach((action) => actionList.append(makeActionItem(action)));
    } else {
        const emptyMessage = document.createElement("li");
        emptyMessage.className = "action-empty";
        emptyMessage.textContent = actions.length
            ? "No actions match your search or filter."
            : "No actions yet. Add one small step above to get started.";
        actionList.append(emptyMessage);
    }

    actionCount.textContent = `${visibleActions.length} shown · ${remaining} remaining · ${actions.length} total`;
}

actionForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = actionTitle.value.trim();
    if (!title) {
        actionError.textContent = "Please enter an action before adding it.";
        actionTitle.setAttribute("aria-invalid", "true");
        actionTitle.focus();
        return;
    }
    if (title.length > 80) {
        actionError.textContent = "Action titles must be 80 characters or fewer.";
        actionTitle.setAttribute("aria-invalid", "true");
        actionTitle.focus();
        return;
    }

    const action = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        title,
        category: actionCategory.value,
        priority: actionPriority.value,
        dueDate: actionDueDate.value,
        completed: false,
        createdAt: new Date().toISOString()
    };
    addActionButton.disabled = true;
    let savedOnServer = false;
    if (apiAvailable) {
        try {
            const result = await requestJson("/api/items", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(action)
            });
            if (!isValidAction(result.item)) {
                throw new Error("The dashboard server returned an invalid action.");
            }
            actionManager.add(result.item);
            savedOnServer = true;
        } catch (error) {
            console.error("Could not add action to the server:", error);
            apiAvailable = false;
            actionManager.add(action);
        }
    } else {
        actionManager.add(action);
    }
    const saved = saveActions();
    actionForm.reset();
    actionPriority.value = "Medium";
    actionTitle.setAttribute("aria-invalid", "false");
    actionError.textContent = "";
    renderActions();
    if (saved) {
        if (savedOnServer) {
            announceAction("Action added and saved to the server.");
        } else if (apiAvailable) {
            announceAction("Action added to your dashboard.");
        } else {
            announceAction("Action saved on this device; the server is unavailable.", true);
        }
    }
    addActionButton.disabled = false;
    actionTitle.focus();
});

actionTitle.addEventListener("input", () => {
    actionError.textContent = "";
    actionTitle.setAttribute("aria-invalid", "false");
});
actionSearch.addEventListener("input", renderActions);
actionFilter.addEventListener("change", renderActions);
actionCategoryFilter.addEventListener("change", renderActions);
actionSort.addEventListener("change", renderActions);

document.querySelector("#exportActions").addEventListener("click", () => {
    const json = JSON.stringify(actionManager.getAll(), null, 2);
    const download = document.createElement("a");
    const fileUrl = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    download.href = fileUrl;
    download.download = "evelyn-dashboard-actions.json";
    download.click();
    URL.revokeObjectURL(fileUrl);
    announceAction("Actions exported as a JSON file.");
});

importActions.addEventListener("change", async () => {
    const [file] = importActions.files;
    if (!file) return;

    try {
        const importedActions = JSON.parse(await file.text());
        if (
            !Array.isArray(importedActions) ||
            !importedActions.every(isValidAction) ||
            new Set(importedActions.map((action) => action.id)).size !== importedActions.length
        ) {
            throw new Error("Choose a JSON array containing valid, uniquely identified actions.");
        }
        actionManager.replace(importedActions);
        if (saveActions()) {
            announceAction(`Imported ${importedActions.length} ${importedActions.length === 1 ? "action" : "actions"}.`);
            syncServerItems();
        }
        renderActions();
    } catch (error) {
        console.error("Could not import actions:", error);
        announceAction(error instanceof SyntaxError
            ? "That file is not valid JSON. Choose a valid dashboard export."
            : error.message, true);
    } finally {
        importActions.value = "";
    }
});

renderActions();
loadDashboardApi();
