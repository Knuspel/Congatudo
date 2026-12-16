const PersistentMapControlCapability = require("../../../core/capabilities/PersistentMapControlCapability");
const { setCleanPreference } = require("../CecotecCleanPreference");

/**
 * @extends PersistentMapControlCapability<import("../CecotecCongaRobot")>
 */
class CecotecPersistentMapControlCapability extends PersistentMapControlCapability {
    /**
     * @returns {Promise<boolean>}
     */
    async isEnabled() {
        if (!this.robot.robot || !this.robot.robot.device.config) {
            return false;
        }

        return this.robot.robot.device.config.isHistoryMapEnabled;
    }

    /**
     * @returns {Promise<void>}
     */
    async enable() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        await setCleanPreference(this.robot.robot, {
            historyMap: true,
        });
        await this.robot.robot.updateMap();
    }

    /**
     * @returns {Promise<void>}
     */
    async disable() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        await setCleanPreference(this.robot.robot, {
            historyMap: false,
        });
        await this.robot.robot.updateMap();
    }
}

module.exports = CecotecPersistentMapControlCapability;
