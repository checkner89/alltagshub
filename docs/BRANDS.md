# Brand images

Since Home Assistant 2026.3, custom integrations ship their icon and logo themselves. Alltagshub keeps them in `custom_components/haushalt_planer/brand/`:

| File | Size | Use |
|---|---|---|
| `icon.png`, `icon@2x.png` | 256 × 256, 512 × 512 | Square icon, transparent corners |
| `logo.png`, `logo@2x.png` | 128 px / 256 px high | Icon with wordmark for light backgrounds |
| `dark_logo.png`, `dark_logo@2x.png` | 128 px / 256 px high | Same with light wordmark for dark backgrounds |

Home Assistant shows them once Alltagshub is installed. For integrations listed in the Marketplace, brands.home-assistant.io reads the same folder from the latest release on its own. No pull request to home-assistant/brands is needed; its `custom_integrations` folder is legacy and being cleaned up.

Rebuild the files from `assets/alltagshub.svg` if the logo changes; do not edit them by hand.
