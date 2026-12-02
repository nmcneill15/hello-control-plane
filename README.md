# Hello Control Plane

A tiny web app for testing Control Plane onboarding. One file of Node.js, no dependencies, no database, nothing to configure.

## What it does

- `/` shows a page with the location and replica that answered, plus the `CPLN_*` variables Control Plane sets on the workload. Refresh to watch the location change.
- `/api/info` returns the same information as JSON.
- `/healthz` returns `ok` for health checks.

## What Control Plane needs to know

- **Port:** 8080 (HTTP). The app also honors a `PORT` variable if one is set.
- **Build:** the `Dockerfile` is used when present. Without it, `package.json` and its `start` script are enough for an auto-detected Node build.
- **State:** none. It is safe to run any number of replicas in any number of locations.

## Run it locally

```bash
node server.js
```

Then open http://localhost:8080.

Or with Docker:

```bash
docker build -t hello-control-plane . && docker run --rm -p 8080:8080 hello-control-plane
```
