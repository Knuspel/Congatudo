const CecotecBasicControlCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecBasicControlCapability");
const Logger = require("../../../../../lib/Logger");
const should = require("should");
const sinon = require("sinon");
const { DeviceMode } = require("@congatudo/core");

describe("CecotecBasicControlCapability", function () {
    const createCapability = function (options = {}) {
        const sendRecv = sinon.stub().resolves();
        const updateMap = sinon.stub().resolves();
        const start = sinon.stub().resolves();
        const pause = sinon.stub().resolves();
        const supports = sinon.stub().returns(options.mapPlans !== false);

        const agnocRobot = {
            device: {
                mode: options.mode === undefined ? undefined : { value: options.mode },
                map: options.map,
                system: {
                    supports: supports,
                },
            },
            sendRecv: sendRecv,
            updateMap: updateMap,
            start: start,
            pause: pause,
        };

        const congatudoRobot = {
            robot: agnocRobot,
            edgeCleaningActive: options.edgeCleaningActive === true,
        };

        return {
            capability: new CecotecBasicControlCapability({
                robot: congatudoRobot,
            }),
            congatudoRobot: congatudoRobot,
            sendRecv: sendRecv,
            updateMap: updateMap,
            supports: supports,
            start: start,
            pause: pause,
        };
    };

    it("Should stop a normal cleanup with the auto-clean command", async function () {
        const { capability, sendRecv } = createCapability({
            mode: DeviceMode.VALUE.NONE,
            map: { id: { value: 1 } },
        });

        await capability.stop();

        sendRecv.calledOnceWith(
            "DEVICE_AUTO_CLEAN_REQ",
            "DEVICE_AUTO_CLEAN_RSP",
            { ctrlValue: 0, cleanType: 2 }
        ).should.be.true();
    });

    it("Should stop a zone cleanup with the area-clean command", async function () {
        const { capability, sendRecv } = createCapability({
            mode: DeviceMode.VALUE.ZONE,
            map: { id: { value: 1 } },
        });

        await capability.stop();

        sendRecv.calledOnceWith(
            "DEVICE_AREA_CLEAN_REQ",
            "DEVICE_AREA_CLEAN_RSP",
            { ctrlValue: 0 }
        ).should.be.true();
    });

    it("Should stop a mop cleanup with the mop-floor-clean command", async function () {
        const { capability, sendRecv } = createCapability({
            mode: DeviceMode.VALUE.MOP,
            map: { id: { value: 1 } },
        });

        await capability.stop();

        sendRecv.calledOnceWith(
            "DEVICE_MOP_FLOOR_CLEAN_REQ",
            "DEVICE_MOP_FLOOR_CLEAN_RSP",
            { ctrlValue: 0 }
        ).should.be.true();
    });

    it("Should stop a spot cleanup via the navigation command", async function () {
        const { capability, sendRecv } = createCapability({
            mode: DeviceMode.VALUE.SPOT,
            map: {
                id: { value: 1234 },
                currentSpot: { x: 10, y: 20, phi: 30 },
            },
        });

        await capability.stop();

        sendRecv.calledOnceWith(
            "DEVICE_MAPID_SET_NAVIGATION_REQ",
            "DEVICE_MAPID_SET_NAVIGATION_RSP",
            {
                mapHeadId: 1234,
                poseX: 10,
                poseY: 20,
                posePhi: 30,
                ctrlValue: 0,
            }
        ).should.be.true();
    });

    it("Should fall back to the auto-clean stop for spot cleaning without a target", async function () {
        const { capability, sendRecv } = createCapability({
            mode: DeviceMode.VALUE.SPOT,
            map: { id: { value: 1 } },
        });

        await capability.stop();

        sendRecv.calledOnceWith(
            "DEVICE_AUTO_CLEAN_REQ",
            "DEVICE_AUTO_CLEAN_RSP",
            { ctrlValue: 0, cleanType: 2 }
        ).should.be.true();
    });

    it("Should not rewrite the cleaning plan on stop", async function () {
        const { capability, sendRecv } = createCapability({
            mode: DeviceMode.VALUE.NONE,
            map: { id: { value: 1 } },
        });

        await capability.stop();

        sendRecv.calledWith("DEVICE_MAPID_SET_PLAN_PARAMS_REQ").should.be.false();
    });

    it("Should refresh the map after stopping if one is available", async function () {
        const { capability, updateMap } = createCapability({
            mode: DeviceMode.VALUE.NONE,
            map: { id: { value: 1 } },
        });

        await capability.stop();

        updateMap.calledOnce.should.be.true();
    });

    it("Should not refresh the map if none is available", async function () {
        const { capability, updateMap } = createCapability({
            mode: DeviceMode.VALUE.NONE,
        });

        await capability.stop();

        updateMap.called.should.be.false();
    });

    it("Should not refresh the map if the robot does not support map plans", async function () {
        const { capability, updateMap } = createCapability({
            mode: DeviceMode.VALUE.NONE,
            map: { id: { value: 1 } },
            mapPlans: false,
        });

        await capability.stop();

        updateMap.called.should.be.false();
    });

    it("Should not fail the stop if the map refresh fails", async function () {
        const { capability, updateMap } = createCapability({
            mode: DeviceMode.VALUE.NONE,
            map: { id: { value: 1 } },
        });
        const warn = sinon.stub(Logger, "warn");
        updateMap.rejects(new Error("map refresh timeout"));
        let error;

        try {
            await capability.stop();
        } catch (e) {
            error = e;
        } finally {
            warn.restore();
        }

        should.not.exist(error);
        updateMap.calledOnce.should.be.true();
        warn.calledOnce.should.be.true();
    });

    it("Should stop edge cleaning with the border-clean command", async function () {
        const { capability, sendRecv, congatudoRobot } = createCapability({
            mode: DeviceMode.VALUE.EDGE,
            map: { id: { value: 1 } },
        });

        await capability.stop();

        sendRecv.calledWith(
            "DEVICE_BORDER_CLEAN_REQ",
            "DEVICE_BORDER_CLEAN_RSP",
            { ctrlValue: 0 }
        ).should.be.true();
        sendRecv.calledWith("DEVICE_AUTO_CLEAN_REQ").should.be.false();
        congatudoRobot.edgeCleaningActive.should.be.false();
    });

    it("Should stop edge cleaning before the firmware mode update arrives", async function () {
        const { capability, sendRecv, congatudoRobot } = createCapability({
            mode: DeviceMode.VALUE.NONE,
            map: { id: { value: 1 } },
            edgeCleaningActive: true,
        });

        await capability.stop();

        sendRecv.calledWith(
            "DEVICE_BORDER_CLEAN_REQ",
            "DEVICE_BORDER_CLEAN_RSP",
            { ctrlValue: 0 }
        ).should.be.true();
        congatudoRobot.edgeCleaningActive.should.be.false();
    });

    it("Should pause edge cleaning with the border-clean command", async function () {
        const { capability, sendRecv, pause, congatudoRobot } = createCapability({
            mode: DeviceMode.VALUE.EDGE,
            edgeCleaningActive: true,
        });

        await capability.pause();

        sendRecv.calledOnceWith(
            "DEVICE_BORDER_CLEAN_REQ",
            "DEVICE_BORDER_CLEAN_RSP",
            { ctrlValue: 2 }
        ).should.be.true();
        pause.called.should.be.false();
        congatudoRobot.edgeCleaningActive.should.be.true();
    });

    it("Should resume edge cleaning with the border-clean command", async function () {
        const { capability, sendRecv, start, congatudoRobot } = createCapability({
            mode: DeviceMode.VALUE.EDGE,
            edgeCleaningActive: true,
        });

        await capability.start();

        sendRecv.calledOnceWith(
            "DEVICE_BORDER_CLEAN_REQ",
            "DEVICE_BORDER_CLEAN_RSP",
            { ctrlValue: 1 }
        ).should.be.true();
        start.called.should.be.false();
        congatudoRobot.edgeCleaningActive.should.be.true();
    });

    it("Should still use the normal start path outside edge mode", async function () {
        const { capability, sendRecv, start } = createCapability({
            mode: DeviceMode.VALUE.NONE,
        });

        await capability.start();

        start.calledOnce.should.be.true();
        sendRecv.called.should.be.false();
    });
});
