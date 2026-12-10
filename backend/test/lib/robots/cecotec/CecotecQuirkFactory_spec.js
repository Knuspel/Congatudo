const CecotecQuirkFactory = require("../../../../lib/robots/cecotec/CecotecQuirkFactory");
const should = require("should");
const sinon = require("sinon");
const { DeviceVoice } = require("@congatudo/core");
const { StatusStateAttribute } = require("../../../../lib/entities/state/attributes");

describe("CecotecQuirkFactory", function () {
    const createConfig = function (overrides = {}) {
        const config = {
            isEcoModeEnabled: false,
            isRepeatCleanEnabled: false,
            isBrokenCleanEnabled: false,
            isCarpetModeEnabled: false,
            isHistoryMapEnabled: false,
            voice: {
                isEnabled: true,
                volume: 42,
            },
            ...overrides,
        };

        config.clone = function (patch) {
            return Object.assign({}, this, patch);
        };

        return config;
    };

    const createFactory = function (options = {}) {
        const agnocRobot = {
            device: {
                config: options.config,
                updateConfig: sinon.stub(),
            },
            sendRecv: sinon.stub().resolves(),
            setVoice: options.setVoice ?? sinon.stub().resolves(),
        };

        const statusAttribute = options.status ? {value: options.status} : undefined;

        return {
            factory: new CecotecQuirkFactory({
                robot: {
                    robot: agnocRobot,
                    state: {
                        getFirstMatchingAttributeByConstructor: sinon.stub().returns(statusAttribute),
                    },
                },
            }),
            agnocRobot: agnocRobot,
        };
    };

    it("Should expose all supported quirks", function () {
        const { factory } = createFactory({ config: createConfig() });

        Object.values(CecotecQuirkFactory.KNOWN_QUIRKS).forEach((quirkId) => {
            const quirk = factory.getQuirk(quirkId);

            quirk.id.should.equal(quirkId);
            quirk.options.should.deepEqual(["on", "off"]);
        });
    });

    it("Should read clean preference quirks from the robot config", async function () {
        const { factory } = createFactory({
            config: createConfig({
                isEcoModeEnabled: true,
                isRepeatCleanEnabled: false,
                isBrokenCleanEnabled: true,
            }),
        });

        (await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.ECO_MODE).serialize()).value.should.equal("on");
        (await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.REPEAT_CLEAN).serialize()).value.should.equal("off");
        (await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.CLEAN_BROKEN).serialize()).value.should.equal("on");
    });

    it("Should write clean preference quirks using the firmware opcode", async function () {
        const { factory, agnocRobot } = createFactory({ config: createConfig() });

        await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.ECO_MODE).setter("on");

        agnocRobot.sendRecv.calledOnce.should.be.true();
        agnocRobot.sendRecv.firstCall.args[0].should.equal("USER_SET_DEVICE_CLEANPREFERENCE_REQ");
        agnocRobot.sendRecv.firstCall.args[1].should.equal("USER_SET_DEVICE_CLEANPREFERENCE_RSP");
        agnocRobot.sendRecv.firstCall.args[2].should.deepEqual({
            ecoMode: true,
            repeatClean: false,
            cleanBroken: false,
            carpetTurbo: false,
            historyMap: false,
        });

        agnocRobot.device.updateConfig.calledOnce.should.be.true();
        agnocRobot.device.updateConfig.firstCall.args[0].isEcoModeEnabled.should.be.true();
    });

    it("Should send the correct payload for repeat clean", async function () {
        const { factory, agnocRobot } = createFactory({ config: createConfig() });

        await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.REPEAT_CLEAN).setter("off");

        agnocRobot.sendRecv.calledOnce.should.be.true();
        agnocRobot.sendRecv.firstCall.args[2].should.deepEqual({
            ecoMode: false,
            repeatClean: false,
            cleanBroken: false,
            carpetTurbo: false,
            historyMap: false,
        });
    });

    it("Should send the correct payload for clean broken areas", async function () {
        const { factory, agnocRobot } = createFactory({ config: createConfig() });

        await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.CLEAN_BROKEN).setter("on");

        agnocRobot.sendRecv.calledOnce.should.be.true();
        agnocRobot.sendRecv.firstCall.args[2].should.deepEqual({
            ecoMode: false,
            repeatClean: false,
            cleanBroken: true,
            carpetTurbo: false,
            historyMap: false,
        });
    });

    it("Should toggle voice while preserving the configured volume", async function () {
        const config = createConfig({
            voice: {
                isEnabled: true,
                volume: 42,
            },
        });
        const setVoice = sinon.stub().resolves();
        const { factory } = createFactory({ config: config, setVoice: setVoice });

        (await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.VOICE).serialize()).value.should.equal("on");

        await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.VOICE).setter("off");

        setVoice.calledOnce.should.be.true();
        setVoice.firstCall.args[0].should.be.instanceof(DeviceVoice);
        setVoice.firstCall.args[0].isEnabled.should.be.false();
        setVoice.firstCall.args[0].volume.should.equal(42);
    });

    it("Should reject invalid quirk values", async function () {
        const { factory } = createFactory({ config: createConfig() });
        let error;

        try {
            await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.ECO_MODE).setter("maybe");
        } catch (e) {
            error = e;
        }

        error.should.be.instanceof(Error);
    });

    it("Should reject clean preference changes while the robot is busy", async function () {
        const { factory, agnocRobot } = createFactory({
            config: createConfig(),
            status: StatusStateAttribute.VALUE.CLEANING,
        });
        let error;

        try {
            await factory.getQuirk(CecotecQuirkFactory.KNOWN_QUIRKS.ECO_MODE).setter("on");
        } catch (e) {
            error = e;
        }

        should.exist(error);
        error.message.should.containEql("busy");
        agnocRobot.sendRecv.called.should.be.false();
    });
});
