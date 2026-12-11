const CecotecPendingMapChangeHandlingCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecPendingMapChangeHandlingCapability");
const should = require("should");
const sinon = require("sinon");

describe("CecotecPendingMapChangeHandlingCapability", function () {
    const createCapability = function (options = {}) {
        const saveWaitingMap = options.saveWaitingMap ?? sinon.stub().resolves();
        const setProcessed = sinon.stub();

        return {
            capability: new CecotecPendingMapChangeHandlingCapability({
                robot: {
                    robot: options.noRobot ? undefined : {
                        saveWaitingMap: saveWaitingMap,
                    },
                    valetudoEventStore: {
                        setProcessed: setProcessed,
                    },
                },
            }),
            saveWaitingMap: saveWaitingMap,
            setProcessed: setProcessed,
        };
    };

    it("Should accept a pending map and mark the event as processed", async function () {
        const {capability, saveWaitingMap, setProcessed} = createCapability();

        await capability.acceptChange();

        saveWaitingMap.calledOnceWith(true).should.be.true();
        setProcessed.calledOnceWith("pending_map_change").should.be.true();
    });

    it("Should reject a pending map and mark the event as processed", async function () {
        const {capability, saveWaitingMap, setProcessed} = createCapability();

        await capability.rejectChange();

        saveWaitingMap.calledOnceWith(false).should.be.true();
        setProcessed.calledOnceWith("pending_map_change").should.be.true();
    });

    it("Should fail if no robot is connected", async function () {
        const {capability} = createCapability({noRobot: true});
        let error;

        try {
            await capability.rejectChange();
        } catch (e) {
            error = e;
        }

        should.exist(error);
    });
});
