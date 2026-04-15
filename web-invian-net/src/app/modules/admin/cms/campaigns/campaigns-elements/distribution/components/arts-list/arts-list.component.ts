/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, OnInit, signal } from '@angular/core';
import { FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PrevizualitationConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianSelectorWithPreviewComponent } from '@invian/components/selector-with-preview/selector-with-preview.component';
import { InvianOverlayTextDirective } from '@invian/directives/overlay-text/overlay-text.directive';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    CampaignArt,
    CampaignArtDates,
} from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { ArtCustomDurationService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import {
    ART_TYPES_WITH_IMMUTABLE_DURATION,
    childrenAreInmutable,
    parseArtDurations,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { ArtsManagerService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-manager.service';
import {
    ArtDatesSelector,
    CampaignFaceArtDates,
    CampaignFacesWithArts,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { computeDuration } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-calculation.model';
import {
    SDError,
    SDSaleValueData,
    TOTAL_KEY,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ArtSetup, Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { cloneDeep, isArray, isEqual, mapValues, set } from 'lodash';
import { debounceTime } from 'rxjs';

@Component({
    selector: 'campaigns-distribution-arts-list',
    imports: [
        TranslateModule,
        FormsModule,
        ReactiveFormsModule,
        MatChipsModule,
        MatIconModule,
        NgTemplateOutlet,
        MatTooltipModule,
        MatFormFieldModule,
        MatInputModule,
        InvianOverlayTextDirective,
        InvianSelectorWithPreviewComponent,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        MatButtonModule,
    ],
    templateUrl: './arts-list.component.html',
})
export class DistributionArtsListComponent implements OnInit {
    public row = input.required<CampaignFacesWithArts>();
    public saleType = input<FaceSaleType>(FaceSaleType.SLOT);
    public artSetup = input<ArtSetup>(ArtSetup.AUTOMATIC);
    public campaignSettings = input.required<CampaignSettings>();
    public campaign = input.required<Campaign>();
    public loading = input(false);
    public facesDistribution = input.required<Map<number, CampaignFaceArtDates[]>>();

    public recommendedMessages = input.required<Record<number, Record<number, SDSaleValueData> | undefined>>();

    public previzualitationConfig: PrevizualitationConfig = {
        imageProperties: {
            id: 'art.id',
            path: 'art.path',
            type: 'art.type',
            alt: (data: any) => data.art.name,
            artServiceType: 'art',
        },
        dataSourceSearchFields: ['art.name', 'art.media_id'],
    };

    public missingArtsFromFaceMap: Map<number, CampaignArtDates[]> | null = null;
    private customDuration = signal<Record<string, number>>({});

    protected artList = computed(() => {
        return this.row().arts?.map((art) => {
            return {
                ...art,
                tooltip: this.getArtTooltip(art, this.customDuration()),
            };
        });
    });

    constructor(
        private distributionSales: SalesDistributionService,
        private translationService: TranslateService,
        private artsManagerService: ArtsManagerService,
        private invianMessages: InvianMessagesService,
        private artCustomDurationService: ArtCustomDurationService
    ) {}

    ngOnInit(): void {
        this.artsManagerService.onMapChanges.subscribe((map) => {
            this.missingArtsFromFaceMap = map;
        });

        this.artCustomDurationService.customDurationStore.pipe(debounceTime(100)).subscribe((duration) => {
            if (isEqual(this.customDuration(), duration[this.row().id])) return;
            this.customDuration.update((previous) => {
                const value = duration[this.row().id];
                const addedValue = mapValues(value, (v) => v.current);
                return { ...previous, ...addedValue };
            });
        });
    }

    /**
     * Renders the art duration depending on the art type
     * @param art : CampaignFaceArtDates - The art to get the duration
     * @returns Formmatted string with the duration in seconds
     */
    public getArtTooltip(art: CampaignFaceArtDates, customDuration: Record<string, number>): string {
        if (this.row().face.type_element === 'static') {
            return `${art.art.name} (${art.art.media_id})`;
        }

        const name = art.art.name;

        if (art.art.type === 'image' || art.art.type === 'html') {
            const seconds = customDuration[art.date.id + ''] ?? art.duration ?? art.art.duration;

            return `${name} (${art.art.media_id}) | ${Number(seconds)} s`;
        }

        return `${name} (${art.art.media_id}) | ${art.art.duration} s`;
    }

    /**
     * Remove art from the face and add it to the missingArtsFromFaces map
     * @param campaignFace : CampaignDistribution - The distribution to be expanded
     * @param campaignFaceArtDate : CampaignFaceArtDate - The art to be removed from the face
     */
    public onRemoveArt(
        campaignFace: CampaignFacesWithArts,
        campaignFaceArtDate: CampaignFaceArtDates
    ): CampaignFaceArtDates[] {
        if (!this.campaign()) return campaignFace.arts ?? [];

        const result = this.artsManagerService.unassignArtFromFace(campaignFace, campaignFaceArtDate);

        if (!result) return campaignFace.arts ?? [];

        this.distributionSales.replaceFaceController(campaignFace, result);

        return result;
    }

    /**
     *
     */
    private artDatesSelector2CampaignFaceArtDates(
        artDateSelector: CampaignArtDates,
        row: CampaignFacesWithArts,
        faceDistribution: Map<number, CampaignFaceArtDates[]>
    ): CampaignFaceArtDates {
        // Check if the art is already in the distribution. This means that the art is already assigned to the face and it was
        // removed only in the frontend
        const artInCurrentDistribution = faceDistribution
            .get(row.id)
            ?.find((art) => art.date.id === artDateSelector.id);
        return {
            art: {
                ...artDateSelector.art,
                duration: Number(artDateSelector.art.duration) || 0,
            },
            date: artDateSelector,
            campaign: {
                art: {
                    id: artDateSelector.art.campaigns_arts_id,
                    type: artDateSelector.art.type === 'image' ? 'mixed' : 'digital',
                },
                face: {
                    id: row.id,
                    is_digital: row.face.type_element === 'digital',
                },
            },
            sale_value:
                row.face.type_element === 'digital'
                    ? this.distributionSales.getArtValueInReproductions(row.id, artDateSelector.id)
                    : 1,
            id: artInCurrentDistribution?.id ?? undefined,
            duration: computeDuration(
                artDateSelector.art.type,
                artDateSelector.art.duration,
                this.customDuration()[artDateSelector.id + ''] ?? row.face.setting.arts_minimum_duration
            ),
        } as CampaignFaceArtDates;
    }

    public getCmsFormGroup(faceId: number): FormGroup | undefined {
        return this.distributionSales.getFaceController(faceId);
    }

    /**
     * @Refactor MOVE
     * @param row : CampaignFacesWithArts - The row to compute the previewer config
     * @returns
     */
    public computePreviewerConfig(row: CampaignFacesWithArts): PrevizualitationConfig {
        const blueprint = cloneDeep(this.previzualitationConfig);
        if (row.face.type_element === 'static') {
            set(blueprint, 'disabled', (data: CampaignArtDates) => {
                return data.art.type !== 'image';
            });

            set(blueprint, 'tooltip', (data: CampaignArtDates) => {
                return data.art.type !== 'image' ? 'campaigns.invalid_art' : '';
            });
        }

        if (row.face.type_element === 'digital') {
            set(blueprint, 'disabled', (data: CampaignArtDates) => {
                const checkDuration =
                    ART_TYPES_WITH_IMMUTABLE_DURATION.includes(data.art.type) || childrenAreInmutable(data.children);
                return checkDuration && data.art.duration < (row.face.setting.arts_minimum_duration || 0);
            });

            const tooltip = (data: CampaignArt) =>
                this.translationService.instant('arts_minimum_duration.is_lower', {
                    value: data.art.name,
                });

            set(blueprint, 'tooltip', (data: CampaignArtDates) => {
                const checkDuration =
                    ART_TYPES_WITH_IMMUTABLE_DURATION.includes(data.art.type) || childrenAreInmutable(data.children);
                return checkDuration && data.art.duration < (row.face.setting.arts_minimum_duration || 0)
                    ? tooltip(data)
                    : '';
            });
        }

        return blueprint;
    }

    /**
     * Assign the selected arts to the selected face
     * @param event : ArtDatesSelector[] - Array of arts selected
     * @param distributionId : number - Id of the data source
     */
    public onAddArts(event: ArtDatesSelector | ArtDatesSelector[], row: CampaignFacesWithArts): boolean {
        const arrayEvent = isArray(event) ? event : [event];

        const newArts: CampaignFaceArtDates[] = arrayEvent
            .filter((ev) => this.artsManagerService.assignationRules(row, ev.id, ev.art, ev.children) === null)
            .map((ev) => this.artDatesSelector2CampaignFaceArtDates(ev, row, this.facesDistribution()));

        if (newArts.length === 0) return false;

        const { original, added } = parseArtDurations(
            {
                original: [...(row.arts ?? [])],
                added: newArts,
            },
            'art',
            row.face.setting.arts_minimum_duration
        );

        try {
            if (row.face.type_element !== 'static') {
                this.distributionSales.replaceFaceController(row, [...original, ...added]);
            }

            this.artsManagerService.assignArtToFace(row, added as CampaignFaceArtDates[]);

            return true;
        } catch (e: unknown) {
            if (e instanceof SDError) {
                this.invianMessages.error(
                    this.translationService.instant('distribution.sale_value_is_not_enough', {
                        type: e.data.type,
                        length: e.data.length,
                    })
                );
            }
            return false;
        }
    }

    /**
     * Compute the correct tooltip to be displayed on the add button
     * @param param : { editable: boolean; row: CampaignDistribution; dataSource: CampaignDistribution[]; } - Object with the row,
     * editable and dataSource
     * @returns string - The tooltip to be displayed
     */
    public getAddTooltip(row: CampaignFacesWithArts): string {
        if (!this.campaignSettings().editable.distribution || this.loading()) {
            return 'campaigns.is_in_progress';
        }

        if (row.face.type_element === 'static' && row.arts && row.arts.length > 0) {
            return 'campaigns.is_static';
        }

        if ((this.missingArtsFromFaceMap?.get(row.id) ?? []).length === 0) {
            return 'campaigns.no_arts_to_assign';
        }

        if (
            row.arts &&
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value / row.arts.length <=
                this.distributionSales.getMinValue()
        ) {
            return this.translationService.instant('distribution.sale_value_is_not_enough', {
                type: this.translationService.instant(this.saleType() + '.label'),
                length: this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value,
            });
        }

        if (
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value === 0 &&
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].disabled
        ) {
            return 'availability.no_future_availability';
        }

        if (row.face.type_element === 'digital' && !row.face.setting.arts_minimum_duration) {
            return 'arts_minimum_duration.not_defined';
        }

        if (
            row.face.type_element === 'digital' &&
            Math.round(86400 / (row.face.setting.arts_minimum_duration * row.face.setting!.guaranteed_reproductions)) <
                1
        ) {
            return 'advertisers.equal_to_zero';
        }

        return 'add';
    }
}
