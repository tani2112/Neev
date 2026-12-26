# SiteVerse
See your entire project, live, in 3D.

Construction management demo for Neev. Use Node 24 and npm.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. Run `npm run build` to type-check and produce dist. Serve with `npx vite preview`.

## Demo guide
Choose Open demo and a role. The page-name button opens navigation. Settings switches roles and restores demo data. Use an HTTPS origin or localhost for UUIDs. Drag to orbit, right-drag to pan and scroll over the dashboard model to zoom. Use the layer icon to separate floors. Select All floors to return.

React, TypeScript, Vite and Tailwind power the interface. Zustand persists one browser's workspace. Hash routes support static hosting. Three Fiber loads on demand. A floor list handles browsers without WebGL2.

## Model and estimates
Projects scope site records, contractors, workers, tasks, materials, invoices and issues. Each project uses one five-level tower template. Floor progress averages tasks and overall progress weights all tasks equally. The inspector shows contractor-wide payments. Stock is on hand, usage is a separate recorded total. Requests do not add stock. Dependency links and milestones are for tracking only.

The slider interpolates earlier progress from task start and uses planned percentages as a lower bound for future dates. Status colours describe current risk. These are simulations without historical snapshots. The forecast extrapolates individual rates assuming parallel work and proportional crew scaling. Budget estimates divide paid invoices by the overall completion fraction. Contractor scores average the three entered ratings.

Studio uses a top-down plan with one movable furniture item per room. Prices assume 20 square metres. Approval locks that room, requests flooring and schedules installation. Use reset to repeat.

Local demo roles provide different interfaces without secure authentication. No server, sync or backup. Keep photos small to avoid localStorage limits. Reset replaces local changes.

[Three-minute walkthrough](DEMO.md)
