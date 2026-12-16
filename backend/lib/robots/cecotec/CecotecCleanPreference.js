const { DeviceWaterLevelMapper } = require("@congatudo/core/lib/mappers/device-water-level.mapper");

const REQUEST_TO_CONFIG = {
    ecoMode: "isEcoModeEnabled",
    repeatClean: "isRepeatCleanEnabled",
    cleanBroken: "isBrokenCleanEnabled",
    carpetTurbo: "isCarpetModeEnabled",
    historyMap: "isHistoryMapEnabled",
};

/**
 * Build a complete USER_SET_DEVICE_CLEANPREFERENCE_REQ payload.
 *
 * Some Conga firmwares interpret omitted clean-preference fields as invalid
 * (-1) or reset them to defaults. Always send the current values and only
 * override the fields being changed.
 *
 * @param {import("@congatudo/core").Robot|undefined} agnocRobot
 * @param {object} [overrides]
 * @returns {object}
 */
function buildCleanPreferencePayload(agnocRobot, overrides = {}) {
    const config = agnocRobot?.device?.config;
    const payload = {};

    if (config) {
        for (const [requestKey, configKey] of Object.entries(REQUEST_TO_CONFIG)) {
            if (typeof config[configKey] === "boolean") {
                payload[requestKey] = config[configKey];
            }
        }
    }

    const waterLevel = agnocRobot?.device?.waterLevel;

    if (waterLevel) {
        payload.waterLevel = DeviceWaterLevelMapper.toRobot(waterLevel);
    }

    Object.assign(payload, overrides);

    return payload;
}

/**
 * @param {import("@congatudo/core").Robot|undefined} agnocRobot
 * @param {object} [overrides]
 * @returns {Promise<void>}
 */
async function setCleanPreference(agnocRobot, overrides = {}) {
    if (!agnocRobot) {
        throw new Error("There is no robot connected to server");
    }

    const payload = buildCleanPreferencePayload(agnocRobot, overrides);

    await agnocRobot.sendRecv(
        "USER_SET_DEVICE_CLEANPREFERENCE_REQ",
        "USER_SET_DEVICE_CLEANPREFERENCE_RSP",
        payload
    );

    const config = agnocRobot.device?.config;

    if (config && typeof config.clone === "function") {
        const patch = {};

        for (const [requestKey, configKey] of Object.entries(REQUEST_TO_CONFIG)) {
            if (Object.prototype.hasOwnProperty.call(overrides, requestKey)) {
                patch[configKey] = Boolean(overrides[requestKey]);
            }
        }

        if (Object.keys(patch).length > 0) {
            agnocRobot.device.updateConfig(config.clone(patch));
        }
    }

    if (typeof agnocRobot.emit === "function") {
        agnocRobot.emit("updateDevice");
    }
}

module.exports = {
    buildCleanPreferencePayload: buildCleanPreferencePayload,
    setCleanPreference: setCleanPreference,
};
