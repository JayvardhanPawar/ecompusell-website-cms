# ecompusell.com developer handover

This source package contains the CWC public website and its Website Studio CMS. It was prepared from commit `47260aa84ebe3edc94ef0edf5157b1f05b3bb03e` on the existing private repository's `staging` branch. The owner controls GitHub and Hostinger. Use your own GitHub account and take responsibility for coding, testing, committing, pushing, and verifying each website release.

## 1. Understand the source

| Path | Responsibility |
| --- | --- |
| `website/app/` | Next.js pages and route handlers, including `/admin`, product pages, Support, Warranty, and form APIs |
| `website/components/cwc/` | Public website components for the homepage, products, support, footer, and maps |
| `website/components/cms/` | Website Studio editor and rendering of published CMS content |
| `website/lib/cms/` | CMS content, authentication, validation, persistence, warranty, and download logic |
| `website/lib/service-centres.json` | Public service-centre directory, including approved call links |
| `website/public/` | Public images, branding, and static assets |
| `website/db/mysql.sql` and `website/db/migrations/` | Website and CMS MySQL schema and migrations |
| `website/scripts/` | Website migrations, first CMS admin setup, app startup, and queued ticket delivery |
| `packages/runtime/` | Shared runtime code used by the website for MySQL, private file storage, and request handling |
| `scripts/` and `pnpm-*` | Root pnpm workspace and Hostinger build and packaging, including the standalone `server.js` |

Check Website Studio first for changes to published copy, media, and product content. Published CMS content is stored in MySQL and may override defaults in the source. Change the source for templates, layouts, behavior, validation, and new features. Test the result with representative CMS content.

The standalone build includes the Website + CMS application and its runtime. The independent Service Hub app, its dependencies, and its tests are outside this package. The website retains its existing integration code for complaint and support ticket delivery to Service Hub. Keep that endpoint and queue behavior in place until the owner decides how Service Hub will be managed. Keep outbound email and live integrations disabled in your development environment.

## 2. Run Website + CMS locally

Install Node.js 24.x and pnpm 11.25.0. Work from the repository root so pnpm can link `@cwc/runtime`.

```sh
node --version
pnpm --version
pnpm install --frozen-lockfile
cp website/configuration.env.example website/.env
```

Create a disposable local MySQL database and a local database user. Set `CWC_ENVIRONMENT=local`, `APP_URL` to the exact local origin, and the database values in `website/.env`. Use a private writable absolute `UPLOAD_ROOT` outside the repo. Clear the example `CWC_HUB_WEBHOOK_URL` and leave `EMAIL_ENABLED=false`. Use sample data for development. Keep `.env`, passwords, API keys, private uploads, customer records, and database backups outside Git.

```sh
pnpm --dir website db:migrate
pnpm --dir website dev
```

The public site normally opens at `http://127.0.0.1:3000`. For CMS login testing, run the local site over HTTPS because the CMS uses secure cookies. Set `APP_URL=https://localhost:3000` and restart using `pnpm --dir website exec next dev --experimental-https --hostname localhost`. For a fresh local database, provision a CMS admin using `pnpm --dir website admin:setup` and the temporary `BOOTSTRAP_*` values from the environment template. Remove those values after setup and change the temporary password at first login. Open `/admin` to test sign-in, editing, publishing, and persistence.

## 3. Validate each change

From the repository root, run:

```sh
pnpm test
pnpm check
pnpm build
```

The GitHub Actions workflow also runs the website's MySQL integration test against a disposable schema. To run it locally, use a fresh database named `cwc_test_*`, set `WEBSITE_TEST_DB` to that schema, and provide test-only database connection values. Set `CWC_ENVIRONMENT=local`, then run `pnpm test:mysql`. Use the same hostname in `APP_URL` and test requests. Test database credentials must have permissions only for the disposable database.

For a schema change, add a new SQL migration and test it before release. Applied migrations are checksummed. Back up the website database separately and coordinate any production migration with the owner. A Git backup covers code and history. MySQL and private uploaded files have their own backups.

## 4. Keep the GitHub repository private

The current repository is [nikdesign1623-dotcom/cwc](https://github.com/nikdesign1623-dotcom/cwc). Hostinger currently deploys its `staging` branch to the **live** ecompusell.com domain. Treat a push or merge into that branch as a production release. Work on your own `feature/...` branch and use local testing or an isolated preview before merging.

**Confirm the source separation before inviting the developer.** The current repository contains Service Hub in its history and on other branches. Deleting the folder in a new commit changes that branch's current files. A collaborator can still access the old repository history and other branches. Keep the current repository owner-only if the developer should receive Website + CMS only.

The package gives the developer the Website + CMS files without Git history. The owner needs to approve how the private Git cutover will work before granting access:

- If keeping the existing GitHub repository is mandatory, coordinate an owner-approved plan covering its branches, tags, retained history, and any Hostinger apps that still use it. Export and retain a private owner-only Service Hub backup first. Check whether `service.ecompusell.com` uses this repository, and preserve its source and deployment path before removing anything. A folder-deletion commit alone cannot meet the access restriction.
- If the owner later approves a separate private GitHub repository, initialize it with this clean package under the owner's account, establish `staging`, invite the developer using their own GitHub account, and approve the Hostinger website cutover separately. Keep Service Hub and old history with the owner.

Once the approved Website + CMS repository is ready, the owner can invite the developer via **Settings → Collaborators**. Keep repository visibility **Private** and use individual GitHub and Hostinger access. Share CMS login and any necessary hosting access separately through the owner's approved channel.

[GitHub collaborator access](https://docs.github.com/en/repositories/creating-and-managing-repositories/access-to-repositories) · [GitHub guidance on old commits and history](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)

## 5. Publish a website release

From a clone of the approved private Website + CMS repository:

```sh
git switch staging
git pull --ff-only origin staging
git switch -c feature/update-website
# Edit, test, and build the site.
git add <files-you-changed>
git diff --cached
git commit -m "Describe the website change"
git push -u origin feature/update-website
```

Open a pull request with **base `staging`**. Before merging, check the changes, confirm CI passes, and record the last successful production commit. Merge once the release is ready. Update Git for every source change so Hostinger can reproduce and roll back the deployment.

In Hostinger hPanel, open **Websites → ecompusell.com → Deployments**. Confirm the newest deployment uses the merged commit on `staging`, reaches **Completed**, and becomes **Current**. Keep the website's existing Next.js and Node.js 24.x setup, repository-root directory `./`, and custom build settings. The root `pnpm build` command packages `website/.next/standalone/server.js` for Hostinger. Compare the current hPanel settings before a cutover. Keep the existing website environment variables, MySQL database, persistent uploads, and domain configuration.

After deployment, test the homepage, Products, Contact, Support, Service Centres, Drivers, Warranty, and CMS sign-in. Check the exact deployed change as a visitor and verify CMS functionality with an authorized test account. Use the staging test environment for submission and publishing tests that create records or send notifications.

If the deployment fails, open its build log and use the first failing step to diagnose the issue. If a release breaks the live site, restore the previous successful website deployment in hPanel, then revert the faulty Git commit through a PR so source and hosting are aligned. Treat any database rollback as a separate change. Send the owner the commit link, deployment status, pages checked, and any open issue.

[Hostinger GitHub deployment settings](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) · [Hostinger redeployment and rollback](https://www.hostinger.com/support/how-to-redeploy-a-node-js-application/)
