"use strict";

const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

const originalGreeting = process.env.GREETING;
process.env.GREETING = "Test dashboard greeting";
const { app } = require("../server");
if (originalGreeting === undefined) {
    delete process.env.GREETING;
} else {
    process.env.GREETING = originalGreeting;
}

let server;
let baseUrl;

before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    });
});

test("serves the dashboard and the environment-configured message", async () => {
    const page = await fetch(baseUrl);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /id="serverGreeting"/);

    const photo = await fetch(`${baseUrl}/Barbell%20Productions-00102.jpeg`, { method: "HEAD" });
    assert.equal(photo.status, 200);
    assert.match(photo.headers.get("content-type"), /^image\/jpeg/);

    const response = await fetch(`${baseUrl}/api/message`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { message: "Test dashboard greeting" });

    const privateFile = await fetch(`${baseUrl}/package.json`);
    assert.equal(privateFile.status, 404);
});

test("supports validated action create, list, update, replace, and delete requests", async () => {
    const action = {
        id: "action-1",
        title: "Test an Express action",
        category: "Learning",
        priority: "High",
        dueDate: "2026-12-15",
        completed: false,
        createdAt: "2026-12-08T12:00:00.000Z"
    };

    const reset = await fetch(`${baseUrl}/api/items`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [] })
    });
    assert.equal(reset.status, 200);

    const created = await fetch(`${baseUrl}/api/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action)
    });
    assert.equal(created.status, 201);
    assert.deepEqual((await created.json()).item, action);

    const duplicate = await fetch(`${baseUrl}/api/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action)
    });
    assert.equal(duplicate.status, 409);

    const invalid = await fetch(`${baseUrl}/api/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...action, dueDate: "2026-02-30" })
    });
    assert.equal(invalid.status, 400);

    const list = await fetch(`${baseUrl}/api/items`);
    assert.deepEqual((await list.json()).items, [action]);

    const updatedAction = { ...action, completed: true };
    const updated = await fetch(`${baseUrl}/api/items/${action.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedAction)
    });
    assert.deepEqual((await updated.json()).item, updatedAction);

    const deleted = await fetch(`${baseUrl}/api/items/${action.id}`, { method: "DELETE" });
    assert.equal(deleted.status, 200);

    const emptyList = await fetch(`${baseUrl}/api/items`);
    assert.deepEqual((await emptyList.json()).items, []);
});

test("returns JSON errors for malformed request bodies and unknown API routes", async () => {
    const malformed = await fetch(`${baseUrl}/api/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{"
    });
    assert.equal(malformed.status, 400);
    assert.deepEqual(await malformed.json(), { error: "Request body must contain valid JSON." });

    const missing = await fetch(`${baseUrl}/api/missing`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: "API endpoint not found." });
});
