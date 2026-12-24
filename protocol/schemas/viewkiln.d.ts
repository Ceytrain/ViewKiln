// Generated from protocol/schemas/vkb1.json and protocol/schemas/property.json by vk abi --regen.
type ViewKilnNode = { readonly __viewkilnNode: unique symbol };
type ViewKilnProperty =
    | "offsetX"
    | "offsetY"
    | "width"
    | "topLeftRadius"
    | "topRightRadius"
    | "bottomRightRadius"
    | "bottomLeftRadius"
    | "shadowX"
    | "shadowY"
    | "shadowSpread"
    | "shadowSoftness"
    | "shadowOpacity"
    | "backdropBlur"
    | "shadowRed"
    | "shadowGreen"
    | "shadowBlue"
    | "backgroundColor"
    | "borderColor"
    | "textColor"
    | "opacity"
    | "scaleX"
    | "scaleY"
    | "rotate"
    | "backgroundColor2"
    | "gradientAngle"
    | "borderColor2"
    | "borderGradientAngle"
    | "height"
    | "arcStart"
    | "arcSweep"
    | "arcWidth"
    | "hidden"
    | "rotateX"
    | "rotateY"
    | "frame"
    | "radius"
    | "scale";
type ViewKilnRuntimeProperty = Exclude<ViewKilnProperty, "frame">;
type ViewKilnState = "checked" | "disabled" | "focus";
declare function node(uid: number | string): ViewKilnNode;
declare function on(event: number | string | ViewKilnNode, handler: (payload: number) => void): void;
declare function onChange(event: number | string | ViewKilnNode, handler: (payload: number) => void): void;
declare function setX(target: ViewKilnNode, pixels: number): void;
declare function animateX(target: ViewKilnNode, pixels: number, durationMs: number): void;
declare function set(target: ViewKilnNode, property: ViewKilnRuntimeProperty, value: number): void;
declare function animate(target: ViewKilnNode, property: ViewKilnRuntimeProperty, value: number, durationMs: number): void;
declare function setState(target: ViewKilnNode, state: ViewKilnState, value: boolean | number): void;
declare function setValue(slot: number | string, value: number | boolean): void;
declare function emit(signalId: number | string, value: number | boolean): void;
declare function effect(effectId: number, slot: number, param: number, value: number | boolean): void;

// Binary layout from protocol/schemas/uib1.json.
type ViewKilnGeometryABI = {
    readonly MOTION_BEZIER_Q27: 49532;
    readonly MOTION_PAUSE_WHEN: 256;
    readonly MOTION_RUN_WHEN: 512;
    readonly MOTION_CANCEL_WHEN: 1024;
    readonly MOTION_INPUTS: 536870912;
    readonly MOTION_LINEAR_STOP: 1073741824;
    readonly MOTION_INPUT_BYTES: 12;
    readonly VIEWPORT_SWAP: 32768;
    readonly VIEWPORT_DIFFERENCE: 65535;
    readonly VIEWPORT_MOTION: 1073741824;
    readonly ASSET_GEOM3D: 7;
    readonly VIS_GEOM3D: 5;
    readonly GEOM3D_VERSION: 1;
    readonly GEOM3D_PHASE_VERSION: 2;
    readonly GEOM3D_UV_VERSION: 3;
    readonly GEOM3D_SPAN_VERSION: 4;
    readonly GEOM3D_PASS_VERSION: 5;
    readonly GEOM3D_TILE_SIDE: 4;
    readonly GEOM3D_MAX_BLUR: 12;
    readonly GEOM3D_COORD_SHIFT: 14;
    readonly GEOM3D_POINT: 0;
    readonly GEOM3D_LINE: 1;
    readonly GEOM3D_TRIANGLE: 2;
    readonly GEOM3D_SPHERE: 3;
    readonly GEOM3D_POINT_RUN: 4;
    readonly ANCHOR_3D_OFFSET_X: 1;
    readonly ANCHOR_3D_OFFSET_Y: 2;
    readonly ANCHOR_3D_OPACITY: 4;
    readonly NODE_FLAG_TEXT_INTRINSIC: 524288;
    readonly NODE_FLAG_REFLOW_CENTER: 1048576;
    readonly NODE_FLAG_REFLOW_END: 2097152;
    readonly REFLOW_ALIGNED_VERSION: 65536;
    readonly viewport_header: {
        readonly byteLength: 8;
        readonly min_w: readonly [0, "u16"];
        readonly max_w: readonly [2, "u16"];
        readonly min_h: readonly [4, "u16"];
        readonly max_h: readonly [6, "u16"];
    };
    readonly viewport_band: {
        readonly byteLength: 4;
        readonly end_width: readonly [0, "u16"];
        readonly count: readonly [2, "u16"];
    };
    readonly layout_box: {
        readonly byteLength: 12;
        readonly x: readonly [0, "i16"];
        readonly y: readonly [2, "i16"];
        readonly w: readonly [4, "i16"];
        readonly h: readonly [6, "i16"];
        readonly first: readonly [8, "u16"];
        readonly count: readonly [10, "u16"];
    };
    readonly viewport_choice: {
        readonly byteLength: 8;
        readonly node: readonly [0, "u16"];
        readonly end_width: readonly [2, "u16"];
        readonly first: readonly [4, "u16"];
        readonly count: readonly [6, "u16"];
    };
    readonly viewport_rule: {
        readonly byteLength: 12;
        readonly slot: readonly [0, "u16"];
        readonly end: readonly [2, "u16"];
        readonly base: readonly [4, "i16"];
        readonly step: readonly [6, "i16"];
        readonly divisor: readonly [8, "u16"];
        readonly phase: readonly [10, "u16"];
    };
    readonly geom3dHeader: {
        readonly byteLength: 12;
        readonly version: readonly [0, "u16"];
        readonly vertex_count: readonly [2, "u16"];
        readonly primitive_count: readonly [4, "u16"];
        readonly palette_count: readonly [6, "u16"];
        readonly anchor_count: readonly [8, "u16"];
        readonly phase_count: readonly [10, "u16"];
    };
    readonly anchorPose: {
        readonly byteLength: 4;
        readonly dx: readonly [0, "i8"];
        readonly dy: readonly [1, "i8"];
        readonly opacity: readonly [2, "u8"];
        readonly blur: readonly [3, "u8"];
    };
    readonly passGrid: {
        readonly byteLength: 12;
        readonly width: readonly [0, "u16"];
        readonly height: readonly [2, "u16"];
        readonly tiles: readonly [4, "u16"];
        readonly filters: readonly [6, "u16"];
        readonly views: readonly [8, "u16"];
        readonly scale: readonly [10, "u16"];
    };
    readonly colorSpan: {
        readonly byteLength: 8;
        readonly x: readonly [0, "u16"];
        readonly y: readonly [2, "u16"];
        readonly count: readonly [4, "u16"];
        readonly color_index: readonly [6, "u16"];
    };
    readonly uvSurface: {
        readonly byteLength: 8;
        readonly width: readonly [0, "u16"];
        readonly height: readonly [2, "u16"];
        readonly span_count: readonly [4, "u16"];
        readonly sample_count: readonly [6, "u16"];
    };
    readonly uvSpan: {
        readonly byteLength: 6;
        readonly x: readonly [0, "u16"];
        readonly y: readonly [2, "u16"];
        readonly count: readonly [4, "u16"];
    };
    readonly uvSample: {
        readonly byteLength: 4;
        readonly u: readonly [0, "u16"];
        readonly v: readonly [2, "u8"];
        readonly coverage: readonly [3, "u8"];
    };
    readonly geom3dVertex: {
        readonly byteLength: 6;
        readonly x: readonly [0, "i16"];
        readonly y: readonly [2, "i16"];
        readonly z: readonly [4, "i16"];
    };
    readonly geom3dPrimitive: {
        readonly byteLength: 12;
        readonly kind: readonly [0, "u8"];
        readonly color_index: readonly [1, "u8"];
        readonly a: readonly [2, "u16"];
        readonly b: readonly [4, "u16"];
        readonly c: readonly [6, "u16"];
        readonly size: readonly [8, "u16"];
        readonly highlight: readonly [10, "u8"];
        readonly shadow: readonly [11, "u8"];
    };
    readonly anchor3d: {
        readonly byteLength: 10;
        readonly node_delta: readonly [0, "u16"];
        readonly x: readonly [2, "i16"];
        readonly y: readonly [4, "i16"];
        readonly z: readonly [6, "i16"];
        readonly flags: readonly [8, "u16"];
    };
};
