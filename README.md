# Neev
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

Studio offers a rotatable 3D review and a floor plan with one movable furniture item per room. Prices assume 20 square metres. Client approval locks that room, requests flooring, schedules installation and adds a pending invoice. The invoice only affects paid spending once set to Paid. Use reset to repeat.

Local demo roles provide different interfaces without secure authentication. No server, sync or backup. Keep photos small to avoid localStorage limits. Reset replaces local changes.

[Three-minute walkthrough](DEMO.md)

## Site Operations

[Open Site Operations](https://neev-build.duskymarshmallow512.chatgpt.site/#/Operations) or use **Site Operations** on the landing page or the Overview dashboard. **Overview** in the new screen returns to the existing floor view. Opening a direct operations link with no previously selected role uses the manager demo. Existing role selections carry over.

Choose an area on the model, the mini-map or the detail card's menu. Drag or use the directional pad and zoom buttons to change the framing. Visit opens an orbitable close-up. Drag horizontally there to rotate. With WebGL unavailable the same controls pan and zoom the baked view. Bookmarks are local to the current project and browser. QR links share the area name and use the recipient's local demo records.

Each project's operations screen uses the same 8,500 sq ft, 12-unit architectural template. Palm Heights has example owner, permit and manager information. Floor tasks map to West Wing (1), Entrance Gallery (2), Central Courtyard (3), Garden Library (4) and East Workstations (5). Costs allocate the existing budget by area. The project score averages the contractor ratings. Landscape ratings and usable space are illustrative plan inputs. Readiness follows task progress. Utilisation counts usable space in zones where work has started. The date controls model past activity by assuming steady progress from task start. There is no live sensor feed.

See [asset provenance and build instructions](art/README.md) for the original local GLB, PBR surfaces and lighting bake.

## Everyday actions

Managers can select **Plan work** from Overview, Tasks or the + menu in Site Operations to assign tasks, set dates, specify materials and adjust the project budget. Managers and contractors use **Site update** to submit progress, check attendance, subtract stock and flag an issue in a single save. **Activity** shows changes to the current project from the latest 100 saved events in this browser.

Updated records feed the floor colours, site readiness, stock warnings, cost estimates and reports. Future delays are estimated from the current rate of work. Over-budget invoices include pending commitments. The dashboard still shows paid amounts separately.

The landing page assembles floors on scroll. Slower transitions and animation effects respect the browser's reduced-motion setting.
