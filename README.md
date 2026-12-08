# Project 4: Express Integration & Cloud Deployment

An interactive personal dashboard served by an Express.js backend. It includes a profile editor, responsive personal-interest cards, and an action list that loads from and saves to the API. If the server is unavailable, the dashboard clearly reports the problem and keeps working with this browser's saved actions.

## Features

- `GET /api/items` returns the dashboard action list as JSON.
- `POST /api/items` validates and creates an action.
- `PUT /api/items` saves the current list; `PUT /api/items/:id` updates one action; `DELETE /api/items/:id` removes one.
- `GET /api/message` returns a greeting configured with the `GREETING` environment variable. The page displays the greeting returned by the server.
- `GET /health` is the Render health check.
- Express JSON parsing, request logging, JSON API errors, loading feedback, local browser backup, and responsive layouts.

Actions are held in memory by the server and cached in browser local storage. They persist across requests to the running server and in the current browser, but server memory is cleared when the service restarts; use a database for durable shared storage.

## Run locally

Requirements: Node.js 22 or later and npm.

```powershell
npm ci
$env:GREETING = "Hello from my local dashboard!"
npm start
```

Open [http://localhost:3000](http://localhost:3000). Check the API at [http://localhost:3000/api/items](http://localhost:3000/api/items), or run the tests with:

```powershell
npm test
```

## Deploy to Render

1. Push this project folder to a dedicated Git repository. Keep `node_modules` and local `.env` files out of the repository. Important: the current folder is nested inside a Git repository rooted at your Windows user folder; do not push that parent repository or run `git add .` from it. Create a clean repository containing only this project.
2. In Render, choose **New + → Blueprint**, connect the repository, and select the directory containing `render.yaml` if prompted. The Blueprint uses `npm ci`, `npm start`, and `/health`.
3. In the Render service's **Environment** settings, set `GREETING` to a message of your choice and save. `render.yaml` also provides a default value for a first deployment.
4. Deploy or trigger a redeploy. Open the public service URL and confirm that the greeting on the dashboard matches `GREETING`.
5. Verify the public `/health`, `/api/message`, and `/api/items` URLs. Add an action in the dashboard and refresh to confirm the API supplies it again while the service remains running.

To confirm environment-variable changes, update `GREETING` in Render's Environment settings, save, redeploy, and check both the page greeting and `/api/message`.

## Submission screenshots

Capture these after deploying the current Project 4 version, and include them in the ZIP:

- `screenshots/live-app.png` — the deployed dashboard in a browser with its public URL visible.
- `screenshots/render-deployment.png` — the Render deployment or environment settings showing a successful deployment and `GREETING`.

The existing `practice12-proof.png` is an earlier screenshot of the `/api/message` endpoint; it is not a screenshot of this updated dashboard or its Project 4 deployment. Do not use it as a substitute for the two current screenshots.

## Submission ZIP

From the project directory, create `final_project_Schweiker.zip` with the source files, `package.json`, `package-lock.json`, `render.yaml`, this README, the dashboard image, and the two screenshots. Do not include `node_modules`. Replace `Schweiker` with your last name if needed.
