/**
 * Curated starter plays for the Hockey Practice Planner
 *
 * A static pack of common drills and set plays that coaches can copy into
 * their team's play library as editable templates.
 *
 * Coordinate system (matches lib/utils/canvas/rink-renderer.ts):
 * - Rink coordinates are in feet: x 0-200 (left to right), y 0-85 (top to bottom)
 * - Left goal line x=11, right goal line x=189; blue lines x=75 and x=125
 * - Center ice (100, 42.5); end-zone faceoff dots at x=31/169, y=20.5/64.5
 *
 * Diagram conventions used across the pack:
 * - Meaning is carried by `action` (skate, backskate, carry, lateral, pass,
 *   shot, line) and `role` (F/D forwards and defense, O opponents, G goalie,
 *   C coach), never by color alone; colors are just the theme defaults
 * - Player markers are 6 ft radius, so centers are kept >= 12 ft apart
 * - A left-end net is rotated 180° so it opens toward center ice
 * - Drills confined to part of the ice carry an explicit ice area (practice
 *   planner 2a); drills that span the ice leave it unset (full ice)
 * - Every drill is tagged (focus, goalies); a "required" drill draws its
 *   goalie(s), a "none" drill draws none (goaltender-aware drills)
 * - Every drill carries age groups (age-group templates); [] means it suits
 *   every age
 * - Small-area nets sit off the goal lines, square to the boards, with their
 *   mouth facing the middle of the drill's area
 */

import {
    PLAY_DATA_VERSION,
    type DrawingElement,
    type EquipmentItem,
    type EquipmentKind,
    type PlayData,
    type PlayFocus,
    type PlayGoalies,
    type PlayerIcon,
    type PlayerRole,
    type Position,
    type StrokeAction,
    type TextAnnotation,
} from "@/types/practice-planner";
import type { AgeGroup } from "@/lib/utils/age-groups";
import { DEFAULT_END_FOR_ACTION, ROLE_DEFAULT_COLORS } from "@/lib/utils/canvas/notation";

export interface StarterPlay {
    /** Stable slug: React keys, thumbnail caching, and the static planner's seeded-id set */
    id: string;
    name: string;
    /** Coaching description, at most 500 characters (PlayEditor's limit) */
    description: string;
    focus: PlayFocus;
    goalies: PlayGoalies;
    /** [] = every age (age-group templates R2) */
    ageGroups: readonly AgeGroup[];
    playData: PlayData;
}

const SKATE_COLOR = "#212121";
const PASS_COLOR = "#1976D2";
const SHOT_COLOR = "#D32F2F";
const OPPONENT_ROUTE_COLOR = "#D32F2F";
const ZONE_COLOR = "#0D47A1";

type Point = [x: number, y: number];

const toPositions = (points: Point[]): Position[] =>
    points.map(([x, y]) => ({ x, y }));

type Side = "us" | "them" | "goalie" | "coach";

function player(id: string, label: string, x: number, y: number, side: Side = "us"): PlayerIcon {
    // A label "C" on side "us" means center (a forward); a coach is side "coach".
    const role: PlayerRole =
        side === "them" ? "O" : side === "goalie" ? "G" : side === "coach" ? "C" : label.startsWith("D") ? "D" : "F";
    return { id, role, label, position: { x, y }, color: ROLE_DEFAULT_COLORS[role] };
}

const goalie = (id: string, x: number, y: number) => player(id, "G", x, y, "goalie");
const coach = (id: string, x: number, y: number) => player(id, "C", x, y, "coach");

function stroke(action: StrokeAction, id: string, color: string, strokeWidth: number, points: Point[]): DrawingElement {
    return { id, action, path: "straight", end: DEFAULT_END_FOR_ACTION[action], points: toPositions(points), color, strokeWidth };
}

const skate = (id: string, ...points: Point[]) => stroke("skate", id, SKATE_COLOR, 3, points);
/** A skate that ends in a hockey stop (end "stop"). */
const skateStop = (id: string, ...points: Point[]): DrawingElement => ({ ...stroke("skate", id, SKATE_COLOR, 3, points), end: "stop" });
const backskate = (id: string, ...points: Point[]) => stroke("backskate", id, SKATE_COLOR, 3, points);
/** Shuffles, T-pushes and crossovers. */
const lateral = (id: string, ...points: Point[]) => stroke("lateral", id, SKATE_COLOR, 3, points);
const carry = (id: string, ...points: Point[]) => stroke("carry", id, SKATE_COLOR, 3, points);
const pass = (id: string, ...points: Point[]) => stroke("pass", id, PASS_COLOR, 2, points);
const shot = (id: string, ...points: Point[]) => stroke("shot", id, SHOT_COLOR, 2, points);
const opponentRoute = (id: string, ...points: Point[]) => stroke("skate", id, OPPONENT_ROUTE_COLOR, 2, points);
const zoneLine = (id: string, ...points: Point[]) => stroke("line", id, ZONE_COLOR, 2, points);

function gear(kind: EquipmentKind, id: string, x: number, y: number, rotation = 0): EquipmentItem {
    return { id, kind, position: { x, y }, rotation };
}
/** The left-end net, opening toward center ice. */
const leftNet = (id: string) => gear("net", id, 11, 42.5, 180);
const rightNet = (id: string) => gear("net", id, 189, 42.5);
/** A net on a goal line at height `y`, opening toward center ice. */
const goalLineNet = (id: string, x: 11 | 189, y: number) => gear("net", id, x, y, x === 11 ? 180 : 0);
/** A small-area net off the goal lines: rotation 90 opens toward the top boards, 270 toward the bottom, 180 toward the right end. */
const smallNet = (id: string, x: number, y: number, rotation: 90 | 180 | 270) => gear("net", id, x, y, rotation);
const cone = (id: string, x: number, y: number) => gear("cone", id, x, y);
const pylon = (id: string, x: number, y: number) => gear("pylon", id, x, y);
const pucks = (id: string, x: number, y: number) => gear("puckPile", id, x, y);

function note(id: string, text: string, x: number, y: number, color: string = "#000000", fontSize = 8): TextAnnotation {
    return { id, text, position: { x, y }, fontSize, color };
}

export const STARTER_PLAYS: readonly StarterPlay[] = [
    {
        id: "starter-breakout-5man",
        name: "Breakout (5-Man)",
        description:
            "Standard controlled breakout out of the defensive zone. D1 retrieves behind the net and hits the strong-side winger on the wall; the winger chips to the center swinging through the middle with speed while the weak-side winger stretches the far wall.",
        focus: "team",
        goalies: "optional",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("bo-d1", "D1", 16, 56),
                player("bo-d2", "D2", 27, 30),
                player("bo-lw", "LW", 40, 12),
                player("bo-rw", "RW", 40, 74),
                player("bo-c", "C", 48, 42.5),
            ],
            drawings: [
                pass("bo-pass1", [20, 51], [35.5, 16.8]),
                skate("bo-lw-route", [46, 11], [72, 9]),
                pass("bo-pass2", [58, 14], [66, 34]),
                skate("bo-c-route", [52, 40], [64, 36], [95, 38]),
                skate("bo-rw-route", [46, 73], [85, 71]),
                skate("bo-d2-route", [32, 32], [55, 34]),
            ],
            equipment: [],
            annotations: [],
            area: { kind: "half-left" },
        },
    },
    {
        id: "starter-3man-weave",
        name: "3-Man Weave",
        description:
            "Full-ice passing and timing drill in three lanes. Pass and follow behind the next two skaters, filling the lane the puck came from. Emphasize crisp tape-to-tape passes, skating full speed through the crossovers, and finishing with a shot in stride.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("wv-f1", "F1", 16, 15),
                player("wv-f2", "F2", 16, 42.5),
                player("wv-f3", "F3", 16, 70),
            ],
            drawings: [
                skate("wv-f1-route", [24, 15], [70, 42.5], [120, 70], [170, 15]),
                skate("wv-f2-route", [24, 42.5], [70, 70], [120, 15], [170, 42.5]),
                skate("wv-f3-route", [24, 70], [70, 15], [120, 42.5], [170, 70]),
                pass("wv-pass1", [32, 36], [50, 28]),
                pass("wv-pass2", [88, 58], [106, 40]),
            ],
            equipment: [
                { id: "wv-pucks", kind: "puckPile", position: { x: 8, y: 42.5 }, rotation: 0 },
                { id: "wv-net", kind: "net", position: { x: 189, y: 42.5 }, rotation: 0 },
            ],
            annotations: [],
        },
    },
    {
        id: "starter-pp-umbrella",
        name: "Power-Play Umbrella",
        description:
            "1-3-1 umbrella setup on the power play. The point quarterback distributes to the flank shooters at the top of the circles for one-timers while the bumper occupies the middle of the box and the net-front player screens the goalie and hunts tips and rebounds.",
        focus: "team",
        goalies: "optional",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("pp-pt", "PT", 132, 42.5),
                player("pp-f1", "F1", 150, 13),
                player("pp-f2", "F2", 150, 72),
                player("pp-bp", "BP", 160, 41),
                player("pp-nf", "NF", 186, 44),
            ],
            drawings: [
                pass("pp-pass1", [136, 36], [148, 20]),
                pass("pp-pass2", [136, 49], [148, 66]),
                shot("pp-shot", [155, 17], [183, 38]),
            ],
            equipment: [],
            annotations: [note("pp-note", "Screen", 168, 58)],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-pk-box",
        name: "Penalty-Kill Box",
        description:
            "Basic box penalty kill in the defensive zone. All four killers keep sticks in passing lanes and shift as a unit toward the puck side, denying seam passes through the middle. Pressure only when the puck carrier bobbles or turns their back.",
        focus: "team",
        goalies: "optional",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("pk-d1", "D1", 24, 29),
                player("pk-d2", "D2", 24, 56),
                player("pk-f1", "F1", 50, 29),
                player("pk-f2", "F2", 50, 56),
                player("pk-o1", "O1", 34, 8, "them"),
                player("pk-o2", "O2", 70, 42.5, "them"),
            ],
            drawings: [
                skate("pk-shift1", [24, 25], [28, 16]),
                skate("pk-shift2", [48, 25], [42, 17]),
                skate("pk-shift3", [24, 52], [26, 42]),
                skate("pk-shift4", [50, 52], [48, 42]),
            ],
            equipment: [],
            annotations: [note("pk-note", "Shift", 36, 70)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-122-forecheck",
        name: "1-2-2 Forecheck",
        description:
            "Conservative forecheck that traps the breakout. F1 angles the puck carrier to one wall and takes away the D-to-D pass; F2 and F3 seal the boards on each side while both defensemen hold the middle of the neutral zone to swallow chips and stretch passes.",
        focus: "team",
        goalies: "none",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("fc-f1", "F1", 152, 42.5),
                player("fc-f2", "F2", 128, 18),
                player("fc-f3", "F3", 128, 67),
                player("fc-d1", "D1", 92, 28),
                player("fc-d2", "D2", 92, 58),
                player("fc-o1", "O1", 180, 62, "them"),
            ],
            drawings: [
                skate("fc-f1-route", [158, 46], [172, 58]),
                skate("fc-f2-route", [132, 15], [150, 10]),
                skate("fc-f3-route", [132, 70], [150, 75]),
                opponentRoute("fc-o1-route", [176, 68], [158, 76]),
            ],
            equipment: [],
            annotations: [note("fc-note", "Angle", 162, 52)],
        },
    },
    {
        id: "starter-low-cycle",
        name: "Low Cycle",
        description:
            "Offensive-zone puck protection below the goal line. The puck carrier drives up the half-wall and chips the puck back along the boards to the rotating teammate; the three forwards keep rotating corner, half-wall, and slot until a lane opens to attack the net.",
        focus: "team",
        goalies: "optional",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("cy-f1", "F1", 176, 68),
                player("cy-f2", "F2", 150, 73),
                player("cy-f3", "F3", 163, 44),
                player("cy-d1", "D1", 130, 58),
            ],
            drawings: [
                pass("cy-chip", [168, 78], [182, 70.8]),
                skate("cy-f1-route", [176, 62], [170, 48]),
                skate("cy-f2-route", [156, 74], [170.5, 71.5]),
                skate("cy-f3-route", [158, 48], [146, 64]),
            ],
            equipment: [],
            annotations: [],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-point-shot-screen",
        name: "Point Shot with Screen",
        description:
            "Simple offensive-zone set to generate traffic goals. The corner forward wins the puck and moves it to the point; the net-front forward establishes a screen in front of the goalie while the high slot forward crashes for tips and rebounds off the point shot.",
        focus: "team",
        goalies: "required",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ps-d1", "D1", 130, 30),
                player("ps-d2", "D2", 130, 60),
                player("ps-nf", "NF", 171, 45),
                player("ps-f2", "F2", 170, 72),
                player("ps-f3", "F3", 155, 22),
                goalie("ps-g", 183, 42.5),
            ],
            drawings: [
                pass("ps-pass1", [164, 66], [136, 36]),
                shot("ps-shot", [136, 31], [177, 38]),
                skate("ps-f3-route", [158, 27], [170, 37]),
            ],
            equipment: [
                { id: "ps-pucks", kind: "puckPile", position: { x: 128, y: 45 }, rotation: 0 },
                rightNet("ps-net"),
            ],
            annotations: [note("ps-note", "Screen", 160, 60, "#000000", 6)],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-dzone-coverage",
        name: "D-Zone Coverage",
        description:
            "Base defensive-zone structure. Defensemen own the net-front and battle in the corners, wingers cover the points, and the center supports low. Protect the house: keep opponents to the outside and box out on every shot.",
        focus: "team",
        goalies: "optional",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("dz-g", "G", 17, 42.5, "goalie"),
                player("dz-d1", "D1", 27, 26),
                player("dz-d2", "D2", 27, 59),
                player("dz-c", "C", 47, 42.5),
                player("dz-lw", "LW", 61, 13),
                player("dz-rw", "RW", 61, 72),
            ],
            drawings: [
                zoneLine("dz-house", [11, 27], [33, 27], [43, 42.5], [33, 58], [11, 58]),
                skate("dz-d1-route", [24, 22], [16, 14]),
                skate("dz-d2-route", [24, 63], [16, 71]),
                skate("dz-lw-route", [64, 10], [72, 7]),
                skate("dz-rw-route", [64, 75], [72, 78]),
                skate("dz-c-route", [43, 38], [36, 32]),
            ],
            equipment: [],
            annotations: [note("dz-note", "House", 23, 51, ZONE_COLOR, 6)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-nz-regroup",
        name: "Neutral-Zone Regroup",
        description:
            "Regroup to attack with speed instead of forcing a play at the offensive blue line. Forwards peel back, the defensemen move the puck D-to-D, and the center curls underneath to take the second pass in stride while both wingers stretch wide.",
        focus: "team",
        goalies: "none",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("rg-d1", "D1", 58, 30),
                player("rg-d2", "D2", 58, 55),
                player("rg-c", "C", 92, 34),
                player("rg-lw", "LW", 106, 12),
                player("rg-rw", "RW", 106, 73),
            ],
            drawings: [
                pass("rg-pass1", [58, 36], [58, 49]),
                skate("rg-c-route", [88, 26], [76, 38], [84, 50], [112, 49]),
                pass("rg-pass2", [63, 54], [80, 51]),
                skate("rg-lw-route", [112, 12], [138, 15]),
                skate("rg-rw-route", [112, 73], [138, 70]),
            ],
            equipment: [],
            annotations: [],
        },
    },
    {
        id: "starter-goalie-angles-depth",
        name: "Angles & Depth: Five-Spot Shooting",
        description:
            "Five shooters on an arc from post to post. The coach points to a shooter; the goalie shuffles to square up, sets the feet and finds depth at the top of the crease before the release. Shooters wait until the goalie is set and shoot to the body first, then the corners. Teach: lead with the eyes, short shuffles between neighboring spots (T-pushes for bigger moves), shoulders square to the puck, and back off toward the post as the angle gets sharper. 10–15 min; rotate goalies every 10 shots.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ga-g", 17, 42.5),
                player("ga-s1", "1", 30, 14),
                player("ga-s2", "2", 40, 27),
                player("ga-s3", "3", 44, 42.5),
                player("ga-s4", "4", 40, 58),
                player("ga-s5", "5", 30, 71),
            ],
            drawings: [
                zoneLine("ga-angle-line", [40, 27], [11, 42.5]),
                lateral("ga-g-shuffle", [23.5, 35.5], [26, 39], [26.5, 42.5], [26, 46], [23.5, 49.5]),
                shot("ga-shot1", [33, 18], [21, 36.5]),
                shot("ga-shot3", [38, 42.5], [24, 42.5]),
                shot("ga-shot5", [33, 67], [21, 48.5]),
            ],
            equipment: [leftNet("ga-net"), pucks("ga-pucks", 54, 42.5)],
            annotations: [note("ga-note", "Set first", 20, 83, "#000000", 6)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-butterfly-recovery",
        name: "Butterfly Drop & Recovery",
        description:
            "The coach shoots low to either pad from the slot. The goalie drops into the butterfly, smothers or controls the shot, then recovers toward the next shooter on the flank: lead leg up on the side the goalie is moving to, push off the trailing leg, and arrive square before the flank shooter releases. Teach: knees together, pads flat to seal the ice, hands out in front, stick blade covering the five-hole, and never recover by standing straight up. 6–8 min, alternate sides.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("bf-g", 17, 42.5),
                coach("bf-c", 38, 42.5),
                player("bf-s1", "S1", 32, 22),
                player("bf-s2", "S2", 32, 63),
            ],
            drawings: [
                shot("bf-shot1", [32, 43], [24, 44.5]),
                lateral("bf-recover-up", [17.5, 35.5], [17.5, 29.5]),
                shot("bf-shot2", [26.5, 26], [21, 31]),
                lateral("bf-recover-down", [17.5, 49.5], [17.5, 55.5]),
                shot("bf-shot3", [26.5, 59], [21, 54]),
            ],
            equipment: [leftNet("bf-net"), pucks("bf-pucks", 42, 50)],
            annotations: [note("bf-note", "Lead leg up", 8, 76, "#000000", 6)],
            area: { kind: "custom", rect: { x: 0, y: 10, w: 50, h: 68 } },
        },
    },
    {
        id: "starter-goalie-post-to-post",
        name: "Post-to-Post: RVH and Pushes",
        description:
            "F1 carries from the corner behind the net and tries a wrap-around at the far post. With the puck below the goal line, the goalie seals the near post in reverse-VH (RVH): post pad flat on the ice against the post, back skate loaded. As F1 wraps, the goalie rotates and pushes across to seal the far post. Option two: F1 stops and passes out to F2 in the slot; the goalie rises out of RVH and T-pushes to square up. Use RVH only while the puck is below the goal line. 6–8 min.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("pt-g", 17, 37.5),
                player("pt-f1", "F1", 16, 16),
                player("pt-f2", "F2", 38, 50),
            ],
            drawings: [
                carry("pt-wrap", [11, 21], [5, 30], [5, 55], [12, 64]),
                lateral("pt-g-push", [17, 44.5], [17, 50]),
                shot("pt-wrap-shot", [12, 56], [12.5, 48]),
                pass("pt-pass-out", [7, 57], [32, 51.5]),
                shot("pt-shot2", [32.5, 48], [23, 41.5]),
            ],
            equipment: [leftNet("pt-net"), pucks("pt-pucks", 30, 14)],
            annotations: [note("pt-note", "RVH", 24, 30, "#000000", 6)],
            area: { kind: "custom", rect: { x: 0, y: 10, w: 45, h: 65 } },
        },
    },
    {
        id: "starter-goalie-rebound-control",
        name: "Rebound Control: Steer to the Corners",
        description:
            "A shooter in the high slot shoots low to the pads while F1 and F2 crash the posts on every shot. The goalie angles the pad or the stick blade so the rebound kicks to the corner cones, never back into the slot. Anything left in front, the forwards bury. Count the rebounds that reach the cones. Progress to shots at the body (absorb and cover) and the blocker (deflect to the corner). 10–15 min.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("rc-g", 17, 42.5),
                player("rc-s", "S", 48, 42.5),
                player("rc-f1", "F1", 30, 22),
                player("rc-f2", "F2", 30, 63),
            ],
            drawings: [
                shot("rc-shot", [42, 42.5], [24, 44]),
                skate("rc-f1-crash", [33.5, 27], [23, 34]),
                skate("rc-f2-crash", [33.5, 58], [23, 51]),
                zoneLine("rc-steer-low", [16, 50], [9, 72]),
                zoneLine("rc-steer-high", [16, 35], [9, 13]),
            ],
            equipment: [leftNet("rc-net"), cone("rc-cone-low", 10, 76), cone("rc-cone-high", 10, 9), pucks("rc-pucks", 56, 42.5)],
            annotations: [note("rc-note", "To the corners", 20, 83, "#000000", 6)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-screens",
        name: "Tracking Through Screens",
        description:
            "D2 passes to D1, who shoots low through traffic while a screener stands at the top of the crease and moves across the goalie's eyes on the pass. The goalie finds the puck by looking around the screen, low and beside the screener's hips, not over the top; holds the crease and the angle; and stays big and patient instead of dropping early. Screener: stick on the ice, no contact with the goalie. 8 min; switch screeners every few shots.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("sc-g", 17, 42.5),
                player("sc-x", "X", 30, 47.5),
                player("sc-d1", "D1", 68, 28),
                player("sc-d2", "D2", 68, 58),
            ],
            drawings: [
                pass("sc-pass", [68, 52], [68, 34]),
                shot("sc-shot", [64, 30], [24, 40.5]),
                skate("sc-screen-move", [36, 49], [36, 40.5]),
                lateral("sc-g-look", [20, 35.5], [20, 30]),
            ],
            equipment: [leftNet("sc-net"), pucks("sc-pucks", 72, 43)],
            annotations: [note("sc-note", "Look around", 20, 83, "#000000", 6)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-puck-handling",
        name: "Goalie Puck Handling: Stop and Set",
        description:
            "The coach rims a puck around the boards. The goalie leaves the net early, stops the rim behind the net with the stick on the ice and the glove behind it, and either sets the puck flat beside the net for D1 or moves it up the wall to the winger, on D1's call: \"set\", \"reverse\" or \"wall\". Then the goalie gets back to the crease the short way, stick first. Teach: read the rim early, don't chase pucks you can't reach first, and leave it flat, never on edge. 6 min.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ph-g", 17, 42.5),
                coach("ph-c", 80, 72),
                player("ph-d1", "D1", 28, 14),
                player("ph-lw", "LW", 55, 7),
            ],
            drawings: [
                pass("ph-rim-pass", [75, 76.5], [40, 82], [12, 78], [4, 62], [4, 50]),
                skate("ph-g-route", [12, 47], [5, 53]),
                pass("ph-set-pass", [6, 50], [7, 33]),
                pass("ph-wall-pass", [6, 36], [10, 17], [18, 5], [48, 5]),
            ],
            equipment: [leftNet("ph-net"), pucks("ph-pucks", 86, 76)],
            annotations: [note("ph-note", "Set · Reverse · Wall", 24, 52, "#000000", 6)],
            area: { kind: "half-left" },
        },
    },
    {
        id: "starter-goalie-breakaways",
        name: "Breakaways and Shootout",
        description:
            "Shooters attack from center ice one at a time, alternating a shot and a deke. The goalie starts at the top of the crease, matches the shooter's speed with a controlled backward glide (C-cuts), keeps the gap so the shooter can't get wide, and stays patient: don't open up or drop first, and follow the puck on the deke. Shooters must finish within 8 seconds. Finish with a three-round shootout. 8–10 min.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("bk-g", 22, 42.5),
                player("bk-f1", "F1", 92, 42.5),
                player("bk-f2", "F2", 93, 28),
                player("bk-f3", "F3", 93, 57),
            ],
            drawings: [
                carry("bk-carry", [86, 42.5], [55, 40], [39, 38]),
                shot("bk-shot", [37, 38], [28.5, 40]),
                carry("bk-deke", [39, 40], [31, 52], [24, 50.5]),
                backskate("bk-g-glide", [24, 35.5], [15, 37]),
            ],
            equipment: [leftNet("bk-net"), pucks("bk-pucks", 98, 72)],
            annotations: [note("bk-note", "Match speed", 40, 22, "#000000", 6)],
            area: { kind: "half-left" },
        },
    },
    {
        id: "starter-goalie-warmup",
        name: "Goalie Warm-Up",
        description:
            "Every goalie's warm-up before team drills, run by a coach (5–8 min). Start with slow shots to the body so the goalie finds pucks: five to the blocker, five to the glove, five to each pad, all from the slot. Then the flank shooters shoot to the far pad so the goalie pushes and seals. Finish with five quicker shots anywhere. Shooters hit the goalie; the goal is touch and confidence, not goals.",
        focus: "goalies",
        goalies: "required",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("wu-g", 17, 42.5),
                coach("wu-c", 40, 42.5),
                player("wu-f1", "F1", 36, 18),
                player("wu-f2", "F2", 36, 67),
            ],
            drawings: [
                shot("wu-shot1", [34, 42.5], [24, 42]),
                shot("wu-shot2", [33, 22], [23, 49.5]),
                shot("wu-shot3", [33, 63], [23, 35.5]),
            ],
            equipment: [leftNet("wu-net"), pucks("wu-pucks", 48, 47)],
            annotations: [note("wu-note", "Hit the goalie", 20, 83, "#000000", 6)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-crease-pattern",
        name: "Crease Movement Pattern",
        description:
            "A skating pattern for crease movement, on the coach's whistle: T-push to the top post, step out to the top of the crease, C-cut back to the bottom post. Finish with a shot from F1 so every rep ends in a save. Teach: lead with the head and eyes, rotate the hips before the push, stop square with no drift, stick on the ice the whole time. With two goalies, run it at both ends. 5 min.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("cp-g", 17, 42.5),
                coach("cp-c", 40, 42.5),
                player("cp-f1", "F1", 36, 64),
            ],
            drawings: [
                lateral("cp-push-top", [17, 35.5], [17, 30]),
                skate("cp-out", [19, 31], [25, 39.5]),
                backskate("cp-back", [25, 45.5], [18, 54.5]),
                shot("cp-shot", [31.5, 60], [20, 53]),
            ],
            equipment: [leftNet("cp-net"), cone("cp-cone-top", 16, 28), cone("cp-cone-out", 27, 42.5), cone("cp-cone-bottom", 16, 57), pucks("cp-pucks", 44, 66)],
            annotations: [note("cp-note", "Post-top-post", 6, 20, "#000000", 5)],
            area: { kind: "custom", rect: { x: 0, y: 12.5, w: 50, h: 60 } },
        },
    },
    {
        id: "starter-skate-edges-crossovers",
        name: "Edges & Crossovers: Circle Figure-Eights",
        description:
            "Forward crossovers around both right-end circles in a figure eight, switching direction through the middle so both edges work. Teach: knees bent, a full push from the outside leg, the inside leg pushing under the body on its outside edge, shoulders level, head and stick up. Second time through, backward crossovers. Add a puck once the pattern is clean. 6–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ec-s1", "S1", 142, 26),
                player("ec-s2", "S2", 133, 14),
                player("ec-s3", "S3", 140, 64),
            ],
            drawings: [
                skate("ec-entry", [147, 28], [154, 31]),
                lateral(
                    "ec-figure-eight",
                    [157, 32.5], [152, 20.5], [157, 8.5], [169, 3.5], [181, 8.5], [186, 20.5], [181, 32.5],
                    [169, 42.5],
                    [157, 52.5], [152, 64.5], [157, 76.5], [169, 81.5], [181, 76.5], [186, 64.5], [181, 52.5], [172, 44],
                ),
                skate("ec-exit", [166, 46], [148, 48]),
            ],
            equipment: [pylon("ec-pylon-top", 169, 20.5), pylon("ec-pylon-bottom", 169, 64.5)],
            annotations: [note("ec-note", "Switch edges", 128, 40, "#000000", 5)],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-skate-transitions",
        name: "Pivots & Transitions: Cone Box",
        description:
            "Skate forward up one side of the box, open the hips and pivot to backward at the cone, skate backward across the top, pivot to forward down the far side, and so on around the box. Teach: pivot at the cone, not after it; turn the hips and shoulders together; keep the stick on the ice and the eyes up the ice; quick feet out of every pivot. Run both directions so the pivots go both ways. 5–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("tr-s1", "S1", 84, 77),
                player("tr-s2", "S2", 97, 77),
                player("tr-s3", "S3", 110, 77),
            ],
            drawings: [
                skate("tr-fwd-left", [85, 70], [85, 23]),
                backskate("tr-back-top", [88, 20], [112, 20]),
                skate("tr-fwd-right", [115, 23], [115, 62]),
                backskate("tr-back-bottom", [112, 65], [88, 65]),
            ],
            equipment: [cone("tr-cone1", 85, 20), cone("tr-cone2", 115, 20), cone("tr-cone3", 115, 65), cone("tr-cone4", 85, 65)],
            annotations: [note("tr-note", "Pivot at cones", 79, 10, "#000000", 5)],
            area: { kind: "zone-neutral" },
        },
    },
    {
        id: "starter-skate-passing-lanes",
        name: "Partner Passing Lanes",
        description:
            "Partners skate the length of the ice about 40 feet apart, passing back and forth at full speed without breaking stride. Pass ahead of your partner's stick so they skate into it; receive on the forehand and backhand alternately and cushion the puck (soft hands, blade angled over the puck). The last pass comes at the far blue line; the receiver drives wide and shoots. Count completed passes per trip. 8 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("pl-a1", "A1", 28, 20),
                player("pl-a2", "A2", 28, 65),
                player("pl-b1", "B1", 15, 20),
                player("pl-b2", "B2", 15, 65),
            ],
            drawings: [
                skate("pl-a1-route", [34, 20], [160, 20]),
                skate("pl-a2-route", [34, 65], [160, 65]),
                pass("pl-pass1", [40, 23], [62, 62]),
                pass("pl-pass2", [78, 62], [100, 23]),
                pass("pl-pass3", [116, 23], [138, 62]),
                carry("pl-a2-drive", [160, 65], [176, 56]),
                shot("pl-shot", [176, 55], [187, 45]),
            ],
            equipment: [rightNet("pl-net"), pucks("pl-pucks", 20, 42.5)],
            annotations: [],
        },
    },
    {
        id: "starter-skate-wrist-shots",
        name: "Wrist-Shot Lanes",
        description:
            "Three lines at the tops of the circles and the high slot. On the whistle, each shooter takes a short pull-in carry and shoots a wrist shot in stride, lines alternating. Teach: the puck starts at the heel of the blade beside the back foot; weight moves from the back foot to the front; roll the wrists and follow through at the target, low for low shots and high for the top corners. Pick a spot before the release. 5–8 min; rotate lines every five shots.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ws-g", 183, 42.5),
                player("ws-s1", "S1", 150, 18),
                player("ws-s2", "S2", 140, 42.5),
                player("ws-s3", "S3", 150, 67),
            ],
            drawings: [
                carry("ws-s1-carry", [154, 22], [162, 28]),
                shot("ws-shot1", [163, 29], [178, 38]),
                carry("ws-s2-carry", [146, 42.5], [158, 42.5]),
                shot("ws-shot2", [159, 42.5], [176, 42.5]),
                carry("ws-s3-carry", [154, 63], [162, 57]),
                shot("ws-shot3", [163, 56], [178, 47]),
            ],
            equipment: [rightNet("ws-net"), pucks("ws-pucks1", 139, 23), pucks("ws-pucks2", 130, 42.5), pucks("ws-pucks3", 139, 62)],
            annotations: [note("ws-note", "Pick a spot", 128, 83, "#000000", 6)],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-skate-puck-protection",
        name: "Puck Protection: Wall Battle",
        description:
            "The coach spots a puck into the corner. F1 wins it and protects it along the wall for 10 seconds against a live defender, staying inside the cones. Teach: wide base and bent knees, the puck on the far side of the body from the defender's stick, the inside arm and hip holding the defender off (legal body position, no hooking), and a cut back when the defender overcommits. Defender: stick on the puck, body between the puck and the net. Swap roles every rep. 5–6 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("pr-f1", "F1", 174, 77),
                player("pr-o1", "O1", 166, 66, "them"),
                coach("pr-c", 163.5, 51),
            ],
            drawings: [
                pass("pr-pass", [168, 56], [186, 72]),
                carry("pr-carry", [186, 72], [193, 65], [194, 58]),
                carry("pr-cutback", [192, 57], [182, 58]),
                opponentRoute("pr-o1-route", [170, 70], [181, 74]),
            ],
            equipment: [cone("pr-cone1", 157, 60), cone("pr-cone2", 157, 82), pucks("pr-pucks", 157, 51)],
            annotations: [note("pr-note", "10 seconds", 170, 51.5, "#000000", 4.5)],
            area: { kind: "custom", rect: { x: 155, y: 45, w: 45, h: 40 } },
        },
    },
    {
        id: "starter-skate-small-area-2v2",
        name: "Small-Area 2-on-2 Battle",
        description:
            "The coach spots pucks into the zone: two attackers against two defenders, 30–40 second shifts, everything below the tops of the circles. Attackers get to the net fast; one takes the puck to the net, the other finds open ice for a pass or a rebound. Defenders: stick on the puck, take away the middle, win it and move it to the coach to switch. Keep score, because battles need consequences. 10–12 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("sa-g", 183, 42.5),
                player("sa-f1", "F1", 155, 26),
                player("sa-f2", "F2", 150, 56),
                player("sa-o1", "O1", 169, 31, "them"),
                player("sa-o2", "O2", 156, 70, "them"),
                coach("sa-c", 138, 78),
            ],
            drawings: [
                pass("sa-pass1", [141, 73], [146, 63]),
                carry("sa-f2-carry", [155, 60], [166, 66], [176, 62]),
                skate("sa-f1-route", [157, 31], [158, 40]),
                pass("sa-pass2", [176, 60], [160, 46]),
                shot("sa-shot", [161, 46], [176, 44]),
            ],
            equipment: [rightNet("sa-net"), pucks("sa-pucks", 128, 80)],
            annotations: [],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-skate-stops-starts",
        name: "Stops & Starts",
        description:
            "Skate from the goal line to the near blue line, two-foot hockey stop, and sprint back; then to the red line and back, then the far blue line and back. Stop facing the same wall on the way out and the other wall on the way back so both sides get worked. Teach: drop the hips, turn the hips and shoulders together, skates about shoulder-width apart, and dig in the inside edge of the front skate and the outside edge of the back skate. Explode out with short, quick first strides. 4–5 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ss-s1", "S1", 14, 20),
                player("ss-s2", "S2", 14, 42.5),
                player("ss-s3", "S3", 14, 65),
            ],
            drawings: [
                skateStop("ss-s1-out", [20, 20], [73, 20]),
                skateStop("ss-s1-back", [73, 25], [20, 25]),
                skateStop("ss-s2-out", [20, 42.5], [98, 42.5]),
                skateStop("ss-s3-out", [20, 65], [123, 65]),
            ],
            equipment: [],
            annotations: [note("ss-note", "Stop facing the same wall", 24, 36, "#000000", 5)],
        },
    },
    {
        id: "starter-skate-stickhandling",
        name: "Stickhandling: Cone Weave",
        description:
            "Carry the puck through the cones with quick side-to-side handles, finish around the last cone with a toe drag, and pass to the next skater. Teach: the puck in the middle of the blade, a loose bottom hand, the top hand doing the work, the puck moving wider than the body, and the eyes up between cones (glance down, don't stare). Progress: forehand only, backhand only, then one hand on the stick. 5–6 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("st-s1", "S1", 85, 15),
                player("st-s2", "S2", 98, 15),
                player("st-s3", "S3", 111, 15),
            ],
            drawings: [
                carry("st-weave", [84, 21], [82, 30], [86, 36], [96, 49], [106, 36], [116, 49], [122, 42.5], [119, 33]),
                pass("st-pass", [117, 29], [92, 29]),
                skate("st-s2-next", [95, 21], [92, 28]),
            ],
            equipment: [cone("st-cone1", 86, 42.5), cone("st-cone2", 96, 42.5), cone("st-cone3", 106, 42.5), cone("st-cone4", 116, 42.5), pucks("st-pucks", 78, 6)],
            annotations: [note("st-note", "Eyes up", 88, 70, "#000000", 6)],
            area: { kind: "zone-neutral" },
        },
    },
    {
        id: "starter-goalie-quarter-station",
        name: "Goalie Station: Track, Set, Save",
        description:
            "A goalie station in one quarter of the ice that stays put while the skater groups rotate. Set a net on the goal line, level with the bottom faceoff dot. A helper passes to the coach, so the goalie follows the pass, squares up and sets before the coach shoots from the slot. Start with shots to the body, then low to each pad. Teach: eyes on the puck, short shuffles, stick on the ice, glove up, and back to the feet after every save. Young players can take turns in net.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u6", "u8", "u10", "u12"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("gq-g", 17, 64.5),
                coach("gq-c", 42, 64.5),
                player("gq-h1", "H1", 34, 50),
                player("gq-h2", "H2", 34, 79),
            ],
            drawings: [
                pass("gq-pass1", [37, 54], [39, 57.5]),
                pass("gq-pass2", [37, 75], [39.5, 71]),
                lateral("gq-track", [21, 58], [21, 71]),
                shot("gq-shot", [36, 64.5], [24, 64.5]),
            ],
            equipment: [goalLineNet("gq-net", 11, 64.5), pucks("gq-pucks", 52, 64.5)],
            annotations: [note("gq-note", "Square up", 44, 83, "#000000", 5)],
            area: { kind: "zone-left-bottom" },
        },
    },
    {
        id: "starter-skate-edge-circuit",
        name: "Edge Circuit: Circle and Cones",
        description:
            "Edge work in one quarter of the ice. Skate forward crossovers all the way around the faceoff circle, then carve through the line of cones on deep inside and outside edges and rejoin the line. Teach: knees bent, a full push from the outside leg, the inside foot crossing over, shoulders level, eyes up. Change direction every other turn so both edges work, and add a puck once the pattern is easy. 8–10 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ci-s1", "S1", 55, 33),
                player("ci-s2", "S2", 55, 20.5),
                player("ci-s3", "S3", 60, 8),
            ],
            drawings: [
                skate("ci-entry", [50, 31], [47.5, 27]),
                lateral("ci-circle", [47, 24], [42.3, 31.8], [31, 36.5], [19.7, 31.8], [15, 20.5], [19.7, 9.2], [31, 4.5], [42.3, 9.2], [46, 15]),
                skate("ci-weave", [64, 6], [73, 12], [66, 24], [73, 36], [68, 40]),
            ],
            equipment: [cone("ci-cone1", 69.5, 12), cone("ci-cone2", 69.5, 24), cone("ci-cone3", 69.5, 36)],
            annotations: [],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-skate-obstacle-lane",
        name: "Obstacle Lane: Puck Control",
        description:
            "A lane of cones and a tire across one quarter of the ice. Carry the puck through the lane, weaving above and below each obstacle, finish around the last cone, pass back to the next skater and join the line. Teach: soft hands, the puck in the middle of the blade, small quick steps, and eyes up between obstacles (glance down, don't stare). Progress to backhand only, then one hand on the stick. 8–10 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ol-s1", "S1", 80, 36),
                player("ol-s2", "S2", 93, 36),
                player("ol-s3", "S3", 106, 36),
            ],
            drawings: [
                carry("ol-carry", [80, 30], [86, 11], [96, 27], [106, 11], [116, 27], [121, 19]),
                pass("ol-pass", [119, 24], [100, 31]),
                skate("ol-next", [93, 30], [84, 26]),
            ],
            equipment: [
                cone("ol-cone1", 86, 19),
                cone("ol-cone2", 96, 19),
                gear("tire", "ol-tire", 106, 19),
                cone("ol-cone3", 116, 19),
                pucks("ol-pucks", 78, 8),
            ],
            annotations: [],
            area: { kind: "zone-neutral-top" },
        },
    },
    {
        id: "starter-skate-quarter-2v2",
        name: "Quarter-Ice 2-on-2",
        description:
            "Two on two in one quarter of the ice, with a small net at each end. The coach spots a puck; the pair that wins it attacks the far net and the other pair defends, and every change of possession flips the direction. 30-second shifts, then the next four go. Attackers: support the puck carrier and get open. Defenders: stick on the puck, body between the puck and the net. Keep score. 8–10 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("q2-f1", "F1", 150, 55),
                player("q2-f2", "F2", 158, 76),
                player("q2-o1", "O1", 166, 60, "them"),
                player("q2-o2", "O2", 146, 72, "them"),
                coach("q2-c", 130, 80),
            ],
            drawings: [
                pass("q2-pass", [135, 79], [150, 78]),
                carry("q2-carry", [162, 75], [172, 74], [178, 70]),
                shot("q2-shot", [179, 69], [185, 66.5]),
                skate("q2-f1-route", [154, 58], [166, 50]),
            ],
            equipment: [goalLineNet("q2-net-right", 189, 64.5), smallNet("q2-net-left", 136, 64.5, 180), pucks("q2-pucks", 128, 82)],
            annotations: [],
            area: { kind: "zone-right-bottom" },
        },
    },
    {
        id: "starter-skate-give-and-go",
        name: "Give-and-Go Triangle",
        description:
            "Three skaters in one quarter of the ice. S1 passes to S2, skates hard around the cone and gets the puck straight back, then carries to S3, who starts the next give-and-go. Teach: pass to the target, then move at once; the receiver shows a target with the stick on the ice; the return pass leads the skater; heads up before every pass. Switch direction after every few turns. 8–10 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u10", "u12", "u14"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("gg-s1", "S1", 20, 32),
                player("gg-s2", "S2", 46, 8),
                player("gg-s3", "S3", 62, 30),
            ],
            drawings: [
                pass("gg-pass1", [25, 28], [40, 13]),
                skate("gg-s1-route", [26, 34], [36, 30], [44, 22]),
                pass("gg-pass2", [47, 14], [48, 24]),
                carry("gg-carry", [49, 26], [55, 30]),
            ],
            equipment: [cone("gg-cone", 34, 22), pucks("gg-pucks", 12, 36)],
            annotations: [],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-skate-quick-release",
        name: "Quick-Release Shooting",
        description:
            "A coach passes from the corner; the shooter takes it in stride at the top of the circle and shoots in one motion, without stopping the puck first. Two lines take turns. Teach: catch the pass in front of the body with soft hands, keep the puck moving toward the release, move the weight onto the front foot, and pick a corner before the pass arrives. Shoot at an empty net or targets unless a goalie is free. 8–10 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("qr-s1", "S1", 140, 12),
                player("qr-s2", "S2", 140, 30),
                coach("qr-c", 176, 37),
            ],
            drawings: [
                pass("qr-pass", [171, 36], [156, 30]),
                skate("qr-s2-route", [146, 30], [154, 28]),
                shot("qr-shot", [157, 27], [182, 21.5]),
                skate("qr-s1-next", [146, 13], [152, 16]),
            ],
            equipment: [goalLineNet("qr-net", 189, 20.5), pucks("qr-pucks", 184, 38)],
            annotations: [],
            area: { kind: "zone-right-top" },
        },
    },
    {
        id: "starter-skate-keep-away",
        name: "Keep-Away in a Box",
        description:
            "Three skaters keep the puck away from two inside a box of cones. Every completed pass is a point; when a defender touches the puck, the skater who lost it swaps in as a defender. 30-second rounds. Teach: move to open ice right after passing, show a target with the stick, and shield the puck with the body when pressured. Run one game in each quarter of the ice so everyone plays. 12–15 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ka-f1", "F1", 84, 52),
                player("ka-f2", "F2", 114, 54),
                player("ka-f3", "F3", 100, 76),
                player("ka-o1", "O1", 96, 60, "them"),
                player("ka-o2", "O2", 110, 66, "them"),
            ],
            drawings: [
                pass("ka-pass1", [87, 57], [96, 70]),
                pass("ka-pass2", [104, 72], [115, 61]),
                skate("ka-f1-route", [83, 58], [82, 66]),
                opponentRoute("ka-o1-route", [99, 64], [102, 70]),
            ],
            equipment: [cone("ka-cone1", 78, 46), cone("ka-cone2", 122, 46), cone("ka-cone3", 122, 82), cone("ka-cone4", 78, 82)],
            annotations: [],
            area: { kind: "zone-neutral-bottom" },
        },
    },
    {
        id: "starter-game-3v3-cross-ice",
        name: "3-on-3 Cross-Ice Game",
        description:
            "Three on three across the neutral zone, with a small net against each side boards. Play keeps going after a goal: the coach spots a new puck at once. Shifts of 30–40 seconds, then the next three from each team jump on. Teach: move to open ice after every pass, support the puck carrier from below, and come back to the net to defend. 7–10 min.",
        focus: "team",
        goalies: "none",
        ageGroups: [],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("c3-f1", "F1", 88, 30),
                player("c3-f2", "F2", 112, 36),
                player("c3-f3", "F3", 96, 56),
                player("c3-o1", "O1", 106, 22, "them"),
                player("c3-o2", "O2", 88, 46, "them"),
                player("c3-o3", "O3", 114, 58, "them"),
            ],
            drawings: [
                pass("c3-pass", [90, 35], [95, 49]),
                carry("c3-carry", [100, 60], [106, 68]),
                shot("c3-shot", [107, 70], [102, 76]),
                skate("c3-f2-route", [112, 42], [116, 46]),
                opponentRoute("c3-o2-route", [88, 52], [93, 62]),
            ],
            equipment: [smallNet("c3-net-top", 100, 6, 270), smallNet("c3-net-bottom", 100, 79, 90), pucks("c3-pucks", 122, 42.5)],
            annotations: [],
            area: { kind: "zone-neutral" },
        },
    },
    {
        id: "starter-game-4v4-cross-ice",
        name: "4-on-4 Cross-Ice Game",
        description:
            "Four on four across one end zone, with a net against each side boards. Lines change on the whistle every 45 seconds, and the coach spots a new puck whenever one leaves the zone. Play fast: support the puck in threes, use the back player to switch sides, and get a body to the net on every shot. Run a second game in the other end zone if numbers allow. 15–20 min.",
        focus: "team",
        goalies: "optional",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("c4-f1", "F1", 142, 52),
                player("c4-f2", "F2", 180, 56),
                player("c4-f3", "F3", 160, 64),
                player("c4-d1", "D1", 152, 30),
                player("c4-o1", "O1", 165, 48, "them"),
                player("c4-o2", "O2", 144, 68, "them"),
                player("c4-o3", "O3", 176, 70, "them"),
                player("c4-o4", "O4", 170, 22, "them"),
            ],
            drawings: [
                pass("c4-pass", [150, 36], [144, 45]),
                carry("c4-carry", [146, 56], [153, 68]),
                shot("c4-shot", [156, 70], [161, 75]),
                skate("c4-f3-route", [164, 68], [166, 74]),
                skate("c4-d1-route", [156, 34], [160, 40]),
            ],
            equipment: [smallNet("c4-net-top", 162.5, 8, 270), smallNet("c4-net-bottom", 162.5, 77, 90), pucks("c4-pucks", 128, 42.5)],
            annotations: [],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-skate-backward-tag",
        name: "Backward Tag",
        description:
            "Skaters pair up with a partner of similar ability. One skates backward while the other chases and tries to tag a shoulder. A tag swaps the roles, and the new backward skater gets a three-second head start. Play is continuous. Teach: knees bent, chest up, C-cuts from both feet, and look over the shoulder instead of turning around. A good opener while a coach warms up the goalie. 8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("bt-s1", "S1", 125, 25),
                player("bt-t1", "T1", 143, 30),
                player("bt-s2", "S2", 140, 62),
                player("bt-t2", "T2", 158, 58),
                player("bt-s3", "S3", 170, 22),
                player("bt-t3", "T3", 178, 40),
            ],
            drawings: [
                backskate("bt-s1-route", [118, 22], [106, 12]),
                skate("bt-t1-route", [136, 22], [126, 12]),
                backskate("bt-s2-route", [133, 65], [120, 72]),
                skate("bt-t2-route", [152, 64], [146, 74]),
                backskate("bt-s3-route", [174, 15], [182, 8]),
                skate("bt-t3-route", [181, 33], [186, 24]),
            ],
            equipment: [],
            annotations: [note("bt-note", "Tag = switch", 104, 82, "#000000", 5)],
            area: { kind: "half-right" },
        },
    },
    {
        id: "starter-skate-paint-the-cones",
        name: "Paint the Cones",
        description:
            "Skaters spread around a faceoff circle with a cone on the dot. On the whistle they skate hard at the cone and stop beside it, trying to spray it with snow, then back out to the circle. Alternate the lead foot every rep so the right-foot and left-foot stops both get work. Teach: knees bent, weight over the heels, push the blades out sideways, stick on the ice. Pairs well with a battle drill, the two groups swapping. 6–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("pc-s1", "S1", 154, 20.5),
                player("pc-s2", "S2", 169, 6),
                player("pc-s3", "S3", 184, 20.5),
                player("pc-s4", "S4", 169, 35),
            ],
            drawings: [
                skateStop("pc-s1-stop", [160, 20.5], [164, 20.5]),
                skateStop("pc-s2-stop", [169, 12], [169, 15.5]),
                skateStop("pc-s3-stop", [178, 20.5], [174, 20.5]),
                skateStop("pc-s4-stop", [169, 29], [169, 25.5]),
            ],
            equipment: [cone("pc-cone", 169, 20.5)],
            annotations: [note("pc-note", "Both feet", 128, 40, "#000000", 5)],
            area: { kind: "zone-right-top" },
        },
    },
    {
        id: "starter-skate-low-1v1-2v1",
        name: "1-on-1 to 2-on-1 Low Play",
        description:
            "A coach dumps a puck into the corner and two skaters race for it. The first one there attacks the net; the other defends, tries to win the puck and makes a deliberate pass back to the coach, not just a clear. After a few seconds the coach can send a second attacker in to make it 2-on-1. Teach: attackers protect the puck and drive the net; defenders stay between the puck and the net with the stick on the puck. 8–10 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("lp-g", 17, 42.5),
                coach("lp-c", 62, 30),
                player("lp-f1", "F1", 60, 50),
                player("lp-o1", "O1", 60, 68, "them"),
                player("lp-f2", "F2", 45, 22),
            ],
            drawings: [
                pass("lp-dump-pass", [58, 34], [24, 76]),
                skate("lp-f1-race", [54, 54], [32, 70]),
                opponentRoute("lp-o1-race", [53, 70], [36, 78]),
                carry("lp-carry", [24, 72], [26, 56]),
                shot("lp-shot", [26, 53], [13, 49]),
                skate("lp-f2-support", [44, 29], [40, 46]),
                pass("lp-back-pass", [30, 50], [56, 33]),
            ],
            equipment: [leftNet("lp-net"), pucks("lp-pucks", 70, 24)],
            annotations: [],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-game-3v3-designated-shooter",
        name: "3-on-3 Designated Shooter",
        description:
            "Three on three in one end zone on one net with a goalie. Each shift, each team names a designated shooter: everyone can skate and pass anywhere in the zone, but only the designated shooter may shoot. The coach feeds a new puck from the point after every whistle, and the shooter changes every shift so everyone gets the role. Teach: find the shooter, get open for a pass, and screen or crash the net for rebounds. 15–20 min.",
        focus: "team",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ds-g", 17, 42.5),
                coach("ds-c", 68, 8),
                player("ds-f1", "F1", 36, 20),
                player("ds-f2", "F2", 34, 64),
                player("ds-f3", "F3", 54, 44),
                player("ds-o1", "O1", 54, 22, "them"),
                player("ds-o2", "O2", 50, 70, "them"),
                player("ds-o3", "O3", 66, 58, "them"),
            ],
            drawings: [
                pass("ds-feed-pass", [62, 12], [44, 18]),
                pass("ds-pass", [40, 26], [48, 38]),
                shot("ds-shot", [47, 44], [24, 44]),
                skate("ds-f2-route", [30, 58], [26, 52]),
                opponentRoute("ds-o3-route", [60, 54], [58, 50]),
                opponentRoute("ds-o2-route", [44, 68], [40, 60]),
            ],
            equipment: [leftNet("ds-net"), pucks("ds-pucks", 72, 4)],
            annotations: [note("ds-note", "Only F3 shoots", 26, 83, "#000000", 5)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-skate-trucks-trailers",
        name: "Trucks and Trailers",
        description:
            "Partners each carry a puck. The front skater, the truck, turns, cuts and changes speed to shake the trailer, who stays tight behind with their own puck under control. Swap roles every 30–40 seconds, and shrink the playing area every few rounds so the turns get tighter. Teach: head up to find space, small quick touches, knees bent through every turn. A good opener while a coach warms up the goalie. 6–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("tt-r1", "R1", 137, 16),
                player("tt-t1", "T1", 150, 14),
                player("tt-r2", "R2", 150, 50),
                player("tt-t2", "T2", 163, 55),
                player("tt-r3", "R3", 133, 29),
                player("tt-t3", "T3", 138, 42),
            ],
            drawings: [
                carry("tt-t1-route", [156, 13], [163, 7], [171, 13], [178, 9]),
                carry("tt-r1-route", [142, 19], [149, 23], [157, 21], [163, 16]),
                carry("tt-t2-route", [169, 58], [175, 67], [168, 75], [158, 73]),
                carry("tt-r2-route", [154, 55], [158, 63], [166, 66]),
                carry("tt-t3-route", [137, 49], [132, 57], [139, 65], [134, 74]),
                carry("tt-r3-route", [131, 35], [131, 44], [134, 52]),
            ],
            equipment: [],
            annotations: [note("tt-note", "Trailer stays close", 128, 83, "#000000", 4)],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-skate-mirror-puck-control",
        name: "Mirror Puck Control",
        description:
            "Partners face each other across the center red line, each with a puck. The leader stickhandles forward, backward and side to side, and the partner copies every move as if in a mirror. Neither skater turns their back: keep eye contact and feel the puck rather than watching it. Switch leaders every 30–40 seconds. Teach: knees bent, the puck out in front of the body, quick C-cuts when moving backward. 8–10 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("mp-l1", "L1", 94, 21),
                player("mp-m1", "M1", 106, 21),
                player("mp-l2", "L2", 94, 64),
                player("mp-m2", "M2", 106, 64),
            ],
            drawings: [
                carry(
                    "mp-l1-eight",
                    [82, 21], [78, 26.5], [76, 31.5], [78, 35], [82, 36], [86, 35], [88, 31.5], [86, 26.5],
                    [82, 21], [78, 15.5], [76, 10.5], [78, 7], [82, 6], [86, 7], [88, 10.5],
                ),
                carry(
                    "mp-m1-eight",
                    [118, 21], [122, 26.5], [124, 31.5], [122, 35], [118, 36], [114, 35], [112, 31.5], [114, 26.5],
                    [118, 21], [122, 15.5], [124, 10.5], [122, 7], [118, 6], [114, 7], [112, 10.5],
                ),
                carry(
                    "mp-l2-eight",
                    [82, 64], [78, 69.5], [76, 74.5], [78, 78], [82, 79], [86, 78], [88, 74.5], [86, 69.5],
                    [82, 64], [78, 58.5], [76, 53.5], [78, 50], [82, 49], [86, 50], [88, 53.5],
                ),
                carry(
                    "mp-m2-eight",
                    [118, 64], [122, 69.5], [124, 74.5], [122, 78], [118, 79], [114, 78], [112, 74.5], [114, 69.5],
                    [118, 64], [122, 58.5], [124, 53.5], [122, 50], [118, 49], [114, 50], [112, 53.5],
                ),
            ],
            equipment: [],
            annotations: [],
            area: { kind: "zone-neutral" },
        },
    },
    {
        id: "starter-skate-forecheck-breakout",
        name: "Forecheck vs. Breakout",
        description:
            "A defender starts with the puck in the corner, carries it behind the net and tries to skate out between two cones near the top of the circles. Two forecheckers try to win the puck and score 2-on-1 on the goalie. The coach sends the first checker, then the second a moment later, so each must read the play and pick an angle. Rotate so everyone plays every role. Teach: angle the carrier to the boards, stick on the puck, body position first, contact only at the age's level. 8–10 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("fb-g", 17, 42.5),
                player("fb-d1", "D1", 26, 74),
                player("fb-f1", "F1", 52, 56),
                player("fb-f2", "F2", 62, 44),
                coach("fb-c", 70, 60),
                player("fb-s1", "S1", 42, 79),
                player("fb-s2", "S2", 55, 79),
            ],
            drawings: [
                carry("fb-d1-route", [20, 77], [10, 70], [5, 57], [5, 30], [10, 16], [22, 8], [38, 8], [52, 16], [68, 20]),
                skate("fb-f1-route", [46, 60], [32, 66], [20, 64]),
                skate("fb-f2-route", [56, 40], [40, 30], [28, 20]),
                shot("fb-shot", [24, 58], [19, 50]),
            ],
            equipment: [leftNet("fb-net"), cone("fb-cone1", 60, 10), cone("fb-cone2", 60, 28), pucks("fb-pucks", 14, 78)],
            annotations: [],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-skate-chariot-relay",
        name: "Chariot Race Relay",
        description:
            "A relay in two lanes. In each pair the front skater pulls a teammate, who holds on and glides without striding. Race down the lane, around the cone and back, then the pair switches roles for the next leg. Teach the puller to dig the inside edges into the ice with a full push from each leg, knees bent and chest forward; the glider keeps both skates flat and still. Make even teams and keep score. A fun finish to practice. 10–15 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("cr-p1", "P1", 90, 59),
                player("cr-r1", "R1", 90, 72),
                player("cr-p2", "P2", 110, 59),
                player("cr-r2", "R2", 110, 72),
            ],
            drawings: [
                skate("cr-p1-route", [86, 52], [85, 16], [90, 6], [95, 16], [95, 48]),
                skate("cr-p2-route", [106, 52], [105, 16], [110, 6], [115, 16], [115, 48]),
                zoneLine("cr-start-line", [80, 50], [120, 50]),
            ],
            equipment: [cone("cr-cone1", 90, 12), cone("cr-cone2", 110, 12)],
            annotations: [note("cr-note", "Rider glides only", 79, 83, "#000000", 4)],
            area: { kind: "zone-neutral" },
        },
    },
    {
        id: "starter-skate-musical-pucks",
        name: "Musical Pucks",
        description:
            "Every skater carries a puck anywhere in the zone. A coach steals a puck and puts it in the net, and a puck stays live until it is in the net. A skater who loses their puck joins the coach and helps steal the others, so the hunters grow until one skater still has a puck. Then everyone takes a puck and it starts again. Teach: head up to see who is coming, the body between the stealer and the puck, quick turns away from pressure. 6–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                coach("mpk-c", 158, 42.5),
                player("mpk-s1", "S1", 140, 15),
                player("mpk-s2", "S2", 172, 15),
                player("mpk-s3", "S3", 140, 70),
                player("mpk-s4", "S4", 172, 70),
                player("mpk-s5", "S5", 135, 45),
            ],
            drawings: [
                carry("mpk-c-route", [164, 42.5], [172, 39], [181, 42.5]),
                carry("mpk-s1-route", [144, 20], [150, 26], [158, 24], [164, 28]),
                carry("mpk-s2-route", [177, 20], [182, 27], [178, 33]),
                carry("mpk-s3-route", [146, 66], [152, 60], [160, 62], [166, 58]),
                carry("mpk-s4-route", [177, 65], [182, 57], [178, 52]),
                carry("mpk-s5-route", [133, 51], [136, 58], [132, 64]),
            ],
            equipment: [rightNet("mpk-net")],
            annotations: [note("mpk-note", "Lost your puck? Help steal", 128, 83, "#000000", 4)],
            area: { kind: "zone-right" },
        },
    },
    // USA Hockey Goaltending, Foundation Stage goalie drills (10U): names kept, descriptions
    // and diagrams written for this pack; the "8U:" notes adapt each drill down an age group.
    {
        id: "starter-goalie-border-tag",
        name: "Border Tag",
        description:
            "Tag for goalies in full gear. A line of cones marks the border; one goalie is it and chases the other around it on the coach's whistle, and nobody may hop over the border. Switch who is it after every tag. Progress to starting flat on the stomach, then on the back, so getting up fast is part of the game. Teach: quick short strides, stay tight to the border on the turns, a low stance for balance, have fun. 5 min. 8U: with one goalie dressed, use a small box and a coach chases.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("bt-g1", 34, 33),
                goalie("bt-g2", 46, 52),
                coach("bt-c", 40, 70),
            ],
            drawings: [
                zoneLine("bt-border", [25, 42.5], [55, 42.5]),
                skate("bt-g2-route", [51, 50], [60, 47], [61, 38], [54, 34]),
                skate("bt-g1-chase", [29, 35], [21, 40], [21, 46], [28, 51]),
            ],
            equipment: [cone("bt-cone-left", 25, 42.5), cone("bt-cone-right", 55, 42.5)],
            annotations: [note("bt-note", "Tight to the border", 14, 26, "#000000", 4)],
            area: { kind: "custom", rect: { x: 10, y: 20, w: 60, h: 58 } },
        },
    },
    {
        id: "starter-goalie-stick-save-progression",
        name: "Stick Save Progression",
        description:
            "The coach works from the high slot with a pile of pucks; the net is optional. Stage one: the goalie is already down in the butterfly and the coach shoots along the ice at a shin; the goalie angles the stick blade to steer the puck to the corner and watches it in and back out. Stage two: start standing. Stage three: two crease movements, then the shot. Teach: let the puck come to the stick, no jabbing, both shoulders into the save, finish it. 5 min. 8U: pucks on the ice, coach on a knee, no net.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ss-g", 17, 42.5),
                coach("ss-c", 45, 42.5),
                player("ss-s", "S", 30, 66),
            ],
            drawings: [
                lateral("ss-move-up", [17, 36.5], [17, 31]),
                lateral("ss-move-back", [17, 31], [18, 36.5]),
                shot("ss-shot", [39, 44], [23.5, 47.5]),
                zoneLine("ss-deflect", [19, 50], [12, 72]),
            ],
            equipment: [leftNet("ss-net"), cone("ss-cone", 10, 76), pucks("ss-pucks", 50, 48)],
            annotations: [note("ss-note", "Let it come", 20, 24, "#000000", 5)],
            area: { kind: "custom", rect: { x: 0, y: 12.5, w: 55, h: 65 } },
        },
    },
    {
        id: "starter-goalie-ghost-warmup",
        name: "Ghost Warm-Up",
        description:
            "A shot-free warm-up of perfect pretend saves. From the top of the crease the goalie makes a low glove save, pictures the rebound to the corner and recovers to the post, then pushes back out for a low blocker save and recovers to the other post. Add a chest save, butterfly glove and blocker saves, then standing glove and blocker saves. Teach: eyes and chin commit to each save, the first leg up is the one farthest from the puck, scan the ice from the post. 5 min. 8U: three saves, not seven.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("gw-g", 19, 42.5),
                coach("gw-c", 44, 42.5),
                player("gw-s", "S", 36, 68),
            ],
            drawings: [
                zoneLine("gw-glove-corner", [22, 36], [8, 14]),
                zoneLine("gw-blocker-corner", [22, 49], [8, 71]),
                lateral("gw-glove-post", [18.5, 37], [16, 30.5]),
                lateral("gw-back-top", [16, 30.5], [26, 40]),
                lateral("gw-blocker-post", [26, 40], [26, 46], [17, 54.5]),
            ],
            equipment: [leftNet("gw-net")],
            annotations: [note("gw-note", "Commit, scan", 24, 24, "#000000", 4)],
            area: { kind: "custom", rect: { x: 0, y: 10, w: 55, h: 65 } },
        },
    },
    {
        id: "starter-goalie-blocker-save-foundation",
        name: "Blocker Save Foundation",
        description:
            "Two goalies stand one behind the other, a coach shooting from the slot; run a station on each side. The front goalie sets, takes a small shuffle toward the shot and lets the puck hit the middle of the blocker, angled to steer it below the goal line, then pushes to finish, square till it stops. Then they skate back behind the partner, who has stepped up. Teach: feet set before the release, stay on the feet, never punch at the puck. 5 min. 8U: the coach feeds by hand; a skater can be the partner.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("bs-g1", 32, 18),
                goalie("bs-g2", 18, 18),
                coach("bs-c1", 58, 18),
                goalie("bs-g3", 32, 67),
                goalie("bs-g4", 18, 67),
                coach("bs-c2", 58, 67),
            ],
            drawings: [
                shot("bs-shot1", [52, 19], [38, 23]),
                zoneLine("bs-deflect", [30, 25], [8, 30]),
                backskate("bs-g1-back", [28, 14], [22, 9]),
                lateral("bs-g1-behind", [22, 9], [12, 12]),
                skate("bs-g2-up", [22, 20], [27, 25]),
                shot("bs-shot2", [52, 68], [38, 72]),
                backskate("bs-g3-back", [28, 63], [22, 58]),
                lateral("bs-g3-behind", [22, 58], [12, 61]),
                skate("bs-g4-up", [22, 69], [27, 74]),
            ],
            equipment: [pucks("bs-pucks1", 64, 22), pucks("bs-pucks2", 64, 63)],
            annotations: [note("bs-note", "Below the goal line", 20, 44, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-clifford-box",
        name: "Clifford Box Skating",
        description:
            "Stage one: four pucks mark a crease-sized square, anywhere on the ice. The goalie goes once around each way with T-pushes, then shuffles, then butterfly drops with a full recovery, then on-ice recoveries. Stage two: the pucks mark post, top of the crease and far post. Picture a different save at each puck. Teach: hold the stance, eyes and chin lead, push and stop harder than feels possible. 5 min. 8U: four pucks, shuffle and T-push only; save the butterfly until skating is clean.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("cb-g1", 38, 47.5),
                player("cb-s", "S", 62, 70),
                coach("cb-c", 62, 42.5),
            ],
            drawings: [
                lateral("cb-push1", [38, 42], [38, 37.5]),
                lateral("cb-push2", [38, 37.5], [48, 37.5]),
                lateral("cb-push3", [48, 37.5], [48, 47.5]),
                lateral("cb-push4", [48, 47.5], [44, 47.5]),
                lateral("cb-crease1", [26, 58], [30, 60.5]),
                lateral("cb-crease2", [30, 60.5], [30, 69]),
                lateral("cb-crease3", [30, 69], [23, 73]),
            ],
            equipment: [
                pucks("cb-p1", 38, 37.5),
                pucks("cb-p2", 48, 37.5),
                pucks("cb-p3", 48, 47.5),
                pucks("cb-p4", 38, 47.5),
                pucks("cb-q1", 22, 56),
                pucks("cb-q2", 30, 60.5),
                pucks("cb-q3", 30, 69),
                pucks("cb-q4", 22, 73),
            ],
            annotations: [
                note("cb-note1", "Box", 36, 33, "#000000", 5),
                note("cb-note2", "Crease", 34, 79, "#000000", 5),
            ],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-glove-save-foundation",
        name: "Glove Save Foundation",
        description:
            "Two goalies line up one in front of the other; the coach shoots or tosses from the slot. The front goalie shuffles slightly toward the puck, catches it, holds for a three count and sets it aside, then glides back in stance and shuffles behind the partner, who gaps out for the next shot. Ten chances each; count catchable pucks caught, out of 20 for the pair. Teach: balanced stance, watch it into the glove, no stabbing. 5 min. 8U: feed by hand, skip the count; a skater can be the partner.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("gs-g1", 32, 18),
                goalie("gs-g2", 18, 18),
                coach("gs-c1", 58, 18),
                goalie("gs-g3", 32, 67),
                goalie("gs-g4", 18, 67),
                coach("gs-c2", 58, 67),
            ],
            drawings: [
                shot("gs-shot1", [52, 17], [38, 13]),
                backskate("gs-g1-glide", [28, 22], [22, 27]),
                lateral("gs-g1-behind", [22, 27], [12, 24]),
                skate("gs-g2-gap", [22, 16], [27, 11]),
                shot("gs-shot2", [52, 66], [38, 62]),
                backskate("gs-g3-glide", [28, 63], [22, 58]),
                lateral("gs-g3-behind", [22, 58], [12, 61]),
                skate("gs-g4-gap", [22, 69], [27, 74]),
            ],
            equipment: [pucks("gs-pucks1", 64, 22), pucks("gs-pucks2", 64, 63)],
            annotations: [note("gs-note", "Catch, hold 3, set down", 16, 44, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-5-point-ladder",
        name: "5 Point Movement Ladder",
        description:
            "Five pucks zigzag out from an imaginary net. The goalie starts at the bottom puck and T-pushes up the ladder as if meeting a rush, setting at each puck, then comes back down with a different movement each time: T-push, shuffle, butterfly with a full recovery, butterfly with an on-ice recovery. Add a pretend save going up, then going down. Teach: eyes, chin and shoulders lead; push hard and stop set. 5 min. 8U: four pucks, shuffle and T-push only; save the butterfly until skating is clean.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ml-g", 20, 42.5),
                coach("ml-c", 70, 24),
                player("ml-s", "S", 22, 68),
            ],
            drawings: [
                lateral("ml-up1", [25, 39.5], [31, 36]),
                lateral("ml-up2", [31, 36], [42, 49]),
                lateral("ml-up3", [42, 49], [53, 36]),
                lateral("ml-up4", [53, 36], [64, 49]),
                backskate("ml-down", [64, 49], [44, 56], [27, 47]),
            ],
            equipment: [
                pucks("ml-p1", 20, 42.5),
                pucks("ml-p2", 31, 36),
                pucks("ml-p3", 42, 49),
                pucks("ml-p4", 53, 36),
                pucks("ml-p5", 64, 49),
            ],
            annotations: [note("ml-note", "Up T-push, vary down", 25, 80, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-butterfly-save-progression",
        name: "Butterfly Save Progression",
        description:
            "The coach shoots from the slot, a few inches off the ice at the pads, varying the angle. Stage one: the goalie starts down in the butterfly and makes the save, watching the puck in and out. Stage two: start standing and drop on the shot. Stage three: the coach moves to a new angle and the goalie starts square to the puck. Teach: knees driven to the ice, hips, shoulders and knees in line, pads flush, shoulders into the save, finish it. 5 min. 8U: teach knees down and knees up, not yet as a save.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("bp-g", 17, 42.5),
                coach("bp-c", 45, 42.5),
                player("bp-s", "S", 30, 18),
            ],
            drawings: [
                shot("bp-shot1", [39, 41], [24, 38.5]),
                skate("bp-c-move", [43, 37], [40, 28]),
                shot("bp-shot2", [38, 30], [23, 37]),
            ],
            equipment: [leftNet("bp-net"), pucks("bp-pucks", 50, 48)],
            annotations: [note("bp-note", "Knees to the ice", 14, 75.5, "#000000", 4)],
            area: { kind: "custom", rect: { x: 0, y: 12.5, w: 55, h: 65 } },
        },
    },
    {
        id: "starter-goalie-adaptive-skating",
        name: "Adaptive Skating",
        description:
            "Four pucks mark a small rectangle, the short side about half the long side (roughly 3 ft by 6 ft). The goalie lines up on a puck and shuffles back and forth across the short side; on the coach's visual signal, rotates and pushes along the long side, then rotates back to short shuffles. Teach: eyes, stick and gloves lead every move, eyes locked on the puck you are moving to. Progress: start from the butterfly, or follow a skating coach. 5 min. 8U: slow, deliberate moves with the eyes on the puck.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ad-g1", 22, 16),
                player("ad-s", "S", 64, 66),
                coach("ad-c", 62, 42.5),
            ],
            drawings: [
                lateral("ad-g1-short", [22, 22], [22, 29]),
                lateral("ad-g1-long", [22, 29], [47, 29]),
                lateral("ad-g1-short-again", [47, 29], [47, 17]),
                lateral("ad-g2-short", [22, 63], [22, 56]),
                lateral("ad-g2-long", [22, 56], [47, 56]),
                lateral("ad-g2-short-again", [47, 56], [47, 68]),
            ],
            equipment: [
                pucks("ad-p1", 22, 16),
                pucks("ad-p2", 22, 30),
                pucks("ad-p3", 48, 16),
                pucks("ad-p4", 48, 30),
                pucks("ad-p5", 22, 69),
                pucks("ad-p6", 22, 55),
                pucks("ad-p7", 48, 69),
                pucks("ad-p8", 48, 55),
            ],
            annotations: [note("ad-note", "Eyes lead", 6, 45, "#000000", 5)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-fundamental-save-progression",
        name: "Fundamental Save Progression",
        description:
            "The coach shoots from the high slot and calls where each shot is going, changing the angle and distance between reps. The goalie sets the feet before the release, makes the save in front of the body, tracks the puck into the equipment and back out, then moves any held puck to the corner. Progress: start in the butterfly, then standing, then after two crease movements. Teach: let the puck come to you. 5 min. 8U: pucks along the ice only, coach on one knee, no net needed.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("fs-g", 17, 42.5),
                coach("fs-c", 44, 42.5),
                player("fs-s", "S", 38, 24),
            ],
            drawings: [
                shot("fs-shot1", [38, 42.5], [24, 43.5]),
                pass("fs-pass-corner", [17, 49], [8, 70]),
                lateral("fs-g-move", [17, 35.5], [17, 30]),
                shot("fs-shot2", [33, 26.5], [23, 31]),
            ],
            equipment: [leftNet("fs-net"), pucks("fs-pucks", 50, 49)],
            annotations: [note("fs-note", "Feet set first", 19, 72, "#000000", 4)],
            area: { kind: "custom", rect: { x: 0, y: 10, w: 55, h: 65 } },
        },
    },
    {
        id: "starter-goalie-soccer-coach-outlet",
        name: "Soccer with Coach Outlet",
        description:
            "Two goalies play soccer with a ball on their skates; each defends a tire and scores by hitting the other's. A ring around each tire is off limits to both, a barrier behind one tire keeps the ball alive, and the coach stands on the open side as an outlet who keeps the ball in. Goalies stay on their feet; after a goal both skate around their own tire and the scorer restarts. Teach: balance, strength, fun. Progress: start lying down, or play 2-on-2. 5 min. 8U: use pylons instead of tires.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("so-g1", 32, 14),
                goalie("so-g2", 44, 22),
                coach("so-c", 28, 33),
            ],
            drawings: [
                zoneLine("so-ring-a", [23, 18], [21.5, 21.5], [18, 23], [14.5, 21.5], [13, 18], [14.5, 14.5], [18, 13], [21.5, 14.5], [23, 18]),
                zoneLine("so-ring-b", [63, 18], [61.5, 21.5], [58, 23], [54.5, 21.5], [53, 18], [54.5, 14.5], [58, 13], [61.5, 14.5], [63, 18]),
                zoneLine("so-barrier", [67, 8], [67, 28]),
                pass("so-pass-outlet", [32, 20], [29.5, 27]),
                skate("so-g1-route", [36, 12], [50, 11]),
                pass("so-pass-return", [32, 28], [48, 14]),
                backskate("so-g2-defend", [49, 23], [55, 27]),
                shot("so-shot", [51, 12], [55.5, 16]),
            ],
            equipment: [gear("tire", "so-tire-a", 18, 18), gear("tire", "so-tire-b", 58, 18), gear("puck", "so-ball", 34, 18)],
            annotations: [note("so-note", "Stay on your feet", 36, 40.5, "#000000", 3.5)],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-goalie-gloves-tracking",
        name: "Gloves and Tracking",
        description:
            "Passers P1 and P2 stand below the goal line with pucks; shooters S1 and S2 stand inside the tops of the circles, level with the hash marks. The goalie starts on the post near P1, who passes to either shooter. The goalie explodes off the post, moves center out and sets before the shooter catches and shoots, mostly high. Finish each puck before the next rep; 4 reps a side. Vary the spots, passes always from below the line. 5 min. 8U: two shooters, no rep count; stop while it's going well.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("gt-g", 17, 36),
                player("gt-p1", "P1", 5, 22),
                player("gt-p2", "P2", 5, 63),
                player("gt-s1", "S1", 42, 24),
                player("gt-s2", "S2", 42, 61),
            ],
            drawings: [
                pass("gt-pass", [8, 26], [36, 24.5]),
                skate("gt-g-out", [21, 40], [26, 37]),
                shot("gt-shot", [38, 27], [28, 33]),
            ],
            equipment: [leftNet("gt-net"), pucks("gt-pucks1", 10, 15), pucks("gt-pucks2", 10, 70)],
            annotations: [note("gt-note", "Shots high", 20, 83, "#000000", 5)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-two-goalie-fundamental-save",
        name: "Two Goalie Fundamental Save",
        description:
            "One net, a goalie standing on each post. X1 and X3 behind the goal line pass out to X2 and X4 on the wings. Each goalie scans to find the shooter, pushes off the post on the pass to gain base depth, sets the feet and makes the save on a short-side shot, then finishes it and resets on the post. Start along the ice, then medium, then high. 5 reps per post, then switch. 5 min. 8U: one goalie and two shooters (a skater can take the other post); skip the count and stop while it's going well.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("tg-g1", 17, 36),
                goalie("tg-g2", 17, 49),
                player("tg-x1", "X1", 5, 18),
                player("tg-x2", "X2", 36, 10),
                player("tg-x3", "X3", 5, 67),
                player("tg-x4", "X4", 36, 75),
            ],
            drawings: [
                pass("tg-pass1", [8, 14], [29.5, 11.5]),
                skate("tg-g1-out", [21, 32], [25, 28]),
                shot("tg-shot1", [33, 14], [28, 22.5]),
                pass("tg-pass2", [8, 71], [29.5, 73.5]),
                skate("tg-g2-out", [21, 53], [25, 57]),
                shot("tg-shot2", [33, 71], [28, 62.5]),
            ],
            equipment: [leftNet("tg-net"), pucks("tg-pucks1", 10, 11), pucks("tg-pucks2", 10, 74)],
            annotations: [note("tg-note", "Short side only", 37, 45, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-goalie-vp-save",
        name: "VP Save",
        description:
            "Visualize, then save. G1 makes two crease movements, sets, pictures a fundamental save, follows the imagined rebound and squares up to the coach, who shoots for that same save. G1 finishes it and squares to G2's puck; G2 passes to the coach and skates in to screen and tip while the coach shoots at the same spot. Teach: feet set after every move, hold base depth, find the puck through traffic, finish every shot. Vary the coach's spot and the goalie's start. 5 min.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("vp-g1", 17, 42.5),
                goalie("vp-g2", 31, 20.5),
                coach("vp-c", 44, 42.5),
            ],
            drawings: [
                lateral("vp-g1-move", [17, 35.5], [17, 30]),
                shot("vp-shot1", [38, 41], [24, 41]),
                pass("vp-pass", [34, 25], [40, 37]),
                skate("vp-g2-screen", [35, 24.5], [29, 38]),
                shot("vp-shot2", [38, 45], [24, 45]),
            ],
            equipment: [leftNet("vp-net"), pucks("vp-pucks", 50, 49)],
            annotations: [note("vp-note", "See it, then save it", 4, 72, "#000000", 4)],
            area: { kind: "custom", rect: { x: 0, y: 10, w: 55, h: 65 } },
        },
    },
    {
        id: "starter-goalie-base-depth-shuffle",
        name: "Base Depth Shuffle",
        description:
            "Five pucks sit just inside the top of the crease on an arc, numbered 1 to 5 from post to post. On the coach's call, the goalie shuffles along base depth to each number without touching a puck, then skates around the net in stance, pushing only with the outside skate, three laps each way. Teach: knees bent, hands level, eyes then stick and glove lead each shuffle, stay on the arc. Add a visualized save or a shot at the end. 5 min. 8U: teach where base depth is; pair with tag games.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("bd-g", 17, 32),
                player("bd-s", "S", 40, 70),
                coach("bd-c", 44, 42.5),
            ],
            drawings: [
                lateral("bd-shuffle", [20, 35], [21.4, 36.5], [23, 42.5], [21.4, 48.5], [17.5, 52.5]),
                skate("bd-around", [17.5, 52.5], [8, 55], [4, 48], [4, 37], [10, 30]),
                shot("bd-shot", [38, 44], [29, 44]),
            ],
            equipment: [
                leftNet("bd-net"),
                pucks("bd-p1", 14.5, 36.4),
                pucks("bd-p2", 17.1, 39),
                pucks("bd-p3", 18, 42.5),
                pucks("bd-p4", 17.1, 46),
                pucks("bd-p5", 14.5, 48.6),
            ],
            annotations: [
                note("bd-n1", "1", 22, 24, "#000000", 5),
                note("bd-n2", "2", 28, 34, "#000000", 5),
                note("bd-n3", "3", 27, 40, "#000000", 5),
                note("bd-n4", "4", 28, 55, "#000000", 5),
                note("bd-n5", "5", 22, 63, "#000000", 5),
            ],
            area: { kind: "custom", rect: { x: 0, y: 10, w: 55, h: 68 } },
        },
    },
    {
        id: "starter-goalie-starman-stick-save",
        name: "Starman 2 Goalie Stick Save",
        description:
            "Two nets side by side on the goal line, a goalie in each, both starting on the left post. The coach taps the stick; both T-push to the top of the crease, set and square to the puck. The coach shoots along the ice to the first goalie's stick side (call it first), who steers the save into the second net; the second goalie reacts to the redirect. Both track the puck all the way and cover rebounds; count each goalie's goals. 5 reps each, then switch nets. 5 min.",
        focus: "goalies",
        goalies: "required",
        ageGroups: ["u10", "u12", "u14", "u16plus"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("sm-g1", 17, 36),
                goalie("sm-g2", 17, 53),
                coach("sm-c", 44, 42.5),
            ],
            drawings: [
                lateral("sm-g1-push", [19, 41.5], [24, 43]),
                lateral("sm-g2-push", [19, 58], [24, 59.5]),
                shot("sm-shot", [38, 44], [27, 47]),
                shot("sm-tip-shot", [27, 47], [14, 59]),
            ],
            equipment: [leftNet("sm-net"), goalLineNet("sm-net-b", 11, 59.5), pucks("sm-pucks", 50, 49)],
            annotations: [note("sm-note", "Score off the stick", 7, 72, "#000000", 4)],
            area: { kind: "custom", rect: { x: 0, y: 15, w: 55, h: 62 } },
        },
    },
    {
        id: "starter-skate-in-out-circles",
        name: "In and Out of Circles",
        description:
            "Every skater has a puck and stickhandles anywhere on the ice while the coaches hunt for pucks to steal. The face-off circles are safe zones: inside one, nobody can take your puck, but you cannot stay long. Also known as sharks and minnows. Optional finish: skate the width of the ice and stop on both feet at every line. Teach: head up to spot the coaches, soft hands, and turn away from pressure into open ice. 6–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                coach("io-c1", 112, 30),
                coach("io-c2", 62, 58),
                player("io-s1", "S1", 56, 14),
                player("io-s2", "S2", 140, 56),
                player("io-s3", "S3", 98, 62),
                player("io-s4", "S4", 84, 40),
            ],
            drawings: [
                carry("io-s1-route", [50, 15], [44, 18], [36, 21]),
                carry("io-s2-route", [146, 58], [154, 62], [163, 64]),
                carry("io-s3-route", [104, 63], [112, 68], [120, 72]),
                carry("io-s4-route", [89, 43], [94, 42], [97, 46]),
                skate("io-c1-chase", [108, 34], [104, 40]),
                skate("io-c2-chase", [66, 54], [74, 48]),
            ],
            equipment: [pucks("io-pucks", 100, 80)],
            annotations: [note("io-note", "Circles are safe zones", 4, 83, "#000000", 5)],
        },
    },
    {
        id: "starter-face-offs",
        name: "Face-Offs",
        description:
            "Walk the group through face-off positions at an end-zone dot: the center over the dot, the wingers on the hash marks, the defense set back behind them. A coach then drops a few pucks while the center tries to draw it back to a defenseman and the wingers jump to their check. Switch the center every two or three drops so everyone gets a turn. Teach: stick down early, eyes on the puck, wingers tie up their player. 5 min.",
        focus: "team",
        goalies: "optional",
        ageGroups: ["u8", "u10", "u12"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                coach("fo-c", 31, 20.5),
                player("fo-cn", "C", 43, 20.5),
                player("fo-o", "O", 19, 20.5, "them"),
                player("fo-lw", "LW", 37, 6),
                player("fo-rw", "RW", 37, 35),
                player("fo-d1", "D1", 57, 13),
                player("fo-d2", "D2", 57, 30),
            ],
            drawings: [
                pass("fo-win-pass", [37, 19], [50, 16]),
                skate("fo-lw-route", [33, 8], [25, 12]),
                skate("fo-rw-route", [33, 33], [26, 28]),
                skate("fo-d2-route", [55, 36], [48, 44]),
            ],
            equipment: [leftNet("fo-net")],
            annotations: [note("fo-note", "Rotate center every 2–3 drops", 2, 60, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-skate-gap-up",
        name: "Gap Up 1-on-1",
        description:
            "Two puck piles sit near the blue line. The attacker skates in, stops, grabs a puck from either pile and attacks the net 1-on-1. The defender waits for that stop, then closes the gap. When the coach calls \"second puck!\" the attacker races to the other pile and the defender has to gap up again for a second 1-on-1. Teach: attackers stop hard and go wide with speed; defenders close fast, stick on the puck, body between puck and net. 8 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("gu-g", 17, 42.5),
                coach("gu-c", 60, 24),
                player("gu-f1", "F1", 52, 6),
                player("gu-d1", "D1", 20, 10),
            ],
            drawings: [
                skateStop("gu-f1-stop", [47, 8], [36, 17]),
                skate("gu-f1-pile", [36, 17], [62, 10]),
                carry("gu-f1-attack", [62, 10], [50, 24], [30, 34]),
                shot("gu-shot", [30, 34], [23, 36]),
                skate("gu-d1-gap", [24, 13], [40, 22]),
            ],
            equipment: [leftNet("gu-net"), pucks("gu-pucks-a", 68, 6), pucks("gu-pucks-b", 68, 34)],
            annotations: [note("gu-note", "\"Second puck!\"", 26, 48, "#000000", 4)],
            area: { kind: "custom", rect: { x: 0, y: 0, w: 75, h: 50 } },
        },
    },
    {
        id: "starter-skate-foxhunt",
        name: "Foxhunt Race",
        description:
            "The hounds line up along the end boards beside a coach with the pucks. One fox starts out by the top circle with a puck and a head start. On the whistle the fox curls around the net set at the blue line and heads back into the zone, while the hounds race to catch the fox and steal the puck. Whoever steals it is the next fox; the coach feeds a new puck. Teach: quick first strides, keep the feet moving through the turn, head up. 6–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                coach("fh-c", 30, 5),
                player("fh-h1", "O1", 16, 7, "them"),
                player("fh-h2", "O2", 16, 19, "them"),
                player("fh-h3", "O3", 16, 31, "them"),
                player("fh-f", "F", 56, 19),
            ],
            drawings: [
                carry("fh-f-route", [61, 21], [72, 28], [84, 40], [80, 52], [70, 58]),
                opponentRoute("fh-h1-route", [22, 7], [50, 9], [80, 30]),
                opponentRoute("fh-h2-route", [22, 19], [50, 21], [74, 32]),
                opponentRoute("fh-h3-route", [22, 31], [48, 34], [68, 42]),
            ],
            equipment: [leftNet("fh-net"), gear("net", "fh-turn-net", 78, 42.5, 0), pucks("fh-pucks", 38, 3)],
            annotations: [note("fh-note", "Catch the fox!", 4, 83, "#000000", 5)],
            area: { kind: "half-left" },
        },
    },
    {
        id: "starter-skate-corner-attacks",
        name: "Alternating Corner Attacks",
        description:
            "One net with a goalie and two shooter lines, A and B, at the tops of the end-zone circles. Attackers come from alternating sides, so the goalie has to shuffle or T-push across before every shot. Start 1-on-0, then add a defender for 1-on-1. The next attacker goes only when the goalie is reset at the top of the crease, about five to seven seconds; never a firing line. Teach: goalie leads with the nose and pushes rather than steps; attackers cut hard at the cone. 8–10 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ca-g", 183, 42.5),
                player("ca-a1", "A", 148, 12),
                player("ca-a2", "A", 136, 12),
                player("ca-b1", "B", 148, 73),
                player("ca-b2", "B", 136, 73),
                player("ca-d", "D", 160, 42.5),
            ],
            drawings: [
                carry("ca-a-attack", [153, 14], [162, 20], [170, 32]),
                shot("ca-a-shot", [170, 32], [178, 37]),
                lateral("ca-g-push", [183, 36], [183, 49]),
                carry("ca-b-attack", [153, 71], [162, 65], [170, 54]),
                shot("ca-b-shot", [170, 54], [178, 48]),
                skate("ca-d-gap", [157, 38], [162, 30]),
            ],
            equipment: [rightNet("ca-net"), cone("ca-cone-a", 160, 25), cone("ca-cone-b", 160, 60), pucks("ca-pucks-a", 140, 24), pucks("ca-pucks-b", 140, 61)],
            annotations: [note("ca-note", "Goalie reset = next shooter", 128, 83, "#000000", 4)],
            area: { kind: "zone-right" },
        },
    },
    {
        id: "starter-skate-keep-away-1v1",
        name: "1-on-1 Keep-Away Box",
        description:
            "One puck carrier against one defender inside a tight box of cones, with a second box beside it. Twenty-second shifts on the whistle; when the defender wins the puck they become the carrier, and a coach spots a new puck the moment one leaves the box. Teach: body between the defender and the puck, short quick turns away from pressure, head up to find open ice; defenders keep the stick on the ice and skate, never reach. 8–10 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("kb-a1", "A1", 92, 20),
                player("kb-d1", "D1", 110, 14, "them"),
                player("kb-a2", "A2", 92, 65),
                player("kb-d2", "D2", 110, 71, "them"),
                coach("kb-c", 100, 42.5),
            ],
            drawings: [
                carry("kb-a1-route", [96, 23], [100, 28], [108, 26]),
                opponentRoute("kb-d1-route", [106, 17], [102, 22]),
                carry("kb-a2-route", [96, 62], [100, 57], [108, 59]),
                opponentRoute("kb-d2-route", [106, 68], [102, 63]),
                pass("kb-pass", [100, 37], [96, 31]),
            ],
            equipment: [
                cone("kb-cone1", 82, 8), cone("kb-cone2", 118, 8), cone("kb-cone3", 118, 36), cone("kb-cone4", 82, 36),
                cone("kb-cone5", 82, 49), cone("kb-cone6", 118, 49), cone("kb-cone7", 118, 77), cone("kb-cone8", 82, 77),
                pucks("kb-pucks", 112, 42.5),
            ],
            annotations: [note("kb-note", "20-second shifts", 80, 83, "#000000", 4)],
            area: { kind: "zone-neutral" },
        },
    },
    {
        id: "starter-skate-breakaway-relay",
        name: "Breakaway Relay",
        description:
            "A finishing game: every skater, the goalie included, takes one breakaway from center ice, leaving on a seven-second interval while a coach covers the net. Return along the boards to the back of the line. Afterward, huddle at center ice and have each player name one thing a teammate did well. Teach: speed through the neutral zone, eyes up to read the net, and a quick decision: shoot or deke, then follow the puck. 5 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                coach("br-c", 17, 42.5),
                player("br-s1", "S1", 94, 42.5),
                player("br-s2", "S2", 94, 28),
                player("br-s3", "S3", 94, 57),
            ],
            drawings: [
                carry("br-s1-route", [89, 42.5], [60, 40], [38, 37]),
                shot("br-shot", [36, 36.5], [22, 39]),
                skate("br-s1-return", [38, 37], [45, 12], [82, 10]),
                skateStop("br-s2-route", [92, 33], [88, 38]),
            ],
            equipment: [leftNet("br-net"), pucks("br-pucks", 96, 72)],
            annotations: [note("br-note", "Go every 7 seconds", 54, 83, "#000000", 4)],
            area: { kind: "half-left" },
        },
    },
    {
        id: "starter-game-circle-scoring",
        name: "Circle Scoring Game",
        description:
            "A small game on one faceoff circle, with a net on the goal line beside it and a goalie in it. Three attackers spread around the circle and one defender works inside. Attackers move the puck around the circle to make the goalie move, and shoot only once they see the goalie out of position. The defender keeps pressuring the puck. Rotate every 45 seconds. Teach: pass to move the goalie, look before you shoot; defenders keep the feet moving and the stick on the puck. 8–10 min.",
        focus: "team",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("cs-g", 17, 20.5),
                player("cs-a1", "A1", 31, 6),
                player("cs-a2", "A2", 46, 20.5),
                player("cs-a3", "A3", 26, 34.5),
                player("cs-d", "D", 31, 20.5, "them"),
            ],
            drawings: [
                pass("cs-pass1", [34, 10], [41, 15]),
                pass("cs-pass2", [44, 26], [32, 30.5]),
                shot("cs-shot", [25, 30], [23, 25]),
                lateral("cs-g-move", [17, 15], [17, 27]),
                opponentRoute("cs-d-route", [33, 24], [38, 30]),
            ],
            equipment: [goalLineNet("cs-net", 11, 20.5), pucks("cs-pucks", 60, 6)],
            annotations: [note("cs-note", "Move the goalie", 36, 40.5, "#000000", 4)],
            area: { kind: "zone-left-top" },
        },
    },
    // USA Hockey 8U practice-plan station: name kept, description and diagram written for this pack.
    {
        id: "starter-skate-edge-control-abcs",
        name: "Skating Edge Control (ABCs)",
        description:
            "Skating ABCs in one quarter of the ice. Skaters snake through lanes of cones from the goal line to the blue line and back, and the coach calls a new skill every lap without stopping the group: swizzles, inside edges, outside edges, a two-foot slalom, inside-edge pumps, alternating one-foot edges, power jumps, then swizzle out and jump feet together. Teach: knees and ankles bent, push with the whole blade, quiet arms, eyes up. 7 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ab-s1", "S1", 20, 7),
                player("ab-s2", "S2", 50, 21.5),
                player("ab-s3", "S3", 30, 35),
            ],
            drawings: [
                skate("ab-lane1", [26, 7], [64, 7], [71, 14], [64, 21]),
                skate("ab-lane2", [44, 21.5], [22, 21.5], [15, 28], [22, 35]),
                skate("ab-lane3", [36, 35], [66, 35], [71, 38]),
            ],
            equipment: [cone("ab-cone1", 65, 14), cone("ab-cone2", 21, 28), cone("ab-cone3", 21, 14), cone("ab-cone4", 65, 28)],
            annotations: [],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-skate-around-the-horn",
        name: "Around the Horn",
        description:
            "A passing chain that ends in a shot, with one group in each end: the goalie in one net, a coach in the other. The puck starts in the corner and goes up to the blue line, across, down to the far corner, then into the slot for the shooter. Each passer follows the pass to the next spot, and the shooter joins the back of the line. Teach: stick on the ice as a target, pass to the forehand, pass and move. 8–10 min. 8U: keep the spots inside the zone so the passes stay short.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ah-g", 17, 42.5),
                player("ah-s1", "1", 22, 72),
                player("ah-s2", "2", 62, 64),
                player("ah-s3", "3", 62, 22),
                player("ah-s4", "4", 24, 12),
                player("ah-s5", "5", 40, 42.5),
            ],
            drawings: [
                pass("ah-pass1", [28, 71], [55, 66]),
                skate("ah-s1-follow", [26, 75], [54, 71]),
                pass("ah-pass2", [62, 58], [62, 29]),
                skate("ah-s2-follow", [67, 59], [67, 30]),
                pass("ah-pass3", [56, 21], [31, 13]),
                skate("ah-s3-follow", [58, 17], [32, 8]),
                pass("ah-pass4", [28, 17], [35, 36]),
                skate("ah-s4-follow", [22, 18], [29, 37]),
                shot("ah-shot", [35, 42.5], [24, 42.5]),
            ],
            equipment: [leftNet("ah-net"), pucks("ah-pucks", 12, 78)],
            annotations: [note("ah-note", "Follow your pass", 32, 83, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-skate-pre-game-warm-up",
        name: "Pre-Game Warm-Up",
        description:
            "A game-day shooting warm-up that also warms the goalie up. Two lines stand at the blue line, one on each side. Skaters go one at a time, alternating lines: skate in, take one shot, then curl away without chasing the rebound and join the back of the other line. Teach: one good shot on net, hit the goalie early so the goalie finds pucks, and clear the lane for the next shooter. 5 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("pg-g", 17, 42.5),
                player("pg-a1", "A", 64, 20),
                player("pg-a2", "A", 64, 8),
                player("pg-b1", "B", 64, 65),
                player("pg-b2", "B", 64, 77),
            ],
            drawings: [
                carry("pg-a1-route", [59, 23], [42, 30], [33, 35]),
                shot("pg-shot", [33, 35], [24, 40]),
                skate("pg-a1-switch", [33, 35], [22, 24], [6, 30], [5, 55], [20, 70], [44, 74]),
            ],
            equipment: [leftNet("pg-net"), pucks("pg-pucks", 68, 42.5)],
            annotations: [note("pg-note", "One shot, switch lines", 4, 83, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // USA Hockey 8U practice-plan stations: names kept, descriptions and diagrams written for this pack.
    {
        id: "starter-skate-shooting-technique",
        name: "Shooting Technique",
        description:
            "Wrist-shot technique against the boards, so there is no net and no chasing pucks. Each skater stands sideways to the boards with a tire against the boards as the target. The puck starts behind the back foot and sweeps forward as the weight moves onto the front foot, finishing with the blade pointed at the tire. Teach: head up to see the target, push the puck rather than slap it, and hold the follow-through. 7 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("st-s1", "S1", 26, 24),
                player("st-s2", "S2", 46, 24),
                player("st-s3", "S3", 66, 24),
            ],
            drawings: [
                shot("st-shot1", [26, 18], [26, 9]),
                shot("st-shot2", [46, 18], [46, 9]),
                shot("st-shot3", [66, 18], [66, 9]),
            ],
            equipment: [
                gear("tire", "st-tire1", 26, 5),
                gear("tire", "st-tire2", 46, 5),
                gear("tire", "st-tire3", 66, 5),
                pucks("st-pucks", 66, 36),
            ],
            annotations: [note("st-note", "Sideways to the boards", 4, 40, "#000000", 4)],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-skate-1v1-angling",
        name: "1v1 Angling",
        description:
            "The attacker starts with a puck and must skate behind a vacant net before attacking the goalie. The defender angles the attacker coming out from behind that net. No stopping behind the net is required; let the pair play it out. Teach: defenders skate an angle that steers the attacker away from the middle, stick on the puck; attackers come out with speed. 7 min. 8U: angle the attacker into the boards, not the middle, and get a hand on the attacker's hands to lift the stick.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("an-g", 17, 42.5),
                player("an-a", "A", 68, 26),
                player("an-d", "D", 48, 26, "them"),
            ],
            drawings: [
                carry("an-a-route", [64, 22], [62, 7], [48, 5], [36, 14], [28, 28]),
                shot("an-shot", [28, 28], [22, 36]),
                opponentRoute("an-d-route", [46, 22], [40, 13]),
            ],
            equipment: [leftNet("an-net"), smallNet("an-vacant-net", 55, 13, 270), pucks("an-pucks", 70, 40)],
            annotations: [note("an-note", "Angle to the boards", 24, 83, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-game-3-offense-vs-2-defense",
        name: "3 Offense vs. 2 Defense",
        description:
            "A 3-on-2 in one zone. Forwards line up on one side of the blue line, defense on the other, and a coach at the blue line passes in to start each rush. Skaters switch lines as they come off. Teach: forwards use the extra skater, moving to open ice with a lane for a pass or shot and keeping the puck moving; defenders pressure the puck and protect the front of the net. Add a minimum number of passes if the forwards stop passing. 8–10 min.",
        focus: "team",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("tv-g", 17, 42.5),
                coach("tv-c", 68, 42.5),
                player("tv-f1", "F1", 50, 14),
                player("tv-f2", "F2", 54, 42.5),
                player("tv-f3", "F3", 48, 70),
                player("tv-d1", "D1", 36, 28, "them"),
                player("tv-d2", "D2", 36, 56, "them"),
            ],
            drawings: [
                pass("tv-pass1", [63, 40], [56, 20]),
                skate("tv-f2-route", [50, 40], [42, 36]),
                pass("tv-pass2", [48, 18], [43, 30]),
                shot("tv-shot", [42, 36], [24, 41]),
                skate("tv-f3-route", [44, 66], [32, 74]),
                opponentRoute("tv-d1-route", [40, 24], [45, 20]),
                opponentRoute("tv-d2-route", [32, 52], [26, 48]),
            ],
            equipment: [leftNet("tv-net"), pucks("tv-pucks", 70, 30)],
            annotations: [note("tv-note", "Find the open lane", 4, 83, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // USA Hockey 8U practice-plan stations: names kept, descriptions and diagrams written for this pack.
    {
        id: "starter-skate-backward-crossovers",
        name: "Backward Cross-Overs",
        description:
            "Tires spread around one quarter of the ice, one skater to a tire. Skate backward around the tire with crossovers, the stick on the inside, then switch direction so both sides get the same work. Coaches move between tires and correct one skater at a time. Teach: knees bent, the outside leg crossing over in front, the inside leg pushing out under the body, shoulders level. Progress to pivots: forward into the tire, pivot to backward around it. 7 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("bx-s1", "S1", 30, 9),
                player("bx-s2", "S2", 60, 9),
                player("bx-s3", "S3", 30, 28),
                player("bx-s4", "S4", 60, 28),
            ],
            drawings: [
                backskate("bx-s1-loop", [24, 9], [18, 15], [12, 9], [18, 3], [23, 6]),
                backskate("bx-s2-loop", [54, 9], [48, 3], [42, 9], [48, 15], [53, 12]),
                backskate("bx-s3-loop", [24, 28], [18, 34], [12, 28], [18, 22], [23, 25]),
                backskate("bx-s4-loop", [54, 28], [48, 22], [42, 28], [48, 34], [53, 31]),
            ],
            equipment: [
                gear("tire", "bx-tire1", 18, 9),
                gear("tire", "bx-tire2", 48, 9),
                gear("tire", "bx-tire3", 18, 28),
                gear("tire", "bx-tire4", 48, 28),
            ],
            annotations: [note("bx-note", "Stick inside, both ways", 4, 40, "#000000", 4)],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-skate-offense-defense-out",
        name: "Offense, Defense, Out",
        description:
            "A 1-on-1 to a net in one quarter of the ice, with each team's line waiting at the far side. When the defender wins the puck, they pass to the first skater in their own line, who attacks. The old attacker turns and defends, and the old defender goes to the back of their line. A goal ends the rep too, and the defender's line sends the next attacker. Teach: defenders skate and take the puck, then move it quickly; attackers protect the puck and get to the net. 7 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("od-a", "A", 42, 18),
                player("od-d", "D", 30, 30, "them"),
                player("od-d2", "D2", 62, 6, "them"),
                player("od-a2", "A2", 62, 28),
            ],
            drawings: [
                carry("od-a-route", [38, 21], [32, 24]),
                opponentRoute("od-d-route", [31, 26], [31, 23]),
                pass("od-pass", [34, 21], [56, 10]),
                carry("od-d2-route", [56, 8], [44, 8], [26, 14], [18, 19]),
                opponentRoute("od-d-exit", [36, 31], [52, 26], [70, 14]),
            ],
            equipment: [goalLineNet("od-net", 11, 20.5), pucks("od-pucks", 70, 24)],
            annotations: [note("od-note", "Win it? Pass to your line", 4, 40, "#000000", 4)],
            area: { kind: "zone-left-top" },
        },
    },
    // A common relay game; description and diagram written for this pack.
    {
        id: "starter-skate-puck-stack-races",
        name: "Puck Stack Races",
        description:
            "A team relay in two lanes. Each team lines up at the blue line, with a pile of pucks on the goal line at the end of its lane. On the whistle the first skater races down, picks up one puck by hand, races back and stacks it on the blue line, and the next skater goes. The tower must stand: if it falls, the team restacks before the next skater leaves. First team with every puck stacked wins. Teach: quick starts, a hockey stop at the pile, and a careful stack. 5 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u6", "u8"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("ps-a1", "A1", 64, 26),
                player("ps-a2", "A2", 64, 14),
                player("ps-b1", "B1", 64, 59, "them"),
                player("ps-b2", "B2", 64, 71, "them"),
            ],
            drawings: [
                skateStop("ps-a1-out", [58, 26], [18, 26]),
                skate("ps-a1-back", [18, 29], [58, 30]),
                opponentRoute("ps-b1-out", [58, 59], [18, 59]),
                opponentRoute("ps-b1-back", [18, 56], [58, 55]),
            ],
            equipment: [pucks("ps-pucks-a", 12, 26), pucks("ps-pucks-b", 12, 59)],
            annotations: [note("ps-note", "Stack it on the blue line", 4, 83, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // A common keep-away game; description and diagram written for this pack.
    {
        id: "starter-skate-rondo-circle-keep-away",
        name: "Rondo Circle Keep Away",
        description:
            "Six skaters spread around the rim of a face-off circle and pass the puck among themselves while one defender in the middle tries to touch it. When the defender gets a stick on the puck, the skater who made that pass swaps into the middle. Teach: move along the rim to open a lane, call for the puck, pass across the circle past the defender, and receive with soft hands; the defender skates and keeps the stick on the ice. 5–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("rc-f1", "F", 31, 5.5),
                player("rc-f2", "F", 44, 13),
                player("rc-f3", "F", 44, 28),
                player("rc-f4", "F", 31, 35.5),
                player("rc-f5", "F", 18, 28),
                player("rc-f6", "F", 18, 13),
                player("rc-d", "D", 31, 20.5, "them"),
            ],
            drawings: [
                pass("rc-pass1", [20, 24], [28, 11.5]),
                pass("rc-pass2", [35, 7], [38.5, 9.5]),
                pass("rc-pass3", [44, 17], [44, 21.5]),
                opponentRoute("rc-d-route", [33, 19], [38, 15]),
            ],
            equipment: [pucks("rc-pucks", 60, 20)],
            annotations: [note("rc-note", "Lose it? Swap with the D", 4, 50, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // Own the Middle and Pit Support credit the USA Hockey station practice
    // plans; their descriptions and diagrams are written for this pack.
    {
        id: "starter-skate-own-the-middle",
        name: "Own the Middle",
        description:
            "Two skaters start beside a coach at the blue line. The coach spots a puck into the corner for a 1-on-1 battle; whoever wins it passes back to the coach. Both then race outside-in around their own cone while the coach slides a puck up the middle. The winner of that race attacks the net, and every change of possession goes back to the coach for a new race. Teach: win body position first, a quick pass, and tight turns at the cone. 30–40 second shifts. 9 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                coach("om-c", 64, 42.5),
                player("om-a", "A", 54, 32),
                player("om-b", "B", 54, 53, "them"),
            ],
            drawings: [
                pass("om-pass-spot", [60, 40], [26, 14]),
                skate("om-a-chase", [50, 30], [30, 16]),
                opponentRoute("om-b-chase", [50, 50], [34, 22]),
                pass("om-pass-back", [30, 18], [56, 38]),
                skate("om-a-cone", [30, 16], [52, 10], [68, 18], [64, 30], [50, 40]),
                opponentRoute("om-b-cone", [34, 22], [30, 50], [50, 76], [68, 68], [64, 56], [52, 46]),
                pass("om-pass-middle", [60, 42.5], [44, 42.5]),
                carry("om-a-attack", [50, 40], [26, 42]),
                shot("om-shot", [24, 42], [14, 42.5]),
            ],
            equipment: [leftNet("om-net"), cone("om-cone-a", 62, 24), cone("om-cone-b", 62, 61), pucks("om-pucks", 70, 50)],
            annotations: [note("om-note", "Turnover? Pass to the coach", 4, 82, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-skate-pit-support",
        name: "Pit Support",
        description:
            "A 2-on-2 inside a face-off circle, the pit, with one support skater on each side of it, along the boards and across the circle. A coach spots the puck in the pit. Whoever wins it must pass to a support skater at least once before attacking the net. Support skaters play offense for whichever pair has the puck but can't shoot. Teach: get open for the support pass, move the puck, then attack the net hard. 30–40 second shifts. 8 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("pt-a1", "A1", 24, 16),
                player("pt-a2", "A2", 38, 26),
                player("pt-o1", "O1", 36, 12, "them"),
                player("pt-o2", "O2", 24, 29, "them"),
                player("pt-s1", "S", 52, 5),
                player("pt-s2", "S", 52, 38),
                coach("pt-c", 64, 22),
            ],
            drawings: [
                pass("pt-pass-spot", [60, 21], [34, 20]),
                lateral("pt-s1-slide", [46, 5], [26, 5]),
                lateral("pt-s2-slide", [46, 38], [26, 38]),
                carry("pt-a1-turn", [26, 19], [30, 26]),
                pass("pt-pass-support", [31, 28], [44, 37]),
                skate("pt-a2-net", [36, 23], [22, 22]),
                pass("pt-pass-return", [46, 36], [23, 22.5]),
                shot("pt-shot", [20, 21], [14, 20.5]),
            ],
            equipment: [goalLineNet("pt-net", 11, 20.5), pucks("pt-pucks", 68, 32)],
            annotations: [note("pt-note", "Support skaters can't shoot", 4, 50, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // Nobles 2v2 and Edges Around Sticks credit the USA Hockey station
    // practice plans; their descriptions and diagrams are written for this pack.
    {
        id: "starter-skate-nobles-2v2",
        name: "Nobles 2v2",
        description:
            "A coach passes to a pair on offense who attack one net against a pair defending. When the defenders win the puck they pass it out to a waiting teammate, along the blue line or behind the goal line. The two passers leave the zone, a fresh pair comes in with the puck on offense, and the old attackers stay in and defend. Teach: defenders win body position and look for the outlet; attackers switch to defense right away. 8 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                coach("nb-c", 66, 72),
                player("nb-a1", "A1", 40, 28),
                player("nb-a2", "A2", 46, 56),
                player("nb-o1", "O1", 26, 36, "them"),
                player("nb-o2", "O2", 30, 56, "them"),
                player("nb-wa", "S", 68, 10),
                player("nb-wb", "S", 5, 14, "them"),
            ],
            drawings: [
                pass("nb-pass-start", [62, 70], [52, 62]),
                carry("nb-a2-carry", [44, 54], [34, 46]),
                pass("nb-pass-out", [30, 52], [8, 22]),
                opponentRoute("nb-o1-exit", [28, 42], [56, 80]),
                carry("nb-wb-attack", [8, 18], [24, 14]),
                backskate("nb-a1-defend", [38, 30], [30, 24]),
            ],
            equipment: [leftNet("nb-net"), pucks("nb-pucks", 70, 56)],
            annotations: [note("nb-note", "Win it? Pass out, then swap", 4, 82, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-skate-edges-around-sticks",
        name: "Edges Around Sticks",
        description:
            "Each skater lays a stick flat on the ice and works around it in place: laps on the inside edge, laps on the outside edge, inside- and outside-edge figure eights, then two-foot jumps and one-foot hops side to side over the shaft. Every exercise goes on the right foot and then the left. Teach: knees bent, ankle rolled onto the working edge, eyes up, arms quiet. 7 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("es-s1", "S1", 12, 10),
                player("es-s2", "S2", 48, 10),
                player("es-s3", "S3", 12, 32),
                player("es-s4", "S4", 48, 32),
            ],
            drawings: [
                zoneLine("es-stick1", [22, 7], [22, 13]),
                zoneLine("es-stick2", [58, 7], [58, 13]),
                zoneLine("es-stick3", [22, 29], [22, 35]),
                zoneLine("es-stick4", [58, 29], [58, 35]),
                lateral("es-s1-loop", [16, 8], [20, 4], [25, 6], [26, 10], [25, 15], [20, 17], [17, 15]),
                lateral("es-s2-loop", [52, 8], [56, 4], [61, 6], [62, 10], [61, 15], [56, 17], [53, 15]),
                lateral("es-s3-hops", [16, 30], [26, 31], [18, 33], [26, 36]),
                lateral("es-s4-loop", [52, 30], [56, 26], [61, 28], [62, 32], [61, 37], [56, 39], [53, 37]),
            ],
            equipment: [],
            annotations: [note("es-note", "Both feet, every exercise", 4, 24, "#000000", 4)],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-skate-backwards-freeze-tag",
        name: "Backwards Freeze Tag",
        description:
            "One skater is it and skates forward; everyone else has to skate backward the whole time. A tagged skater freezes in place until a teammate skates over and touches them free. After a few rounds, add a second tagger. Teach: knees bent, C-cuts from both feet, look over the shoulder instead of turning around, and keep moving instead of gliding. A fun way to sneak in backward skating. 5–8 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("fz-it", "IT", 40, 42, "them"),
                player("fz-s1", "S", 24, 26),
                player("fz-s2", "S", 56, 20),
                player("fz-s3", "S", 26, 64),
                player("fz-s4", "S", 52, 62),
                player("fz-s5", "S", 66, 78),
            ],
            drawings: [
                opponentRoute("fz-it-chase", [36, 38], [30, 33]),
                backskate("fz-s1-route", [22, 23], [14, 15]),
                backskate("fz-s2-route", [58, 18], [66, 10]),
                backskate("fz-s3-route", [24, 66], [16, 74]),
                backskate("fz-s5-free", [64, 76], [58, 69]),
            ],
            equipment: [],
            annotations: [note("fz-note", "Tagged? Freeze until freed", 4, 6, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // Transition Skate Angling credits the USA Hockey station practice plans;
    // its description and diagram are written for this pack.
    {
        id: "starter-skate-transition-skate-angling",
        name: "Transition Skate Angling",
        description:
            "A 1-on-1 in a corner with three tires. On the whistle an attacker with a puck and a defender go together. The attacker loops all the way around the lower tire, comes out on the net side, cuts between the two top tires and attacks the net. The defender skates forward around the single tire and turns backward, circling it once or more to set a gap. Teach: defenders protect the middle and angle the attacker to the boards; attackers keep their feet moving. Cones work in place of tires. 8 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("ta-g", 17, 20.5),
                player("ta-a", "A", 66, 35),
                player("ta-d", "D", 50, 35, "them"),
            ],
            drawings: [
                carry("ta-a-route", [66, 30], [57, 27], [57, 17], [64, 16], [72, 14], [72, 5], [56, 4], [38, 8]),
                shot("ta-shot", [36, 10], [24, 18]),
                opponentRoute("ta-d-around", [49, 30], [51, 25], [49, 18], [43, 15], [38, 18]),
                backskate("ta-d-gap", [38, 15], [42, 9]),
            ],
            equipment: [
                goalLineNet("ta-net", 11, 20.5),
                gear("tire", "ta-tire-single", 44, 22),
                gear("tire", "ta-tire-top", 64, 10),
                gear("tire", "ta-tire-low", 64, 22),
                pucks("ta-pucks", 72, 40),
            ],
            annotations: [note("ta-note", "D turns backward", 4, 40, "#000000", 4)],
            area: { kind: "zone-left-top" },
        },
    },
    // A common relay game; description and diagram written for this pack.
    {
        id: "starter-skate-net-push-relay",
        name: "Net Push Relay Race",
        description:
            "A team relay in two lines, each with its own net. On the whistle the first skater in each line pushes the net across the ice to the far boards and back, then hands it off to the next skater. The first team through its whole line wins. Teach: a low, wide stance with arms out straight, short hard pushes off the inside edges, and slowing the net down before the turn. Make even teams and keep score. A fun finish to practice. 5 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u8"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("np-a1", "A1", 90, 60),
                player("np-a2", "A2", 90, 72),
                player("np-b1", "B1", 110, 60, "them"),
                player("np-b2", "B2", 110, 72, "them"),
            ],
            drawings: [
                skate("np-a1-route", [86, 42], [86, 10], [90, 5], [94, 10], [94, 42]),
                opponentRoute("np-b1-route", [106, 42], [106, 10], [110, 5], [114, 10], [114, 42]),
                zoneLine("np-start-line", [80, 53], [120, 53]),
            ],
            equipment: [smallNet("np-net-a", 90, 48, 90), smallNet("np-net-b", 110, 48, 90)],
            annotations: [note("np-note", "Hand off the net", 81, 83, "#000000", 4)],
            area: { kind: "zone-neutral" },
        },
    },
    // A common Mite tag game; description and diagram written for this pack.
    {
        id: "starter-skate-toilet-tag",
        name: "Toilet Tag",
        description:
            "Tag where teammates do the rescuing. One skater is it. A tagged skater drops to one knee and holds a hand straight up, and stays there until a teammate skates over and pulls the hand down like a toilet handle to free them. Switch who is it every round, and add a second tagger when the group is big. Teach: keep the feet moving, quick starts and stops, heads up to spot who needs a rescue, and get back up fast. A fun way to finish practice. 5 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u8"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("tt-it", "IT", 40, 44, "them"),
                player("tt-s1", "S", 22, 24),
                player("tt-s2", "S", 56, 20),
                player("tt-down", "T", 26, 64),
                player("tt-s3", "S", 54, 70),
                player("tt-s4", "S", 62, 46),
            ],
            drawings: [
                opponentRoute("tt-it-chase", [44, 40], [52, 30]),
                skate("tt-s2-route", [58, 18], [64, 10]),
                skate("tt-s3-rescue", [50, 70], [32, 66]),
                skate("tt-s1-route", [20, 21], [12, 12]),
            ],
            equipment: [],
            annotations: [note("tt-note", "Tagged? Knee down, hand up", 4, 6, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // A common youth station game; description and diagram written for this pack.
    {
        id: "starter-skate-chaos-passing",
        name: "Chaos Passing",
        description:
            "Skaters pair up and pass back and forth while moving anywhere in one zone, with every other pair doing the same, so the ice is crowded and always moving. Nobody stands still. After a few minutes, move the cones in to shrink the space; pull them back out if too many passes go astray. Teach: heads up, pass to where your partner is going, call for the puck, and skate to open ice after every pass. 7 min.",
        focus: "skaters",
        goalies: "none",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("cp-a1", "A", 24, 20),
                player("cp-a2", "A", 50, 14),
                player("cp-b1", "B", 30, 46),
                player("cp-b2", "B", 56, 40),
                player("cp-c1", "C", 22, 70),
                player("cp-c2", "C", 50, 66),
            ],
            drawings: [
                pass("cp-pass-a", [29, 19], [44, 15]),
                skate("cp-a2-route", [54, 18], [64, 28]),
                pass("cp-pass-b", [35, 45], [50, 41]),
                skate("cp-b2-route", [60, 44], [66, 56]),
                pass("cp-pass-c", [28, 69], [44, 67]),
                skate("cp-c1-route", [26, 74], [38, 78]),
            ],
            equipment: [cone("cp-cone1", 70, 12), cone("cp-cone2", 70, 42.5), cone("cp-cone3", 70, 73), pucks("cp-pucks", 8, 8)],
            annotations: [note("cp-note", "Move cones in", 30, 6, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // A common 2-on-1 net-front drill for defenders; description and diagram written for this pack.
    {
        id: "starter-skate-2v1-net-play-behind-net",
        name: "2v1 Net Play: Behind the Net",
        description:
            "A 2-on-1 around the net for defenders. One forward starts behind the net with the pucks, a second forward waits in front, and a defender sets up between them. On the whistle the forward behind the net grabs a puck and attacks the front, and the two forwards work to score while the defender breaks it up. On the next whistle the forwards swap spots and go again. Teach: defender stays goal-side, stick in the passing lane, eyes on both forwards. 8–10 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10", "u12"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("np-g", 17, 42.5),
                player("np-f1", "F1", 4, 42.5),
                player("np-f2", "F2", 36, 52),
                player("np-d", "D", 30, 36, "them"),
            ],
            drawings: [
                carry("np-f1-carry", [6, 48], [10, 56], [20, 56]),
                pass("np-pass", [22, 56], [30, 53]),
                shot("np-shot", [34, 49], [24, 45]),
                opponentRoute("np-d-route", [28, 41], [24, 50]),
                skate("np-f2-swap", [36, 46], [24, 30], [8, 30]),
            ],
            equipment: [leftNet("np-net"), pucks("np-pucks", 4, 52), cone("np-cone1", 11, 24), cone("np-cone2", 11, 61)],
            annotations: [],
            area: { kind: "zone-left" },
        },
    },
    // A common 3-on-2 with wall outlets; description and diagram written for this pack.
    {
        id: "starter-game-3v2-board-outlets",
        name: "3v2 with Board Outlets",
        description:
            "A 3-on-2 in one zone with outlets for the defense. Three forwards attack two defenders and a goalie, and two more defenders wait on the boards near the blue line. When the defense wins the puck they pass it to an outlet on the wall to end the rep. Outlets may only skate along the boards. Teach: defenders win the puck, then look up; outlets stay ready for the pass and get open on the wall, in front of or behind the nearest forward. 8–10 min.",
        focus: "team",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("tb-g", 17, 42.5),
                coach("tb-c", 70, 42.5),
                player("tb-f1", "F1", 48, 20),
                player("tb-f2", "F2", 54, 42.5),
                player("tb-f3", "F3", 48, 66),
                player("tb-d1", "D1", 34, 30, "them"),
                player("tb-d2", "D2", 32, 56, "them"),
                player("tb-w1", "W", 66, 8, "them"),
                player("tb-w2", "W", 66, 77, "them"),
            ],
            drawings: [
                pass("tb-pass-feed", [65, 42.5], [60.5, 42.5]),
                carry("tb-f2-carry", [50, 40], [40, 36]),
                pass("tb-pass-f1", [40, 34], [43, 26]),
                shot("tb-shot", [46, 24], [24, 40]),
                opponentRoute("tb-d2-route", [30, 60], [26, 66]),
                pass("tb-pass-outlet", [30, 66], [60, 76]),
                opponentRoute("tb-w2-wall", [60, 78], [50, 78]),
                opponentRoute("tb-w1-wall", [60, 8], [46, 6]),
            ],
            equipment: [leftNet("tb-net"), pucks("tb-pucks", 70, 30)],
            annotations: [note("tb-note", "Outlets: wall only", 4, 83, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    // Push/Pull Shooting, ABCs: Knee Drops and Duck Walk, and 2v2 with Outlets
    // credit the USA Hockey 8U station practice plans; their descriptions and
    // diagrams are written for this pack.
    {
        id: "starter-skate-push-pull-shooting",
        name: "Push/Pull Shooting",
        description:
            "One move, then a quick shot. Two lines wait at the blue line with pucks, and a cone in each lane stands in for a defender. Each skater carries at the cone, then pushes the puck wide around the outside or pulls it across to the inside, skates into the space that opens and shoots right away. Alternate lines; shooters join the other line. Teach: eyes up to read the cone, move the puck before you reach it, shoot as soon as you're open. 9 min.",
        focus: "skaters",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [goalie("pp-g", 17, 42.5), player("pp-a", "A", 64, 20), player("pp-b", "B", 64, 65)],
            drawings: [
                carry("pp-a-push", [60, 22], [48, 17], [38, 22]),
                shot("pp-a-shot", [37, 24], [23, 39]),
                carry("pp-b-pull", [60, 63], [48, 62], [40, 52]),
                shot("pp-b-shot", [39, 50], [24, 45]),
            ],
            equipment: [leftNet("pp-net"), cone("pp-cone-top", 44, 26), cone("pp-cone-bottom", 44, 59), pucks("pp-pucks", 66, 42.5)],
            annotations: [note("pp-note", "Push or pull to open ice", 4, 83, "#000000", 4)],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-skate-abcs-knee-drops",
        name: "ABCs: Knee Drops and Duck Walk",
        description:
            "Athletic ABCs in lanes across one quarter of the ice. Skaters go down and back in their lane as the coach calls each skill: drop to both knees and pop up, skating forward, then backward; drop to one knee and up, alternating knees, forward, then backward; then duck walk around the cones. Repeat it all carrying a puck. Goalies can run this station too. Teach: head and chest up, get up fast, stride right away. 8 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u6", "u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [player("ak-s1", "S1", 14, 8), player("ak-s2", "S2", 14, 22), player("ak-s3", "S3", 14, 36)],
            drawings: [
                skate("ak-forward", [20, 8], [62, 8]),
                backskate("ak-backward", [20, 22], [62, 22]),
                carry("ak-puck", [20, 36], [62, 36]),
            ],
            equipment: [cone("ak-cone1", 68, 8), cone("ak-cone2", 68, 22), cone("ak-cone3", 68, 36)],
            annotations: [note("ak-note", "Drop, up, go", 30, 15, "#000000", 4)],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-game-2v2-outlets",
        name: "2v2 with Outlets",
        description:
            "Two on two across the ice, with a goalie in a net against each side boards and a coach on each side as an outlet. When the defending pair wins the puck, one of them must pass it to a coach and get it back before they can attack, so every change of possession starts with a pass. Short shifts, then the next pairs go. Teach: win the puck, find the coach, get open for the return; the pair that lost it gets between the puck and their net. 8 min.",
        focus: "team",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("tw-g1", 100, 13),
                goalie("tw-g2", 100, 72),
                coach("tw-c1", 80, 42.5),
                coach("tw-c2", 120, 42.5),
                player("tw-a1", "A1", 93, 48),
                player("tw-a2", "A2", 108, 36),
                player("tw-o1", "O1", 96, 34, "them"),
                player("tw-o2", "O2", 108, 56, "them"),
            ],
            drawings: [
                pass("tw-pass-out", [93, 37], [86, 40.5]),
                pass("tw-pass-back", [85, 45], [101, 54]),
                carry("tw-o2-carry", [110, 61], [108, 64]),
                shot("tw-shot", [108, 64], [104, 67]),
                skate("tw-a1-back", [95, 53], [100, 60]),
            ],
            equipment: [smallNet("tw-net-top", 100, 6, 270), smallNet("tw-net-bottom", 100, 79, 90), pucks("tw-pucks", 122, 20)],
            annotations: [],
            area: { kind: "zone-neutral" },
        },
    },
    // 8U game-based drills. King of the Circle follows the common "King or Queen
    // of the Hill" puck-protection game; Hungry Hippos the widely used mite
    // puck-race game; 2v2 + Joker the neutral-player small-area format.
    // Descriptions are written for this pack.
    {
        id: "starter-skate-king-of-the-circle",
        name: "King of the Circle",
        description:
            "Every skater in one faceoff circle with a puck (also called King or Queen of the Hill, or Knockout). Protect your own puck while poking other pucks out of the circle. In the classic version the last player with a puck wins; for 8U, a player whose puck leaves does five quick stops and starts outside the circle and comes straight back in, so nobody sits. Teach: puck in close, body between puck and stick, eyes up. Start at half speed as a warm-up. 6–8 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("kc-1", "1", 21, 21),
                player("kc-2", "2", 41, 21),
                player("kc-3", "3", 31, 11),
                player("kc-4", "4", 31, 31),
            ],
            drawings: [
                carry("kc-1-carry", [21, 27], [17, 33]),
                carry("kc-2-carry", [41, 15], [46, 9]),
                skate("kc-3-out", [37, 7], [52, 4]),
            ],
            equipment: [],
            annotations: [],
            area: { kind: "zone-left-top" },
        },
    },
    {
        id: "starter-skate-hungry-hippos",
        name: "Hungry Hippos",
        description:
            "A pile of pucks in the middle of the zone and two teams, each with a home corner marked by cones. Skaters race in, bring one puck at a time back home, and once the middle is empty they may steal from the other home. Short rounds; the most pucks wins. Variations use a home cone or net per player, or turned-around nets as homes. Teach: quick starts, puck protection on the way home, and battling for loose pucks with stick and body. 6–8 min.",
        focus: "skaters",
        goalies: "optional",
        ageGroups: ["u6", "u8"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                player("hh-x1", "X1", 52, 18),
                player("hh-x2", "X2", 37, 16),
                player("hh-x3", "X3", 22, 20),
                player("hh-o1", "O1", 52, 67, "them"),
                player("hh-o2", "O2", 37, 69, "them"),
                player("hh-o3", "O3", 22, 65, "them"),
            ],
            drawings: [
                skate("hh-x2-in", [40, 23], [40, 35]),
                carry("hh-x-home", [35, 38], [16, 16]),
                skate("hh-o2-in", [40, 62], [40, 50]),
                carry("hh-o-home", [35, 47], [16, 69]),
            ],
            equipment: [
                pucks("hh-pile", 40, 42.5),
                pucks("hh-home-top", 12, 12),
                pucks("hh-home-bottom", 12, 73),
                cone("hh-cone-1", 20, 6),
                cone("hh-cone-2", 6, 20),
                cone("hh-cone-3", 20, 79),
                cone("hh-cone-4", 6, 65),
            ],
            annotations: [],
            area: { kind: "zone-left" },
        },
    },
    {
        id: "starter-game-2v2-joker",
        name: "2v2 + Joker",
        description:
            "Two on two in one zone with a goalie, plus a neutral joker who always plays for the team with the puck, so every attack is a 3-on-2. After a change of possession, the new team carries the puck past a cone line before attacking. Swap the joker every 90 seconds or after a goal. Progressions: everyone touches it before a shot, goals only off a pass, then a new puck after every goal. Teach: support the puck carrier, find the open player, defend the middle. 10–15 min.",
        focus: "team",
        goalies: "required",
        ageGroups: ["u8", "u10"],
        playData: {
            version: PLAY_DATA_VERSION,
            players: [
                goalie("jk-g", 17, 42.5),
                player("jk-x1", "X1", 34, 24),
                player("jk-x2", "X2", 40, 58),
                player("jk-o1", "O1", 22, 12, "them"),
                player("jk-o2", "O2", 25, 62, "them"),
                player("jk-j", "J", 60, 42.5),
                coach("jk-c", 68, 76),
            ],
            drawings: [
                pass("jk-pass", [40, 52], [35, 31]),
                shot("jk-shot", [30, 28], [21, 36]),
                carry("jk-o2-out", [28, 67], [54, 74]),
                zoneLine("jk-cone-line", [50, 4], [50, 81]),
            ],
            equipment: [
                leftNet("jk-net"),
                cone("jk-cone-1", 50, 12),
                cone("jk-cone-2", 50, 28),
                cone("jk-cone-3", 50, 57),
                cone("jk-cone-4", 50, 73),
                pucks("jk-pucks", 72, 82),
            ],
            annotations: [],
            area: { kind: "zone-left" },
        },
    },
];
