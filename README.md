# Backend Image Zoom

Backend Image Zoom is an Odoo 19 Community Edition module that adds an interactive zoom overlay for backend images in Form and Kanban views.

## Overview

This module improves image inspection inside the Odoo backend without changing standard image widgets. Users can click an image, open a dedicated overlay, zoom in or out, reset the view, and pan the image when needed.

The module is especially useful for product pictures, placeholders, QR-related images, internal documents, and any operational workflow where image details matter.

## Visual Preview

Main overlay preview:

![Backend Image Zoom overlay](static/description/overview.svg)

Settings preview:

![Backend Image Zoom settings](static/description/settings.svg)

Feature highlights:

![Interactive Overlay](static/description/interactive_overlay.svg)

![Form and Kanban Support](static/description/form_kanban_support.svg)

![Practical Controls](static/description/practical_controls.svg)

![Optional Pan](static/description/optional_pan.svg)

![Model Restriction](static/description/model_restriction.svg)

![Admin Friendly](static/description/admin_friendly.svg)

## Functional Analysis

Backend Image Zoom works as a lightweight UI enhancement on top of standard Odoo backend views. A JavaScript layer listens for clicks on image elements rendered in supported views and opens a controlled overlay interface. The overlay reads its behavior from system settings, so administrators can enable or disable the feature globally, restrict it to Form or Kanban views, and optionally whitelist specific models.

The implementation does not alter business data. It only extends the user experience around existing image fields through frontend assets and configurable backend parameters stored in `ir.config_parameter`.

## Features

- Click-to-open zoom overlay for backend images.
- Support for Form and Kanban views.
- Toolbar controls for zoom in, zoom out, reset, and close.
- Mouse wheel zoom support.
- Optional pan and drag behavior.
- Configurable initial zoom level.
- Configurable maximum zoom level.
- Configurable zoom step.
- Per-view enablement for Form and Kanban.
- Optional model restriction through searchable model tags in settings.
- Non-intrusive integration with standard Odoo image widgets.

## Configuration

Open `Settings > General Settings > Backend Image Zoom`.

Available options:

- `Enable Backend Image Zoom`: global enable or disable switch.
- `Initial Zoom Level`: zoom level applied when the overlay opens.
- `Maximum Zoom Level`: upper zoom limit.
- `Zoom Step`: increment applied by buttons and mouse wheel.
- `Enable Image Dragging`: enables pan behavior on zoomed images.
- `Enable in Form`: activates zoom in Form views.
- `Enable in Kanban`: activates zoom in Kanban views.
- `Allowed Models`: optional whitelist of models; leave empty to allow all models.

Validation rules:

- Initial zoom must be greater than or equal to `1.0`.
- Maximum zoom must be greater than or equal to the initial zoom.
- Zoom step must be greater than `0`.

## Installation

1. Copy the `bknd_imagezoom` module into your Odoo addons path.
2. Restart Odoo or reload the module list in your development environment.
3. Update the Apps list.
4. Search for `Backend Image Zoom` in the Apps menu.
5. Install the module.
6. Open General Settings and configure the module if needed.

For Docker-based environments, make sure the module directory is mounted into the Odoo container and included in the configured addons path before updating the apps list.

## Usage

### For end users

1. Open a backend Form or Kanban view containing an image.
2. Click the image.
3. Use the overlay controls to zoom in, zoom out, reset, or close.
4. If pan is enabled, drag the image while zoomed in.
5. Click outside the dialog or use the close button to exit.

### For administrators

1. Open General Settings.
2. Configure zoom parameters.
3. Decide whether the feature should run in Form views, Kanban views, or both.
4. Optionally restrict the feature to selected models.
5. Save the settings.

## Troubleshooting

### Zoom does not open

- Verify that the module is installed.
- Check that `Enable Backend Image Zoom` is active.
- Check that the current view type is enabled.
- If `Allowed Models` is configured, verify that the current model is included.
- Hard refresh the browser to reload backend assets.

### Settings changes are not reflected

- Save the settings again.
- Clear browser cache and perform a hard refresh.
- Restart Odoo if assets were cached aggressively in the environment.

### Zoom works in one view but not in another

- Confirm that the correct toggle is active for `Form` or `Kanban`.
- Check whether the affected model is restricted by configuration.

### Pan does not work

- Verify that `Enable Image Dragging` is enabled.
- Pan is only useful once the image is zoomed beyond its base visible state.

## Development Notes

- Backend settings are managed in `models/res_config_settings.py`.
- Settings UI is defined in `views/res_config_settings_views.xml`.
- Default parameters are loaded through `data/ir_config_parameter_data.xml`.
- Overlay behavior is implemented in `static/src/js/image_zoom.js`.
- Styling is implemented in `static/src/scss/image_zoom.scss`.
- Runtime configuration is exposed through the JSON route `/bknd_imagezoom/config`.

This repository can be published as a standalone public module repository because the module is self-contained inside the `bknd_imagezoom` folder.

## License

This module is distributed under the LGPL-3 license.

## Author and Maintainer

Walter Tosolini - https://www.tosolini.info