# Servers, the test site and cutover

The software engineering apps are moving to two new AWS servers, `se-dev` and `se-prod`.
How they work is in the `server-admin` repo
([NNHSComputerScience/server-admin](https://github.com/NNHSComputerScience/server-admin)):
its README has the everyday commands, and its docs say how each server is built and how
the existing apps move. **The server steps for peer tutoring are in its
[peer-tutor-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/peer-tutor-move.md):** setting up the test site (part 1), moving the legacy app
(part 2) and the cutover (part 3). This page explains what those steps rely on in this
repo. Where the two disagree about how the servers work, `server-admin` wins.

The short version:
- GitHub builds the app. The servers never run `next build`.
- `se-dev` checks for new builds every five minutes and installs them by itself.
- On `se-prod`, a teacher installs a build by hand with `deploy`.
- If a new version doesn't answer, `deploy` goes back to the previous one by itself.
- Run every command on a server as `ubuntu`. Never type `sudo pm2`.

## The three peer tutoring apps

| `server-admin` name | Server | Port | Address | Installed | Database |
| --- | --- | --- | --- | --- | --- |
| `peer-tutor-legacy` | old development server, then `se-prod` | 8082 | `peertutordev.nnhsse.org` | by hand, from `main` | `test` (live) |
| `peer-tutor` (the test site) | `se-dev` | 8089 | `peertutornextdev.nnhsse.org` | by itself, after every merge | `peer-tutor-next-dev-testsite` (placeholder data) |
| `peer-tutor` (live, from cutover) | `se-prod` | 8089 | `peertutor.nnhsse.org` | by hand, a build already tried on the test site | `peer-tutor` |

- **`peer-tutor-legacy`** is today's Express app. `server-admin`'s
  [move-production.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/move-production.md)
  moves it from the old development server (pm2 name `peerTutorDev`) to `se-prod`, at
  the same address and port, along with the other apps. It keeps serving leads and tutors
  until cutover.
- **The test site** runs the newest build of `next-port` (of `main` after cutover), with
  placeholder data. The team and the teacher try each merged feature there.
- **The live app** takes over from the legacy app at cutover (phase 6), at a new address.
  The new app uses port 8089 on both servers, so on `se-prod` it never competes with the
  legacy app's port: for rollback, both stay installed and only one runs.

## Builds on GitHub

Phase 0 copies `app-workflow/build.yml` from `server-admin` into this repo as
`.github/workflows/build.yml`. Until `next-port` merges into `main`, its branch line
reads:

```yaml
    branches: [next-port]
```

- **Every pull request is built** as a check. Never merge a PR whose Build check
  failed. Once phase 0 has merged, the teacher makes the check required for
  `next-port` in the repo's branch rules, so GitHub enforces it.
- **Every merge into `next-port` is published** as a GitHub release named `build-N`.
  The repo is public, so the servers download builds without signing in. The newest ten
  are kept.
- **The build has no database.** It runs with a placeholder `MONGODB_URI` and
  `AUTH_SECRET`, and must never connect. See
  [architecture.md](architecture.md#builds-happen-on-github).

Pushes to `main` (fixes to the legacy app) aren't built: `main` has no workflow file
until cutover.

## Server settings

### Config files in `server-admin`

Each server has one config file per app in `server-admin`, holding its repo, port and
address but no secrets:

- [`apps/dev/peer-tutor.conf`](https://github.com/NNHSComputerScience/server-admin/blob/main/apps/dev/peer-tutor.conf):
  the test site, with `AUTO=yes`, so every new build is installed.
- [`apps/prod/peer-tutor.conf`](https://github.com/NNHSComputerScience/server-admin/blob/main/apps/prod/peer-tutor.conf):
  the live app, with `AUTO=no`. Until cutover, `deploy --status` on `se-prod` lists it as
  NOT ANSWERING.
- [`apps/prod/peer-tutor-legacy.conf`](https://github.com/NNHSComputerScience/server-admin/blob/main/apps/prod/peer-tutor-legacy.conf):
  the Express app, installed from the source on `main`.

Both `peer-tutor` configs check `/login` to see that a new version answers, link the
settings file as `.env.production.local`, and set `TZ=America/Chicago`. `TZ` only makes
log timestamps read in Chicago time. The code never depends on it (see
[architecture.md](architecture.md#dates)).

### The settings file

Each server keeps the app's secrets in `/srv/apps/peer-tutor/shared/settings.env`.
`deploy` links it into every version as `.env.production.local`, which Next.js and the
scripts read. Write it with `nano`. Values are shared through Trello and never go in
either repo.

```sh
# Test site: a user and the cluster from the development Atlas project, and peer-tutor-next-dev-testsite
# Live app: a user and the cluster from the production project, and peer-tutor
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster host>/peer-tutor-next-dev-testsite?retryWrites=true&w=majority
# openssl rand -base64 32 (a different value on each server)
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_TRUST_HOST=true
# Without this line, Google sign-in tries to come back to "localhost" and fails
AUTH_URL=https://peertutornextdev.nnhsse.org
# Live app only. On the test site, leave them empty: nothing is sent while EMAIL_MODE=log.
EMAIL_USER=
EMAIL_PASSWORD=
EMAIL_MODE=log
```

After changing it, run `pm2 restart peer-tutor`. To check the settings and the database
connection without printing secrets, run this in `/srv/apps/peer-tutor/current`:

```sh
npx tsx scripts/check-production.ts
```

## Set up the test site (end of phase 2)

The steps are part 1 of `server-admin`'s [peer-tutor-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/peer-tutor-move.md). What they rely on
here:

- **Its own database** in the development Atlas project, `peer-tutor-next-dev-testsite`,
  reached by a database user that can't see the production project.
- **Placeholder data.** `/seed` is off on servers (they run in production mode), so the
  teacher runs `npx tsx scripts/seed.ts --developer <email>` in
  `/srv/apps/peer-tutor/current`. The seed refuses any database that isn't a development
  or test site database (see [data-model.md](data-model.md#seed-data-seed)). Run it again
  to start the data over.
- **`scripts/check-production.ts`** after the seed. Before it, an empty database shows
  PROBLEM lines (no admin, no indexes). On the test site, a warning that `EMAIL_MODE` is
  `log` is expected.

Team members get the roles they need for testing on the test site's User roles page. Its
data is all placeholder, so an admin role there exposes nothing real.

## Fixes to the legacy app during the port

1. The fix goes to `main` as usual.
2. Install it on the server the legacy app is on. Until it moves (part 2 of
   peer-tutor-move.md), that's the old development server, updated the way it always
   has been. Afterwards, it's `deploy peer-tutor-legacy` on `se-prod`. Its config has
   `AUTO=no`, so nothing installs by itself.
3. Merge `main` into `next-port`, and make the same change in the new app if it touches
   something the new app also has, such as a teacher in `courses.json` (see
   [README.md](README.md#decisions)).

## Cutover (phase 6)

The steps are part 3 of `server-admin`'s [peer-tutor-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/peer-tutor-move.md): days before, cutover
day, going back, and the cleanup two weeks later. **When:** the teacher decides, based on
the new team's progress. It happens after school, when no lunch period's attendance is in
progress.

**What stays untouched, so the teacher can switch back:** the legacy app's installed
version (only stopped) and the `test` database (the migration only reads it).

What it relies on here:

- **A rehearsal on `se-prod`** in `peer-tutor-rehearsal`, migrated from a laptop as in
  [phases.md](phases.md#phase-1--data-layer-seed-migration) task 7, checked against the
  checklists of phases 3–5.
- **The merge of `next-port` into `main`,** with `.github/workflows/build.yml` changed
  back to `branches: [main]` in the same PR, and the Build rule's target moved to `main`.
  Use **Create a merge commit**, not squash, so the phase commits stay in `main`'s
  history: the status table in [README.md](README.md#status) links to them.
- **`scripts/migrate-from-legacy.ts`** on `se-prod`, from `test` into `peer-tutor`, with
  the `--semester-start` date and `--developer`. Its verification must show 0 mismatches.
- **Reconciling days missed.** The migration report lists every tutor whose days missed
  change. The teacher compares them with the attendance sheet and fixes any wrong day on
  the Admin Attendance page.
- **A redirect** from `peertutordev.nnhsse.org` to `peertutor.nnhsse.org`, which
  `server-admin`'s `add-site` can't make yet.

After the merge, don't run `deploy peer-tutor-legacy`: the root of `main` is the Next.js
app. If the legacy app ever has to be reinstalled, its config needs `WORKDIR=legacy`.

### Releasing changes after cutover

1. A merge into `main` reaches the test site by itself. Try it there.
2. On `se-prod`, install that same build: `deploy peer-tutor build-N`.
3. If it misbehaves: `deploy --rollback peer-tutor`.

If a change needs a data fix, write it as a script in `scripts/`, try it on the test site,
and run it on `se-prod` from `/srv/apps/peer-tutor/current`.

### Cleanup (about two weeks later)

The server and `server-admin` cleanup is at the end of part 3 of
[peer-tutor-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/peer-tutor-move.md). The repo cleanup is in [phases.md](phases.md#phase-6--cutover-and-cleanup).
