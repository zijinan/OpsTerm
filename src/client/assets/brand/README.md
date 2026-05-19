# Brand Assets

These raster assets are original AI-generated candidates for the custom SSH operations client brand. They must not be treated as final trademarks until the product name, legal review, and icon export pipeline are complete.

| File | Purpose |
| --- | --- |
| `app-icon.png` | Candidate app icon mark for development builds and final icon exploration. |
| `app-icon-128.png` | Runtime window/about icon derivative generated from `app-icon.png`. |
| `tray-icon.png` | 32x32 runtime tray icon derivative generated from `app-icon.png`. |
| `tray-icon@2x.png` | 64x64 high-DPI tray icon derivative generated from `app-icon.png`. |
| `tray-icon@3x.png` | 96x96 high-DPI tray icon derivative generated from `app-icon.png`. |
| `splash-logo.png` | Candidate splash screen logo mark. Keep text separate and typeset with real fonts after the product name is chosen. |
| `empty-state.png` | Empty state illustration for no hosts, no transfers, or no search results. |
| `dashboard-server-nodes.png` | Dashboard server-node illustration for the operations overview. |
| `ssh-secure-connection.png` | SSH secure-connection illustration for host fingerprint and secure connection flows. |
| `dark-tech-background.png` | Low-contrast dark technology background texture. Use only at low opacity and never as the default terminal background. |
| `brand-assets-sheet.png` | Source contact sheet for traceability; do not use directly in app UI. |
| `app-logo-shell-v2.png` | First-stage Shell Frame logo used in the modern sidebar and runtime brand surfaces. |
| `dashboard-server-nodes-v2.png` | First-stage Dashboard hero illustration for server node and secure topology overview. |
| `ssh-secure-connection-v2.png` | First-stage SSH secure-connection illustration for health and security panels. |
| `empty-state-v2.png` | First-stage empty state illustration used by Dashboard cards. |
| `dark-tech-background-v2.png` | First-stage low-contrast Dashboard texture; never use as terminal background. |

Rules:

- Keep all assets original.
- Do not copy or approximate FinalShell, Electerm, Tabby, Termius, Warp, or other terminal app marks.
- Do not let illustrations reduce terminal readability.
- Do not load brand assets from remote URLs.

Build derivatives live under `build/brand/`:

- `icons-win.ico`: Windows installer/app icon, generated from project-owned brand art.
- `icons.icns`: macOS installer/app icon, generated from project-owned brand art.
- `icons-linux/*.png`: Linux icon set at 16, 24, 32, 48, 64, 128, 256, 512, and 1024.
- `appx/*.png`: Windows AppX logo resources generated from project-owned brand art.
