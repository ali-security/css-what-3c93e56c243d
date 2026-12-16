import { readFileSync } from "fs";
import { parse, stringify, Selector } from ".";
import { tests } from "./__fixtures__/tests";

describe("Stringify & re-parse", () => {
    describe("Own tests", () => {
        for (const [selector, expected, message] of tests) {
            test(`${message} (${selector})`, () => {
                expect(parse(stringify(expected))).toStrictEqual(expected);
            });
        }
    });

    it("Collected Selectors (qwery, sizzle, nwmatcher)", () => {
        const out = JSON.parse(
            readFileSync(`${__dirname}/__fixtures__/out.json`, "utf8")
        );
        for (const s of Object.keys(out)) {
            expect(parse(s)).toStrictEqual(out[s]);
        }
    });
});

describe("Stringify", () => {
    it("should stringify deeply nested pseudo-selectors", () => {
        const depth = 100000;
        let selector: Selector[][] = [[{ type: "tag", name: "a" }]];

        for (let level = 0; level < depth; level++) {
            selector = [[{ type: "pseudo", name: "is", data: selector }]];
        }

        expect(stringify(selector)).toBe(
            `${":is(".repeat(depth)}a${")".repeat(depth)}`
        );
    });

    it("should stringify nested pseudo-selectors with multiple groups", () => {
        const selector: Selector[][] = [
            [
                { type: "tag", name: "a" },
                {
                    type: "pseudo",
                    name: "not",
                    data: [
                        [{ type: "tag", name: "b" }],
                        [
                            { type: "tag", name: "c" },
                            {
                                type: "pseudo",
                                name: "is",
                                data: [[{ type: "tag", name: "d" }]],
                            },
                        ],
                    ],
                },
                { type: "descendant" },
                { type: "tag", name: "e" },
            ],
            [{ type: "tag", name: "f" }],
        ];

        expect(stringify(selector)).toBe("a:not(b, c:is(d)) e, f");
    });
});

describe("Stringify CSS spec compliance", () => {
    const escapeCases: [string, string, string][] = [
        ["a=b", String.raw`a\=b`, "equals sign"],
        ["a&b", String.raw`a\&b`, "ampersand"],
        ["a{b}c", String.raw`a\{b\}c`, "braces"],
        ["a?b", String.raw`a\?b`, "question mark"],
        ["a@b", String.raw`a\@b`, "at sign"],
        ["a`b", String.raw`a\`b`, "backtick"],
    ];

    it.each(escapeCases)("%s → %s (%s)", (name, expected) => {
        expect(stringify([[{ type: "tag", name }]])).toBe(expected);
    });
});

describe("Stringify round-trips special characters in identifiers", () => {
    const selectors = [
        String.raw`.x\&y`,
        String.raw`[data-foo\=bar]`,
        String.raw`.a\{b\}c`,
        String.raw`#a\?b`,
        String.raw`.a\@b`,
    ];
    it.each(selectors)("%s", (selector) => {
        const original = parse(selector);
        const roundTripped = parse(stringify(original));
        expect(roundTripped).toStrictEqual(original);
    });

    it("should not emit raw rule boundaries for escaped braces", () => {
        expect(stringify(parse(String.raw`.scope\{\} body`))).toBe(
            String.raw`.scope\{\} body`
        );
    });
});
