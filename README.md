# VHS Gallery

A personal photo store: every set of photos is a tape on a shelf.

| Part     | Built with                                                               | Folder    |
| -------- | ------------------------------------------------------------------------ | --------- |
| Client   | Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, TanStack Query, Zustand | `client/` |
| Server   | NestJS 11, Prisma 7, class-validator, Swagger                            | `server/` |
| Database | PostgreSQL 16                                                            |           |
| Design   | HTML prototypes and the brand book, open at `/design/index.html` | `client/public/design/` |

The browser only talks to the client, which forwards `/api/*` to the server.

## Development

Needs Node.js 24.15+ and Docker for the database.

```bash
cp server/.env.example server/.env    # set the password in both places
docker compose up -d postgres

cd server
npm install
npx prisma generate
npx prisma migrate deploy             # creates the tables
npm run start:dev                     # http://localhost:5107, Swagger at /api
```

```bash
cd client
npm install
cp .env.example .env
npm run dev                           # http://localhost:3000
```

| Command                              | Where    | What it does                                 |
| ------------------------------------ | -------- | -------------------------------------------- |
| `npm test`                           | both     | Unit tests                                   |
| `npm run test:e2e`                   | `server` | End-to-end tests in a database of their own  |
| `npm run lint`                       | both     | ESLint; on the server it also fixes files    |
| `npm run build`                      | both     | Production build                             |
| `npm run api:generate`               | `client` | Requests and types from the running server   |
| `npx prisma migrate dev --name name` | `server` | A migration after changing the schema        |

## Production

`docker-compose.prod.yml` builds and starts the whole site; tables are created
and updated on every start. It is made for [Coolify](https://coolify.io), which
deploys it from GitHub:

1. Add the repository, choose **Docker Compose** as the build pack and
   `/docker-compose.prod.yml` as the file.
2. Give the `client` service a domain with the port, such as
   `https://vhs.example.com:3000`. The port is inside the container; visitors
   open the site without it. The site needs HTTPS: without it nobody stays
   logged in.
3. Set the variables:

| Variable            | Required | What it is                                      |
| ------------------- | -------- | ----------------------------------------------- |
| `POSTGRES_PASSWORD` | yes      | Letters and digits; does not change afterwards  |
| `CLIENT_URL`        | yes      | Address of the site, for links in emails        |
| `SMTP_URL`          | no       | Without it a forgotten password stays forgotten |
| `MAIL_FROM`         | no       | Who the emails are from                         |
| `STORAGE_LIMIT_GB`  | no       | Space for each person, 5 by default             |

The database and the files live in the volumes `postgres_data` and `storage`.
Back up both, somewhere else than on the same server:

```bash
docker exec <postgres container> pg_dump -U vhs_user vhs_gallery > database.sql
docker exec <server container> tar -C /app -cf - storage > storage.tar
```

### A small free server

Coolify and the build need more memory than the free 1 GB machine of Oracle
Cloud has, so `deploy/oracle/` does without them:

- `main.tf` creates the network and the machine with Docker (`terraform apply`).
- After a push to `master` GitHub Actions builds the images.
- `update.sh` on the server fetches them every few minutes and restarts the site.
- Settings are in `deploy/oracle/.env` on the server: `SITE_DOMAIN`,
  `POSTGRES_PASSWORD` and the optional ones from the table above.
- `mail.sh` on the server sets up emails through a Gmail address with an
  [app password](https://myaccount.google.com/apppasswords). It sends a test
  letter before saving anything.

## Administrators

An administrator has the page `/admin`: who has an account and how much space
they take, more or less space for one person, an email, blocking and deleting.
Photos of other people are not shown there.

The right is given only by a command on the server, after registering:

```bash
npm run admin -- anna@example.com              # in server/
npm run admin -- anna@example.com off          # an ordinary member again
node dist/src/admin anna@example.com           # in the production container
```

## Good to know

- Photos and songs are kept in `server/storage/`, not in the database. Back up
  both. The folder and the limit per person are set in `server/.env`.
- Everyone chooses once where their photos and songs are kept: on the server or
  in the browser of their device (IndexedDB). The database has a record either
  way, and the limit is the same. Files on a device are only in that browser:
  other devices show the tapes without pictures, and clearing the data of the
  site erases them for good.
- Without `SMTP_URL` no emails are sent: in development the link for a new
  password is written to the server log.
- Deleted tapes, photos and songs can be brought back for an hour, then their
  files are erased.
- Photos: JPG, PNG and WebP up to 25 MB. Songs: up to 15 MB, 30 on a tape.
  Video is not supported yet.
- The styles in `client/src/styles/` come from the prototypes and use the same
  class names.

## Where things go

```
client/src/
  api/                fetcher and the generated requests
  app/                routes only, each one renders a page component
  components/pages/   one folder per page
  components/sections/  parts shared by pages
  components/ui/      buttons, fields, dialogs
  styles/             one file per screen, on top of app/globals.css
  hooks/ providers/ stores/ types/ utils/
server/
  prisma/             schema and migrations
  src/common/         shared code
  src/modules/        one folder per topic: module, controller, service, dto
  src/prisma/         database connection
  src/storage/        files of photos and songs
  storage/            the files themselves, not in git
  test/               end-to-end tests
client/public/design/  prototypes and the brand book
```
