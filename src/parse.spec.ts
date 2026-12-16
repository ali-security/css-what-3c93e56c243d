import { readFileSync } from "fs";
import { parse } from ".";
import { tests } from "./__fixtures__/tests";

describe("parse own tests", () => {
    for (const [selector, expected, message] of tests) {
        test(message, () => expect(parse(selector)).toStrictEqual(expected));
    }
});

describe("Parse", () => {
    it("should not start a name with a brace", () => {
        expect(() => parse("{x")).toThrow(Error);
        expect(() => parse(".sandbox }body{background:red}x")).toThrow(
            "Unmatched selector: }body{background:red}x"
        );
    });

    it("should not start a name with an at sign", () => {
        expect(() => parse("@media")).toThrow(Error);
        expect(parse(String.raw`\@media`)).toEqual([
            [{ name: "@media", type: "tag" }],
        ]);
    });

    it("should parse deeply nested pseudo-selectors", () => {
        const depth = 100000;
        let [[token]] = parse(`${":is(".repeat(depth)}a${")".repeat(depth)}`);
        let levels = 0;

        while (token.type === "pseudo" && Array.isArray(token.data)) {
            [[token]] = token.data;
            levels++;
        }

        expect(levels).toBe(depth);
        expect(token).toStrictEqual({
            type: "tag",
            name: "a",
        });
    });

    it("should report unclosed deeply nested pseudo-selectors", () => {
        const selector = `:not(${":has(".repeat(100000)}a`;
        expect(() => parse(selector)).toThrow(
            "Missing closing parenthesis in :has ()"
        );
    });
});

describe("Collected selectors", () => {
    test("(qwery, sizzle, nwmatcher)", () => {
        const out = JSON.parse(
            readFileSync(`${__dirname}/__fixtures__/out.json`, "utf8")
        );
        for (const s of Object.keys(out)) {
            expect(parse(s)).toStrictEqual(out[s]);
        }
    });
});
