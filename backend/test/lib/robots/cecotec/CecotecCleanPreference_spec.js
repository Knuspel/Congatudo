const should = require("should");
const sinon = require("sinon");
const { buildCleanPreferencePayload, setCleanPreference } = require("../../../../lib/robots/cecotec/CecotecCleanPreference");
const { DeviceWaterLevel } = require("@congatudo/core");

describe("CecotecCleanPreference", function () {
    const createConfig = function () {
        return {
            isEcoModeEnabled: true,
            isRepeatCleanEnabled: false,
            isBrokenCleanEnabled: true,
            isCarpetModeEnabled: true,
            isHistoryMapEnabled: true,
            clone: function (patch) {
                return Object.assign({}, this, patch);
            },
        };
    };

    const createRobot = function () {
        const config = createConfig();
        const updateConfig = sinon.stub();
        const sendRecv = sinon.stub().resolves();
        const emit = sinon.stub();

        return {
            robot: {
                device: {
                    config: config,
                    waterLevel: new DeviceWaterLevel({value: "medium"}),
                    updateConfig: updateConfig,
                },
                sendRecv: sendRecv,
                emit: emit,
            },
            sendRecv: sendRecv,
            updateConfig: updateConfig,
            emit: emit,
        };
    };

    it("Should build a payload with all current clean preferences", function () {
        const {robot} = createRobot();

        buildCleanPreferencePayload(robot, {repeatClean: true}).should.deepEqual({
            ecoMode: true,
            repeatClean: true,
            cleanBroken: true,
            carpetTurbo: true,
            historyMap: true,
            waterLevel: 12,
        });
    });

    it("Should preserve all preferences when toggling repeatClean", async function () {
        const {robot, sendRecv, updateConfig, emit} = createRobot();

        await setCleanPreference(robot, {repeatClean: true});

        sendRecv.calledOnce.should.be.true();
        sendRecv.firstCall.args[0].should.equal("USER_SET_DEVICE_CLEANPREFERENCE_REQ");
        sendRecv.firstCall.args[1].should.equal("USER_SET_DEVICE_CLEANPREFERENCE_RSP");
        sendRecv.firstCall.args[2].should.deepEqual({
            ecoMode: true,
            repeatClean: true,
            cleanBroken: true,
            carpetTurbo: true,
            historyMap: true,
            waterLevel: 12,
        });
        updateConfig.calledOnce.should.be.true();
        updateConfig.firstCall.args[0].isRepeatCleanEnabled.should.be.true();
        updateConfig.firstCall.args[0].isHistoryMapEnabled.should.be.true();
        emit.calledOnceWith("updateDevice").should.be.true();
    });

    it("Should preserve all preferences when toggling historyMap", async function () {
        const {robot, sendRecv} = createRobot();

        await setCleanPreference(robot, {historyMap: false});

        sendRecv.firstCall.args[2].should.deepEqual({
            ecoMode: true,
            repeatClean: false,
            cleanBroken: true,
            carpetTurbo: true,
            historyMap: false,
            waterLevel: 12,
        });
    });

    it("Should fail without a connected robot", async function () {
        let error;

        try {
            await setCleanPreference(undefined, {repeatClean: true});
        } catch (e) {
            error = e;
        }

        should.exist(error);
    });
});
