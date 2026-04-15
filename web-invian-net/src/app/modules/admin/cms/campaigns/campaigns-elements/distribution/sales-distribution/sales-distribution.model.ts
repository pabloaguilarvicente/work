/* eslint-disable @typescript-eslint/no-explicit-any */
import { UnitFaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import {
    OpportunityFaceArtDates,
    OpportunityFacesWithArts,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import {
    CampaignFaceArtDates,
    CampaignFacesWithArts,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import {
    SaleTypeCalculationParameters,
    computeCalculationParams,
    fromSeconds,
    toSeconds,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-calculation.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import {
    OpportunityFaceArtDates as NucOpportunityFaceArtDates,
    OpportunityFacesWithArts as NucOpportunityFacesWithArts,
} from '@modules/nucleooh/opportunities/opportunities-elements/distribution/distribution.model';
import { get, isEmpty, isNil, keyBy, omit, set, sum } from 'lodash';

export type SDFaceArtDates = CampaignFaceArtDates | OpportunityFaceArtDates | NucOpportunityFaceArtDates;
export type SDFacesWithArts = CampaignFacesWithArts | OpportunityFacesWithArts | NucOpportunityFacesWithArts;
export type SDFacesWithArtsStandarized = Omit<SDFacesWithArts, 'arts'> & { arts: SDFaceArtDates[] };

export class SDTableData {
    _rows: SDRowData[] = [];
    mappedRows: Record<number, SDRowData> = {};
    _artKey: string;

    constructor(artKey: string, rows?: SDRowData[]) {
        this._artKey = artKey;
        if (!rows) return;
        this.rows = rows;
        this.mappedRows = keyBy(rows, 'id');
    }

    public get artKey() {
        return this._artKey;
    }

    public set artKey(artKey: string) {
        this._artKey = artKey;
    }

    public set rows(rows: SDRowData[]) {
        this._rows = rows;
        this.mappedRows = keyBy(rows, 'id');
    }
    public get rows(): SDRowData[] {
        return this._rows;
    }

    public getRow(id: number): SDRowData | undefined {
        return this.mappedRows[id];
    }

    public getArt(id: number, artDateId: number): SDArtData | undefined {
        return this.mappedRows[id]?.artsData?.[artDateId];
    }

    public getMaxSeconds(id: number): number {
        if (!this.mappedRows[id]?.artsData) return 0;
        const arts = Object.values(this.mappedRows[id]?.artsData);

        let maxSeconds = 0;
        let maxSecondsIndex = 0;
        arts.forEach((a, index) => {
            if (a.seconds.max > maxSeconds) {
                maxSeconds = a.seconds.max;
            }
            maxSecondsIndex = index;
        });

        const artsNoMax = this.mappedRows[id].face.arts
            .filter((_, index) => {
                return index !== maxSecondsIndex;
            })
            .map((a) => {
                return (
                    a.duration ??
                    get(a, this._artKey + '.duration') ??
                    this.mappedRows[id].face.face.setting.arts_minimum_duration
                );
            });

        const otherSeconds = sum(artsNoMax);

        return maxSeconds + otherSeconds;
    }

    /**
     * What happend if the user add a new art and introduces double of reproductions of the recommended. Then, modify
     * the duration, should it lose that recomendation in the decimals?
     * Should I save the reproductions before the duration change and use it as the base value to get the new reproductions,
     * but then when Im going to set that value as the new base value ?
     * @param sdFaceId
     * @param artDateId
     * @param newDuration
     * @returns
     */
    public onUpdateArtDuration(sdFaceId: number, artDateId: number, newDuration: number) {
        if (isNil(this.mappedRows[sdFaceId]?.artsData?.[artDateId])) return;
        const sdValue = this.mappedRows[sdFaceId]?.artsData?.[artDateId];

        const { seconds } = sdValue;

        const sdValueModified: Partial<SDArtData> = {};

        ['current', 'max', 'recommended'].forEach((key) => {
            const s = seconds[key as keyof SDSaleValueData] ?? 0;

            const newR = Math.trunc(s / newDuration);
            set(sdValueModified, `reproductions.${key}`, newR);

            const newS = newR * newDuration;

            set(sdValueModified, `seconds.${key}`, newS);
        });

        this.mappedRows[sdFaceId].duration = newDuration;

        this.mappedRows[sdFaceId].artsData[artDateId] = {
            ...this.mappedRows[sdFaceId].artsData[artDateId],
            ...sdValueModified,
        };
    }

    public updateArtValue(
        sdFaceId: number,
        artDateId: number,
        value: Partial<SDArtDataUpdate>,
        property: keyof SDSaleValueData
    ) {
        if (isNil(this.mappedRows[sdFaceId]?.artsData?.[artDateId])) return;

        const newSDdata: Partial<SDArtData> = {};

        Object.entries(value).forEach(([key, val]) => {
            newSDdata[key as keyof SDArtData] = {
                ...this.mappedRows[sdFaceId]?.artsData?.[artDateId]?.[key as keyof SDArtData],
                ...{
                    [property]: val,
                },
            };
        });

        this.mappedRows[sdFaceId].artsData[artDateId] = {
            ...this.mappedRows[sdFaceId].artsData[artDateId],
            ...newSDdata,
        };
    }

    public updateArtValues(
        id: number,
        saleType: FaceSaleType,
        formGroupValues: Record<string, number>,
        availability: UnitFaceAvailability
    ) {
        if (isEmpty(this.mappedRows[id].artsData)) return;

        Object.entries(formGroupValues).forEach(([control, value]) => {
            if (control === TOTAL_KEY) return;
            const artDateData = this.mappedRows[id].artsData[Number(control)];
            if (!artDateData) return;
            const art = this.mappedRows[id].face.arts.find((art) => {
                return art.date.id === Number(control);
            });
            if (!art) return;

            const calculationParams: SaleTypeCalculationParameters = computeCalculationParams(
                this.mappedRows[id].face.face.setting,
                availability,
                this._artKey + '.duration',
                art
            );
            const current = toSeconds(saleType, Number(value), calculationParams);

            artDateData.impacts.current = fromSeconds(FaceSaleType.IMPRESSION, current, calculationParams);
            artDateData.slots.current = fromSeconds(FaceSaleType.SLOT, current, calculationParams);
            artDateData.reproductions.current = fromSeconds(FaceSaleType.REPRODUCTION, current, calculationParams);

            artDateData.seconds.current = fromSeconds(FaceSaleType.SECONDS, current, calculationParams);
            artDateData.percentage.current = fromSeconds(FaceSaleType.SCREEN_PERCENTAGE, current, calculationParams);

            this.mappedRows[id].artsData[Number(control)] = artDateData;
        });
    }

    public addRow(
        face: SDFacesWithArtsStandarized,
        availability: UnitFaceAvailability,
        saleType: FaceSaleType,
        saleValueData: SDSaleValueData[]
    ) {
        const artsData: Record<number, SDArtData> = {};
        face.arts.forEach((art, index) => {
            const calculationParams: SaleTypeCalculationParameters = computeCalculationParams(
                face.face.setting,
                availability,
                this._artKey + '.duration',
                art
            );

            const currentValue = saleValueData[index].current;

            const current = toSeconds(saleType, currentValue, calculationParams);

            const max = toSeconds(saleType, saleValueData[index].max, calculationParams);
            const recommended = toSeconds(saleType, saleValueData[index].recommended, calculationParams);

            const newArtData: SDArtData = {
                seconds: {
                    current: fromSeconds(FaceSaleType.SECONDS, current, calculationParams),
                    max: fromSeconds(FaceSaleType.SECONDS, max, calculationParams),
                    recommended: fromSeconds(FaceSaleType.SECONDS, recommended, calculationParams),
                },
                impacts: {
                    current: fromSeconds(FaceSaleType.IMPRESSION, current, calculationParams),
                    max: fromSeconds(FaceSaleType.IMPRESSION, max, calculationParams),
                    recommended: fromSeconds(FaceSaleType.IMPRESSION, recommended, calculationParams),
                },
                percentage: {
                    current: fromSeconds(FaceSaleType.SCREEN_PERCENTAGE, current, calculationParams),
                    max: fromSeconds(FaceSaleType.SCREEN_PERCENTAGE, max, calculationParams),
                    recommended: fromSeconds(FaceSaleType.SCREEN_PERCENTAGE, recommended, calculationParams),
                },
                slots: {
                    current: fromSeconds(FaceSaleType.SLOT, current, calculationParams),
                    max: fromSeconds(FaceSaleType.SLOT, max, calculationParams),
                    recommended: fromSeconds(FaceSaleType.SLOT, recommended, calculationParams),
                },
                reproductions: {
                    current: fromSeconds(FaceSaleType.REPRODUCTION, current, calculationParams),
                    max: fromSeconds(FaceSaleType.REPRODUCTION, max, calculationParams),
                    recommended: fromSeconds(FaceSaleType.REPRODUCTION, recommended, calculationParams),
                },
            };
            artsData[art.date.id] = newArtData;
        });

        const minDuration = Math.min(
            ...(face.arts ?? [])
                .filter((art) => {
                    const type = get(art, this._artKey + '.type');
                    return type === FileTypes.video || type === FileTypes.carousel || type === FileTypes.sequence;
                })
                .map((art) => get(art, this._artKey + '.duration'))
        );

        this.mappedRows[face.id] = {
            face,
            duration: isFinite(minDuration) ? minDuration : face.face.setting.arts_minimum_duration,
            artsData,
        };
    }

    public addArtValues(
        id: number,
        arts: SDFaceArtDates[],
        saleValueData: SDSaleValueData[],
        saleType: FaceSaleType,
        availability?: UnitFaceAvailability
    ) {
        arts.forEach((a, index) => {
            this.addArtValue(
                id,
                a,
                {
                    current: saleValueData[index].current,
                    recommended: saleValueData[index].recommended,
                    max: saleValueData[index].max,
                },
                saleType,
                availability
            );
        });

        this.mappedRows[id].face.arts = arts;
    }

    public addArtValue(
        id: number,
        art: SDFaceArtDates,
        saleValueData: SDSaleValueData,
        saleType: FaceSaleType,
        availability?: UnitFaceAvailability
    ) {
        if (!availability) {
            return;
        }

        const calculationParams: SaleTypeCalculationParameters = computeCalculationParams(
            this.mappedRows[id].face.face.setting,
            availability,
            this._artKey + '.duration',
            art
        );

        const current = toSeconds(saleType, saleValueData.current, calculationParams);
        const max = toSeconds(saleType, saleValueData.max, calculationParams);
        const recommended = toSeconds(saleType, saleValueData.recommended, calculationParams);

        const newArtData: SDArtData = {
            seconds: {
                current: fromSeconds(FaceSaleType.SECONDS, current, calculationParams),
                max: fromSeconds(FaceSaleType.SECONDS, max, calculationParams),
                recommended: fromSeconds(FaceSaleType.SECONDS, recommended, calculationParams),
            },
            impacts: {
                current: fromSeconds(FaceSaleType.IMPRESSION, current, calculationParams),
                max: fromSeconds(FaceSaleType.IMPRESSION, max, calculationParams),
                recommended: fromSeconds(FaceSaleType.IMPRESSION, recommended, calculationParams),
            },
            percentage: {
                current: fromSeconds(FaceSaleType.SCREEN_PERCENTAGE, current, calculationParams),
                max: fromSeconds(FaceSaleType.SCREEN_PERCENTAGE, max, calculationParams),
                recommended: fromSeconds(FaceSaleType.SCREEN_PERCENTAGE, recommended, calculationParams),
            },
            slots: {
                current: fromSeconds(FaceSaleType.SLOT, current, calculationParams),
                max: fromSeconds(FaceSaleType.SLOT, max, calculationParams),
                recommended: fromSeconds(FaceSaleType.SLOT, recommended, calculationParams),
            },
            reproductions: {
                current: fromSeconds(FaceSaleType.REPRODUCTION, current, calculationParams),
                max: fromSeconds(FaceSaleType.REPRODUCTION, max, calculationParams),
                recommended: fromSeconds(FaceSaleType.REPRODUCTION, recommended, calculationParams),
            },
        };

        this.mappedRows[id].artsData[art.date.id] = newArtData;
    }

    public faceHasArt(id: number, artDateId: number): boolean {
        return this.mappedRows[id].artsData[artDateId] !== undefined;
    }

    public deleteRow(id: number) {
        this.mappedRows = omit(this.mappedRows, id);
    }

    public deleteArtValue(id: number, artDateId: number) {
        const changed = omit(this.mappedRows[id]?.artsData, artDateId.toString());
        const arts = this.mappedRows[id].face.arts.filter((art) => art.date.id !== artDateId);
        this.mappedRows[id].face.arts = arts;
        this.mappedRows[id].artsData = changed;
    }

    public getArtsValues(
        id: number,
        saleType: FaceSaleType,
        property: 'current' | 'max' | 'recommended' = 'current'
    ): number[] {
        if (isNil(this.mappedRows[id]) || isEmpty(this.mappedRows[id].artsData)) return [];
        const artsData = Object.values(this.mappedRows[id].artsData!);

        switch (saleType) {
            case FaceSaleType.IMPRESSION:
                return artsData.map((artData) => artData.impacts[property]);
            case FaceSaleType.REPRODUCTION:
                return artsData.map((artData) => artData.reproductions[property]);
            case FaceSaleType.SCREEN_PERCENTAGE:
                return artsData.map((artData) => artData.percentage[property]);
            case FaceSaleType.SLOT:
                return artsData.map((artData) => artData.slots[property]);
            default:
                return artsData.map((artData) => artData.seconds[property]);
        }
    }

    public getFaceArts(id: number): SDFaceArtDates[] {
        return this.mappedRows[id].face.arts;
    }

    /**
     * Allows to get the sale value of each art.
     * It's used to activate custom validations
     * @param id : number - The id of the sd face
     */
    public getArtData(id: number, saleType = FaceSaleType.SECONDS): Record<number, SDSaleValueData> {
        if (this.mappedRows[id] === undefined) return {};
        if (isEmpty(this.mappedRows[id].artsData)) return {};
        const artsData = Object.entries(this.mappedRows[id].artsData!);

        const matrix = artsData.map(([key, value]) => {
            return [Number(key), value[saleType as keyof SDArtData]] as [number, SDSaleValueData];
        });

        return Object.fromEntries(matrix);
    }

    public getArtsValuesByKey(
        id: number,
        saleType: FaceSaleType,
        property: 'current' | 'max' | 'recommended' = 'current'
    ): Record<number, number> {
        if (isEmpty(this.mappedRows[id].artsData)) return {};
        const artsData = Object.entries(this.mappedRows[id].artsData!);

        const matrix = artsData
            .map(([key, value]) => {
                const valueKey = saleType.toString();
                if (Object.prototype.hasOwnProperty.call(value, valueKey)) {
                    return [Number(key), value[valueKey as keyof SDArtData][property]];
                }
                return undefined;
            })
            .filter((item) => item !== undefined) as number[][];

        return Object.fromEntries(matrix);
    }

    public getArtValue(
        id: number,
        artDateId: number,
        saleType: FaceSaleType,
        property: 'current' | 'max' | 'recommended' = 'current'
    ): number {
        if (this.mappedRows[id] === undefined || isEmpty(this.mappedRows[id].artsData)) return 0;
        const artData = this.mappedRows[id].artsData![artDateId];
        switch (saleType) {
            case FaceSaleType.IMPRESSION:
                return artData?.impacts[property] ?? 0;
            case FaceSaleType.REPRODUCTION:
                return artData?.reproductions[property] ?? 0;
            case FaceSaleType.SCREEN_PERCENTAGE:
                return artData?.percentage[property] ?? 0;
            case FaceSaleType.SLOT:
                return artData?.slots[property] ?? 0;
            default:
                return artData?.seconds[property] ?? 0;
        }
    }

    public clear(): void {
        this.mappedRows = {};
    }
}

export interface SDRowData {
    face: SDFacesWithArtsStandarized;
    duration: number;
    artsData: Record<number, SDArtData>;
}

export interface SDArtData {
    seconds: SDSaleValueData;
    reproductions: SDSaleValueData;
    impacts: SDSaleValueData;
    percentage: SDSaleValueData;
    slots: SDSaleValueData;
}

export interface SDArtDataUpdate {
    seconds: number;
    reproductions: number;
    impacts: number;
    percentage: number;
    slots: number;
}

export type SDAvailabilityIncompatibilities = Record<number, Record<string, Record<string, number>>>;

/**
 * Interface for the data of a sale value
 * @property current - The current sale value. Updated when the user changes the value in the form group
 * @property recommended - The recommended sale value. Updated when the user changes the custom schedule
 * @property max - The maximum sale value. Updated when the user changes the custom schedule
 */
export interface SDSaleValueData {
    current: number;
    recommended: number;
    max: number;
}

export enum SDErrorCode {
    NOT_ENOUGHT_SALE_VALUES = 'distribution.sale_value_is_not_enough',
    NOT_AVAILABILITY_FOUNDED = 'availability.not_founded',
    NOT_AVAILABILITY = 'availability.not_available_partially',
}

export class SDError extends Error {
    constructor(
        message: string,
        public data?: any
    ) {
        super(message);
        this.name = 'SDError';
    }

    override toString(): string {
        return `${this.name}: ${this.message}` + (this.data ? ` | data: ${JSON.stringify(this.data)}` : '');
    }
}

export const TOTAL_KEY = 'total';
