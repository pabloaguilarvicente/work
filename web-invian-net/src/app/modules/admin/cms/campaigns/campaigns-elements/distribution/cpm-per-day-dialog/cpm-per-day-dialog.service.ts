import { inject, Injectable } from '@angular/core';
import { FaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { ArtSchedulerService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/services/art-scheduler-facade.service';
import { CustomReproductionsFacadeService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions-facade.service';
import {
    manageBarDataPerDay,
    splitAvailable,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.helper';
import {
    CpmPerDayDialogData,
    RequiredValuePerDate,
    RequiredValuePerDateChange,
    SeriesBarData,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/cpm-per-day-dialog/cpm-per-day-dialog.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import {
    computeCalculationParams,
    fromSeconds,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-calculation.model';
import { getArtDuration } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-helper.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { TranslateService } from '@ngx-translate/core';
import { eachDayOfInterval } from 'date-fns';
import { isNil, keyBy, sum, unzip } from 'lodash';

@Injectable({
    providedIn: 'root',
})
export class CpmPerDayDialogService {
    private translationService = inject(TranslateService);
    private campaignDistributionSales = inject(SalesDistributionService);
    private artScheduler = inject(ArtSchedulerService);
    private customReproductionService = inject(CustomReproductionsFacadeService);

    private data!: CpmPerDayDialogData;

    public seriesIndex: Record<'error' | 'requested' | 'occupied' | 'past_available' | 'available' | 'empty', number> =
        {
            requested: 0,
            past_available: 0,
            available: 0,
            error: 0,
            occupied: 0,
            empty: 0,
        };

    public init(data: CpmPerDayDialogData): void {
        this.data = data;
    }

    public computeChartSeries(eachDay: Date[]): { name: string; data: number[]; color: string }[] {
        const availableArr: number[] = new Array(eachDay.length).fill(0);
        const requiredArr: number[] = new Array(eachDay.length).fill(0);
        const occupiedArr: number[] = new Array(eachDay.length).fill(0);
        const errorArr: number[] = new Array(eachDay.length).fill(0);

        const availability = this.campaignDistributionSales.unitFacesAvailability.get(this.data.distribution.face.id);

        if (!availability) {
            return this.mapAvailabilityProperties(requiredArr, availableArr, occupiedArr, errorArr);
        }

        const computationParams = computeCalculationParams(
            this.data.distribution.face.setting,
            availability,
            'duration'
        );

        const availabilityKeyed = keyBy(availability.availability, 'date') as Record<string, FaceAvailability>;

        const secondsPerArt = this.getSecondsPerArt();

        eachDay.forEach((day, index) => {
            const values = manageBarDataPerDay(day, secondsPerArt, availabilityKeyed);

            if (!values) {
                return;
            }
            const { available, occupied, error, required } = values;
            availableArr[index] = fromSeconds(this.data.saleType, available, computationParams);
            occupiedArr[index] = fromSeconds(this.data.saleType, occupied, computationParams);
            errorArr[index] = fromSeconds(this.data.saleType, error, computationParams);
            requiredArr[index] = fromSeconds(this.data.saleType, required, computationParams);
        });

        return this.mapAvailabilityProperties(requiredArr, availableArr, occupiedArr, errorArr);
    }

    private mapAvailabilityProperties(
        requested: number[],
        available: number[],
        occupied: number[],
        error: number[]
    ): { name: string; data: number[]; color: string }[] {
        const emptyDataArr = unzip([requested, available, occupied, error])
            .map((arr) => sum(arr))
            .map((v) => (v === 0 ? 1 : 0));

        const { past, current } = splitAvailable(available, {
            start: this.data.start_date,
            end: this.data.finish_date,
        });

        const series = this.computeSeries({ requested, error, occupied, past, current, empty: emptyDataArr });
        this.storeReferenceToSeries(series);

        return series;
    }

    private computeSeries(data: SeriesBarData): { name: string; data: number[]; color: string }[] {
        return [
            {
                name: this.translationService.instant('requested.label'),
                data: data.requested,
                color: '#008ffb',
            },
            {
                name: this.translationService.instant('oversell.label'),
                data: data.error,
                color: '#CD3E53',
            },
            {
                name: this.translationService.instant('occupied.label'),
                data: data.occupied,
                color: 'var(--fuse-border)',
            },
            {
                name: this.translationService.instant('past_availability.label'),
                data: data.past,
                color: '#0E754A',
            },
            {
                name: this.translationService.instant('available.label'),
                data: data.current,
                color: '#00C875',
            },
            {
                name: '',
                data: data.empty,
                color: 'rgba(0,0,0,0)',
            },
        ];
    }

    private storeReferenceToSeries(series: { name: string; data: number[]; color: string }[]): void {
        series.forEach((serie, index) => {
            let name: 'requested' | 'error' | 'occupied' | 'past_available' | 'available' | 'empty' = 'requested';

            if (serie.name === this.translationService.instant('requested.label')) {
                name = 'requested';
            } else if (serie.name === this.translationService.instant('oversell.label')) {
                name = 'error';
            } else if (serie.name === this.translationService.instant('occupied.label')) {
                name = 'occupied';
            } else if (serie.name === this.translationService.instant('past_availability.label')) {
                name = 'past_available';
            } else if (serie.name === this.translationService.instant('available.label')) {
                name = 'available';
            } else if (serie.name === '') {
                name = 'empty';
            }

            this.seriesIndex[name] = index;
        });
    }

    private getSecondsPerArt(): RequiredValuePerDateChange {
        const eachDay = eachDayOfInterval({
            start: new Date(this.data.start_date + DateFormat.START_HOUR),
            end: new Date(this.data.finish_date + DateFormat.END_HOUR),
        }).map((day) => Dates.format(day, DateFormat.DATE_01));

        const response: RequiredValuePerDateChange = {};

        (this.data.distribution.arts ?? []).forEach((art) => {
            const requiredOriginal = this.computeRequiredSeconds(
                this.data.distribution.id,
                art.date.id,
                'original',
                eachDay
            );

            const requiredCurrent = this.computeRequiredSeconds(
                this.data.distribution.id,
                art.date.id,
                'current',
                eachDay
            );

            Object.keys(requiredOriginal).forEach((date) => {
                if (!response[date]) {
                    response[date] = {};
                }
                response[date][art.date.id] = {
                    original: requiredOriginal[date][art.date.id],
                    current: requiredCurrent[date][art.date.id],
                };
            });
        });

        return response;
    }

    private computeRequiredSeconds(
        sd_face_id: number,
        sd_art_date_id: number,
        type: 'current' | 'original',
        dates: string[]
    ): RequiredValuePerDate {
        const reproductions =
            this.customReproductionService.getCustomReproductionPerDay(sd_face_id, sd_art_date_id, type) ?? {};
        const schedules = this.artScheduler.getIncludedDates(
            sd_face_id,
            sd_art_date_id,
            {
                start: new Date(this.data.start_date + DateFormat.START_HOUR),
                end: new Date(this.data.finish_date + DateFormat.END_HOUR),
            },
            type
        );

        const sdArt = this.data.distribution.arts?.find((art) => art.date.id === sd_art_date_id);

        const seconds =
            this.campaignDistributionSales.getArtData(this.data.distribution.id, FaceSaleType.SECONDS) ?? {};

        if (!sdArt) {
            return {};
        }
        const response: RequiredValuePerDate = {};
        const artKey = 'art' in sdArt ? 'art' : 'art_temporary';
        dates.forEach((date) => {
            if (!response[date]) {
                response[date] = {};
            }

            const inner = response[date];

            if (isNil(sdArt.id) && type === 'original') {
                inner[sd_art_date_id] = 0;
                return;
            }

            if (schedules && !schedules.includes(date)) {
                inner[sd_art_date_id] = 0;
                return;
            }

            const customReps: number | undefined = reproductions[date];
            const duration = getArtDuration(sdArt, { artKey });

            if (customReps === undefined) {
                if (seconds[sd_art_date_id] && type === 'current') {
                    inner[sd_art_date_id] = seconds[sd_art_date_id].current;
                    return;
                }
                inner[sd_art_date_id] = (sdArt.sale_value || 0) * duration;

                return;
            }

            inner[sd_art_date_id] = customReps * duration;
            response[date] = inner;
        });

        return response;
    }
}
