import { Selector } from "./parse";

const actionTypes: { [key: string]: string } = {
    equals: "",
    element: "~",
    start: "^",
    end: "$",
    any: "*",
    not: "!",
    hyphen: "|",
};

const charsToEscape = new Set([
    ...Object.keys(actionTypes)
        .map((typeKey) => actionTypes[typeKey])
        .filter(Boolean),
    ":",
    "[",
    "]",
    " ",
    "\\",
    "=",
    "&",
    "?",
    "@",
    "`",
    "{",
    "}",
]);

export default function stringify(selector: Selector[][]): string {
    let result = "";
    // Nested selectors (eg. in `:is(…)`) are added to this stack.
    const stack = [{ selector, group: 0, index: 0 }];

    while (stack.length > 0) {
        const frame = stack[stack.length - 1];
        const tokens = frame.selector[frame.group];

        if (frame.group === frame.selector.length) {
            stack.pop();

            if (stack.length > 0) {
                result += ")";
            }
        } else if (frame.index === tokens.length) {
            frame.index = 0;

            if (++frame.group < frame.selector.length) {
                result += ", ";
            }
        } else {
            const token = tokens[frame.index];
            result += stringifyToken(token);

            if (token.type === "pseudo" && Array.isArray(token.data)) {
                stack.push({ selector: token.data, group: 0, index: 0 });
            }

            frame.index++;
        }
    }

    return result;
}

function stringifyToken(token: Selector): string {
    switch (token.type) {
        // Simple types
        case "child":
            return " > ";
        case "parent":
            return " < ";
        case "sibling":
            return " ~ ";
        case "adjacent":
            return " + ";
        case "descendant":
            return " ";
        case "universal":
            return "*";

        case "tag":
            return escapeName(token.name);

        case "pseudo-element":
            return `::${escapeName(token.name)}`;

        case "pseudo":
            if (token.data === null) return `:${escapeName(token.name)}`;
            if (typeof token.data === "string") {
                return `:${escapeName(token.name)}(${token.data})`;
            }
            return `:${escapeName(token.name)}(`;

        case "attribute":
            if (token.action === "exists") {
                return `[${escapeName(token.name)}]`;
            }
            if (
                token.name === "id" &&
                token.action === "equals" &&
                !token.ignoreCase
            ) {
                return `#${escapeName(token.value)}`;
            }
            if (
                token.name === "class" &&
                token.action === "element" &&
                !token.ignoreCase
            ) {
                return `.${escapeName(token.value)}`;
            }

            return `[${escapeName(token.name)}${
                actionTypes[token.action]
            }='${escapeName(token.value)}'${token.ignoreCase ? "i" : ""}]`;
    }
}

function escapeName(str: string): string {
    return str
        .split("")
        .map((c) => (charsToEscape.has(c) ? `\\${c}` : c))
        .join("");
}
