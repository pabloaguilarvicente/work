/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    ChangeDetectionStrategy,
    Component,
    EventEmitter,
    Input,
    OnChanges,
    Output,
    SimpleChanges,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianOverlayTextDirective } from '@invian/directives/overlay-text/overlay-text.directive';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { fixSaleValue } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-calculation.model';
import {
    SDFaceArtDates,
    SDFacesWithArts,
    SDSaleValueData,
    TOTAL_KEY,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ArtSetup } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { get, omit, sum, sumBy } from 'lodash';

@Component({
    selector: 'invian-distribution-total-input',
    templateUrl: './total-input.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianOverlayTextDirective,
        InvianNumbersPipe,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TotalInputComponent implements OnChanges {
    @Input() row!: SDFacesWithArts;
    @Input() parentFormGroup?: FormGroup;
    @Input() artKey: 'art' | 'art_temporary' = 'art';
    @Input() saleType: FaceSaleType = FaceSaleType.REPRODUCTION;
    @Input() artSetup: ArtSetup = ArtSetup.AUTOMATIC;
    @Input() secondsMessages: Record<string, Record<string, SDSaleValueData> | undefined> = {};

    @Output() openDialog = new EventEmitter<any>();

    protected TOTAL_KEY = TOTAL_KEY;
    /**
     * Indicates that some of the arts has a value below the recommended
     */
    protected isBelowRecommended = false;
    /**
     * Indicates that some of the arts has a value above the recommended
     */
    protected isAboveRecommended = false;
    /**
     * Indicates that some of the arts has a value above the maximum
     */
    protected isAboveMaximum = false;
    /**
     * Indicates that some of the arts has a value above the maximum available seconds
     */
    protected isAboveMaximumSeconds = false;

    protected tooltipMessageRecommended = '';
    protected tooltipMessageMax = '';
    protected recommendedSummed = 0;
    protected maxValue = 0;
    protected totalValue = 0;

    protected overlayMsg?: string;

    /**
     * Constructor
     */
    constructor(
        public distributionSales: SalesDistributionService,
        private translateService: TranslateService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['secondsMessages']?.currentValue) {
            const keyArts = this.secondsMessages[this.row.id] ?? {};

            const arts = Object.values(omit(keyArts, TOTAL_KEY));

            if (arts.length <= 0) return;

            this.isAboveMaximum = arts.some((art) => art.current > art.max);

            this.isAboveMaximumSeconds = this.checkIsAboveMaximumSeconds(keyArts);

            const artData = this.distributionSales.getArtData(this.row.id, this.saleType);
            this.overlayMsg = this.getOverlayMsg(keyArts, artData ?? {});
            if (!artData) return;

            this.handleSdSaleValueDataChange(artData);

            const current = sumBy(Object.values(artData), (art) => art.current ?? 0);

            this.isAboveRecommended = fixSaleValue(current, this.saleType) > this.recommendedSummed;
            this.isBelowRecommended = fixSaleValue(current, this.saleType) < this.recommendedSummed;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getOverlayMsg(keyArts: Record<string, SDSaleValueData>, artData: Record<string, SDSaleValueData>): string {
        const factor =
            keyArts[TOTAL_KEY]?.max / (keyArts[TOTAL_KEY]?.current || this.row.face.setting.arts_minimum_duration);

        const realSum = Object.values(artData).reduce((acc, value) => acc + value.current, 0);
        const total = realSum > 0 ? realSum + 1e-9 : 0;

        const prefix = this.translateService.instant('max.short') + ': ';

        const fixed = fixSaleValue(factor * (total || 1), this.saleType);

        return `${prefix}${fixed}`;
    }

    private checkIsAboveMaximumSeconds(keyArts: Record<string, SDSaleValueData>): boolean {
        const arts = Object.entries(keyArts).filter(([key]) => key !== TOTAL_KEY);
        if (arts.length === 0) return false;
        let max = arts[0][1].max;

        for (let i = 1; i < arts.length; i++) {
            const art = (this.row.arts ?? []).find((a) => {
                return a.date.id === Number(arts[i][0]);
            });

            if (!art) continue;
            max += art.duration ?? this.getArt(art)?.duration ?? 0;
        }

        return (
            sum(
                Object.entries(keyArts).map(([key, art]) => {
                    if (key === TOTAL_KEY) return 0;
                    return art.current;
                })
            ) > max
        );
    }

    private getArt(art: SDFaceArtDates) {
        return get(art, this.artKey);
    }

    private handleSdSaleValueDataChange(artData: Record<string, SDSaleValueData>) {
        let msg = this.translateService.instant('sale_value.recommended.title') + '\n';
        let recommendedSummed = 0;
        let msgMax = this.translateService.instant('sale_value.max.title') + '\n';
        let maxValue = 0;

        const arts = Object.values(artData);

        maxValue = Math.max(...arts.map((art) => art.max));

        const maxValueIndex = arts.findIndex((art) => art.max === maxValue);

        Object.entries(artData).forEach(([key, value], index) => {
            recommendedSummed += value.recommended;
            const art = (this.row.arts ?? []).find((a) => a.date.id === Number(key));
            if (!art) return;

            const name =
                (this.getArt(art)?.name ?? '').length > 16
                    ? `${this.getArt(art)?.name?.substring(0, 16)}...`
                    : this.getArt(art)?.name;

            msg += `${name}: ${fixSaleValue(value.recommended, this.saleType)} ${this.getTitle()} \n `;
            msgMax += `${name}: ${value.max} \n `;

            if (maxValueIndex !== index) {
                maxValue += this.distributionSales.getMinValue();
            }
        });

        this.totalValue = this.distributionSales.getTotalValue(this.row.face, this.row.id, this.row.arts);

        this.tooltipMessageRecommended = msg;

        this.recommendedSummed = fixSaleValue(recommendedSummed, this.saleType);

        this.tooltipMessageMax = msgMax;
        this.maxValue = maxValue;
    }

    private getTitle(): string {
        if (this.saleType === FaceSaleType.SCREEN_PERCENTAGE) {
            return '%';
        }
        return this.translateService.instant(this.saleType + '.label');
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getTooltip(): string {
        if (
            this.parentFormGroup?.controls[TOTAL_KEY].value === 0 &&
            this.parentFormGroup?.controls[TOTAL_KEY].disabled
        ) {
            return 'availability.no_future_availability';
        }

        if (this.parentFormGroup?.controls[TOTAL_KEY].disabled) {
            return 'cpm.face_no_arts';
        }

        return '';
    }
}
