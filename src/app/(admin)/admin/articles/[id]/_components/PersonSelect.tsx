"use client";

import { useState } from "react";
import { Autocomplete, TextField } from "@mui/material";

import { getPersonOptions, type PersonOption } from "../_lib/person-options";

type Person = {
    id: number;
    name: string;
};

type Props = {
    people: Person[];
    value: number[];
    onChange: (ids: number[]) => void;
    label: string;
    helperText?: string;
    /** When supplied, an "+Add ..." option appears for searches with no match. */
    onAdd?: (name: string) => void;
};

/**
 * A searchable multi-person picker. Authors and editors are both stored in the
 * authors table, so they share the same options and selection behaviour.
 */
export default function PersonSelect({
    people,
    value,
    onChange,
    label,
    helperText,
    onAdd,
}: Props) {
    const [inputValue, setInputValue] = useState("");

    const selectedPeople = value
        .map((id) => people.find((person) => person.id === id))
        .filter((person): person is Person => Boolean(person));

    const options = getPersonOptions(people, inputValue, Boolean(onAdd));

    return (
        <Autocomplete<PersonOption, true>
            multiple
            options={options}
            value={selectedPeople}
            inputValue={inputValue}
            onInputChange={(_event, value) => setInputValue(value)}
            onChange={(_event, newValue) => {
                // The add option is a way to start the author form, not a
                // person to credit, so leave the current selection alone.
                const addOption = newValue.find((option) => option.isAddOption);
                setInputValue("");
                if (addOption) {
                    onAdd?.(inputValue.trim());
                    return;
                }
                onChange(newValue.map((person) => person.id));
            }}
            filterOptions={(options) => options}
            isOptionEqualToValue={(option, selected) =>
                option.id === selected.id
            }
            getOptionKey={(option) => option.id}
            getOptionLabel={(option) => option.name}
            noOptionsText="No people found"
            renderOption={(props, option) => (
                <li {...props} key={option.id}>
                    {option.isAddOption ? <em>{option.name}</em> : option.name}
                </li>
            )}
            renderInput={(params) => (
                <TextField
                    {...params}
                    label={label}
                    placeholder="Search people"
                    helperText={helperText}
                />
            )}
        />
    );
}
