"use strict";

const express = require("express");
const path = require("node:path");

const app = express();
const port = Number(process.env.PORT) || 3000;
const greeting = process.env.GREETING || "Hello from your deployed app!";
const items = [];
const actionCategories = new Set([
    "Personal",
    "Work",
    "Learning",
    "Powerlifting",
    "Information Systems",
    "Coding & Development",
    "Artificial Intelligence",
    "Career Growth",
    "Calligraphy"
]);

app.use((request, response, next) => {
    console.log(`${request.method} ${request.path}`);
    next();
});
app.use(express.json({ limit: "32kb" }));

function isValidDate(date) {
    if (date === "") return true;
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

    const parsed = new Date(`${date}T00:00:00`);
    return !Number.isNaN(parsed.getTime()) &&
        parsed.getFullYear() === Number(date.slice(0, 4)) &&
        parsed.getMonth() + 1 === Number(date.slice(5, 7)) &&
        parsed.getDate() === Number(date.slice(8, 10));
}

function isValidItem(item) {
    return Boolean(
        item &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof item.id === "string" &&
        item.id.length > 0 &&
        item.id.length <= 128 &&
        typeof item.title === "string" &&
        item.title.trim().length > 0 &&
        item.title.trim().length <= 80 &&
        actionCategories.has(item.category) &&
        ["Low", "Medium", "High"].includes(item.priority) &&
        isValidDate(item.dueDate) &&
        typeof item.completed === "boolean" &&
        typeof item.createdAt === "string" &&
        !Number.isNaN(Date.parse(item.createdAt))
    );
}

function hasUniqueIds(list) {
    return new Set(list.map((item) => item.id)).size === list.length;
}

function sendInvalidItem(response) {
    return response.status(400).json({
        error: "Item must include a title (up to 80 characters), valid category, priority, due date, completion state, id, and creation date."
    });
}

app.get("/health", (request, response) => {
    response.type("text/plain").send("ok");
});

app.get("/api/message", (request, response) => {
    response.json({ message: greeting });
});

app.get("/api/items", (request, response) => {
    response.json({ items });
});

app.post("/api/items", (request, response) => {
    const item = request.body;
    if (!isValidItem(item)) return sendInvalidItem(response);
    if (items.some((existingItem) => existingItem.id === item.id)) {
        return response.status(409).json({ error: "An item with that id already exists." });
    }

    items.unshift(item);
    return response.status(201).json({ item });
});

app.put("/api/items", (request, response) => {
    const nextItems = request.body && request.body.items;
    if (
        !Array.isArray(nextItems) ||
        !nextItems.every(isValidItem) ||
        !hasUniqueIds(nextItems)
    ) {
        return response.status(400).json({
            error: "Items must be an array of valid, uniquely identified actions."
        });
    }

    items.splice(0, items.length, ...nextItems);
    return response.json({ items });
});

app.put("/api/items/:id", (request, response) => {
    const item = request.body;
    if (!isValidItem(item) || item.id !== request.params.id) {
        return sendInvalidItem(response);
    }

    const itemIndex = items.findIndex((existingItem) => existingItem.id === item.id);
    if (itemIndex === -1) return response.status(404).json({ error: "Item not found." });

    items[itemIndex] = item;
    return response.json({ item });
});

app.delete("/api/items/:id", (request, response) => {
    const itemIndex = items.findIndex((item) => item.id === request.params.id);
    if (itemIndex === -1) return response.status(404).json({ error: "Item not found." });

    items.splice(itemIndex, 1);
    return response.json({ message: "Item deleted." });
});

app.get("/", (request, response) => {
    response.sendFile(path.join(__dirname, "index.html"));
});

app.get("/app.js", (request, response) => {
    response.sendFile(path.join(__dirname, "app.js"));
});

app.get(/^\/Barbell%20Productions-00102\.jpeg$/, (request, response) => {
    response.sendFile(path.join(__dirname, "Barbell Productions-00102.jpeg"));
});

app.use("/api", (request, response) => {
    response.status(404).json({ error: "API endpoint not found." });
});

app.use((error, request, response, next) => {
    if (error.type === "entity.parse.failed") {
        return response.status(400).json({ error: "Request body must contain valid JSON." });
    }
    if (error.type === "entity.too.large") {
        return response.status(413).json({ error: "Request body is too large." });
    }

    console.error("Request failed:", error);
    return response.status(500).json({ error: "Internal server error." });
});

app.use((request, response) => {
    response.status(404).type("text/plain").send("Not found");
});

if (require.main === module) {
    app.listen(port, "0.0.0.0", () => {
        console.log(`Personal dashboard listening on port ${port}`);
    });
}

module.exports = { app };
