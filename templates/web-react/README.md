# React + Vite

Edit [src/App.tsx](src/App.tsx) to change the screen. The browser and ViewKiln share this component.

- With Node.js and npm, run `npm install` once, then `npm run dev` or `npm run build` (writes `dist/`).
- With the full ViewKiln SDK, run `vk dev` for device preview or `vk build` for `dist-vk/`. These commands do not need npm install.

[viewkiln.config.json](viewkiln.config.json) selects the device entry and canvas. Import shared UI and styles from the component. Browser-only setup belongs in the Vite entry.

Keep [font terms](public/OFL.txt) and [software notices](public/NOTICES.txt) with redistributed assets. Vite copies both into the browser build. Include the relevant notices separately when shipping a device image.
