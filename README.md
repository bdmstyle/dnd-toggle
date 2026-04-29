# dnd-toggle@bruno

GNOME Shell extension that adds a clickable Do Not Disturb toggle to the right side of the top panel. State is reflected by the icon (`notifications-symbolic` vs `notifications-disabled-symbolic`).

## How it works

Reads/writes `org.gnome.desktop.notifications.show-banners` via `Gio.Settings`. When `false`, banner notifications are suppressed — equivalent to GNOME's native Do Not Disturb. The button uses `vfunc_event` to intercept `BUTTON_PRESS` and toggle the boolean. A signal listener on the same key updates the icon when the value changes externally (e.g. from Quick Settings).

## Install (development)

The project lives at `~/Documents/code/js/extensions/dnd-toggle/`. Symlink it into the GNOME extensions dir so edits reflect without copying:

```bash
ln -snf ~/Documents/code/js/extensions/dnd-toggle ~/.local/share/gnome-shell/extensions/dnd-toggle@bruno
```

Add to enabled extensions and log out/in (Wayland can't reload the shell at runtime):

```bash
gsettings set org.gnome.shell enabled-extensions \
  "$(gsettings get org.gnome.shell enabled-extensions \
     | sed "s/]$/, 'dnd-toggle@bruno']/")"
```

## Compatibility

`shell-version`: `48`, `49`, `50`. Uses ES module syntax introduced in GNOME 45.

## Files

- `metadata.json` — extension manifest
- `extension.js` — entry point with `DndButton` (PanelMenu.Button subclass) and `DndToggleExtension` (Extension subclass)
