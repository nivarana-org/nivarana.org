import { createFilterOptions } from "@mui/material/Autocomplete";

export type Person = {
    id: number;
    name: string;
};

export type PersonOption = Person & {
    /** Marks the synthetic option that starts the "add person" flow. */
    isAddOption?: boolean;
};

export const ADD_PERSON_OPTION_ID = -1;

const filterPeople = createFilterOptions<Person>({ trim: true });

/**
 * Build the dropdown options for a person picker. When a search finds nobody
 * and adding is allowed, a synthetic option offers to create the searched name.
 */
export const getPersonOptions = (
    people: Person[],
    inputValue: string,
    canAdd: boolean,
): PersonOption[] => {
    const searchTerm = inputValue.trim();
    const matches = filterPeople(people, {
        inputValue,
        getOptionLabel: (person) => person.name,
    });
    if (!canAdd || !searchTerm || matches.length > 0) {
        return matches;
    }
    return [
        ...matches,
        {
            id: ADD_PERSON_OPTION_ID,
            name: `+Add "${searchTerm}"`,
            isAddOption: true,
        },
    ];
};
