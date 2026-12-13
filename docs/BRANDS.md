# Brand images for the Home Assistant catalog

`brands/custom_integrations/haushalt_planer/` holds the files the [home-assistant/brands](https://github.com/home-assistant/brands) repository expects for a custom integration:

| File | Size | Use |
|---|---|---|
| `icon.png`, `icon@2x.png` | 256 × 256, 512 × 512 | Square icon, transparent corners |
| `logo.png`, `logo@2x.png` | 128 px / 256 px high | Icon with wordmark for light backgrounds |
| `dark_logo.png`, `dark_logo@2x.png` | 128 px / 256 px high | Same with light wordmark for dark backgrounds |

The same files ship in `custom_components/haushalt_planer/brand/`, so Home Assistant shows them for local installs.

To get them into the catalog, fork home-assistant/brands, copy the folder to `custom_integrations/haushalt_planer/` and open a pull request. Rebuild the files from `assets/alltagshub.svg` if the logo changes; never edit them by hand.
