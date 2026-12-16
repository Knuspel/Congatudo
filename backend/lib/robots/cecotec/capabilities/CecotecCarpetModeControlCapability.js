const CarpetModeControlCapability = require("../../../core/capabilities/CarpetModeControlCapability");
const { setCleanPreference } = require("../CecotecCleanPreference");

/**
 * @extends CarpetModeControlCapability<import("../CecotecCongaRobot")>
 */
class CecotecCarpetModeControlCapability extends CarpetModeControlCapability {
    /**
     * This function polls the current carpet mode state and stores the attributes in our robostate
     *
     * @abstract
     * @returns {Promise<boolean>}
     */
    async isEnabled() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        return this.robot.robot.device.config?.isCarpetModeEnabled || false;
    }

    /**
     * @abstract
     * @returns {Promise<void>}
     */
    async enable() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        await setCleanPreference(this.robot.robot, {
            carpetTurbo: true,
        });
    }

    /**
     * @abstract
     * @returns {Promise<void>}
     */
    async disable() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        await setCleanPreference(this.robot.robot, {
            carpetTurbo: false,
        });
    }
}

module.exports = CecotecCarpetModeControlCapability;
