/* eslint-disable @typescript-eslint/no-explicit-any */
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';

export interface PreviewConfig {
    path: string;
    type?: string;
    label?: string;
}

export interface PrevizualitationSortConfig {
    key: string;
    label: string;
}

/**
 * Interface to configure the previzualitation
 */

export interface PrevizualitationConfig {
    /**
     * Properties to configure the image
     */
    imageProperties: {
        /**
         * Id of the art, used to get it is children if it a parent art.
         * @default "id"
         */
        id?: string;
        /**
         * Path of the art image. Used to get the url
         */
        path: string;
        /**
         * Type of the art. Used to determine how to show the art
         */
        type: string;
        /**
         * Function to retrieve the alt of the image
         * @param data : any - Data to evaluate
         * @returns string - The alt
         */
        alt: (data: any) => string;
        /**
         * Service type for carrousel or sequence types
         * art = For campaigns
         * nucleooh_art = For campaign on advertisers page
         * temporary_v2 = For opportunities
         * nucleooh_temporary_v2 = For opportunities on advertisers page
         */
        artServiceType: 'art' | 'nucleooh_art' | 'temporary_v2' | 'nucleooh_temporary_v2';
    };
    /**
     * Properties to configure the filter on the selector menu
     * @todo
     */
    filterConfig?: FilterColumns[];
    /**
     * Properties to configure the sort on the selector menu
     */
    sortConfig?: PrevizualitationSortConfig[];
    /**
     * Properties to configure the search on the selector menu
     */
    dataSourceSearchFields?: string[];
    /**
     * Function to determine if the element is disabled
     * @param data : any - Data to evaluate
     * @returns : boolean - True if the element is disabled
     */
    disabled?: (data: any) => boolean;
    /**
     * Function to determine the tooltip of the option
     * @param data : any - Data to evaluate
     * @returns : boolean - If the element is disabled, it should return the tooltip
     */
    tooltip?: (data: any) => string;
}
