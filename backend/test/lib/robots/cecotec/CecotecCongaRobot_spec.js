const CecotecCongaRobot = require("../../../../lib/robots/cecotec/CecotecCongaRobot");
const Configuration = require("../../../../lib/Configuration");
const should = require("should");
const sinon = require("sinon");
const ValetudoEventStore = require("../../../../lib/ValetudoEventStore");
const { DeviceError } = require("@congatudo/core/lib/value-objects/device-error.value-object");
const { DeviceMap, Pixel, Coordinate, CloudServer, DeviceMode, DeviceState } = require("@congatudo/core");
const { ID } = require("@congatudo/core/lib/value-objects/id.value-object");
const { Room } = require("@congatudo/core/lib/entities/room.entity");
const { StatusStateAttribute } = require("../../../../lib/entities/state/attributes");
const { Zone } = require("@congatudo/core/lib/entities/zone.entity");

describe("CecotecCongaRobot", function () {
    beforeEach(function () {
        sinon.stub(Configuration.prototype, "loadConfig");
        sinon.stub(Configuration.prototype, "persist");
        sinon.stub(CloudServer.prototype, "listen");
    });

    afterEach(function () {
        Configuration.prototype.loadConfig.restore();
        Configuration.prototype.persist.restore();
        CloudServer.prototype.listen.restore();
    });

    const newConga = function (options) {
        return new CecotecCongaRobot({
            valetudoEventStore: new ValetudoEventStore(),
            config: new Configuration(),
            ...options,
        });
    };

    describe("getRestrictedZoneEntities", function () {
        it("Should return restricted zones", function (done) {
            const conga = newConga();
            const map = new DeviceMap({
                id: ID.generate(),
                size: new Pixel({ x: 100, y: 100 }),
                min: new Coordinate({ x: 0, y: 0 }),
                max: new Coordinate({ x: 100, y: 100 }),
                grid: [],
                rooms: [],
                restrictedZones: [
                    new Zone({
                        id: ID.generate(),
                        coordinates: [
                            new Coordinate({ x: 10, y: 0 }),
                            new Coordinate({ x: 0, y: 1 }),
                            new Coordinate({ x: 1, y: 1 }),
                            new Coordinate({ x: 1, y: 0 }),
                        ],
                    }),
                ],
            });

            const result = conga.getRestrictedZoneEntities(map);

            result.should.be.an.Array();
            result.should.have.length(1);

            done();
        });

        it("Should not throw an Exception on invalid map data", function (done) {
            const conga = newConga();
            const map = new DeviceMap({
                id: ID.generate(),
                size: new Pixel({ x: 100, y: 100 }),
                min: new Coordinate({ x: 0, y: 0 }),
                max: new Coordinate({ x: 100, y: 100 }),
                grid: [],
                rooms: [],
                restrictedZones: [
                    new Zone({
                        id: ID.generate(),
                        coordinates: [
                            new Coordinate({ x: -100, y: 0 }),
                            new Coordinate({ x: 0, y: 1 }),
                            new Coordinate({ x: 1, y: 1 }),
                            new Coordinate({ x: 1, y: 0 }),
                        ],
                    }),
                ],
            });
            let result;

            should(() => {
                result = conga.getRestrictedZoneEntities(map);
            }).not.throw();

            result.should.be.an.Array();
            result.should.have.length(0);

            done();
        });
    });

    describe("getStatusState", function () {
        it("Should not mark startup self-check as error state", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.ROBOT_SELF_CHECKING },
                    mode: { value: DeviceMode.VALUE.NONE },
                    state: { value: DeviceState.VALUE.DOCKED },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.DOCKED);
            status.metaData.error_description.should.equal("Robot self-checking. Please wait.");

            done();
        });

        it("Should still surface dust bin full as error state", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.DUST_BOX_FULL },
                    mode: { value: DeviceMode.VALUE.NONE },
                    state: { value: DeviceState.VALUE.DOCKED },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.ERROR);
            status.metaData.error_description.should.equal("The dust bin is full. Please empty it.");

            done();
        });

        it("Should keep error state when device already reports error", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.ROBOT_SELF_CHECKING },
                    mode: { value: DeviceMode.VALUE.NONE },
                    state: { value: DeviceState.VALUE.ERROR },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.ERROR);

            done();
        });

        it("Should mark a paused cleanup as resumable", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.NONE },
                    mode: { value: DeviceMode.VALUE.NONE },
                    state: { value: DeviceState.VALUE.PAUSED },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.PAUSED);
            status.flag.should.equal(StatusStateAttribute.FLAG.RESUMABLE);

            done();
        });

        it("Should mark a paused mop cleanup as resumable", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.NONE },
                    mode: { value: DeviceMode.VALUE.MOP },
                    state: { value: DeviceState.VALUE.PAUSED },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.PAUSED);
            status.flag.should.equal(StatusStateAttribute.FLAG.RESUMABLE);

            done();
        });

        it("Should not mark a paused zone cleanup as resumable", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.NONE },
                    mode: { value: DeviceMode.VALUE.ZONE },
                    state: { value: DeviceState.VALUE.PAUSED },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.PAUSED);
            status.flag.should.equal(StatusStateAttribute.FLAG.ZONE);

            done();
        });

        it("Should not mark a running cleanup as resumable", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.NONE },
                    mode: { value: DeviceMode.VALUE.NONE },
                    state: { value: DeviceState.VALUE.CLEANING },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.CLEANING);
            status.flag.should.equal(StatusStateAttribute.FLAG.NONE);

            done();
        });

        it("Should not mark a paused cleanup with an actionable error as resumable", function (done) {
            const conga = newConga();
            const status = conga.getStatusState({
                device: {
                    error: { value: DeviceError.VALUE.DUST_BOX_FULL },
                    mode: { value: DeviceMode.VALUE.NONE },
                    state: { value: DeviceState.VALUE.PAUSED },
                },
            });

            status.value.should.equal(StatusStateAttribute.VALUE.ERROR);
            status.flag.should.equal(StatusStateAttribute.FLAG.NONE);

            done();
        });
    });

    describe("getSegmentEntities", function () {
        const createTestMap = function () {
            const offset = 30;
            const roomPixels = [];

            // 10x10 room outline at (5,5)..(14,14)
            for (let x = 5; x <= 14; x++) {
                roomPixels.push(new Pixel({x: x, y: offset - 5}));
                roomPixels.push(new Pixel({x: x, y: offset - 14}));
            }
            for (let y = 5; y <= 14; y++) {
                roomPixels.push(new Pixel({x: 5, y: offset - y}));
                roomPixels.push(new Pixel({x: 14, y: offset - y}));
            }

            const room = new Room({
                id: ID.generate(),
                name: "Room",
                isEnabled: true,
                center: new Coordinate({x: 10, y: 10}),
                pixels: roomPixels,
            });
            const map = new DeviceMap({
                id: ID.generate(),
                size: new Pixel({x: 30, y: 30}),
                min: new Coordinate({x: 0, y: 0}),
                max: new Coordinate({x: 30, y: 30}),
                grid: [],
                rooms: [room],
                restrictedZones: [],
            });

            const fullMap = [];
            for (let x = 0; x < 30; x++) {
                fullMap[x] = [];
                for (let y = 0; y < 30; y++) {
                    fullMap[x][y] = 255;
                }
            }
            // Keep the boundary fill inside the room outline
            for (let x = 4; x <= 15; x++) {
                fullMap[x][4] = 1;
                fullMap[x][15] = 1;
            }
            for (let y = 4; y <= 15; y++) {
                fullMap[4][y] = 1;
                fullMap[15][y] = 1;
            }

            return {
                map: map,
                fullMap: fullMap,
            };
        };

        const decodeLayer = function (layer) {
            const decoded = new Set();

            for (let i = 0; i < layer.compressedPixels.length; i = i + 3) {
                const xStart = layer.compressedPixels[i];
                const y = layer.compressedPixels[i + 1];
                const count = layer.compressedPixels[i + 2];

                for (let x = xStart; x < xStart + count; x++) {
                    decoded.add(`${x},${y}`);
                }
            }

            return decoded;
        };

        it("Should keep all pixels of a filled segment after RLE compression", function () {
            const conga = newConga();
            const {map, fullMap} = createTestMap();
            const layer = conga.getSegmentEntities(map, fullMap)[0];
            const decoded = decodeLayer(layer);

            for (let x = 5; x <= 14; x++) {
                for (let y = 5; y <= 14; y++) {
                    decoded.has(`${x},${y}`).should.be.true();
                }
            }
        });

        it("Should fill a segment when its median seed is not on floor", function () {
            const conga = newConga();
            const {map, fullMap} = createTestMap();

            // Median of the outline is (10,10). Block that pixel so the regular
            // fill seed fails and the fallback seed search has to find floor.
            fullMap[10][10] = 0;

            const layer = conga.getSegmentEntities(map, fullMap)[0];
            const decoded = decodeLayer(layer);

            for (let x = 5; x <= 14; x++) {
                for (let y = 5; y <= 14; y++) {
                    if (x === 10 && y === 10) {
                        continue;
                    }

                    decoded.has(`${x},${y}`).should.be.true();
                }
            }
        });
    });
});
