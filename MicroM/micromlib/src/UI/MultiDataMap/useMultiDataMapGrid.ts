import { MantineTheme, useComponentDefaultProps, useMantineTheme } from "@mantine/core";
import { type Dispatch, type ReactNode, type SetStateAction, useCallback, useEffect, useMemo, useState } from "react";
import { ValuesRecord } from "../../client";
import { useExecuteView, useModal, useViewState } from "../Core";
import { useDataGrid } from "../DataGrid/useDatagrid";
import { DataMapMarkerProps, type DataMapSelectRecordsRenderer } from "../DataMap";
import { DataMapDefaultDataGridProps } from "../DataMap/DataMap";
import { MapMarkerGroupDefaultFillColor, MapMarkerGroupDefaultLabelOrigin, MapMarkerGroupDefaultSVGIcon, useCreateMarkerOptions } from "../DataMap/useCreateMarkerOptions";
import { useMapSelection } from "../DataMap/useMapSelection";
import { LocationGroup, useRecordGroupManager } from "../DataMap/useRecordGroupManager";
import { DefaultMapClusterProps, MarkerProps, type SelectedMarkerProps } from "../GoogleMaps";
import type { GridSelectionMode } from "../Grid";
import type { GridSelectionHandler } from "../Grid/selection";
import { MultiDataMapViewProps } from "./MultiDataMap";

export interface UseMultiDataMapGridProps {
    dataMapView: MultiDataMapViewProps,
    viewState: ReturnType<typeof useViewState>,
    selectionMode?: GridSelectionMode,
    mapReady: boolean,
    placesReady: boolean,
    geocoderReady: boolean,
    clearSelectionOnActionExecuted?: boolean
}

// Keep the public hook tied to the same contracts as the grid. Inferred nested
// return types can expose source-only module aliases in the packaged declarations.
export interface MultiDataMapGrid {
    dgProps: MultiDataMapViewProps & { selectionMode: GridSelectionMode };
    viewState: ReturnType<typeof useViewState>;
    executeViewState: ReturnType<typeof useExecuteView>;
    dataGridAPI: ReturnType<typeof useDataGrid>;
    actualColumnsOverrides: MultiDataMapViewProps["columnsOverrides"];
    actualSelectionClickHandler: DataMapSelectRecordsRenderer;
    selectedIndices: readonly number[];
    setSelectedIndices: Dispatch<SetStateAction<readonly number[]>>;
    onGridSelection: GridSelectionHandler<ValuesRecord>;
    getInfoWindowClickHandler: (dataSetId: string, record: ValuesRecord, recordIndex: number) =>
        ((infoWindow: google.maps.InfoWindow) => ReactNode) | null;
    markers: MarkerProps[];
    selectedMarkers: SelectedMarkerProps;
    showOnMap: boolean;
    setShowOnMap: Dispatch<SetStateAction<boolean>>;
    centerMarker?: MarkerProps;
}

export function useMultiDataMapGrid({
    dataMapView, viewState, selectionMode, mapReady, placesReady, geocoderReady, clearSelectionOnActionExecuted
}: UseMultiDataMapGridProps): MultiDataMapGrid {
    const theme = useMantineTheme();
    const modal = useModal();

    const [showOnMap, setShowOnMap] = useState(true);

    const defaultProps = useComponentDefaultProps('MultiDataMapView', DataMapDefaultDataGridProps, dataMapView);

    // Handler for clearingSelection after executing an action
    function handleActionExecuted(actionName: string, result?: boolean) {
        if (defaultProps.onActionExecuted) defaultProps.onActionExecuted(actionName, result);
        if (clearSelectionOnActionExecuted && result) setSelectedIndices([]);
    }
    const dgProps: MultiDataMapGrid["dgProps"] = { ...defaultProps, onActionExecuted: handleActionExecuted, selectionMode: selectionMode ?? "multi" };

    const {
        entity, viewName,
        latitudRecordIndex, longitudRecordIndex,
        markerRenderer, InfoWindowRenderer, groupMarkerRenderer, selectRecordsRenderer, parentKeys, centerMarkerColumnIndex
    } = dgProps;

    const groupManager = useRecordGroupManager();

    const { searchText, limitRows, refresh, filterValues } = viewState;
    const executeViewState = useExecuteView(entity, parentKeys, viewName, searchText, limitRows, refresh, filterValues);

    const dataGridAPI = useDataGrid(dgProps, { executeViewState, setRefresh: viewState.setRefresh, setSearchText: viewState.setSearchText });

    const actualColumnsOverrides = useMemo(() => {
        if (!viewName && entity) console.warn(`MultiDataMapView: viewName not specified for ${entity?.name}`);
        return dataGridAPI.overrides;
    }, [dataGridAPI.overrides, entity, viewName]);

    const [markers, setMarkers] = useState<MarkerProps[]>([]);
    const { selectedIndices, setSelectedIndices, onGridSelection, toggleMarker, selectedMarkers } =
        useMapSelection(dataGridAPI.rows, markers, dgProps, dataGridAPI.handleSelection);
    const getMarkerOptions = useCreateMarkerOptions();

    // Click handler for selection and Infowindow
    const actualInfoWindowRenderer = useMemo(() =>
        ((entity && viewName) ? entity.def.views[viewName].mapInfoWindowRenderer : InfoWindowRenderer)
        , [InfoWindowRenderer, entity, viewName]);

    const actualSelectionClickHandler = useMemo(() =>
        ((entity && viewName) ? entity.def.views[viewName].mapSelectRecordsRenderer : selectRecordsRenderer) ?? toggleMarker
        , [entity, viewName, selectRecordsRenderer, toggleMarker]);

    // InfoWindow Click handler
    const getInfoWindowClickHandler = useCallback((dataSetId: string, record: ValuesRecord, recordIndex: number) => {
        if (!latitudRecordIndex || !longitudRecordIndex) return null;

        const position = { lat: record[latitudRecordIndex] as number, lng: record[longitudRecordIndex] as number };

        if (dataGridAPI.showSelectCheckbox) {
            if (!actualSelectionClickHandler) return null;
            const clickHandler = (infoWindow: google.maps.InfoWindow) => {
                return actualSelectionClickHandler(record, recordIndex, position, groupManager, infoWindow, dataGridAPI.UIAPI, theme, entity!);
            }
            return clickHandler;
        }
        else {
            if (!actualInfoWindowRenderer) return null;
            const clickHandler = (infoWindow: google.maps.InfoWindow) => {
                return actualInfoWindowRenderer(record, position, groupManager, infoWindow, dataGridAPI.UIAPI, theme, entity!, modal);

            }
            return clickHandler;
        }

    }, [actualInfoWindowRenderer, actualSelectionClickHandler, dataGridAPI.UIAPI, dataGridAPI.showSelectCheckbox, groupManager, latitudRecordIndex, longitudRecordIndex, theme, modal, entity]);

    // Group Markers
    const defaultGroupMarkerRenderer = useCallback((group: LocationGroup, markerOptions: DataMapMarkerProps, theme: MantineTheme) => {
        const markerCreateOptions = markerOptions;

        markerCreateOptions.svgIcon = MapMarkerGroupDefaultSVGIcon;
        markerCreateOptions.fillColor = MapMarkerGroupDefaultFillColor;
        markerCreateOptions.assignColorByValue = undefined;
        markerCreateOptions.title = `${group.records.length} ${DefaultMapClusterProps.labels?.locationsLabel}`;

        markerCreateOptions.label = { text: group.records.length.toString(), color: 'white', fontSize: '0.7rem', fontWeight: '500' }
        markerCreateOptions.labelOrigin = new google.maps.Point(MapMarkerGroupDefaultLabelOrigin.x, MapMarkerGroupDefaultLabelOrigin.y);

        return markerCreateOptions;
    }, []);

    const actualGroupMarkerRenderer = useMemo(() => {
        if (entity && viewName) {
            return entity.def.views[viewName]?.mapGroupMarkerRenderer ?? groupMarkerRenderer ?? defaultGroupMarkerRenderer;
        }
        return groupMarkerRenderer ?? defaultGroupMarkerRenderer;
    }, [defaultGroupMarkerRenderer, entity, groupMarkerRenderer, viewName]);

    // Marker renderer
    const actualMarkerRenderer = useMemo(() => {
        if (!entity || !viewName) return undefined;
        return entity.def.views[viewName].mapMarkerRenderer ?? markerRenderer;
    }, [entity, markerRenderer, viewName]);


    const [centerMarker, setCenterMarker] = useState<MarkerProps | undefined>(undefined);

    useEffect(() => {
        if (!viewName) return;
        if (!showOnMap) {
            setMarkers([]);
            return;
        };
        if (!mapReady || !placesReady || !geocoderReady) return;
        if (!actualGroupMarkerRenderer) return;
        if (!latitudRecordIndex || !longitudRecordIndex) {
            console.warn(`MultiDataMapView: latitudRecordIndex or longitudRecordIndex not specified in ${entity?.name} view: ${viewName}`);
            return;
        }

        if (!executeViewState.data || executeViewState.data.length === 0 || !executeViewState.data[0].records || executeViewState.data[0].records.length === 0) {
            groupManager.clearAllGroups();
            setMarkers([]);
            return;
        }

        const records = executeViewState.data[0].records;

        groupManager.clearAllGroups();

        // Get the groups and marker options
        const processedMarkerCreateOptions: DataMapMarkerProps[] = [];

        for (let i = 0; i < records.length; i++) {
            const record = records[i];

            if (!record[latitudRecordIndex!] || !record[longitudRecordIndex!]) continue; // skip records that have no location

            const position = { lat: record[latitudRecordIndex!] as number, lng: record[longitudRecordIndex!] as number };

            const markerCreateOptions = actualMarkerRenderer ? actualMarkerRenderer(record, position, theme) : {
                position: position,
                title: `${record[0]}`,
                fillColor: 'red'
            };

            if (markerCreateOptions === null) continue;

            markerCreateOptions.dataSetId = dataMapView.dataSetId;
            markerCreateOptions.recordIndex = i;
            markerCreateOptions.isMapCenter = (centerMarkerColumnIndex && record[centerMarkerColumnIndex]) ? true : undefined;

            groupManager.addRecordToGroup(markerCreateOptions.position, i, record);

            processedMarkerCreateOptions.push(markerCreateOptions);
        }

        // delete groups with only one record
        groupManager.clearOneRecordGroups();

        // Create the newMarkers
        const renderedGroups: { [key: string]: boolean } = {};

        const newMarkers: MarkerProps[] = [];
        for (let i = 0; i < processedMarkerCreateOptions.length; i++) {
            const createMarkerRecord = processedMarkerCreateOptions[i];

            const group = groupManager.getGroupByLocation(createMarkerRecord.position);


            let markerOptions: google.maps.MarkerOptions;
            let selectedMarkerOptions: google.maps.MarkerOptions | undefined;

            if (group) {
                // Check if the group was already rendered
                if (renderedGroups[group.locationKey]) continue;
                renderedGroups[group.locationKey] = true;

                const markerCreateOptions = actualGroupMarkerRenderer(group, createMarkerRecord, theme);

                if (markerCreateOptions === null) continue;

                const optionsResult = getMarkerOptions(markerCreateOptions);
                markerOptions = optionsResult.markerOptions;
                selectedMarkerOptions = optionsResult.selectedMarkerOptions;

            }
            else {
                const optionsResult = getMarkerOptions(createMarkerRecord);
                markerOptions = optionsResult.markerOptions;
                selectedMarkerOptions = optionsResult.selectedMarkerOptions;
            }

            const clickHandler = getInfoWindowClickHandler(dataMapView.dataSetId!, records[createMarkerRecord.recordIndex!], createMarkerRecord.recordIndex!);
            if (clickHandler) markerOptions.clickable = true;

            if (createMarkerRecord.isMapCenter) setCenterMarker({ markerOptions, selectedMarkerOptions });

            newMarkers.push({
                markerOptions,
                selectedMarkerOptions,
                onMarkerClick: clickHandler ?? undefined,
                recordIndex: group ? undefined : createMarkerRecord.recordIndex,
                dataSetId: dataMapView.dataSetId ?? dataMapView.tabLabel ?? dataMapView.viewName,
                isMapCenter: createMarkerRecord.isMapCenter
            });
        }

        setMarkers(newMarkers);

    }, [executeViewState.data, latitudRecordIndex, longitudRecordIndex, dataGridAPI.showSelectCheckbox, showOnMap, mapReady, placesReady, geocoderReady, centerMarkerColumnIndex, viewName]);


    return {
        dgProps,
        viewState,
        executeViewState,
        dataGridAPI,
        actualColumnsOverrides,
        //actualInfoWindowRenderer,
        actualSelectionClickHandler,
        selectedIndices,
        setSelectedIndices,
        onGridSelection,
        getInfoWindowClickHandler,
        //actualGroupMarkerRenderer,
        //actualMarkerRenderer,
        markers: markers,
        selectedMarkers,
        showOnMap,
        setShowOnMap,
        centerMarker
    }
}