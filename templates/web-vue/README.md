# Vue + Vite

Edit [src/App.vue](src/App.vue) to change the screen. The browser and ViewKiln share this component.

- With Node.js and npm, run `npm install` once, then `npm run dev` or `npm run build` (writes `dist/`).
- With the full ViewKiln SDK, run `vk dev` for device preview or `vk build` for `dist-vk/`. These commands do not need npm install.

[viewkiln.config.json](viewkiln.config.json) selects the device entry and canvas. Import shared UI and styles from the component. Browser-only setup belongs in the Vite entry.

Keep [font terms](public/OFL.txt) and [software notices](public/NOTICES.txt) with redistributed assets. Vite copies both into the browser build. Include the relevant notices separately when shipping a device image.

Known issue with this starter: after installing local Vue dependencies, some CLI builds fail during project resolution with a nodeType error. For a device build use a clean project copy without node_modules.
