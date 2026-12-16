import { createObject, type HouseObject } from "./catalog";

const H = 2.8;
const T = 0.2;
const HALF_PI = Math.PI / 2;

/** A 10m × 8m single-storey house: living room, bedroom and bathroom. */
export function buildDemoHouse(): HouseObject[] {
  return [
    createObject("floor", { name: "Living room", position: [-2, 0, 0], size: [6, 0.1, 8], color: "#d6c3a5" }),
    createObject("floor", { name: "Bedroom", position: [3, 0, -1.75], size: [4, 0.1, 4.5], color: "#c7b299" }),
    createObject("floor", { name: "Bathroom", position: [3, 0, 2.25], size: [4, 0.1, 3.5], color: "#cbd5e1" }),

    createObject("wall", { name: "North wall", position: [0, 0, -4], size: [10.2, H, T] }),
    createObject("wall", { name: "South wall", position: [0, 0, 4], size: [10.2, H, T] }),
    createObject("wall", { name: "West wall", position: [-5, 0, 0], rotationY: HALF_PI, size: [8, H, T] }),
    createObject("wall", { name: "East wall", position: [5, 0, 0], rotationY: HALF_PI, size: [8, H, T] }),
    createObject("wall", { name: "Partition", position: [1, 0, 0], rotationY: HALF_PI, size: [8, H, 0.15] }),
    createObject("wall", { name: "Bath partition", position: [3, 0, 0.5], size: [4, H, 0.15] }),

    createObject("door", { name: "Front door", position: [-1, 0, 4], size: [1, 2.1, 0.3] }),
    createObject("door", { name: "Bedroom door", position: [1, 0, -1.2], rotationY: HALF_PI, size: [0.9, 2.1, 0.25] }),
    createObject("door", { name: "Bathroom door", position: [1, 0, 2.6], rotationY: HALF_PI, size: [0.8, 2.1, 0.25] }),

    createObject("window", { name: "Living window N", position: [-2.5, 0.9, -4], size: [1.8, 1.2, 0.3] }),
    createObject("window", { name: "Living window S", position: [-3.6, 0.9, 4], size: [1.4, 1.2, 0.3] }),
    createObject("window", { name: "Living window W", position: [-5, 0.9, 0], rotationY: HALF_PI, size: [1.6, 1.2, 0.3] }),
    createObject("window", { name: "Bedroom window", position: [3, 0.9, -4], size: [1.6, 1.2, 0.3] }),
    createObject("window", { name: "Bath window", position: [5, 1.4, 2.3], rotationY: HALF_PI, size: [0.9, 0.7, 0.3] }),

    createObject("sofa", { position: [-3, 0, 1.6], rotationY: Math.PI }),
    createObject("table", { name: "Coffee table", position: [-3, 0, 0.3], size: [1.2, 0.45, 0.6], color: "#78716c" }),
    createObject("table", { name: "Dining table", position: [-2, 0, -2.4] }),
    createObject("chair", { position: [-2.4, 0, -3.15] }),
    createObject("chair", { position: [-1.6, 0, -3.15] }),
    createObject("chair", { position: [-2.4, 0, -1.65], rotationY: Math.PI }),
    createObject("chair", { position: [-1.6, 0, -1.65], rotationY: Math.PI }),
    createObject("cabinet", { name: "TV cabinet", position: [-4.6, 0, 0.9], rotationY: HALF_PI, size: [1.8, 0.5, 0.45], color: "#334155" }),

    createObject("bed", { position: [3.2, 0, -2.85] }),
    createObject("cabinet", { name: "Wardrobe", position: [4.6, 0, -0.6], rotationY: HALF_PI, size: [1.6, 2.1, 0.6], color: "#e2e8f0" }),
    createObject("bathtub", { position: [3.9, 0, 3.4] }),
    createObject("cabinet", { name: "Vanity", position: [1.8, 0, 3.6], size: [0.9, 0.85, 0.5], color: "#f1f5f9" }),

    createObject("roof", { position: [0, H, 0], size: [10.8, 2.2, 8.8], hidden: true }),

    createObject("tree", { position: [-7.5, 0, 6] }),
    createObject("tree", { position: [7.5, 0, -5.5], size: [2.2, 5, 2.2] }),
    createObject("tree", { position: [7, 0, 5.5], size: [1.4, 3.2, 1.4], color: "#166534" }),
  ];
}
