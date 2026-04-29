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

        this._icon = new St.Icon({
            style_class: 'system-status-icon',
        });
        this.add_child(this._icon);

        this._settings = new Gio.Settings({schema: NOTIF_SCHEMA});
        this._signalId = this._settings.connect(
            `changed::${NOTIF_KEY}`,
            () => this._updateIcon(),
        );
        this._updateIcon();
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
