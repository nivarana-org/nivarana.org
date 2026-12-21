import { describe, expect, it } from "vitest";

import {
    ADD_PERSON_OPTION_ID,
    getPersonOptions,
    type Person,
} from "./person-options";

const people: Person[] = [
    { id: 1, name: "Mahesh Sharma" },
    { id: 2, name: "Anima Guha" },
];

describe("getPersonOptions", () => {
    it("shows all people when the search is empty", () => {
        expect(getPersonOptions(people, "", true)).toEqual(people);
    });

    it("shows matching people instead of the add option", () => {
        const options = getPersonOptions(people, "anim", true);
        expect(options).toEqual([people[1]]);
    });

    it("offers to add the search term when nobody matches", () => {
        const options = getPersonOptions(people, "  New Author  ", true);
        expect(options).toEqual([
            {
                id: ADD_PERSON_OPTION_ID,
                name: '+Add "New Author"',
                isAddOption: true,
            },
        ]);
    });

    it("does not offer to add when the picker cannot add people", () => {
        expect(getPersonOptions(people, "New Author", false)).toEqual([]);
    });
});
