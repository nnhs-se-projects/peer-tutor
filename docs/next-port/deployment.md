# Servers, the test site and cutover

The software engineering apps are moving to two new AWS servers, `se-dev` and `se-prod`.
How they work is in the `server-admin` repo
([NNHSComputerScience/server-admin](https://github.com/NNHSComputerScience/server-admin)):
its README has the everyday commands, and its docs say how each server is built and how
the existing apps move. This page covers only what is specific to peer tutoring. Where
the two disagree about how the servers work, `server-admin` wins.

The short version:
- GitHub builds the app. The servers never run `next build`.
- `se-dev` checks for new builds every five minutes and installs them by itself.
- On `se-prod`, a teacher installs a build by hand with `deploy`.
- If a new version doesn't answer, `deploy` goes back to the previous one by itself.
- Run every command on a server as `ubuntu`. Never type `sudo pm2`.

## The three peer tutoring apps

| `server-admin` name | Server | Port | Address | Installed | Database |
| --- | --- | --- | --- | --- | --- |
| `peer-tutor-legacy` | `se-prod` | 8082 | `peertutordev.nnhsse.org` | by hand, from `main` | `test` (live) |
| `peer-tutor` (the test site) | `se-dev` | 8089 | `peertutornextdev.nnhsse.org` | by itself, after every merge | `peer-tutor-next-dev-testsite` (placeholder data) |
| `peer-tutor` (live, from cutover) | `se-prod` | 8089 | `peertutor.nnhsse.org` | by hand, a build already tried on the test site | `peer-tutor` |

- **`peer-tutor-legacy`** is today's Express app. `server-admin`'s
  [move-production.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/move-production.md)
  moves it from the old development server (pm2 name `peerTutorDev`) to `se-prod`, at
  the same address and port. It keeps serving leads and tutors until cutover.
- **The test site** runs the newest build of `next-port` (of `main` after cutover), with
  placeholder data. The team and the teacher try each merged feature there. Set it up at
  the end of phase 2, once sign-in works.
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

These two files are in `server-admin` (added 2026-12-23). They hold no secrets. Until
cutover, `deploy --status` on `se-prod` lists `peer-tutor` as NOT ANSWERING.

`apps/dev/peer-tutor.conf`:

```sh
# Peer tutor (Next.js): the test site, with placeholder data. Every merge is installed.
# Setup steps: docs/next-port/deployment.md in the peer-tutor repo.
KIND=next
REPO=nnhs-se-projects/peer-tutor
PORT=8089
DOMAIN=peertutornextdev.nnhsse.org
HEALTH=/login
SETTINGS=.env.production.local
EXTRA_ENV="TZ=America/Chicago"
AUTO=yes
```

`apps/prod/peer-tutor.conf`:

```sh
# Peer tutor (Next.js). It replaces peer-tutor-legacy at cutover; until then deploy --status
# shows it NOT ANSWERING. Install a build already tried on the development server:
#   deploy peer-tutor build-N
# Cutover steps: docs/next-port/deployment.md in the peer-tutor repo.
KIND=next
REPO=nnhs-se-projects/peer-tutor
PORT=8089
DOMAIN=peertutor.nnhsse.org
HEALTH=/login
SETTINGS=.env.production.local
EXTRA_ENV="TZ=America/Chicago"
AUTO=no
```

`TZ` only makes log timestamps read in Chicago time. The code never depends on it (see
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

**Before you start:** `se-dev` is finished (step 10 of `server-admin`'s
[server-setup.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/server-setup.md)),
and the school store's move has installed the `deploy --auto` line in `crontab`.

1. **A build.** On GitHub, the repo's Releases page shows a `build-N` from `next-port`
   that includes phase 2.
2. **DNS.** In DreamHost, add an **A** record for `peertutornextdev` with `se-dev`'s
   Elastic IP.
3. **Config.** On `se-dev`, run `git -C ~/server-admin pull` to get
   `apps/dev/peer-tutor.conf`.
4. **Database access.** In Atlas, open the **development** project. Under **Network
   Access**, add `se-dev`'s Elastic IP.
5. **Google sign-in.** Check that the new OAuth client lists
   `https://peertutornextdev.nnhsse.org/api/auth/callback/google` (see
   [README.md](README.md#answers-from-the-teacher-2026-12-22)).
6. **Settings.** On `se-dev`:

   ```sh
   mkdir -p /srv/apps/peer-tutor/shared
   nano /srv/apps/peer-tutor/shared/settings.env
   ```

   Use the template above, with a development project user and cluster,
   `peer-tutor-next-dev-testsite`, and `AUTH_URL=https://peertutornextdev.nnhsse.org`.
7. **Install and fill it.** `/seed` is turned off on servers, so load the placeholder
   data with the script instead, giving it your own email for the developer role:

   ```sh
   deploy peer-tutor
   cd /srv/apps/peer-tutor/current
   npx tsx scripts/check-production.ts
   npx tsx scripts/seed.ts --developer <your district email>
   ```

8. **Web address.** `add-site peer-tutor`. If DNS hasn't changed yet, it says so: wait a
   few minutes and run it again.
9. **Check it** at `https://peertutornextdev.nnhsse.org`:
   - [ ] Sign in as the developer: the leaderboard and the placeholder tutors appear.
   - [ ] A student account is given the student role.
   - [ ] Merge a small PR into `next-port`. Within about five minutes of its build
         finishing, `deploy --status` on `se-dev` shows the new commit.

Give team members the roles they need for testing on the test site's User roles page.
Its data is all placeholder, so an admin role there exposes nothing real.

To reset the test site's data, run `seed.ts` again. The seed refuses any database that
isn't a development or test site database (see
[data-model.md](data-model.md#seed-data-seed)).

## Fixes to the legacy app during the port

1. The fix goes to `main` as usual.
2. On `se-prod`, install it with `deploy peer-tutor-legacy`. Its config has `AUTO=no`,
   so nothing installs by itself.
3. Merge `main` into `next-port`, and make the same change in the new app if it touches
   something the new app also has, such as a teacher in `courses.json` (see
   [README.md](README.md#decisions)).

## Cutover (phase 6)

**When:** the teacher decides, based on the new team's progress. Do it **after school**,
when no lunch period's attendance is in progress.

**What stays untouched, so you can roll back:** the legacy app's installed version
(only stopped) and the `test` database (the migration only reads it).

### Days before

1. **DNS.** In DreamHost, add an **A** record for `peertutor` with `se-prod`'s Elastic
   IP. The name is new, so this changes nothing for current users.
2. **Config.** On `se-prod`, run `git -C ~/server-admin pull` to get
   `apps/prod/peer-tutor.conf`.
3. **Google sign-in.** Check that the OAuth client lists
   `https://peertutor.nnhsse.org/api/auth/callback/google`.
4. **Rehearse on `se-prod`** with a fresh real-data copy:
   1. From a laptop, the teacher runs the migration into `peer-tutor-rehearsal` (see
      [phases.md](phases.md#phase-1--data-layer-seed-migration), task 7).
   2. On `se-prod`, write `/srv/apps/peer-tutor/shared/settings.env` with the
      production database user, `peer-tutor-rehearsal`, the real email settings,
      `EMAIL_MODE=log` and `AUTH_URL=https://peertutor.nnhsse.org`.
   3. Run `deploy peer-tutor`, then `add-site peer-tutor`.
   4. At `https://peertutor.nnhsse.org`, work through the checklists of phases 3–5.
      Nothing entered there is kept: cutover migrates into a different database.
5. **Choose the `--semester-start` date** (see
   [README.md](README.md#answers-from-the-teacher-2026-12-22)).
6. **A redirect for the old address.** Check that `server-admin` can turn
   `peertutordev.nnhsse.org` into a redirect to `https://peertutor.nnhsse.org` (see
   [README.md](README.md#open-questions-for-the-teacher)).
7. Write the announcement: the new address, and that the old one forwards to it.

### Cutover day

1. **Merge `next-port` into `main`.** In the same PR, change the branch line in
   `.github/workflows/build.yml` back to `branches: [main]`. When the build is green, note
   its number on the Releases page (`build-N`). About five minutes later, the test site
   runs it. In the repo's rulesets, change the Build rule's target from `next-port` to
   `main`.
2. **Stop the legacy app.** First, write down the legacy leaderboard's top 3, and export
   the tutor table (its Absences column is legacy's days missed). Then, on `se-prod`:

   ```sh
   pm2 stop peer-tutor-legacy
   pm2 save
   ```

3. **Back up** the `test` database: an Atlas snapshot or `mongodump`.
4. **Install the build** on `se-prod`: `deploy peer-tutor build-N`.
5. **Migrate**, in `/srv/apps/peer-tutor/current`:

   ```sh
   npx tsx scripts/migrate-from-legacy.ts --from test --to peer-tutor --semester-start <date> --developer <your district email> --dry-run
   npx tsx scripts/migrate-from-legacy.ts --from test --to peer-tutor --semester-start <date> --developer <your district email>
   ```

   The script reads the cluster from `.env.production.local`, so the settings still
   naming `peer-tutor-rehearsal` doesn't matter. The verification must show 0
   mismatches. If an earlier attempt already wrote to `peer-tutor`, the script refuses:
   add `--force`.
6. **Switch the database.** In `settings.env`, change the database name in `MONGODB_URI`
   to `peer-tutor` and `EMAIL_MODE` to `send`. Then:

   ```sh
   pm2 restart peer-tutor
   npx tsx scripts/check-production.ts
   ```

7. **Smoke test** at `https://peertutor.nnhsse.org`:
   - [ ] sign in as a developer, a lead and a student
   - [ ] the leaderboard's top 3 matches what you wrote down in step 2
   - [ ] the tutor table's days missed match the export, except the tutors the migration
         report lists under "Days missed that change at cutover"
   - [ ] save attendance for one lunch period
   - [ ] claim a test request, and the email reaches the test account
8. **Reconcile days missed.** For each tutor in that list, compare the new number with
   the teacher's sheet. Where the sheet is right, fix that day's record on the Admin
   Attendance page; the number follows.
9. **Redirect the old address.** On `se-prod`, switch `peertutordev.nnhsse.org` to the
   redirect, and check that it lands on `https://peertutor.nnhsse.org`.
10. **Send the announcement.**

### Rollback

On `se-prod`:

```sh
pm2 stop peer-tutor
pm2 start peer-tutor-legacy
pm2 save
```

Then switch `peertutordev.nnhsse.org` from the redirect back to the legacy app. The
`test` database was never changed. Anything entered in the new app since cutover is lost, so re-enter real records
by hand.

After the merge, don't run `deploy peer-tutor-legacy`: the root of `main` is now the
Next.js app. If the legacy app ever has to be reinstalled, add `WORKDIR=legacy` to its
config first.

### Releasing changes after cutover

1. A merge into `main` reaches the test site by itself. Try it there.
2. On `se-prod`, install that same build: `deploy peer-tutor build-N`.
3. If it misbehaves: `deploy --rollback peer-tutor`.

If a change needs a data fix, write it as a script in `scripts/`, try it on the test site,
and run it on `se-prod` from `/srv/apps/peer-tutor/current`.

### Cleanup (about two weeks later)

On `se-prod`:

```sh
pm2 delete peer-tutor-legacy
pm2 save
rm -rf /srv/apps/peer-tutor-legacy
```

In `server-admin`, remove `apps/prod/peer-tutor-legacy.conf` and its row in the README's
app table, and change the `peer-tutor` row's server to plain "production". Keep the `peertutordev.nnhsse.org`
redirect until the end of the school year, then delete its nginx site and its DreamHost
record. The repo cleanup is in [phases.md](phases.md#phase-6--cutover-and-cleanup).
