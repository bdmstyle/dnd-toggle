import GObject from 'gi://GObject';
import St from 'gi://St';
import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const NOTIF_SCHEMA = 'org.gnome.desktop.notifications';
const NOTIF_KEY = 'show-banners';

const DndButton = GObject.registerClass(
class DndButton extends PanelMenu.Button {
    _init() {
        super._init(0.0, 'DND Toggle', true);

        const box = new St.BoxLayout({
            style_class: 'panel-status-indicators-box',
            x_expand: false,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this.add_child(box);

        this._icon = new St.Icon({
            style_class: 'system-status-icon',
        });
        box.add_child(this._icon);

        this._badge = new St.Label({
            style_class: 'dnd-toggle-badge',
            text: '',
            visible: false,
            y_align: Clutter.ActorAlign.CENTER,
        });
        box.add_child(this._badge);

        this._settings = new Gio.Settings({schema: NOTIF_SCHEMA});
        this._signalId = this._settings.connect(
            `changed::${NOTIF_KEY}`,
            () => this._updateIcon(),
        );
        this._updateIcon();

        this._count = 0;
        this._sourceTracking = new Map();

        const tray = Main.messageTray;
        this._sourceAddedId = tray.connect('source-added',
            (_t, source) => this._trackSource(source));
        this._sourceRemovedId = tray.connect('source-removed',
            (_t, source) => this._untrackSource(source));
        for (const source of tray.getSources())
            this._trackSource(source);

        const dateMenu = Main.panel.statusArea.dateMenu;
        if (dateMenu && dateMenu.menu) {
            this._dateMenuId = dateMenu.menu.connect('open-state-changed',
                (_m, open) => {
                    if (open && this._count > 0) {
                        this._count = 0;
                        this._updateBadge();
                    }
                });
        }
    }

    vfunc_event(event) {
        const t = event.type();
        if (t === Clutter.EventType.BUTTON_PRESS || t === Clutter.EventType.TOUCH_BEGIN) {
            const banners = this._settings.get_boolean(NOTIF_KEY);
            this._settings.set_boolean(NOTIF_KEY, !banners);
            return Clutter.EVENT_STOP;
        }
        return Clutter.EVENT_PROPAGATE;
    }

    _trackSource(source) {
        if (this._sourceTracking.has(source))
            return;
        const addedId = source.connect('notification-added', (_s, n) => {
            this._count++;
            console.log(`[dnd-toggle] +1 (count=${this._count}): ${n?.title}`);
            this._updateBadge();
        });
        const removedId = source.connect('notification-removed', (_s, n) => {
            if (this._count > 0) {
                this._count--;
                console.log(`[dnd-toggle] -1 (count=${this._count}): ${n?.title}`);
                this._updateBadge();
            }
        });
        this._sourceTracking.set(source, {addedId, removedId});
    }

    _untrackSource(source) {
        const ids = this._sourceTracking.get(source);
        if (ids) {
            try { source.disconnect(ids.addedId); } catch (_e) {}
            try { source.disconnect(ids.removedId); } catch (_e) {}
            this._sourceTracking.delete(source);
        }
    }

    _updateBadge() {
        if (this._count > 0) {
            this._badge.text = this._count > 99 ? '99+' : String(this._count);
            this._badge.visible = true;
            console.log(`[dnd-toggle] badge -> visible=${this._badge.visible} text="${this._badge.text}"`);
        } else {
            this._badge.visible = false;
            console.log(`[dnd-toggle] badge -> hidden`);
        }
    }

    _updateIcon() {
        const dndOn = !this._settings.get_boolean(NOTIF_KEY);
        this._icon.icon_name = dndOn
            ? 'notifications-disabled-symbolic'
            : 'notifications-symbolic';
    }

    destroy() {
        if (this._signalId) {
            this._settings.disconnect(this._signalId);
            this._signalId = null;
        }
        if (this._sourceAddedId) {
            Main.messageTray.disconnect(this._sourceAddedId);
            this._sourceAddedId = null;
        }
        if (this._sourceRemovedId) {
            Main.messageTray.disconnect(this._sourceRemovedId);
            this._sourceRemovedId = null;
        }
        for (const [source, ids] of this._sourceTracking) {
            try { source.disconnect(ids.addedId); } catch (_e) {}
            try { source.disconnect(ids.removedId); } catch (_e) {}
        }
        this._sourceTracking.clear();
        if (this._dateMenuId) {
            Main.panel.statusArea.dateMenu.menu.disconnect(this._dateMenuId);
            this._dateMenuId = null;
        }
        super.destroy();
    }
});

export default class DndToggleExtension extends Extension {
    enable() {
        this._button = new DndButton();
        Main.panel.addToStatusArea('dnd-toggle', this._button, 0, 'right');
    }

    disable() {
        if (this._button) {
            this._button.destroy();
            this._button = null;
        }
    }
}
