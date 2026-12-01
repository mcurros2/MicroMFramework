import { SpotlightAction } from "@mantine/spotlight";

export function normalizeTextToLowercaseWithoutAccents(value: string) {
    return value
        .normalize("NFD") // separate characters from their accents
        .replace(/[\u0300-\u036f]/g, "") // delete the accents
        .toLowerCase(); // case insensitive
}

// the searchable text of each action is normalized once, not on every keystroke
const searchTexts = new WeakMap<SpotlightAction, string>();

function getSearchText(action: SpotlightAction) {
    let text = searchTexts.get(action);
    if (text === undefined) {
        text = normalizeTextToLowercaseWithoutAccents(`${action.label || ""} ${action.description || ""}`);
        searchTexts.set(action, text);
    }
    return text;
}

export function caseInsensitveAccentInsensitiveFilter(query: string, actions: SpotlightAction[]) {
    const tokens = normalizeTextToLowercaseWithoutAccents(query)
        .split(/\s+/)
        .filter(Boolean);

    if (tokens.length === 0) return actions;

    return actions.filter((action) => {
        const text = getSearchText(action);
        return tokens.every((token) => text.includes(token));
    });
}