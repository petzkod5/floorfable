import type { RoofPlan } from "./house/roof-plan.ts";
import type { BuiltInPicture } from "./picture.ts";
import type { RawPlan } from "./plan/schema.ts";
import { box, pictureSize, sketchFrom } from "./sample-sketch.ts";
import type { Feet } from "./sample-sketch.ts";

type SampleFloor = {
  name: string;
  storey: number;
  picture: BuiltInPicture;
  width: number;
  height: number;
  raw: RawPlan;
};

const BASEMENT_CORNER: Feet = [-17, 0];
const UPSTAIRS_CORNER: Feet = [-2, -1];
const NOTHING_ELSE = { problem: null, estimated_width_meters: null, notes: [] };

function sketchMainFloor(): RawPlan {
  const { outerWall, innerWall, opening, room, stair, span } = sketchFrom([0, 0]);
  return {
    ...NOTHING_ELSE,
    dimensions: [span(56, [0, 0], [56, 0]), span(28, [0, 0], [0, 28])],
    walls: [
      outerWall([0, 0], [36, 0]),
      outerWall([36, 0], [36, 28]),
      outerWall([36, 6], [56, 6]),
      outerWall([56, 6], [56, 28]),
      outerWall([56, 28], [0, 28]),
      outerWall([0, 28], [0, 0]),
      innerWall([0, 10], [36, 10]),
      innerWall([14, 0], [14, 28]),
      innerWall([17.6, 10], [17.6, 20]),
      innerWall([22, 10], [22, 28]),
      innerWall([22, 16], [36, 16]),
      innerWall([27, 10], [27, 16]),
    ],
    openings: [
      opening("door", [18.2, 28], [21.2, 28]),
      opening("door", [14.4, 10], [17, 10]),
      opening("door", [22, 12.8], [22, 15.4]),
      opening("door", [22, 20], [22, 23]),
      opening("door", [31.2, 10], [33.8, 10]),
      opening("door", [36, 11.6], [36, 14.4]),
      opening("door", [39, 28], [53, 28]),
      opening("door", [29, 0], [35, 0]),
      opening("passage", [14, 2], [14, 8]),
      opening("passage", [3, 10], [11, 10]),
      opening("passage", [18.2, 10], [21.4, 10]),
      opening("passage", [14, 24.4], [14, 27.4]),
      opening("window", [3, 0], [11, 0]),
      opening("window", [16, 0], [20, 0]),
      opening("window", [0, 3], [0, 8]),
      opening("window", [0, 14], [0, 24]),
      opening("window", [3, 28], [11, 28]),
      opening("window", [25, 28], [33, 28]),
      opening("window", [56, 14], [56, 20]),
    ],
    rooms: [
      room("Dining room", "dining", ...box(0, 0, 14, 10)),
      room("Kitchen", "kitchen", ...box(14, 0, 36, 10)),
      room("Living room", "living", ...box(0, 10, 14, 28)),
      room("Hall", "hallway", ...box(14, 10, 22, 28)),
      room("Powder room", "bathroom", ...box(22, 10, 27, 16)),
      room("Laundry", "laundry", ...box(27, 10, 36, 16)),
      room("Study", "office", ...box(22, 16, 36, 28)),
      room("Garage", "garage", ...box(36, 6, 56, 28)),
      room("Front porch", "outdoor", ...box(12, 28, 28, 34)),
    ],
    stairs: [stair("up", [15.8, 24], [15.8, 14]), stair("down", [15.8, 11], [15.8, 19])],
  };
}

function sketchUpstairs(): RawPlan {
  const { outerWall, innerWall, opening, room, stair, span } = sketchFrom(UPSTAIRS_CORNER);
  return {
    ...NOTHING_ELSE,
    dimensions: [span(36, [0, 0], [36, 0]), span(28, [0, 0], [0, 28])],
    walls: [
      outerWall([0, 0], [36, 0]),
      outerWall([36, 0], [36, 28]),
      outerWall([36, 28], [0, 28]),
      outerWall([0, 28], [0, 0]),
      innerWall([14, 0], [14, 28]),
      innerWall([22, 0], [22, 28]),
      innerWall([0, 14], [14, 14]),
      innerWall([14, 7], [22, 7]),
      innerWall([22, 10], [36, 10]),
    ],
    openings: [
      opening("door", [14, 7.6], [14, 10.3]),
      opening("door", [14, 24.6], [14, 27.3]),
      opening("door", [16.4, 7], [19, 7]),
      opening("door", [22, 12], [22, 14.8]),
      opening("door", [27, 10], [29.6, 10]),
      opening("window", [4, 0], [10, 0]),
      opening("window", [16.5, 0], [19.5, 0]),
      opening("window", [26, 0], [32, 0]),
      opening("window", [0, 4], [0, 10]),
      opening("window", [0, 18], [0, 24]),
      opening("window", [4, 28], [10, 28]),
      opening("window", [16, 28], [20, 28]),
      opening("window", [25, 28], [33, 28]),
      opening("window", [36, 14], [36, 24]),
    ],
    rooms: [
      room("Bedroom 2", "bedroom", ...box(0, 0, 14, 14)),
      room("Bedroom 3", "bedroom", ...box(0, 14, 14, 28)),
      room("Bathroom", "bathroom", ...box(14, 0, 22, 7)),
      room("Landing", "hallway", ...box(14, 7, 22, 28)),
      room("Primary bath", "bathroom", ...box(22, 0, 36, 10)),
      room("Primary bedroom", "bedroom", ...box(22, 10, 36, 28)),
    ],
    stairs: [stair("down", [15.8, 11], [15.8, 24])],
  };
}

function sketchBasement(): RawPlan {
  const { outerWall, innerWall, opening, room, stair, span } = sketchFrom(BASEMENT_CORNER);
  return {
    ...NOTHING_ELSE,
    dimensions: [span(36, [0, 0], [36, 0]), span(28, [0, 0], [0, 28])],
    walls: [
      outerWall([0, 0], [36, 0]),
      outerWall([36, 0], [36, 28]),
      outerWall([36, 28], [0, 28]),
      outerWall([0, 28], [0, 0]),
      innerWall([22, 0], [22, 28]),
      innerWall([22, 14], [36, 14]),
      innerWall([14, 11], [14, 19]),
    ],
    openings: [
      opening("door", [0, 4], [0, 9]),
      opening("door", [22, 8], [22, 10.8]),
      opening("door", [22, 21], [22, 23.8]),
      opening("window", [5, 0], [9, 0]),
      opening("window", [23, 0], [27, 0]),
      opening("window", [0, 17], [0, 21]),
    ],
    rooms: [
      room("Family room", "living", ...box(0, 0, 22, 28)),
      room("Guest room", "bedroom", ...box(22, 0, 36, 14)),
      room("Storage", "other", ...box(22, 14, 36, 28)),
    ],
    stairs: [stair("up", [15.8, 23], [15.8, 11]), stair("up", [-4, 6.5], [-14.5, 6.5])],
  };
}

export const SAMPLE_ROOF: RoofPlan = { shape: "gable", pitch: 7, ridge: "across" };

export const SAMPLE_FLOORS: SampleFloor[] = [
  {
    name: "Basement",
    storey: -1,
    picture: { builtIn: "sample-basement" },
    ...pictureSize([53, 28]),
    raw: sketchBasement(),
  },
  {
    name: "Main floor",
    storey: 0,
    picture: { builtIn: "sample-main-floor" },
    ...pictureSize([56, 34]),
    raw: sketchMainFloor(),
  },
  {
    name: "Upstairs",
    storey: 1,
    picture: { builtIn: "sample-upstairs" },
    ...pictureSize([40, 30]),
    raw: sketchUpstairs(),
  },
];
