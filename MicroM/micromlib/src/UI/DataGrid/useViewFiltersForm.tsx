import { useDebouncedValue, useDidUpdate } from "@mantine/hooks";
import type { FilterActionMode } from "../Filters/viewFiltersFunctions";
import { useEntityForm, UseEntityFormOptions } from "../Form";

export interface UseViewFiltersProps extends Omit<UseEntityFormOptions, 'noSaveOnSubmit'> {
    /** 'OnValuesChange' applies the filters when the form values change, without the apply button */
    filterActionMode?: FilterActionMode,
}

export function useViewFiltersForm(props: UseViewFiltersProps) {
    const { filterActionMode, ...formProps } = props;

    const formAPI = useEntityForm({
        noSaveOnSubmit: true,
        ...formProps
    });

    const [debouncedValues] = useDebouncedValue(formAPI.form.values, 400);

    useDidUpdate(() => {
        if (filterActionMode === 'OnValuesChange' && formAPI.isFormValid()) void formAPI.handleSubmit();
    }, [debouncedValues]);

    return formAPI;
}
