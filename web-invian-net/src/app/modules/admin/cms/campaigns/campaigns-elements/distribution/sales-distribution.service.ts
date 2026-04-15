/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { UnitFaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import { dateToDayweek } from '@invian/components/day-selector/day-select.model';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { OpportunityLockedFaceType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import {
    ArtSchedule,
    scheduleHasDate,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { ArtSchedulerService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/services/art-scheduler-facade.service';
import { CustomReproductionsFacadeService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions-facade.service';
import { CustomDurationChange } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import {
    SaleTypeCalculationParameters,
    computeCalculationParams,
    distributeValue,
    fixSaleValue,
    fromReproductions,
    getAvailableSeconds,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-calculation.model';
import {
    SDArtData,
    SDAvailabilityIncompatibilities,
    SDError,
    SDErrorCode,
    SDFaceArtDates,
    SDFacesWithArts,
    SDFacesWithArtsStandarized,
    SDSaleValueData,
    SDTableData,
    TOTAL_KEY,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import {
    getArtDuration,
    getArtDurations,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-helper.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { computeHarmonicAverage } from '@shared/functions/compute-harmonic-average';
import { cloneFormGroup } from '@shared/functions/form-utils';
import { eachDayOfInterval, endOfDay, isAfter } from 'date-fns';
import { cloneDeep, get, isNil, isUndefined, keyBy, mapValues, set, sum, sumBy } from 'lodash-es';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class SalesDistributionService {
    private _saleType: FaceSaleType = FaceSaleType.SLOT;

    get saleType(): FaceSaleType {
        return this._saleType;
    }

    set saleType(value: FaceSaleType) {
        this._saleType = value;
    }

    /**
     * Map that contains the availability of the faces
     * key: face_id
     */
    private _unitFacesAvailability: Map<number, UnitFaceAvailability> = new Map<number, UnitFaceAvailability>();

    set unitFacesAvailability(value: Map<number, UnitFaceAvailability>) {
        this._unitFacesAvailability = value;
    }

    get unitFacesAvailability(): Map<number, UnitFaceAvailability> {
        return this._unitFacesAvailability;
    }

    concatUnitFacesAvailability(value: Map<number, UnitFaceAvailability>) {
        this._unitFacesAvailability = new Map<number, UnitFaceAvailability>([...this._unitFacesAvailability, ...value]);
    }

    private artKey: 'art' | 'art_temporary' = 'art';

    public cpmFormGroup: FormGroup;

    /**
     * Custom duration per face
     *
     * The custom duration is controlled by the artMinimumDurationFG present on the distribution component
     * At first, the custom duration will be the art minimum duration on the face. If the face has
     * some video, carousel or sequence, the value should be the lower of all the durations.
     *
     * The duration can be setted by the user.
     *
     * key: face_id
     * value: duration
     *
     */
    private _customDurationPerFace: Partial<Record<string, number | null>> = {};

    get customDurationPerFace(): Partial<Record<string, number | null>> {
        return this._customDurationPerFace;
    }

    set customDurationPerFace(value: Partial<Record<string, number | null>>) {
        this._customDurationPerFace = value;
    }

    private mainData: SDTableData = new SDTableData(this.artKey);

    /**
     * Emits the changes of the seconds
     * key: sd_id
     * value:  Record<string, SDSaleValueData>
     *
     * The value is an object with the following structure:
     * {
     *   [art_date_id]: {
     *     current: number,
     *     recommended: number,
     *     max: number,
     *   }
     * }
     *
     * A stands for sd art date
     * F stands for sd face with arts
     */
    public secondsUpdateEvent: Subject<Record<string, Record<string, SDSaleValueData>>> = new Subject<
        Record<string, Record<string, SDSaleValueData>>
    >();

    /**
     * This its just a hotfix. It has to disappear on the near future.
     */
    public saleValueEvent: Subject<Record<number, Record<number, SDSaleValueData>>> = new Subject<
        Record<number, Record<number, SDSaleValueData>>
    >();

    /**
     * Stores the amout of occupied seconds that every face has occupied in this distribution
     * key: sd_face_id
     * value: seconds
     */
    public occupiedSecondsByThisDistribution: Record<string, number> = {};

    /**
     * Constructor
     */
    constructor(
        private artchedulesService: ArtSchedulerService,
        private customReproductionsStore: CustomReproductionsFacadeService
    ) {
        this.cpmFormGroup = new FormGroup({});
    }

    /**
     * Duration solo afecta a:
     * Reproductions: Sí
     * Slots: No, si el arte aumenta o disminuye la duración, no afectará los slots ya que cada slot ocupará los mismos segundos, pero reduciendo o aumentando las reproducciones.
     * Screen Percentage: No, si el usuario quiere 20% que son 1000s, entonces será 20 siempre pero con reproducciones mayores o menores
     * Impacts: No, si el usuario quiere 1000 impactos, y eso supone 10 horas, serán 10 horas siempre pero con mayor o menor reproducciones
     * @param id
     * @param face
     * @param art
     * @param newDuration
     * @returns
     */
    public onUpdateArtDuration(
        id: number,
        face: SDFacesWithArts,
        art: SDFaceArtDates,
        newDuration: number | null
    ): void {
        if (!newDuration || !face || !face.face) return;

        const faceController = this.getFaceController(id)!;

        if (!faceController) return;

        const customDurationChange: CustomDurationChange = {
            [id]: {
                [art.date.id]: {
                    original: art.duration || face.face.setting.arts_minimum_duration,
                    current: newDuration,
                },
            },
        };

        const dur = getArtDuration(art, {
            customDurationPerArt: customDurationChange,
            artKey: this.artKey,
        });

        this.mainData.onUpdateArtDuration(id, art.date.id, dur);

        faceController.get(art.date.id.toString())?.markAsDirty();
        faceController.get(art.date.id.toString())?.markAsTouched();

        if (this.saleType !== FaceSaleType.REPRODUCTION) return;

        faceController.get(art.date.id.toString())?.setValidators(
            this.getValidators(1, {
                art: this.mainData.getArtValue(id, art.date.id, FaceSaleType.REPRODUCTION, 'max'),
            })
        );

        const currentNewReproductions = this.mainData.getArtValue(
            id,
            art.date.id,
            FaceSaleType.REPRODUCTION,
            'current'
        );

        this.handleArtValueChange(
            {
                ...faceController.value,
                [art.date.id]: currentNewReproductions,
            },
            faceController,
            id,
            face.face.id,
            false
        );

        const artsMax = this.mainData.getArtsValues(id, FaceSaleType.REPRODUCTION, 'max');

        const total =
            Math.max(...artsMax) +
            sum((face.arts ?? []).filter((a) => a.date.id !== art.date.id).map((a) => a.duration || 0));

        setTimeout(() => {
            faceController.get(TOTAL_KEY)?.setValidators(
                this.getValidators(this.getMinValue(artsMax.length || 1), {
                    total: this.fixSaleValue(total),
                })
            );

            faceController.get(TOTAL_KEY)?.updateValueAndValidity({
                emitEvent: false,
            });
        });
    }
    /**
     * @deprecated
     * @param id: number: The id of the campaign unit face
     * @param face: IFace: The face to add to the form group
     * @param artsAssignedToFace: SDFaceArtDates[]: The arts assigned to the face
     */
    public onUpdateArtsDuration(
        id: number,
        face: SDFacesWithArts,
        arts: SDFaceArtDates[],
        newDuration: number | null
    ): void {
        if (!newDuration || !face || !face.face) return;

        const faceController = cloneFormGroup(this.getFaceController(id)!);

        if (!faceController) return;

        const artsModified = arts.map((art) => {
            const artDate = get(art, this.artKey);
            if (artDate?.type === FileTypes.image || artDate?.type === FileTypes.html) {
                return {
                    ...art,
                    duration: newDuration,
                };
            }

            return art;
        });

        const maxValue = this.getMaxValue(face, artsModified);
        const defaultValues = this.getRecomendedValues(face.face, artsModified);

        const settledValue = this.computeCurrentValue(
            arts,
            defaultValues,
            maxValue,
            computeCalculationParams(
                face.face.setting,
                this.unitFacesAvailability.get(face.face.id)!,
                this.artKey + '.duration'
            )
        );

        const realTotal = sum(settledValue);

        artsModified.forEach((art, index) => {
            faceController.get(art.date.id.toString())?.setValue(this.fixSaleValue(settledValue[index], realTotal));
            faceController.get(art.date.id.toString())?.setValidators(
                this.getValidators(this.getMinValue(), {
                    art: maxValue[art.date.id.toString()],
                })
            );
            faceController.get(art.date.id.toString())?.updateValueAndValidity();
        });

        faceController.get(TOTAL_KEY)?.setValue(this.fixSaleValue(realTotal));

        faceController.get(TOTAL_KEY)?.setValidators(
            this.getValidators(this.getMinValue(artsModified.length || 1), {
                total: maxValue[TOTAL_KEY],
            })
        );

        faceController.get(TOTAL_KEY)?.updateValueAndValidity();

        this.cpmFormGroup.setControl(id.toString(), faceController);
    }

    private computeCurrentValue(
        artsAssignedToFace: SDFaceArtDates[] = [],
        recommendedValues: number[],
        maxValues: Record<string, number>,
        calculationParams: Partial<SaleTypeCalculationParameters>,
        isModifying = false
    ): number[] {
        if (artsAssignedToFace.length === 0) {
            return [recommendedValues[0] > maxValues[TOTAL_KEY] ? maxValues[TOTAL_KEY] : recommendedValues[0]];
        }

        const currentValue = artsAssignedToFace.map((art, index) => {
            if (!isModifying) {
                const params = {
                    ...calculationParams,
                    artDuration: Number(
                        getArtDuration(art, {
                            artKey: this.artKey,
                            inverse: false,
                        })
                    ),
                };

                const reps = fromReproductions(this.saleType, art.sale_value, params);

                return reps;
            }

            return recommendedValues[index] > maxValues[art.date.id]
                ? maxValues[art.date.id]
                : recommendedValues[index];
        });

        return currentValue;
    }

    /**
     * Creates a formgroup controller for a face and compute values and validators for the arts
     * @param id: number - The id of the campaign unit face
     * @param sdFace : Face - The face to add to the form group
     * @param artsAssignedToFace : SDFaceArtDates[] - The arts assigned to the face
     * @param isModifying : boolean - If the face is being modified or not
     * @param faces_lock_type - (Opcional) Tipo de bloqueo de caras de la oportunidad
     */
    public addFaceController(
        sdFace: SDFacesWithArts,
        artsAssignedToFace: SDFaceArtDates[] = [],
        isModifying = false,
        faces_lock_type?: OpportunityLockedFaceType
    ): void {
        if (!this.unitFacesAvailability.has(sdFace.face.id)) {
            throw new SDError(SDErrorCode.NOT_AVAILABILITY_FOUNDED, {
                faceId: sdFace.id,
            });
        }

        const maxValues = this.getMaxValue(sdFace, artsAssignedToFace, faces_lock_type);

        if (Object.values(maxValues).every((value) => value <= 0)) {
            throw new SDError(SDErrorCode.NOT_AVAILABILITY, maxValues);
        }

        const defaultValue = this.getRecomendedValues(sdFace.face, artsAssignedToFace);

        const sdFaceWithArts = {
            id: sdFace.id,
            unit: sdFace.unit,
            face: sdFace.face,
            arts: artsAssignedToFace,
        } as SDFacesWithArtsStandarized;

        const faceController = this.createFaceController(sdFaceWithArts, maxValues, defaultValue, isModifying);

        if (artsAssignedToFace.length === 0) {
            faceController.get(TOTAL_KEY)?.disable();
        }

        faceController.updateValueAndValidity();

        const totalSeconds = this.computeArtsAndTotalSeconds(sdFace.id);

        if (!this.occupiedSecondsByThisDistribution[sdFace.id] && artsAssignedToFace.length > 0) {
            const filtered = artsAssignedToFace.filter((art) => art.sale_value > 0 && !isNil(art.id));
            if (filtered.length > 0) {
                const sumy = sumBy(
                    filtered,
                    (art) => Number(getArtDuration(art, { artKey: this.artKey, inverse: false })) * art.sale_value
                );
                this.occupiedSecondsByThisDistribution[sdFace.id] = sumy;
            }
        }

        this.secondsUpdateEvent.next(totalSeconds);

        this.addFaceControllerValueChange(faceController, sdFace.id, sdFace.face.id);

        this.cpmFormGroup.setControl(sdFace.id.toString(), faceController);
    }

    public computeArtsAndTotalSeconds(id: number): Record<string, Record<string, SDSaleValueData>> {
        const arts = this.mainData.getArtData(id);

        let total = 0;
        let recommended = 0;
        let max = 0;
        const record: Record<string, SDSaleValueData> = {};

        const artsAssigned = this.mainData.getFaceArts(id);
        let seconds = 0;
        Object.entries(arts).forEach(([key, value]) => {
            record[key.toString()] = {
                current: fixSaleValue(value.current, this.saleType),
                max: fixSaleValue(value.max, this.saleType),
                recommended: fixSaleValue(value.recommended, this.saleType),
            };
            total += value.current;
            recommended += value.recommended;
            max = value.max;

            const foundArt = artsAssigned.find((art) => art.date.id === Number(key));
            seconds += Number(foundArt?.duration ?? get(foundArt, this.artKey)?.duration ?? 0);
        });

        record[TOTAL_KEY] = {
            current: total,
            max: max + seconds - Number(artsAssigned[0]?.duration ?? get(artsAssigned[0], this.artKey)?.duration ?? 0),
            recommended: recommended,
        };

        return {
            [id.toString()]: record,
        };
    }

    public cancel() {
        this.clearFormGroup();
        this.cpmFormGroup.markAsPristine();
    }

    /**
     * Creates an object with the changes of the form group.
     * The object has the following structure:
     * {
     *   [campaign_unit_face_id|art_date_id]: [sale_value]
     * }
     * @returns Record<string, number> - The changes of the form group
     */
    public changes(): Record<string, number> {
        const changes: Record<string, number> = {};
        const entries: [string, any][] = Object.entries(this.cpmFormGroup.controls);

        entries.forEach(([campaignFaceKey, value]) => {
            const artKeys: string[] = Object.keys(value.controls).filter((key) => key !== TOTAL_KEY) as string[];

            artKeys.forEach((artKey) => {
                /**
                 * The conditions verify is the controller belongs to the current page, if the total has not been touched
                 * and if the art controller has not been modified.
                 * If that is true, the controller is not added to the changes object because it has not been modified in any way
                 */

                if (isNil(this.cpmFormGroup.get(campaignFaceKey))) {
                    return;
                }

                if (
                    (!value.touched || !value.dirty) &&
                    (!this.cpmFormGroup.get(campaignFaceKey)?.get(artKey)?.dirty ||
                        !this.cpmFormGroup.get(campaignFaceKey)?.get(artKey)?.touched)
                ) {
                    return;
                }

                const artValue = this.mainData.getArtValue(
                    Number(campaignFaceKey),
                    Number(artKey),
                    FaceSaleType.REPRODUCTION
                );

                changes[`${campaignFaceKey}|${artKey}`] = artValue;
            });
        });

        return changes;
    }

    public clear() {
        this.occupiedSecondsByThisDistribution = {};
        this.cpmFormGroup = new FormGroup({});
        this.cpmFormGroup.markAsPristine();
        this.mainData.clear();
        this.customDurationPerFace = {};
        this.customReproductionsStore.clear();
    }

    public clearFormGroup() {
        this.mainData.clear();
        this.cpmFormGroup = new FormGroup({});
    }

    public computeArtDurationHarmonicAverage(arts: SDFaceArtDates[]): number {
        const durations = getArtDurations(arts, {
            artKey: this.artKey,
            inverse: false,
            customDurations: this.customDurationPerFace,
        });
        return computeHarmonicAverage(durations);
    }

    public disable(): void {
        this.cpmFormGroup.disable({
            emitEvent: false,
            onlySelf: true,
        });
    }

    public enable(): void {
        for (const faceController of Object.values(this.cpmFormGroup.controls)) {
            const controllers = Object.keys((faceController as FormGroup).controls);
            // 1 means that there is only one controller wich is TOTAL controller
            if (controllers.length <= 1 || (faceController as FormGroup).controls[TOTAL_KEY].value === 0) continue;
            faceController.enable({
                emitEvent: false,
                onlySelf: true,
            });
        }
    }

    /**
     * Initialize the form group with the distribution of the campaign.
     * The form group will be initialized with the current faces on the page. If a face controller is modified, then it will be stored
     * in the faceControllersSaved property. Every face controller will be destroyed after the page is changed.
     * @param distributions : CampaignDistribution[] - The distribution of the campaign
     * @param unitFacesAvailability : Map<number, UnitFaceAvailability> - The availability of the faces
     * @param artKey : 'art' | 'art_temporary' - The key of the art in the object. It will be use to get the art property in the object
     * @param faces_lock_type - (Opcional) Tipo de bloqueo de caras de la oportunidad
     */
    public fillFormGroup(
        distributions: SDFacesWithArts[],
        unitFacesAvailability: Map<number, UnitFaceAvailability>,
        artKey: 'art' | 'art_temporary',
        faces_lock_type?: OpportunityLockedFaceType
    ) {
        this._unitFacesAvailability = unitFacesAvailability;

        this.mainData.artKey = artKey;
        if (unitFacesAvailability.size === 0) {
            return;
        }

        this.artKey = artKey;

        distributions.forEach((distribution) => {
            if (
                this.cpmFormGroup.get(distribution.id.toString()) &&
                this.cpmFormGroup.get(distribution.id.toString())?.enabled
            ) {
                return;
            }

            if (!this.isConfigurable(distribution) || !unitFacesAvailability.has(distribution.face.id)) {
                return;
            }

            try {
                this.addFaceController(distribution, distribution.arts, undefined, faces_lock_type);
            } catch (e: unknown) {
                const faceController = new FormGroup<any>({
                    total: new FormControl({
                        value: 0,
                        disabled: true,
                    }),
                });

                (distribution.arts ?? []).forEach((art) => {
                    faceController.addControl(
                        art.date.id.toString(),
                        new FormControl({
                            value: 0,
                            disabled: true,
                        })
                    );
                });

                this.cpmFormGroup.setControl(distribution.id.toString(), faceController);
            }
        });

        this.cpmFormGroup.markAllAsTouched({
            emitEvent: false,
        });
    }

    /**
     *
     * @param campaignFaceId : number - The id of the campaign face
     * @param campaignArtId : number - The id of the art
     * @returns
     */
    public getArtValueInReproductions(campaignFaceId: number, campaignArtId: number): number | undefined {
        return this.mainData.getArtValue(campaignFaceId, campaignArtId, FaceSaleType.REPRODUCTION) || undefined;
    }

    public getFaceController(campaignFaceId: number): FormGroup | undefined {
        return (this.cpmFormGroup.get(campaignFaceId.toString()) ?? undefined) as FormGroup | undefined;
    }

    public getMinValue(arts = 1): number {
        switch (this._saleType) {
            case FaceSaleType.REPRODUCTION:
                return arts;
            case FaceSaleType.IMPRESSION:
                return arts;
            case FaceSaleType.SCREEN_PERCENTAGE:
                return arts * 0.1;
            case FaceSaleType.SLOT:
                return Numbers.toFixed(arts * 0.1, 2);
            default:
                return 0;
        }
    }

    /**
     * Compute the maximum value that a face can have depending on the sale type.
     * See formulas in Campañas BPM (101) ppt.
     * @param sdFace : IFace - The face to get the maximum value
     * @param arts : SDFaceArtDates[] - The arts assigned to the face
     * @param faces_lock_type - (Opcional) Tipo de bloqueo de caras de la oportunidad
     * @returns
     *  A record
     *  Key: string - The id of the art date
     * Value: number - The maximum value of the art date
     */
    private getMaxValue(
        sdFace: SDFacesWithArts,
        arts: SDFaceArtDates[] = [],
        faces_lock_type?: OpportunityLockedFaceType
    ): Record<string, number> {
        const availability = this._unitFacesAvailability.get(sdFace.face.id)!;

        if (!arts || arts.length === 0) {
            const maxAllowSeconds =
                getAvailableSeconds(availability, undefined, faces_lock_type) +
                (this.occupiedSecondsByThisDistribution[sdFace.id] ?? 0);
            const reproductions = Math.trunc(maxAllowSeconds / sdFace.face.setting.arts_minimum_duration);
            const calculations = computeCalculationParams(sdFace.face.setting, availability, this.artKey + '.duration');
            const saleValue = fromReproductions(this._saleType, reproductions, calculations);

            return {
                total: saleValue,
            };
        }

        const durations = getArtDurations(arts, {
            artKey: this.artKey,
            inverse: false,
        });

        let currentSeconds = 0;

        if (sdFace.distribution?.impact_availability && this.artKey === 'art') {
            const secondsPerArt = arts.map((art) => {
                if (art.id) {
                    return art.sale_value * getArtDuration(art, { artKey: this.artKey, inverse: false });
                }
                return 0;
            });
            currentSeconds = sum(secondsPerArt);
        }

        let max = 0;
        const reproductions = arts.map((art, index) => {
            const customSchedule: Partial<ArtSchedule>[] | undefined = this.artchedulesService.getCustomSchedule(
                sdFace.id,
                art.date.id
            );
            const maxAllowSeconds =
                (this.occupiedSecondsByThisDistribution[sdFace.id] ?? currentSeconds) +
                getAvailableSeconds(availability, customSchedule, faces_lock_type) -
                sum(durations.filter((_, i) => i !== index));

            if (maxAllowSeconds <= 0 || durations[index] === 0) {
                return [art.date.id.toString(), 0] as [string, number];
            }

            const reps = Math.trunc(maxAllowSeconds / durations[index]);
            const saleValue = fromReproductions(
                this._saleType,
                reps,
                computeCalculationParams(sdFace.face.setting, availability, this.artKey + '.duration', art)
            );

            if (saleValue > max) {
                max = saleValue;
            }

            return [art.date.id.toString(), saleValue] as [string, number];
        });

        reproductions.push([TOTAL_KEY, max + this.getMinValue(arts.length - 1)]);

        return Object.fromEntries(reproductions);
    }

    public getRecomendedValues(face: IFace, arts: SDFaceArtDates[], saleType?: FaceSaleType): number[] {
        const { guaranteed_reproductions, arts_minimum_duration } = face.setting;
        const customSaleType = saleType || this.saleType;
        if (!arts || arts.length === 0) {
            return [
                fromReproductions(
                    customSaleType,
                    guaranteed_reproductions,
                    computeCalculationParams(
                        face.setting,
                        this.unitFacesAvailability.get(face.id)!,
                        this.artKey + '.duration'
                    )
                ),
            ];
        }
        const durations = getArtDurations(arts, {
            artKey: this.artKey,
            inverse: false,
        });

        const reproductions = arts.map((_, index) => {
            const reproduction = (guaranteed_reproductions / arts.length) * (arts_minimum_duration / durations[index]);

            return reproduction;
        });

        return reproductions.map((reproduction, index) => {
            const calcs = computeCalculationParams(
                face.setting,
                this.unitFacesAvailability.get(face.id)!,
                this.artKey + '.duration',
                arts[index]
            );

            return fromReproductions(customSaleType, reproduction, calcs);
        });
    }

    /**
     * Get the total value in all the range of days of the campaign
     * @param face : IFace - The face to get the total value
     * @param campaignFaceId : number - The id of the face
     * @param arts : SDFaceArtDates[] - The arts assigned to the face
     * @returns number - The total value of the face
     */
    public getTotalValue(face: IFace, campaignFaceId: number, arts: SDFaceArtDates[] = []): number {
        if (!arts || !this.unitFacesAvailability.get(face.id)) return 0;

        const days = this.unitFacesAvailability.get(face.id)!.availability.length;

        // 24 means that the total setted value is the total of the day of 24 hours
        const saleValue = this.mainData.getArtsValues(campaignFaceId, this._saleType);

        return sum(saleValue) * (this.saleType !== FaceSaleType.SCREEN_PERCENTAGE ? days : 1);
    }

    public hasChanges(): boolean {
        return this.cpmFormGroup.dirty;
    }

    public isInvalid(): boolean {
        return this.cpmFormGroup.invalid;
    }

    /**
     * Used when an art has been removed or added to the face
     *
     * @param id : number - The id of the face controller
     * @param sdFace : Face - The face to modify
     * @param artsAssignedToFace : SDFaceArtDates[] - The new arts assigned to the face
     * @param faces_lock_type - (Opcional) Tipo de bloqueo de caras de la oportunidad
     * @returns number - The total value of the face controller if the total value is less than the sum of the arts assigned to the face
     */
    public replaceFaceController(
        sdFace: SDFacesWithArts,
        artsAssignedToFace: SDFaceArtDates[],
        faces_lock_type?: OpportunityLockedFaceType
    ): void {
        const faceController = this.getFaceController(sdFace.id);

        if (!faceController) return;

        const total = this.hasEnoughReproductions(artsAssignedToFace, faceController.controls[TOTAL_KEY].value);

        if (total) {
            throw new SDError(SDErrorCode.NOT_ENOUGHT_SALE_VALUES, {
                type: this.saleType,
                length: total,
            });
        }

        this.mainData.deleteRow(sdFace.id);

        this.addFaceController(sdFace, artsAssignedToFace, true, faces_lock_type);

        if (artsAssignedToFace.length === 0) return;

        this.cpmFormGroup.controls[sdFace.id.toString()].markAsDirty();
        this.cpmFormGroup.controls[sdFace.id.toString()].markAsTouched();
    }

    public setSaleValue(sdId: number, sdArtDateId: number, faceId: number, value: number): void {
        const faceController = this.getFaceController(sdId);
        if (!faceController || !faceController.controls[sdArtDateId.toString()]) return;

        this.handleArtValueChange(
            {
                ...faceController.value,
                [sdArtDateId]: value,
            },
            faceController,
            sdId,
            faceId
        );

        // this.cpmFormGroup.controls[sdId.toString()].markAsDirty();
        // this.cpmFormGroup.controls[sdId.toString()].markAsTouched();
    }

    public onDeleteFace(campaignFaceId: number) {
        this.cpmFormGroup.removeControl(campaignFaceId.toString());
        this.mainData.deleteRow(campaignFaceId);
    }

    /**
     * Set the sale type of the face controllers and handle the transformation of the values
     * @param currentSaleType : FaceSaleType - The new sale type
     * @param facesWithArts : SDFacesWithArts[] - The distribution of the campaign
     * @param unitFacesAvailability : Map<number, UnitFaceAvailability> - The availability of the faces
     */
    public setSaleType(currentSaleType: FaceSaleType, facesWithArts: SDFacesWithArts[]): void {
        if (this.saleType === currentSaleType) return;

        this.saleType = currentSaleType;

        facesWithArts.forEach((faceWithArts) => {
            if (!this.isConfigurable(faceWithArts) || !this.unitFacesAvailability.has(faceWithArts.face.id)) {
                return;
            }

            const currentFormController = this.getFaceController(faceWithArts.id);

            if (!currentFormController) return;

            const faceController = new FormGroup({});

            const artsAssignedToFace = faceWithArts.arts ?? [];

            if (artsAssignedToFace.length === 0) {
                this.replaceFaceController(faceWithArts, artsAssignedToFace);
                return;
            }

            const sdFaceArtsData = this.mainData.getArtData(faceWithArts.id, currentSaleType);

            const total = sumBy(Object.values(sdFaceArtsData), 'current');

            let recommended = 0;

            Object.entries(sdFaceArtsData).forEach(([key, value]) => {
                const current =
                    currentSaleType === FaceSaleType.SCREEN_PERCENTAGE ? value.current * (100 / total) : value.current;

                faceController.addControl(
                    key,
                    new FormControl(
                        Numbers.toFixed(current, 2),
                        this.getValidators(this.getMinValue(), {
                            art: currentSaleType === FaceSaleType.SCREEN_PERCENTAGE ? 100 : value.max,
                        })
                    )
                );
                recommended += value.recommended;
            });

            const values = this.mainData.getArtData(faceWithArts.id, this.saleType);
            const maxValues = this.getMaxValue(faceWithArts, artsAssignedToFace);

            this.saleValueEvent.next({
                [faceWithArts.id]: this.valueDataToSend(values),
            });

            faceController.addControl(
                TOTAL_KEY,
                new FormControl(
                    parseFloat(total.toFixed(2)),
                    this.getValidators(this.getMinValue(artsAssignedToFace.length), {
                        total: maxValues[TOTAL_KEY],
                    })
                )
            );

            this.addTotalControllerValueChanges(
                faceController,
                artsAssignedToFace,
                faceWithArts.id,
                faceWithArts.face.id
            );
            this.addFaceControllerValueChange(faceController, faceWithArts.id, faceWithArts.face.id);

            // Angular do not update validators if control is disable. So, we need to disabled after a 1ms
            setTimeout(() => {
                if (artsAssignedToFace.length === 0) {
                    // Disable with emitEvent false to avoid the valueChanges subscriber
                    faceController.get(TOTAL_KEY)?.disable({
                        emitEvent: false,
                        onlySelf: true,
                    });
                }
            });

            if (currentFormController.dirty) {
                faceController.markAsDirty();
            }

            if (currentFormController.touched) {
                faceController.markAsTouched();
            }

            this.cpmFormGroup.setControl(faceWithArts.id.toString(), faceController);
        });
    }

    public getArtData(id: number, saleType: FaceSaleType): Record<number, SDSaleValueData> | undefined {
        return this.mainData.getArtData(id, saleType);
    }

    public getFaceArts(id: number): SDFaceArtDates[] | undefined {
        return this.mainData.getFaceArts(id);
    }

    private addTotalControllerValueChanges(
        faceController: FormGroup,
        sdFaceArtDates: SDFaceArtDates[],
        sdFaceId: number,
        faceId: number
    ) {
        // Subscribe to changes in total key to distributed the value to the arts controllers
        faceController
            .get(TOTAL_KEY)
            ?.valueChanges.pipe(debounceTime(200), distinctUntilChanged())
            .subscribe((value) => {
                const artsControllers = sdFaceArtDates.map((art) => art.date.id.toString());

                //Modify every art controller with the correct value

                let distributedNumbers: (number | null)[] = [];

                if (isNil(value)) {
                    distributedNumbers = Array.from({ length: artsControllers.length }, () => null);
                } else {
                    distributedNumbers = this.distributeValue(sdFaceId, value);
                }

                const newValue: Record<string, number | null> = {
                    [TOTAL_KEY]: value,
                };

                artsControllers.forEach((artController, index) => {
                    newValue[artController] = distributedNumbers[index];
                });

                if (!isNil(value)) {
                    this.mainData.updateArtValues(
                        sdFaceId,
                        this.saleType,
                        newValue as Record<string, number>,
                        this.unitFacesAvailability.get(faceId)!
                    );
                }

                faceController.patchValue(newValue, { onlySelf: true, emitEvent: false });
            });
    }

    private valueDataToSend(value: Record<number, SDSaleValueData>): Record<number, SDSaleValueData> {
        const currentSum = sumBy(Object.values(value), 'current');
        const recommendedSum = sumBy(Object.values(value), 'recommended');
        const maxSum = sumBy(Object.values(value), 'max');

        return mapValues(value, (v) => {
            return {
                current: this.fixSaleValue(v.current, currentSum),
                recommended: this.fixSaleValue(v.recommended, recommendedSum),
                max: this.fixSaleValue(v.max, maxSum),
            };
        });
    }

    /**
     * Create a face controller to add to be global form group. The sale value will be always in reproductions
     * @param face : IFace
     * @param sdFaceArtDates
     * @param maxValues
     * @param defaultValues
     * @returns
     */
    private createFaceController(
        sdFaceWithArts: SDFacesWithArtsStandarized,
        maxValues: Record<string, number>,
        defaultValues: number[],
        isModifying: boolean
    ): FormGroup {
        const arts = sdFaceWithArts.arts ?? [];

        const settledValue = this.computeCurrentValue(
            arts,
            defaultValues,
            maxValues,
            computeCalculationParams(
                sdFaceWithArts.face.setting,
                this.unitFacesAvailability.get(sdFaceWithArts.face.id)!,
                this.artKey + '.duration'
            ),
            isModifying
        );

        const minValue = this.getMinValue(arts.length || 1);

        const totalValue = parseFloat(Number(sum(settledValue)).toFixed(2));

        const formGroup = new FormGroup<any>({
            total: new FormControl(
                {
                    value: totalValue,
                    disabled: arts.length === 0,
                },
                this.getValidators(minValue, {
                    total: maxValues[TOTAL_KEY],
                })
            ),
        });

        this.mainData.addRow(
            sdFaceWithArts,
            this.unitFacesAvailability.get(sdFaceWithArts.face.id)!,
            this.saleType,
            arts.map((value, index) => {
                return {
                    current: cloneDeep(settledValue[index]),
                    recommended: cloneDeep(defaultValues[index]),
                    max: maxValues[value.date.id.toString()],
                };
            })
        );

        const values = this.mainData.getArtData(sdFaceWithArts.id, this.saleType);
        const realTotal = sum(settledValue);
        this.saleValueEvent.next({
            [sdFaceWithArts.id]: this.valueDataToSend(values),
        });

        if (!arts.length) return formGroup;

        arts.forEach((art, index) => {
            formGroup.addControl(
                art.date.id.toString(),
                new FormControl(
                    this.fixSaleValue(settledValue[index], realTotal),
                    this.getValidators(this.getMinValue(), {
                        art: this.saleType === FaceSaleType.SCREEN_PERCENTAGE ? 100 : maxValues[art.date.id],
                    })
                )
            );
        });

        // Subscribe to changes in total key to distributed the value to the arts controllers
        this.addTotalControllerValueChanges(
            formGroup,
            sdFaceWithArts.arts ?? [],
            sdFaceWithArts.id,
            sdFaceWithArts.face.id
        );

        return formGroup;
    }

    private distributeValue(sdFaceId: number, value: number): number[] {
        const seconds = this.mainData.getArtsValuesByKey(sdFaceId, FaceSaleType.SECONDS, 'current');
        const sdFaceArtsDates = Array.from(Object.values(seconds)).map((v) => {
            if (v === 0 || isNaN(v)) {
                return 1;
            }
            return v;
        });

        return distributeValue(this.saleType === FaceSaleType.SCREEN_PERCENTAGE ? 100 : value, sdFaceArtsDates.length, {
            fixedWith: this.saleType === FaceSaleType.SCREEN_PERCENTAGE || this.saleType === FaceSaleType.SLOT ? 2 : 0,
        });
    }

    /**
     *
     * @param minValue : number - The minimum value
     * @param options : { 'total'?: number; 'art'?: number;
     * The total value would be the break point
     * The art value would be the max value
     * @returns ValidatorFn[]
     */
    private getValidators(
        minValue: number,
        options: {
            total?: number;
            art?: number;
        }
    ): ValidatorFn[] {
        if (options.total) {
            return [Validators.min(minValue), Validators.required, Validators.max(options.total)];
        }

        if (options.art) {
            return [Validators.min(minValue), Validators.required, Validators.max(options.art)];
        }

        return [Validators.min(minValue), Validators.required];
    }

    private isConfigurable(distribution: SDFacesWithArts) {
        return distribution.face.type_element !== 'static';
    }

    private hasEnoughReproductions(arts: SDFaceArtDates[], total: number): number | null {
        const minValue = this.getMinValue(arts.length);

        if (total < minValue) return total;
        return null;
    }

    private fixSaleValue(value: number, transformWith?: number): number {
        if (isUndefined(transformWith) || this.saleType !== FaceSaleType.SCREEN_PERCENTAGE) {
            return fixSaleValue(value, this.saleType);
        }

        return fixSaleValue((100 / transformWith) * value, this.saleType);
    }

    private handleArtValueChange(
        value: Record<string, number>,
        faceController: FormGroup,
        id: number,
        faceId: number,
        updateArtValues = true
    ): void {
        if (this.saleType === FaceSaleType.SCREEN_PERCENTAGE) {
            const parsedValue: Record<string, number> = {};

            Object.entries(value).forEach(([key, v]) => {
                if (key === TOTAL_KEY) {
                    return;
                }
                parsedValue[key] = value[TOTAL_KEY] * (v / 100);
            });

            if (updateArtValues) {
                this.mainData.updateArtValues(id, this.saleType, parsedValue, this.unitFacesAvailability.get(faceId)!);
            }

            return;
        }

        let total = 0;
        Object.entries(value).forEach(([key, v]) => {
            if (key === TOTAL_KEY) return;

            total += v as number;
        });
        set(value, TOTAL_KEY, this.fixSaleValue(total));

        //TODO: Check if its neccesary to recalculate the values, or just recalculate them when sale value input change
        if (updateArtValues) {
            this.mainData.updateArtValues(id, this.saleType, value, this.unitFacesAvailability.get(faceId)!);
        }

        this.secondsUpdateEvent.next(this.computeArtsAndTotalSeconds(id));
        faceController.setValue(value, { emitEvent: false });
    }

    /**
     * Adds a value change listener to a given face controller FormGroup. This listener
     * reacts to changes in the form values, recalculates the total value, updates the
     * main data, and triggers necessary events.
     *
     * @param faceController - The FormGroup representing the face controller to monitor for value changes.
     * @param id - The unique identifier for the current entity being processed.
     * @param faceId - The unique identifier for the face associated with the controller.
     *
     * The method performs the following steps:
     * 1. Listens to value changes in the `faceController` with a debounce time of 350ms.
     * 2. Compares the previous and current values (excluding the `totalKey`) to determine if they are equal.
     * 3. If values change, recalculates the total by summing all fields except the `totalKey`.
     * 4. Updates the main data with the recalculated values and triggers an event to update the total seconds.
     * 5. Updates the `faceController` form values without emitting additional change events.
     */
    private addFaceControllerValueChange(faceController: FormGroup, id: number, faceId: number): void {
        const controllersMinusTotal = Object.keys(faceController.controls).filter((key) => key !== TOTAL_KEY);
        controllersMinusTotal.forEach((key) =>
            faceController
                .get(key)
                ?.valueChanges.pipe(debounceTime(200), distinctUntilChanged())
                .subscribe(() => {
                    this.handleArtValueChange(faceController.value, faceController, id, faceId, true);
                })
        );
    }

    /**
     * Obtenga las incompatibilidades de disponibilidad para el rango de fechas y los horarios de las unidades indicados.
     * @param startDate - Fecha de inicio
     * @param endDate - Fecha de fin
     * @param unitSchedules - Map de horarios de las unidades
     * @param faces_lock_type - (Opcional) Tipo de bloqueo de caras de la oportunidad
     * @returns
     */
    public getAvailabilityIncompatibilities(
        startDate: Date,
        endDate: Date,
        unitSchedules: Map<number, ScheduleDay[]>,
        faces_lock_type?: OpportunityLockedFaceType
    ): SDAvailabilityIncompatibilities {
        const eachDay = eachDayOfInterval({
            start: startDate,
            end: endDate,
        });

        const now = new Date();
        const response: SDAvailabilityIncompatibilities = {};

        Object.entries(this.mainData.mappedRows).forEach(([_, value]) => {
            const availability = this.unitFacesAvailability.get(value.face.face.id);

            if (!availability) return;

            const availabilityKeyed = keyBy(availability.availability, 'date');

            eachDay.forEach((day) => {
                const date = Dates.format(day, DateFormat.DATE_01);
                const thisDay = availabilityKeyed[date];

                if (!thisDay) return;

                const maxSeconds =
                    (faces_lock_type === OpportunityLockedFaceType.PRIORITY_DEAL
                        ? thisDay.total_seconds
                        : thisDay.available_seconds) + (this.occupiedSecondsByThisDistribution[value.face.id] ?? 0);

                const scheduleHasThisDay = unitSchedules.get(value.face.unit.id)?.find((s) => {
                    const stringyWeekday = dateToDayweek(day);

                    return s.day === stringyWeekday;
                });

                if (!scheduleHasThisDay) return;

                const arts = Object.entries(value.artsData);

                let total = 0;

                const artsFiltered: [string, SDArtData][] = [];

                arts.forEach((a) => {
                    const current = a[1].seconds.current;

                    // Valida si el día está en el futuro
                    const dayIsAfterNow = isAfter(endOfDay(day), now);

                    if (!dayIsAfterNow) {
                        return;
                    }

                    const schedule = scheduleHasDate(
                        date,
                        this.artchedulesService.getCustomSchedule(value.face.id, Number(a[0]))
                    );

                    if (!schedule) return;

                    total += current;
                    artsFiltered.push(a);
                });

                if (maxSeconds >= total) {
                    return;
                }

                const distributed = distributeValue(maxSeconds, artsFiltered.length, {
                    fixedWith: 0,
                });

                artsFiltered.forEach(([artKey, artValue], index) => {
                    const newReproductions = Math.trunc(
                        (distributed[index] * artValue.reproductions.current) / artValue.seconds.current
                    );

                    if (!response[value.face['id']]) response[value.face.id] = {};
                    if (!response[value.face.id][artKey]) response[value.face.id][artKey] = {};

                    response[value.face.id][artKey][date] = newReproductions > 0 ? newReproductions : 0;
                });
            });
        });

        return response;
    }
}
