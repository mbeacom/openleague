import { describe, it, expect } from "vitest";
import { STARTER_PLAYS } from "@/lib/data/starter-plays";
import { playDataSchema } from "@/lib/utils/play-data";
import { RINK_DIMENSIONS } from "@/lib/utils/canvas/rink-renderer";
import { areaRect, countElementsOutside } from "@/lib/utils/ice-area";
import { AGE_GROUPS, toAgeGroups } from "@/lib/utils/age-groups";
import { PLAYER_RADIUS_FT } from "@/lib/utils/canvas/glyph-metrics";
import { ICE_AREA_PRESETS, PLAY_FOCUS, PLAY_GOALIES, type IceArea } from "@/types/practice-planner";

/**
 * An annotation's text box in rink feet. drawTextAnnotation renders Arial at
 * `fontSize` feet, left-aligned, with the box spanning [y - fontSize, y]. There
 * is no headless text-measure helper, so the width is estimated at 0.6 em per
 * character, a little wider than Arial's average (~0.5 em), to stay conservative.
 */
const CHAR_WIDTH_EM = 0.6;
const annotationBox = (a: { text: string; fontSize: number; position: { x: number; y: number } }) => ({
    x0: a.position.x,
    x1: a.position.x + a.text.length * a.fontSize * CHAR_WIDTH_EM,
    y0: a.position.y - a.fontSize,
    y1: a.position.y,
});
const NOTE_MARGIN_FT = 2;

const withinRink = ({ x, y }: { x: number; y: number }) =>
    x >= 0 && x <= RINK_DIMENSIONS.width && y >= 0 && y <= RINK_DIMENSIONS.height;

describe("Starter plays pack", () => {
    it("contains at least 8 plays", () => {
        expect(STARTER_PLAYS.length).toBeGreaterThanOrEqual(8);
    });

    it("has unique play ids and names", () => {
        const ids = STARTER_PLAYS.map((p) => p.id);
        const names = STARTER_PLAYS.map((p) => p.name.toLowerCase());
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(names).size).toBe(names.length);
    });

    describe.each(STARTER_PLAYS.map((play) => [play.name, play] as const))(
        "%s",
        (_name, play) => {
            it("has a name and a coaching description", () => {
                expect(play.name.trim().length).toBeGreaterThan(0);
                expect(play.name.length).toBeLessThanOrEqual(100);
                expect(play.description.trim().length).toBeGreaterThan(20);
                expect(play.description.length).toBeLessThanOrEqual(500);
            });

            it("passes the v2 play-data schema", () => {
                const result = playDataSchema.safeParse(play.playData);
                expect(result.success ? [] : result.error.issues).toEqual([]);
            });

            it("has element ids unique within the play", () => {
                const ids = [
                    ...play.playData.players.map((p) => p.id),
                    ...play.playData.drawings.map((d) => d.id),
                    ...play.playData.equipment.map((e) => e.id),
                    ...play.playData.annotations.map((a) => a.id),
                ];
                expect(new Set(ids).size).toBe(ids.length);
            });

            it("keeps every coordinate within the rink bounds", () => {
                for (const player of play.playData.players) {
                    expect(withinRink(player.position)).toBe(true);
                }
                for (const drawing of play.playData.drawings) {
                    for (const point of drawing.points) {
                        expect(withinRink(point)).toBe(true);
                    }
                }
                for (const item of play.playData.equipment) {
                    expect(withinRink(item.position)).toBe(true);
                }
                for (const annotation of play.playData.annotations) {
                    expect(withinRink(annotation.position)).toBe(true);
                }
            });

            it("tags passes and shots semantically (not just by color)", () => {
                for (const d of play.playData.drawings) {
                    if (d.id.includes("pass")) expect(d.action).toBe("pass");
                    if (d.id.includes("shot")) expect(d.action).toBe("shot");
                }
            });

            it("places players on the ice with movement drawn", () => {
                expect(play.playData.players.length).toBeGreaterThanOrEqual(3);
                expect(play.playData.drawings.length).toBeGreaterThanOrEqual(3);
            });

            it("keeps player markers at least 12 ft apart (markers are 6 ft radius)", () => {
                const players = play.playData.players;
                for (let i = 0; i < players.length; i++) {
                    for (let j = i + 1; j < players.length; j++) {
                        const gap = Math.hypot(players[i].position.x - players[j].position.x, players[i].position.y - players[j].position.y);
                        expect(gap, `${players[i].id} – ${players[j].id}`).toBeGreaterThanOrEqual(12);
                    }
                }
            });

            it("opens goal-line nets toward center ice, and every other net toward the middle of the drill's area", () => {
                const rect = areaRect(play.playData.area);
                const middle = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
                for (const item of play.playData.equipment.filter((e) => e.kind === "net")) {
                    if (item.position.x === 11 || item.position.x === 189) {
                        expect(item.rotation, item.id).toBe(item.position.x < 100 ? 180 : 0);
                        continue;
                    }
                    // A small-area net: square to the boards, its mouth facing the play. The glyph's mouth
                    // faces (-cos θ, -sin θ) (drawEquipmentGlyph draws the back at +x, then rotates).
                    expect([0, 90, 180, 270], item.id).toContain(item.rotation);
                    const θ = (item.rotation * Math.PI) / 180;
                    const facing = -Math.cos(θ) * (middle.x - item.position.x) - Math.sin(θ) * (middle.y - item.position.y);
                    expect(facing, item.id).toBeGreaterThan(0);
                }
            });

            it("stands each goalie off the goal line, so the net and crease stay visible", () => {
                for (const g of play.playData.players.filter((p) => p.role === "G")) {
                    const goalLine = g.position.x < 100 ? 11 : 189;
                    expect(Math.abs(g.position.x - goalLine), g.id).toBeGreaterThanOrEqual(PLAYER_RADIUS_FT);
                }
            });

            it("ends every arrow clear of the player markers, so its head shows", () => {
                for (const d of play.playData.drawings.filter((d) => d.end !== "none")) {
                    const tip = d.points[d.points.length - 1];
                    for (const p of play.playData.players) {
                        const gap = Math.hypot(tip.x - p.position.x, tip.y - p.position.y);
                        expect(gap, `${d.id} – ${p.id}`).toBeGreaterThanOrEqual(PLAYER_RADIUS_FT);
                    }
                }
            });

            it("has known tags, and draws a goalie exactly when the tags say one is in net", () => {
                expect(PLAY_FOCUS).toContain(play.focus);
                expect(PLAY_GOALIES).toContain(play.goalies);
                const goalies = play.playData.players.filter((p) => p.role === "G").length;
                if (play.goalies === "required") expect(goalies).toBeGreaterThanOrEqual(1);
                if (play.goalies === "none") expect(goalies).toBe(0);
            });
        }
    );
});

describe("Starter play ice areas", () => {
    const EXPECTED: Record<string, IceArea["kind"] | undefined> = {
        "starter-breakout-5man": "half-left",
        "starter-3man-weave": undefined,
        "starter-pp-umbrella": "zone-right",
        "starter-pk-box": "zone-left",
        "starter-122-forecheck": undefined,
        "starter-low-cycle": "zone-right",
        "starter-point-shot-screen": "zone-right",
        "starter-dzone-coverage": "zone-left",
        "starter-nz-regroup": undefined,
        "starter-goalie-angles-depth": "zone-left",
        "starter-goalie-butterfly-recovery": "custom",
        "starter-goalie-post-to-post": "custom",
        "starter-goalie-rebound-control": "zone-left",
        "starter-goalie-screens": "zone-left",
        "starter-goalie-puck-handling": "half-left",
        "starter-goalie-breakaways": "half-left",
        "starter-goalie-warmup": "zone-left",
        "starter-goalie-crease-pattern": "custom",
        "starter-skate-edges-crossovers": "zone-right",
        "starter-skate-transitions": "zone-neutral",
        "starter-skate-passing-lanes": undefined,
        "starter-skate-wrist-shots": "zone-right",
        "starter-skate-puck-protection": "custom",
        "starter-skate-small-area-2v2": "zone-right",
        "starter-skate-stops-starts": undefined,
        "starter-skate-stickhandling": "zone-neutral",
        "starter-goalie-quarter-station": "zone-left-bottom",
        "starter-skate-edge-circuit": "zone-left-top",
        "starter-skate-obstacle-lane": "zone-neutral-top",
        "starter-skate-quarter-2v2": "zone-right-bottom",
        "starter-skate-give-and-go": "zone-left-top",
        "starter-skate-quick-release": "zone-right-top",
        "starter-skate-keep-away": "zone-neutral-bottom",
        "starter-game-3v3-cross-ice": "zone-neutral",
        "starter-game-4v4-cross-ice": "zone-right",
        "starter-skate-backward-tag": "half-right",
        "starter-skate-paint-the-cones": "zone-right-top",
        "starter-skate-low-1v1-2v1": "zone-left",
        "starter-game-3v3-designated-shooter": "zone-left",
        "starter-skate-trucks-trailers": "zone-right",
        "starter-skate-mirror-puck-control": "zone-neutral",
        "starter-skate-forecheck-breakout": "zone-left",
        "starter-skate-chariot-relay": "zone-neutral",
        "starter-skate-musical-pucks": "zone-right",
        "starter-goalie-border-tag": "custom",
        "starter-goalie-stick-save-progression": "custom",
        "starter-goalie-ghost-warmup": "custom",
        "starter-goalie-blocker-save-foundation": "zone-left",
        "starter-goalie-clifford-box": "zone-left",
        "starter-goalie-glove-save-foundation": "zone-left",
        "starter-goalie-5-point-ladder": "zone-left",
        "starter-goalie-butterfly-save-progression": "custom",
        "starter-goalie-adaptive-skating": "zone-left",
        "starter-goalie-fundamental-save-progression": "custom",
        "starter-goalie-soccer-coach-outlet": "zone-left-top",
        "starter-goalie-gloves-tracking": "zone-left",
        "starter-goalie-two-goalie-fundamental-save": "zone-left",
        "starter-goalie-vp-save": "custom",
        "starter-goalie-base-depth-shuffle": "custom",
        "starter-goalie-starman-stick-save": "custom",
        "starter-skate-in-out-circles": undefined,
        "starter-face-offs": "zone-left",
        "starter-skate-gap-up": "custom",
        "starter-skate-foxhunt": "half-left",
        "starter-skate-corner-attacks": "zone-right",
        "starter-skate-keep-away-1v1": "zone-neutral",
        "starter-skate-breakaway-relay": "half-left",
        "starter-game-circle-scoring": "zone-left-top",
        "starter-skate-edge-control-abcs": "zone-left-top",
        "starter-skate-around-the-horn": "zone-left",
        "starter-skate-pre-game-warm-up": "zone-left",
        "starter-skate-shooting-technique": "zone-left-top",
        "starter-skate-1v1-angling": "zone-left",
        "starter-game-3-offense-vs-2-defense": "zone-left",
        "starter-skate-backward-crossovers": "zone-left-top",
        "starter-skate-offense-defense-out": "zone-left-top",
        "starter-skate-puck-stack-races": "zone-left",
        "starter-skate-rondo-circle-keep-away": "zone-left",
        "starter-skate-own-the-middle": "zone-left",
        "starter-skate-pit-support": "zone-left",
        "starter-skate-nobles-2v2": "zone-left",
        "starter-skate-edges-around-sticks": "zone-left-top",
        "starter-skate-backwards-freeze-tag": "zone-left",
        "starter-skate-transition-skate-angling": "zone-left-top",
        "starter-skate-net-push-relay": "zone-neutral",
        "starter-skate-toilet-tag": "zone-left",
        "starter-skate-chaos-passing": "zone-left",
        "starter-skate-2v1-net-play-behind-net": "zone-left",
        "starter-game-3v2-board-outlets": "zone-left",
        "starter-skate-push-pull-shooting": "zone-left",
        "starter-skate-abcs-knee-drops": "zone-left-top",
        "starter-game-2v2-outlets": "zone-neutral",
        "starter-skate-king-of-the-circle": "zone-left-top",
        "starter-skate-hungry-hippos": "zone-left",
        "starter-game-2v2-joker": "zone-left",
    };

    it("gives the obvious set plays an explicit area and leaves full-ice drills unset", () => {
        const actual = Object.fromEntries(STARTER_PLAYS.map((p) => [p.id, p.playData.area?.kind]));
        expect(actual).toEqual(EXPECTED);
    });

    it.each(STARTER_PLAYS.map((p) => [p.name, p] as const))("%s has no element outside its area", (_name, play) => {
        expect(countElementsOutside(play.playData, areaRect(play.playData.area))).toBe(0);
    });

    it.each(STARTER_PLAYS.map((p) => [p.name, p] as const))(
        "%s keeps every note's text box inside its area, clear of the edges",
        (_name, play) => {
            const rect = areaRect(play.playData.area);
            for (const a of play.playData.annotations) {
                const box = annotationBox(a);
                expect(box.x0, a.id).toBeGreaterThanOrEqual(rect.x + NOTE_MARGIN_FT);
                expect(box.x1, a.id).toBeLessThanOrEqual(rect.x + rect.w - NOTE_MARGIN_FT);
                expect(box.y0, a.id).toBeGreaterThanOrEqual(rect.y + NOTE_MARGIN_FT);
                expect(box.y1, a.id).toBeLessThanOrEqual(rect.y + rect.h - NOTE_MARGIN_FT);
            }
        }
    );

    it.each(STARTER_PLAYS.map((p) => [p.name, p] as const))("%s keeps notes off the player markers", (_name, play) => {
        for (const a of play.playData.annotations) {
            const box = annotationBox(a);
            for (const p of play.playData.players) {
                const nx = Math.min(Math.max(p.position.x, box.x0), box.x1);
                const ny = Math.min(Math.max(p.position.y, box.y0), box.y1);
                const gap = Math.hypot(p.position.x - nx, p.position.y - ny);
                expect(gap, `${a.id} – ${p.id}`).toBeGreaterThanOrEqual(PLAYER_RADIUS_FT);
            }
        }
    });
});

describe("Starter drill tags", () => {
    const tags = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        return play ? [play.focus, play.goalies] : null;
    };

    it("tags the original nine as the spec judges them", () => {
        expect(Object.fromEntries([
            "starter-breakout-5man", "starter-3man-weave", "starter-pp-umbrella", "starter-pk-box", "starter-122-forecheck",
            "starter-low-cycle", "starter-point-shot-screen", "starter-dzone-coverage", "starter-nz-regroup",
        ].map((id) => [id, tags(id)]))).toEqual({
            "starter-breakout-5man": ["team", "optional"],
            "starter-3man-weave": ["skaters", "optional"],
            "starter-pp-umbrella": ["team", "optional"],
            "starter-pk-box": ["team", "optional"],
            "starter-122-forecheck": ["team", "none"],
            "starter-low-cycle": ["team", "optional"],
            "starter-point-shot-screen": ["team", "required"],
            "starter-dzone-coverage": ["team", "optional"],
            "starter-nz-regroup": ["team", "none"],
        });
    });

    it("ships twenty-six goalie drills, every one needing a goalie", () => {
        const goalieDrills = STARTER_PLAYS.filter((p) => p.focus === "goalies");
        expect(goalieDrills.map((p) => p.id).sort()).toEqual([
            "starter-goalie-5-point-ladder",
            "starter-goalie-adaptive-skating",
            "starter-goalie-angles-depth",
            "starter-goalie-base-depth-shuffle",
            "starter-goalie-blocker-save-foundation",
            "starter-goalie-border-tag",
            "starter-goalie-breakaways",
            "starter-goalie-butterfly-recovery",
            "starter-goalie-butterfly-save-progression",
            "starter-goalie-clifford-box",
            "starter-goalie-crease-pattern",
            "starter-goalie-fundamental-save-progression",
            "starter-goalie-ghost-warmup",
            "starter-goalie-glove-save-foundation",
            "starter-goalie-gloves-tracking",
            "starter-goalie-post-to-post",
            "starter-goalie-puck-handling",
            "starter-goalie-quarter-station",
            "starter-goalie-rebound-control",
            "starter-goalie-screens",
            "starter-goalie-soccer-coach-outlet",
            "starter-goalie-starman-stick-save",
            "starter-goalie-stick-save-progression",
            "starter-goalie-two-goalie-fundamental-save",
            "starter-goalie-vp-save",
            "starter-goalie-warmup",
        ]);
        expect(goalieDrills.every((p) => p.goalies === "required")).toBe(true);
    });

    it("never passes or shoots a goalie-drill puck through its own net mouth", () => {
        // Goal lines x=11/189; the posts sit 3 ft either side of y=42.5.
        const crossesMouth = (a: { x: number; y: number }, b: { x: number; y: number }, line: number) => {
            if ((a.x - line) * (b.x - line) >= 0) return false;
            const y = a.y + ((line - a.x) / (b.x - a.x)) * (b.y - a.y);
            return y >= 39.5 && y <= 45.5;
        };
        for (const play of STARTER_PLAYS.filter((p) => p.focus === "goalies")) {
            for (const d of play.playData.drawings.filter((d) => d.action === "pass" || d.action === "shot")) {
                for (let i = 1; i < d.points.length; i++) {
                    for (const line of [11, 189]) {
                        expect(crossesMouth(d.points[i - 1], d.points[i], line), `${play.id} ${d.id}`).toBe(false);
                    }
                }
            }
        }
    });

    it("ships fifty-one skater drills, eight games and 95 starters in all", () => {
        expect(STARTER_PLAYS.filter((p) => p.id.startsWith("starter-skate-")).map((p) => p.focus)).toEqual(Array(51).fill("skaters"));
        expect(STARTER_PLAYS.filter((p) => p.id.startsWith("starter-game-")).map((p) => p.focus)).toEqual(Array(8).fill("team"));
        expect(STARTER_PLAYS).toHaveLength(95);
    });

    it("puts every small-area drill on a quarter-ice or zone preset", () => {
        const small = ["starter-goalie-quarter-station", "starter-skate-edge-circuit", "starter-skate-obstacle-lane", "starter-skate-quarter-2v2",
            "starter-skate-give-and-go", "starter-skate-quick-release", "starter-skate-keep-away", "starter-game-3v3-cross-ice", "starter-game-4v4-cross-ice"];
        for (const id of small) {
            const kind = STARTER_PLAYS.find((p) => p.id === id)?.playData.area?.kind;
            expect(kind && ICE_AREA_PRESETS.includes(kind as (typeof ICE_AREA_PRESETS)[number]) && /^zone-/.test(kind), id).toBe(true);
        }
    });

});

describe("8U partner puck control and forecheck drills", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`${id} is missing`);
        return play;
    };
    const kinds = (id: string, kind: string) => find(id).playData.equipment.filter((item) => item.kind === kind);

    it("adds the four drills with their tags", () => {
        expect(Object.fromEntries([
            "starter-skate-trucks-trailers",
            "starter-skate-mirror-puck-control",
            "starter-skate-forecheck-breakout",
            "starter-skate-chariot-relay",
        ].map((id) => [id, [find(id).name, find(id).focus, find(id).goalies]]))).toEqual({
            "starter-skate-trucks-trailers": ["Trucks and Trailers", "skaters", "none"],
            "starter-skate-mirror-puck-control": ["Mirror Puck Control", "skaters", "none"],
            "starter-skate-forecheck-breakout": ["Forecheck vs. Breakout", "skaters", "required"],
            "starter-skate-chariot-relay": ["Chariot Race Relay", "skaters", "none"],
        });
    });

    it("draws trucks and trailers as partner pairs, each carrying a puck", () => {
        const play = find("starter-skate-trucks-trailers");
        expect(play.playData.players).toHaveLength(6);
        expect(play.playData.drawings.every((d) => d.action === "carry")).toBe(true);
    });

    it("puts the mirror pairs on either side of the center red line, each with a figure eight on its own side", () => {
        const play = find("starter-skate-mirror-puck-control");
        const left = play.playData.players.filter((p) => p.position.x < 100);
        const right = play.playData.players.filter((p) => p.position.x > 100);
        expect([left.length, right.length]).toEqual([2, 2]);
        for (const d of play.playData.drawings) {
            const xs = d.points.map((point) => point.x);
            expect(xs.every((x) => x < 100) || xs.every((x) => x > 100), d.id).toBe(true);
        }
    });

    it("runs forecheck vs. breakout on one net with a two-cone exit gate", () => {
        const play = find("starter-skate-forecheck-breakout");
        expect(kinds(play.id, "net").map((n) => [n.position.x, n.position.y])).toEqual([[11, 42.5]]);
        expect(kinds(play.id, "cone")).toHaveLength(2);
        expect(play.playData.players.filter((p) => p.role === "G")).toHaveLength(1);
    });

    it("runs the chariot relay in two lanes around the practice's two cones", () => {
        expect(kinds("starter-skate-chariot-relay", "cone")).toHaveLength(2);
    });

    it("plays musical pucks at the far net with no goalie, every skater carrying a puck", () => {
        const play = find("starter-skate-musical-pucks");
        expect([play.name, play.focus, play.goalies]).toEqual(["Musical Pucks", "skaters", "none"]);
        expect(kinds(play.id, "net").map((n) => [n.position.x, n.position.y])).toEqual([[189, 42.5]]);
        expect(play.playData.players.filter((p) => p.role === "C")).toHaveLength(1);
        expect(play.playData.drawings.every((d) => d.action === "carry")).toBe(true);
    });
});

describe("Foundation Stage goalie drills and the 8U goaltender-integration drills", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`${id} is missing`);
        return play;
    };
    const goalieCount = (id: string) => find(id).playData.players.filter((p) => p.role === "G").length;
    const FOUNDATION = [
        "starter-goalie-border-tag",
        "starter-goalie-stick-save-progression",
        "starter-goalie-ghost-warmup",
        "starter-goalie-blocker-save-foundation",
        "starter-goalie-clifford-box",
        "starter-goalie-glove-save-foundation",
        "starter-goalie-5-point-ladder",
        "starter-goalie-butterfly-save-progression",
        "starter-goalie-adaptive-skating",
        "starter-goalie-fundamental-save-progression",
        "starter-goalie-soccer-coach-outlet",
        "starter-goalie-gloves-tracking",
        "starter-goalie-two-goalie-fundamental-save",
        "starter-goalie-vp-save",
        "starter-goalie-base-depth-shuffle",
        "starter-goalie-starman-stick-save",
    ];

    it("adds all sixteen Foundation Stage drills, in the source's order", () => {
        expect(FOUNDATION).toHaveLength(16);
        const ids = STARTER_PLAYS.map((p) => p.id);
        const at = FOUNDATION.map((id) => ids.indexOf(id));
        expect(at).toEqual([...at].sort((a, b) => a - b));
        expect(at.every((i) => i >= 0)).toBe(true);
    });

    it("adapts every Foundation drill to 8U except the two that need a second goalie reading a second puck", () => {
        for (const id of FOUNDATION) {
            const play = find(id);
            const advanced = id === "starter-goalie-vp-save" || id === "starter-goalie-starman-stick-save";
            expect(play.ageGroups.includes("u8"), id).toBe(!advanced);
            expect(/ 8U: /.test(play.description), id).toBe(!advanced);
        }
    });

    it("draws one goalie unless the drill is built for two", () => {
        const pairs = ["border-tag", "blocker-save-foundation", "glove-save-foundation", "soccer-coach-outlet",
            "two-goalie-fundamental-save", "vp-save", "starman-stick-save"].map((s) => `starter-goalie-${s}`);
        for (const id of FOUNDATION) {
            if (pairs.includes(id)) expect(goalieCount(id), id).toBeGreaterThanOrEqual(2);
            else expect(goalieCount(id), id).toBe(1);
        }
    });

    it("puts the corner attacks on the right net with a goalie, so it can share the ice with the left-end edge circuit", () => {
        const play = find("starter-skate-corner-attacks");
        expect([play.focus, play.goalies, play.playData.area?.kind]).toEqual(["skaters", "required", "zone-right"]);
        expect(play.playData.equipment.filter((e) => e.kind === "net").map((n) => [n.position.x, n.position.y])).toEqual([[189, 42.5]]);
    });

    it("plays in and out of circles and the 1-on-1 keep-away box without a goalie", () => {
        expect(goalieCount("starter-skate-in-out-circles")).toBe(0);
        expect(goalieCount("starter-skate-keep-away-1v1")).toBe(0);
        expect(find("starter-skate-in-out-circles").description).toMatch(/sharks and minnows/i);
    });
});

describe("Mite circle game, edge ABCs and Around the Horn", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const goalieCount = (id: string) => find(id).playData.players.filter((p) => p.role === "G").length;
    const nets = (id: string) => find(id).playData.equipment.filter((e) => e.kind === "net").map((n) => [n.position.x, n.position.y]);

    it("adds the three drills in the plan's order, before the second Mite plan's drills", () => {
        expect(STARTER_PLAYS.slice(-28, -25).map((p) => p.name)).toEqual(["Circle Scoring Game", "Skating Edge Control (ABCs)", "Around the Horn"]);
    });

    it("plays the circle scoring game on one circle, its net on the goal line beside it, against one goalie and one defender", () => {
        const play = find("starter-game-circle-scoring");
        expect([play.focus, play.goalies]).toEqual(["team", "required"]);
        expect(nets(play.id)).toEqual([[11, 20.5]]);
        expect(goalieCount(play.id)).toBe(1);
        expect(play.playData.players.filter((p) => p.role === "O")).toHaveLength(1);
    });

    it("keeps the edge ABCs as its own goalie-free drill beside the edge circuit", () => {
        const play = find("starter-skate-edge-control-abcs");
        expect([play.goalies, goalieCount(play.id), nets(play.id)]).toEqual(["none", 0, []]);
        expect(play.description).toMatch(/swizzles/);
        expect(find("starter-skate-edge-circuit").name).not.toBe(play.name);
    });

    it("draws Around the Horn with one goalie and four passes into a shot, adapted for 8U", () => {
        const play = find("starter-skate-around-the-horn");
        expect([goalieCount(play.id), nets(play.id)]).toEqual([1, [[11, 42.5]]]);
        expect(play.playData.drawings.filter((d) => d.action === "pass")).toHaveLength(4);
        expect(play.playData.drawings.filter((d) => d.action === "shot")).toHaveLength(1);
        expect(play.ageGroups).toContain("u8");
        expect(play.description).toMatch(/ 8U: /);
    });
});

describe("Mite pre-game warm-up, 8U stations and 3-on-2", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const roleCount = (id: string, role: string) => find(id).playData.players.filter((p) => p.role === role).length;
    const nets = (id: string) => find(id).playData.equipment.filter((e) => e.kind === "net").map((n) => [n.position.x, n.position.y]);

    it("adds the four drills in the plan's order, before the third Mite plan's drills", () => {
        expect(STARTER_PLAYS.slice(-25, -21).map((p) => p.name)).toEqual(["Pre-Game Warm-Up", "Shooting Technique", "1v1 Angling", "3 Offense vs. 2 Defense"]);
    });

    it("warms one goalie up with one shot per skater from two lines", () => {
        const play = find("starter-skate-pre-game-warm-up");
        expect([roleCount(play.id, "G"), nets(play.id)]).toEqual([1, [[11, 42.5]]]);
        expect(play.playData.drawings.filter((d) => d.action === "shot")).toHaveLength(1);
        expect(play.description).toMatch(/one shot/);
    });

    it("shoots at tires against the boards, with no net and no goalie", () => {
        const play = find("starter-skate-shooting-technique");
        expect([play.goalies, roleCount(play.id, "G"), nets(play.id)]).toEqual(["none", 0, []]);
        expect(play.playData.equipment.filter((e) => e.kind === "tire")).toHaveLength(3);
        expect(find("starter-skate-wrist-shots").name).not.toBe(play.name);
    });

    it("angles one attacker off a vacant net into one goalie, adapted for 8U at the boards", () => {
        const play = find("starter-skate-1v1-angling");
        expect([roleCount(play.id, "G"), roleCount(play.id, "O"), nets(play.id)]).toEqual([1, 1, [[11, 42.5], [55, 13]]]);
        expect(play.ageGroups).toContain("u8");
        expect(play.description).toMatch(/ 8U: .*boards/);
    });

    it("plays three forwards against two defenders and one goalie, started by a coach pass", () => {
        const play = find("starter-game-3-offense-vs-2-defense");
        expect([play.focus, play.goalies]).toEqual(["team", "required"]);
        expect([roleCount(play.id, "G"), roleCount(play.id, "O"), roleCount(play.id, "F"), roleCount(play.id, "C")]).toEqual([1, 2, 3, 1]);
        expect(nets(play.id)).toEqual([[11, 42.5]]);
    });
});

describe("Mite backward cross-overs, offense-defense-out and puck stack races", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const roleCount = (id: string, role: string) => find(id).playData.players.filter((p) => p.role === role).length;
    const kinds = (id: string, kind: string) => find(id).playData.equipment.filter((e) => e.kind === kind);

    it("adds the three new drills in the plan's order", () => {
        expect(STARTER_PLAYS.slice(-21, -18).map((p) => p.name)).toEqual(["Backward Cross-Overs", "Offense, Defense, Out", "Puck Stack Races"]);
    });

    it("maps the plan's opening drill to the existing Trucks and Trailers rather than adding a copy", () => {
        expect(STARTER_PLAYS.filter((p) => p.name === "Trucks and Trailers")).toHaveLength(1);
    });

    it("skates backward around a tire per skater, with no net and no goalie", () => {
        const play = find("starter-skate-backward-crossovers");
        expect([play.goalies, roleCount(play.id, "G"), kinds(play.id, "net")]).toEqual(["none", 0, []]);
        expect(kinds(play.id, "tire")).toHaveLength(play.playData.players.length);
        expect(play.playData.drawings.every((d) => d.action === "backskate")).toBe(true);
        expect(play.description).toMatch(/pivot/);
    });

    it("plays 1-on-1 to one net, the defender passing to their own line after a steal", () => {
        const play = find("starter-skate-offense-defense-out");
        expect([roleCount(play.id, "G"), roleCount(play.id, "O"), roleCount(play.id, "F")]).toEqual([0, 2, 2]);
        expect(kinds(play.id, "net").map((n) => [n.position.x, n.position.y])).toEqual([[11, 20.5]]);
        expect(play.playData.drawings.filter((d) => d.action === "pass")).toHaveLength(1);
    });

    it("races two teams to pucks on the goal line and back to the blue line", () => {
        const play = find("starter-skate-puck-stack-races");
        expect([play.goalies, roleCount(play.id, "F"), roleCount(play.id, "O")]).toEqual(["none", 2, 2]);
        expect(kinds(play.id, "puckPile").map((p) => p.position.x)).toEqual([12, 12]);
        expect(play.description).toMatch(/restack/);
    });
});

describe("Mite rondo, Own the Middle and Pit Support drills", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const roleCount = (id: string, role: string) => find(id).playData.players.filter((p) => p.role === role).length;
    const kinds = (id: string, kind: string) => find(id).playData.equipment.filter((e) => e.kind === kind);

    it("adds the three new drills in the plan's order, before the fifth Mite plan's drills", () => {
        expect(STARTER_PLAYS.slice(-18, -15).map((p) => p.name)).toEqual(["Rondo Circle Keep Away", "Own the Middle", "Pit Support"]);
    });

    it("maps the plan's warm-up to the existing In and Out of Circles rather than adding a copy", () => {
        expect(STARTER_PLAYS.filter((p) => p.name === "In and Out of Circles")).toHaveLength(1);
    });

    it("rings one face-off circle with six passers around a lone defender, with no net", () => {
        const play = find("starter-skate-rondo-circle-keep-away");
        expect([play.goalies, roleCount(play.id, "F"), roleCount(play.id, "O"), kinds(play.id, "net")]).toEqual(["none", 6, 1, []]);
        const d = play.playData.players.find((p) => p.role === "O")!;
        expect(d.position).toEqual({ x: 31, y: 20.5 });
        expect(play.playData.drawings.filter((x) => x.action === "pass").length).toBeGreaterThanOrEqual(2);
    });

    it("races two skaters around their own cones after a 1-on-1, fed by a coach, to one net", () => {
        const play = find("starter-skate-own-the-middle");
        expect([roleCount(play.id, "G"), roleCount(play.id, "C"), roleCount(play.id, "F"), roleCount(play.id, "O")]).toEqual([0, 1, 1, 1]);
        expect(kinds(play.id, "cone")).toHaveLength(2);
        expect(kinds(play.id, "net")).toHaveLength(1);
        expect(play.playData.drawings.filter((d) => d.action === "shot")).toHaveLength(1);
    });

    it("plays 2-on-2 in the pit with two support skaters who never shoot", () => {
        const play = find("starter-skate-pit-support");
        expect([roleCount(play.id, "G"), roleCount(play.id, "F"), roleCount(play.id, "O"), roleCount(play.id, "C")]).toEqual([0, 4, 2, 1]);
        expect(play.playData.drawings.filter((d) => d.action === "lateral")).toHaveLength(2);
        expect(play.playData.drawings.filter((d) => d.action === "shot")).toHaveLength(1);
        expect(play.description).toMatch(/can't shoot/);
    });
});

describe("Mite Nobles 2v2, Edges Around Sticks and Backwards Freeze Tag drills", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const roleCount = (id: string, role: string) => find(id).playData.players.filter((p) => p.role === role).length;
    const actions = (id: string, action: string) => find(id).playData.drawings.filter((d) => d.action === action);

    it("adds the three new drills in the plan's order", () => {
        expect(STARTER_PLAYS.slice(-15, -12).map((p) => p.name)).toEqual(["Nobles 2v2", "Edges Around Sticks", "Backwards Freeze Tag"]);
    });

    it("keeps Backwards Freeze Tag distinct from the partner Backward Tag", () => {
        expect(STARTER_PLAYS.filter((p) => /backward.? (freeze )?tag/i.test(p.name)).map((p) => p.name)).toEqual(["Backward Tag", "Backwards Freeze Tag"]);
    });

    it("plays Nobles 2v2 at one net, fed by a coach, with an outlet pass to a waiting teammate", () => {
        const play = find("starter-skate-nobles-2v2");
        expect([roleCount(play.id, "G"), roleCount(play.id, "C"), roleCount(play.id, "O")]).toEqual([0, 1, 3]);
        expect(play.playData.equipment.filter((e) => e.kind === "net")).toHaveLength(1);
        expect(actions(play.id, "pass")).toHaveLength(2);
        expect(play.description).toMatch(/fresh pair/);
    });

    it("gives every Edges Around Sticks skater a stick on the ice and no net", () => {
        const play = find("starter-skate-edges-around-sticks");
        expect([play.goalies, play.playData.players.length, actions(play.id, "line").length, play.playData.equipment]).toEqual(["none", 4, 4, []]);
        expect(play.description).toMatch(/right foot and then the left/);
    });

    it("chases backward skaters with one forward tagger and frees a frozen skater", () => {
        const play = find("starter-skate-backwards-freeze-tag");
        expect([play.goalies, roleCount(play.id, "O"), actions(play.id, "backskate").length]).toEqual(["none", 1, 4]);
        expect(play.description).toMatch(/second tagger/);
    });
});

describe("Mite Transition Skate Angling and Net Push Relay Race drills", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const kinds = (id: string, kind: string) => find(id).playData.equipment.filter((e) => e.kind === kind);

    it("adds the two new drills in the plan's order", () => {
        expect(STARTER_PLAYS.slice(-12, -10).map((p) => p.name)).toEqual(["Transition Skate Angling", "Net Push Relay Race"]);
    });

    it("keeps Transition Skate Angling distinct from 1v1 Angling", () => {
        expect(STARTER_PLAYS.filter((p) => /angling/i.test(p.name)).map((p) => p.name)).toEqual(["1v1 Angling", "Transition Skate Angling"]);
    });

    it("sets Transition Skate Angling around three tires with one goalie and a defender who turns backward", () => {
        const play = find("starter-skate-transition-skate-angling");
        expect([kinds(play.id, "tire").length, kinds(play.id, "net").length, play.playData.players.filter((p) => p.role === "G").length]).toEqual([3, 1, 1]);
        expect(play.playData.drawings.filter((d) => d.action === "backskate")).toHaveLength(1);
        expect(play.description).toMatch(/Cones work in place of tires/);
    });

    it("races two teams, each pushing its own net, with no goalie", () => {
        const play = find("starter-skate-net-push-relay");
        expect([play.goalies, kinds(play.id, "net").length, play.playData.players.length]).toEqual(["none", 2, 4]);
        expect(play.description).toMatch(/hands it off to the next skater/);
    });
});

describe("Mite Toilet Tag game", () => {
    const play = STARTER_PLAYS.find((p) => p.id === "starter-skate-toilet-tag");

    it("adds Toilet Tag after the earlier Mite plans' drills", () => {
        expect(STARTER_PLAYS.at(-10)?.name).toBe("Toilet Tag");
    });

    it("keeps Toilet Tag distinct from the backward-skating tag games", () => {
        expect(STARTER_PLAYS.filter((p) => / tag$/i.test(p.name)).map((p) => p.name)).toEqual(["Backward Tag", "Border Tag", "Backwards Freeze Tag", "Toilet Tag"]);
    });

    it("chases forward skaters with one tagger, no goalie and no net, and a teammate frees the tagged skater", () => {
        if (!play) throw new Error("missing starter-skate-toilet-tag");
        expect([play.goalies, play.playData.players.filter((p) => p.role === "O").length, play.playData.equipment]).toEqual(["none", 1, []]);
        expect(play.playData.drawings.some((d) => d.action === "backskate")).toBe(false);
        expect(play.description).toMatch(/one knee/);
        expect(play.description).toMatch(/teammate skates over/);
    });
});

describe("Mite Chaos Passing, 2v1 net play and 3v2 with board outlets", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const kinds = (id: string, kind: string) => find(id).playData.equipment.filter((e) => e.kind === kind);
    const goalies = (id: string) => find(id).playData.players.filter((p) => p.role === "G").length;

    it("adds the three drills in the plan's order, at the end of the pack", () => {
        expect(STARTER_PLAYS.slice(-9, -6).map((p) => p.name)).toEqual(["Chaos Passing", "2v1 Net Play: Behind the Net", "3v2 with Board Outlets"]);
    });

    it("runs Chaos Passing as passing pairs in one zone, no goalie or net, with cones to shrink the space", () => {
        const play = find("starter-skate-chaos-passing");
        expect([play.goalies, goalies(play.id), kinds(play.id, "net")]).toEqual(["none", 0, []]);
        expect(kinds(play.id, "cone").length).toBeGreaterThanOrEqual(3);
        expect(play.playData.drawings.filter((d) => d.action === "pass")).toHaveLength(3);
        expect(play.description).toMatch(/7 min\.$/);
    });

    it("plays 2v1 net play on one net and one goalie, one forward starting behind the net against one defender", () => {
        const play = find("starter-skate-2v1-net-play-behind-net");
        expect([goalies(play.id), kinds(play.id, "net").length]).toEqual([1, 1]);
        expect(play.playData.players.filter((p) => p.role === "O").map((p) => p.label)).toEqual(["D"]);
        const behind = play.playData.players.find((p) => p.label === "F1");
        expect(behind?.position.x).toBeLessThan(11);
    });

    it("gives the 3v2 two wall outlets on the defenders' side and keeps it distinct from the plain 3-on-2", () => {
        const play = find("starter-game-3v2-board-outlets");
        expect([goalies(play.id), kinds(play.id, "net").length]).toEqual([1, 1]);
        const outlets = play.playData.players.filter((p) => p.label === "W");
        expect(outlets.map((p) => p.role)).toEqual(["O", "O"]);
        for (const o of outlets) expect(Math.min(o.position.y, 85 - o.position.y)).toBeLessThan(10);
        expect(play.playData.players.filter((p) => p.role === "F")).toHaveLength(3);
        expect(play.playData.players.filter((p) => p.role === "O" && p.label.startsWith("D"))).toHaveLength(2);
        expect(find("starter-game-3-offense-vs-2-defense").playData.players.some((p) => p.label === "W")).toBe(false);
    });
});

describe("Mite Push/Pull Shooting, knee-drop ABCs and 2v2 with outlets", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`missing ${id}`);
        return play;
    };
    const goalies = (id: string) => find(id).playData.players.filter((p) => p.role === "G").length;
    const kinds = (id: string, kind: string) => find(id).playData.equipment.filter((e) => e.kind === kind);

    it("adds the three drills in the order the practice runs them, before the game-based drills", () => {
        expect(STARTER_PLAYS.slice(-6, -3).map((p) => p.name)).toEqual(["Push/Pull Shooting", "ABCs: Knee Drops and Duck Walk", "2v2 with Outlets"]);
    });

    it("runs Push/Pull Shooting on one goalie, with a cone defender in each lane and one push and one pull", () => {
        const play = find("starter-skate-push-pull-shooting");
        expect([play.goalies, goalies(play.id), kinds(play.id, "net").length, kinds(play.id, "cone").length]).toEqual(["required", 1, 1, 2]);
        expect(play.playData.drawings.filter((d) => d.action === "carry")).toHaveLength(2);
        expect(play.playData.drawings.filter((d) => d.action === "shot")).toHaveLength(2);
        expect(play.description).toMatch(/9 min\.$/);
    });

    it("keeps the knee-drop ABCs distinct from the edge-control ABCs, with no net and goalies optional", () => {
        const play = find("starter-skate-abcs-knee-drops");
        expect([play.goalies, goalies(play.id), kinds(play.id, "net")]).toEqual(["optional", 0, []]);
        expect(play.description).toMatch(/knee/);
        expect(play.description).toMatch(/duck walk/);
        expect(play.description).toMatch(/8 min\.$/);
        expect(find("starter-skate-edge-control-abcs").description).not.toMatch(/duck walk/i);
    });

    it("plays 2v2 cross-ice with two goalies, two nets and a coach outlet on each side", () => {
        const play = find("starter-game-2v2-outlets");
        expect([play.goalies, goalies(play.id), kinds(play.id, "net").length]).toEqual(["required", 2, 2]);
        expect(play.playData.players.filter((p) => p.role === "C")).toHaveLength(2);
        expect(play.playData.players.filter((p) => p.role === "F")).toHaveLength(2);
        expect(play.playData.players.filter((p) => p.role === "O")).toHaveLength(2);
        expect(play.description).toMatch(/8 min\.$/);
    });
});

describe("Starter age groups (age-group templates R2)", () => {
    const AGES: Record<string, string[]> = {
        "starter-breakout-5man": ["u10", "u12", "u14", "u16plus"],
        "starter-3man-weave": ["u10", "u12", "u14", "u16plus"],
        "starter-pp-umbrella": ["u12", "u14", "u16plus"],
        "starter-pk-box": ["u12", "u14", "u16plus"],
        "starter-122-forecheck": ["u12", "u14", "u16plus"],
        "starter-low-cycle": ["u12", "u14", "u16plus"],
        "starter-point-shot-screen": ["u12", "u14", "u16plus"],
        "starter-dzone-coverage": ["u12", "u14", "u16plus"],
        "starter-nz-regroup": ["u12", "u14", "u16plus"],
        "starter-goalie-angles-depth": ["u10", "u12", "u14", "u16plus"],
        "starter-goalie-butterfly-recovery": ["u10", "u12", "u14", "u16plus"],
        "starter-goalie-post-to-post": ["u12", "u14", "u16plus"],
        "starter-goalie-rebound-control": ["u10", "u12", "u14", "u16plus"],
        "starter-goalie-screens": ["u12", "u14", "u16plus"],
        "starter-goalie-puck-handling": ["u12", "u14", "u16plus"],
        "starter-goalie-breakaways": ["u10", "u12", "u14", "u16plus"],
        "starter-goalie-warmup": [],
        "starter-goalie-crease-pattern": ["u10", "u12", "u14", "u16plus"],
        "starter-skate-edges-crossovers": [],
        "starter-skate-transitions": [],
        "starter-skate-passing-lanes": ["u10", "u12", "u14", "u16plus"],
        "starter-skate-wrist-shots": [],
        "starter-skate-puck-protection": [],
        "starter-skate-small-area-2v2": [],
        "starter-skate-stops-starts": [],
        "starter-skate-stickhandling": [],
        "starter-goalie-quarter-station": ["u6", "u8", "u10", "u12"],
        "starter-skate-edge-circuit": ["u6", "u8", "u10"],
        "starter-skate-obstacle-lane": ["u6", "u8", "u10"],
        "starter-skate-quarter-2v2": [],
        "starter-skate-give-and-go": ["u10", "u12", "u14"],
        "starter-skate-quick-release": ["u10", "u12", "u14", "u16plus"],
        "starter-skate-keep-away": ["u6", "u8", "u10"],
        "starter-game-3v3-cross-ice": [],
        "starter-game-4v4-cross-ice": ["u10", "u12", "u14", "u16plus"],
        "starter-skate-backward-tag": ["u6", "u8", "u10"],
        "starter-skate-paint-the-cones": ["u6", "u8", "u10"],
        "starter-skate-low-1v1-2v1": ["u8", "u10", "u12"],
        "starter-game-3v3-designated-shooter": ["u8", "u10", "u12"],
        "starter-skate-trucks-trailers": ["u6", "u8", "u10"],
        "starter-skate-mirror-puck-control": ["u6", "u8", "u10"],
        "starter-skate-forecheck-breakout": ["u8", "u10", "u12"],
        "starter-skate-chariot-relay": ["u6", "u8", "u10"],
        "starter-skate-musical-pucks": ["u6", "u8", "u10"],
        "starter-goalie-border-tag": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-stick-save-progression": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-ghost-warmup": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-blocker-save-foundation": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-clifford-box": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-glove-save-foundation": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-5-point-ladder": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-butterfly-save-progression": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-adaptive-skating": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-fundamental-save-progression": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-soccer-coach-outlet": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-gloves-tracking": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-two-goalie-fundamental-save": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-vp-save": ["u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-base-depth-shuffle": ["u8",  "u10",  "u12",  "u14",  "u16plus"],
        "starter-goalie-starman-stick-save": ["u10",  "u12",  "u14",  "u16plus"],
        "starter-skate-in-out-circles": ["u6",  "u8",  "u10"],
        "starter-face-offs": ["u8",  "u10",  "u12"],
        "starter-skate-gap-up": ["u8",  "u10",  "u12"],
        "starter-skate-foxhunt": ["u6",  "u8",  "u10"],
        "starter-skate-corner-attacks": ["u6",  "u8",  "u10"],
        "starter-skate-keep-away-1v1": ["u6",  "u8",  "u10"],
        "starter-skate-breakaway-relay": ["u6",  "u8",  "u10"],
        "starter-game-circle-scoring": ["u8", "u10"],
        "starter-skate-edge-control-abcs": ["u6", "u8", "u10"],
        "starter-skate-around-the-horn": ["u8", "u10"],
        "starter-skate-pre-game-warm-up": ["u8", "u10"],
        "starter-skate-shooting-technique": ["u6", "u8", "u10"],
        "starter-skate-1v1-angling": ["u8", "u10"],
        "starter-game-3-offense-vs-2-defense": ["u8", "u10"],
        "starter-skate-backward-crossovers": ["u8", "u10"],
        "starter-skate-offense-defense-out": ["u8", "u10"],
        "starter-skate-puck-stack-races": ["u6", "u8"],
        "starter-skate-rondo-circle-keep-away": ["u8", "u10"],
        "starter-skate-own-the-middle": ["u8", "u10"],
        "starter-skate-pit-support": ["u8", "u10"],
        "starter-skate-nobles-2v2": ["u8", "u10"],
        "starter-skate-edges-around-sticks": ["u8", "u10"],
        "starter-skate-backwards-freeze-tag": ["u8", "u10"],
        "starter-skate-transition-skate-angling": ["u8", "u10"],
        "starter-skate-net-push-relay": ["u8"],
        "starter-skate-toilet-tag": ["u8"],
        "starter-skate-chaos-passing": ["u8", "u10"],
        "starter-skate-2v1-net-play-behind-net": ["u8", "u10", "u12"],
        "starter-game-3v2-board-outlets": ["u8", "u10"],
        "starter-skate-push-pull-shooting": ["u8", "u10"],
        "starter-skate-abcs-knee-drops": ["u6", "u8", "u10"],
        "starter-game-2v2-outlets": ["u8", "u10"],
        "starter-skate-king-of-the-circle": ["u8", "u10"],
        "starter-skate-hungry-hippos": ["u6", "u8"],
        "starter-game-2v2-joker": ["u8", "u10"],
    };

    it("tags every starter, leaving drills that suit every age untagged", () => {
        expect(Object.fromEntries(STARTER_PLAYS.map((p) => [p.id, [...p.ageGroups]]))).toEqual(AGES);
    });

    it("uses known groups, once each, in age order", () => {
        for (const play of STARTER_PLAYS) {
            expect(play.ageGroups.every((group) => (AGE_GROUPS as readonly string[]).includes(group)), play.id).toBe(true);
            expect(toAgeGroups(play.ageGroups), play.id).toEqual([...play.ageGroups]);
        }
    });

    it("has a drill for every age group", () => {
        for (const group of AGE_GROUPS) {
            expect(STARTER_PLAYS.some((p) => p.ageGroups.includes(group)), group).toBe(true);
        }
    });
});

describe("8U game-based drills: King of the Circle, Hungry Hippos, 2v2 + Joker", () => {
    const find = (id: string) => {
        const play = STARTER_PLAYS.find((p) => p.id === id);
        if (!play) throw new Error(`${id} is missing`);
        return play;
    };

    it("adds the three drills with their tags", () => {
        expect(Object.fromEntries([
            "starter-skate-king-of-the-circle",
            "starter-skate-hungry-hippos",
            "starter-game-2v2-joker",
        ].map((id) => [id, [find(id).name, find(id).focus, find(id).goalies]]))).toEqual({
            "starter-skate-king-of-the-circle": ["King of the Circle", "skaters", "optional"],
            "starter-skate-hungry-hippos": ["Hungry Hippos", "skaters", "optional"],
            "starter-game-2v2-joker": ["2v2 + Joker", "team", "required"],
        });
    });

    it("keeps every King of the Circle skater inside the faceoff circle", () => {
        for (const p of find("starter-skate-king-of-the-circle").playData.players) {
            expect(Math.hypot(p.position.x - 31, p.position.y - 21), p.id).toBeLessThanOrEqual(15);
        }
    });

    it("gives Hungry Hippos a middle pile and a home for each team", () => {
        const piles = find("starter-skate-hungry-hippos").playData.equipment.filter((e) => e.kind === "puckPile");
        expect(piles.map((e) => e.id).sort()).toEqual(["hh-home-bottom", "hh-home-top", "hh-pile"]);
    });

    it("draws 2v2 + Joker as two pairs, one joker and a goalie on one net", () => {
        const play = find("starter-game-2v2-joker");
        const labels = play.playData.players.map((p) => p.label).sort();
        expect(labels).toEqual(["C", "G", "J", "O1", "O2", "X1", "X2"]);
        expect(play.playData.equipment.filter((e) => e.kind === "net")).toHaveLength(1);
    });

    it("adds the three drills last, in the order the practice runs them", () => {
        expect(STARTER_PLAYS.slice(-3).map((p) => p.name)).toEqual(["King of the Circle", "Hungry Hippos", "2v2 + Joker"]);
    });
});
