const Quirk = require("../../core/Quirk");
const { DeviceVoice } = require("@congatudo/core");
const { StatusStateAttribute } = require("../../entities/state/attributes");

class CecotecQuirkFactory {
    /**
     * @param {object} options
     * @param {import("./CecotecCongaRobot")} options.robot
     */
    constructor(options) {
        this.robot = options.robot;
    }

    /**
     * @param {string} id
     * @returns {import("../../core/Quirk")}
     */
    getQuirk(id) {
        switch (id) {
            case CecotecQuirkFactory.KNOWN_QUIRKS.ECO_MODE:
                return this.createCleanPreferenceQuirk({
                    id: id,
                    title: "Eco mode",
                    description: "Reduce suction power to save battery and increase runtime.",
                    configKey: "isEcoModeEnabled",
                    requestKey: "ecoMode",
                });
            case CecotecQuirkFactory.KNOWN_QUIRKS.REPEAT_CLEAN:
                return this.createCleanPreferenceQuirk({
                    id: id,
                    title: "Repeat clean",
                    description: "Clean every area twice during a single cleanup.",
                    configKey: "isRepeatCleanEnabled",
                    requestKey: "repeatClean",
                });
            case CecotecQuirkFactory.KNOWN_QUIRKS.CLEAN_BROKEN:
                return this.createCleanPreferenceQuirk({
                    id: id,
                    title: "Clean broken areas",
                    description: "Let the robot perform an additional pass over areas it considers not fully cleaned.",
                    configKey: "isBrokenCleanEnabled",
                    requestKey: "cleanBroken",
                });
            case CecotecQuirkFactory.KNOWN_QUIRKS.VOICE:
                return this.createVoiceQuirk();
            default:
                throw new Error(`Unknown quirk with ID ${id}`);
        }
    }

    /**
     * @param {object} options
     * @param {string} options.id
     * @param {string} options.title
     * @param {string} options.description
     * @param {string} options.configKey
     * @param {string} options.requestKey
     * @returns {import("../../core/Quirk")}
     */
    createCleanPreferenceQuirk(options) {
        return new Quirk({
            id: options.id,
            title: options.title,
            description: options.description,
            options: ["on", "off"],
            getter: async () => {
                return this.robot.robot?.device.config?.[options.configKey] ? "on" : "off";
            },
            setter: async (value) => {
                const enabled = this.parseOnOff(value);

                if (!this.robot.robot) {
                    throw new Error("There is no robot connected to server");
                }

                this.assertRobotIsIdle();

                const config = this.robot.robot.device.config;
                const payload = {
                    [options.requestKey]: enabled,
                };

                if (config) {
                    /*
                        Some firmwares treat omitted clean-preference fields as "reset to default".
                        Send the full current preference set so changing one quirk cannot alter another.
                     */
                    Object.assign(payload, {
                        ecoMode: config.isEcoModeEnabled,
                        repeatClean: config.isRepeatCleanEnabled,
                        cleanBroken: config.isBrokenCleanEnabled,
                        carpetTurbo: config.isCarpetModeEnabled,
                        historyMap: config.isHistoryMapEnabled,
                    });
                    payload[options.requestKey] = enabled;
                }

                await this.robot.robot.sendRecv(
                    "USER_SET_DEVICE_CLEANPREFERENCE_REQ",
                    "USER_SET_DEVICE_CLEANPREFERENCE_RSP",
                    payload
                );

                this.updateConfig({
                    [options.configKey]: enabled,
                });
            },
        });
    }

    /**
     * @returns {import("../../core/Quirk")}
     */
    createVoiceQuirk() {
        return new Quirk({
            id: CecotecQuirkFactory.KNOWN_QUIRKS.VOICE,
            title: "Voice prompts",
            description: "Enable or disable spoken status messages. The configured volume is preserved.",
            options: ["on", "off"],
            getter: async () => {
                return this.robot.robot?.device.config?.voice?.isEnabled ? "on" : "off";
            },
            setter: async (value) => {
                const enabled = this.parseOnOff(value);

                if (!this.robot.robot) {
                    throw new Error("There is no robot connected to server");
                }

                const currentVolume = this.robot.robot.device.config?.voice?.volume;

                await this.robot.robot.setVoice(new DeviceVoice({
                    isEnabled: enabled,
                    volume: currentVolume > 0 ? currentVolume : 50,
                }));
            },
        });
    }

    assertRobotIsIdle() {
        const status = this.robot.state.getFirstMatchingAttributeByConstructor(StatusStateAttribute);

        if (
            status &&
            ![
                StatusStateAttribute.VALUE.IDLE,
                StatusStateAttribute.VALUE.DOCKED,
                StatusStateAttribute.VALUE.PAUSED,
                StatusStateAttribute.VALUE.ERROR,
            ].includes(status.value)
        ) {
            throw new Error("Cannot change clean preferences while the robot is busy");
        }
    }

    /**
     * @param {string} value
     * @returns {boolean}
     */
    parseOnOff(value) {
        switch (value) {
            case "on":
                return true;
            case "off":
                return false;
            default:
                throw new Error(`Received invalid value ${value}`);
        }
    }

    /**
     * @param {object} patch
     */
    updateConfig(patch) {
        const config = this.robot.robot?.device.config;

        if (config) {
            this.robot.robot.device.updateConfig(config.clone(patch));
        }
    }
}

CecotecQuirkFactory.KNOWN_QUIRKS = Object.freeze({
    ECO_MODE: "eco_mode",
    REPEAT_CLEAN: "repeat_clean",
    CLEAN_BROKEN: "clean_broken",
    VOICE: "voice",
});

module.exports = CecotecQuirkFactory;
