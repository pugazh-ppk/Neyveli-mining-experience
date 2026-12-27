# Neyveli Mining Experience

An interactive 3D website about the open-cast lignite mines at Neyveli, Tamil Nadu. React and Three.js in front, Node.js and Express behind.

This is an independent educational project. It is not made, approved or operated by NLC India Limited, and it shows no live data from the mines.

## Run it on Windows with VS Code

You need [Node.js](https://nodejs.org) 20.19 or newer (the LTS version is fine) and VS Code.

1. Get the project: run `git clone https://github.com/pugazh-ppk/Neyveli-mining-experience.git`, or download the ZIP from GitHub (**Code > Download ZIP**) and extract it. In VS Code choose **File > Open Folder** and pick the project folder.
2. Open the terminal with **Terminal > New Terminal** and run:

```powershell
node -v
npm run setup
copy server\.env.example server\.env
copy client\.env.example client\.env
npm run dev
```

3. Open http://localhost:5173. The API runs at http://localhost:4000/api/health.

4.Live link:https://neyveli-mining-experience.onrender.com

Press `Ctrl+C` in the terminal to stop both.

If PowerShell says that running scripts is disabled, run this once, then try again:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

On macOS or Linux the commands are the same, with `cp` in place of `copy` and `/` in place of `\`.

## Commands

Run these in the project folder.

| Command | What it does |
|---|---|
| `npm run setup` | Installs everything for the root, server and client |
| `npm run dev` | Starts the API and the site, both reloading as you edit |
| `npm test` | Tests the API |
| `npm run build` | Builds the site into `client/dist` |
| `npm start` | Starts the API. It also serves the built site when `CLIENT_DIST` is set |
| `npm run build:static` | Builds a version into `client/dist-static` that needs no server. The API's answers are saved as files |
| `npm run photos` | Downloads the photographs and writes their credits. Only needed if you change the list |
| `npm run stills` | Renders the illustrative pictures again. Needs `npm run dev` running, and Playwright with Chromium installed |

## Folders

```
neyveli-mining-experience/
  package.json            commands for the whole project
  ASSETS.md               every photograph: author, licence, original URL
  client/                 React site (Vite)
    index.html
    vite.config.js
    .env.example
    public/photos/        photographs from Wikimedia Commons
    public/stills/        pictures rendered from our own 3D scene
    src/
      App.jsx             page order, shared data
      components/         one file for each section of the page
      lib/                API client, shared state, scroll choreography
      styles/             base.css, sections.css
      world/              the 3D mine
        terrain.js        the shape of the pit: one function drives ground, roads and geology
        materials.js      sky, haze, rock layers, machine paint (all generated)
        kit.js            building parts: trusses, crawlers, railings
        machines.js       excavator, spreader, stacker, truck, drill rig, power station
        conveyor.js       belts with moving loads
        build.js          puts the mine together
        views.js          camera positions, zones and markers
        MineScene.jsx     camera, light, geology cut, effects
        Air.jsx           dust and steam
        Preview.jsx       the turntable on the machine cards
  server/                 Express API
    .env.example
    src/
      index.js, app.js, config.js
      routes/api.js
      repositories/       the only code that knows where data is stored
      data/               seed data, with a source for each figure
      middleware/errors.js
    test/api.test.js
  tools/                  photo downloader, still renderer, static export
```

## API

| Endpoint | Returns |
|---|---|
| `GET /api/mines` | Company, region, geology, mines, power stations |
| `GET /api/machinery` | Five machines, their parts and known facts |
| `GET /api/mining-process` | The six stages |
| `GET /api/statistics` | Published figures, and a separate block marked as demo data |
| `GET /api/gallery` | Photographs with author, licence and source. Takes `?subject=` |

Also `GET /api/mines/:id`, `GET /api/machinery/:id` and `GET /api/health`.

Every answer has the form `{ data, sources }`. `sources` holds the title and address of each document that `data` cites.

**Moving to a database.** Routes call functions such as `repository.mines()`. Write a new repository with the same functions that reads from your database, and pass it to `createApp` in `server/src/index.js`. The routes and the site stay as they are.

## Put it online

### One host for both (simplest)

Works on any Node.js host, such as Render, Railway or a virtual server.

- Build command: `npm run setup && npm run build`
- Start command: `npm start`
- Environment variables: `NODE_ENV=production` and `CLIENT_DIST=../client/dist`

Most hosts set `PORT` themselves. To try this setup on Windows first:

```powershell
npm run build
$env:NODE_ENV="production"; $env:CLIENT_DIST="../client/dist"; npm start
```

Then open http://localhost:4000.

### Site and API on separate hosts

1. **API**, on a Node.js host: root folder `server`, build command `npm install`, start command `npm start`. Set `NODE_ENV=production` and `CORS_ORIGINS=https://your-site-address`.
2. **Site**, on Vercel, Netlify or Cloudflare Pages: root folder `client`, build command `npm run build`, output folder `dist`. Set `VITE_API_URL=https://your-api-address` before building, because it is written into the files at build time.

### No server at all

Run `npm run build:static` and upload the contents of `client/dist-static` to any static host.

## Picture quality and slow devices

The site picks low, medium or high detail from the device, and lowers the resolution if frames are slow. Visitors can change it in the explorer. To force a level while testing, add `?quality=low`, `medium` or `high` to the address.

The 3D code loads after the page, and stops drawing when no 3D section is on screen. Without WebGL the site shows pictures instead and everything else still works. With reduced motion turned on in the system settings, the camera and machines hold still. There is no sound.

## What is real and what is not

- **Photographs** are real and credited. `ASSETS.md` lists each one. Where we found no openly licensed photograph, the site shows a picture of our own 3D model and labels it.
- **The 3D mine and machines** are illustrative. No openly licensed models of Neyveli's machines were found, so they are built in code from the general form of such machines. Sizes, layout and the position of the rock layers are simplified. They are not survey data or manufacturer models. NLC's own excavator in the Mine II photograph is dark green; ours are yellow.
- **Figures** carry their sources. They were collected from search extracts of those documents in December 2026, not by reading every document in full. Check them against the originals before you use them in anything official.
- **Mine capacities** follow NLC's 2025 presentation (8, 7 and 13 million tonnes a year). A 2025 audit report gives 4 for Mine IA, and older documents give other values.
- **The shift chart** is made up, and is labelled as demo data on the page and in the API.
- The site links to sources and OpenStreetMap but loads nothing from other websites.
