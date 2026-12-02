import { useDebouncedValue, useDidUpdate } from "@mantine/hooks";
import { clearValues } from "../../Entity";
import type { FilterActionMode } from "../Filters/viewFiltersFunctions";
import { getMantineValuesObject, useEntityForm, UseEntityFormOptions } from "../Form";

export interface UseViewFiltersProps extends Omit<UseEntityFormOptions, 'noSaveOnSubmit'> {
    /** 'OnValuesChange' applies the filters when the form values change, without the apply button */
    filterActionMode?: FilterActionMode,
    /** The cancel button resets the filters to their default values */
    clearFiltersOnCancel?: boolean,
}

export function useViewFiltersForm(props: UseViewFiltersProps) {
    const { filterActionMode, clearFiltersOnCancel, onCancel, onSaved, ...formProps } = props;

    const formAPI = useEntityForm({
        noSaveOnSubmit: true,
        ...formProps,
        navigationProtection: { default: 'disabled' },
        onSaved: (status) => {
            // nothing is saved or reloaded, so the applied values become the dirty baseline here
            formAPI.form.resetDirty({ ...formAPI.form.values });
            return onSaved?.(status);
        },
        onCancel: () => {
            if (clearFiltersOnCancel) {
                clearValues(formProps.entity.def.columns);
                formAPI.form.setValues(getMantineValuesObject(formAPI.form.values, formProps.entity.def.columns, true));
            }
            onCancel?.();
        },
    });

    const [debouncedValues] = useDebouncedValue(formAPI.form.values, 400);

    useDidUpdate(() => {
        if (filterActionMode === 'OnValuesChange' && formAPI.isFormValid()) void formAPI.handleSubmit();
    }, [debouncedValues]);

    return formAPI;
}
