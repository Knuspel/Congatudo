const CecotecMapSegmentationCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecMapSegmentationCapability");
const should = require("should");
const sinon = require("sinon");

describe("CecotecMapSegmentationCapability", function () {
    const createCapability = function (options = {}) {
        const cleanRooms = options.cleanRooms ?? sinon.stub().resolves();
        const sendRecv = options.sendRecv ?? sinon.stub().resolves();

        return {
            capability: new CecotecMapSegmentationCapability({
                robot: {
                    robot: {
                        device: {
                            map: {
                                rooms: [
                                    {id: {toString: () => "10"}, name: "office"},
                                    {id: {toString: () => "11"}, name: "bathroom"},
                                ],
                            },
                            config: Object.assign({
                                isRepeatCleanEnabled: options.repeatClean === true,
                            }, options.config),
                        },
                        cleanRooms: cleanRooms,
                        sendRecv: sendRecv,
                    },
                },
            }),
            cleanRooms: cleanRooms,
            sendRecv: sendRecv,
        };
    };

    it("Should not touch repeatClean for a single iteration", async function () {
        const {capability, cleanRooms, sendRecv} = createCapability();

        await capability.executeSegmentAction([{id: "10"}], {iterations: 1});

        cleanRooms.calledOnce.should.be.true();
        sendRecv.called.should.be.false();
    });

    it("Should enable and restore native repeatClean for two iterations", async function () {
        const {capability, cleanRooms, sendRecv} = createCapability();
        const segments = [{id: "10"}];

        await capability.executeSegmentAction(segments, {iterations: 2});

        cleanRooms.calledOnce.should.be.true();
        sendRecv.calledTwice.should.be.true();
        sendRecv.firstCall.args[2].should.deepEqual({repeatClean: true});
        sendRecv.secondCall.args[2].should.deepEqual({repeatClean: false});
    });

    it("Should restore repeatClean even if starting the segment clean fails", async function () {
        const cleanRooms = sinon.stub().rejects(new Error("start failed"));
        const {capability, sendRecv} = createCapability({cleanRooms: cleanRooms});
        let error;

        try {
            await capability.executeSegmentAction([{id: "10"}], {iterations: 2});
        } catch (e) {
            error = e;
        }

        should.exist(error);
        sendRecv.calledTwice.should.be.true();
        sendRecv.firstCall.args[2].should.deepEqual({repeatClean: true});
        sendRecv.secondCall.args[2].should.deepEqual({repeatClean: false});
    });

    it("Should preserve an already-enabled repeatClean setting", async function () {
        const {capability, sendRecv} = createCapability({repeatClean: true});

        await capability.executeSegmentAction([{id: "10"}], {iterations: 2});

        sendRecv.calledTwice.should.be.true();
        sendRecv.firstCall.args[2].should.deepEqual({repeatClean: true});
        sendRecv.secondCall.args[2].should.deepEqual({repeatClean: true});
    });

    it("Should preserve all clean preferences when toggling repeatClean", async function () {
        const {capability, sendRecv} = createCapability({
            config: {
                isEcoModeEnabled: true,
                isBrokenCleanEnabled: true,
                isCarpetModeEnabled: true,
                isHistoryMapEnabled: true,
            },
        });

        await capability.executeSegmentAction([{id: "10"}], {iterations: 2});

        sendRecv.firstCall.args[2].should.deepEqual({
            ecoMode: true,
            repeatClean: true,
            cleanBroken: true,
            carpetTurbo: true,
            historyMap: true,
        });
        sendRecv.secondCall.args[2].should.deepEqual({
            ecoMode: true,
            repeatClean: false,
            cleanBroken: true,
            carpetTurbo: true,
            historyMap: true,
        });
    });

    it("Should expose iteration properties", function () {
        const {capability} = createCapability();

        capability.getProperties().should.deepEqual({
            iterationCount: {
                min: 1,
                max: 2,
            },
            customOrderSupport: false,
        });
    });
});
