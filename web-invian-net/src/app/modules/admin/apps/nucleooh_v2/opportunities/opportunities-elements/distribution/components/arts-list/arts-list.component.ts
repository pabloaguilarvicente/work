/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, input, signal } from '@angular/core';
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
import { OpportunityArtDates } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { ArtCustomDurationService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import { ArtsManagerService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/arts-list/arts-manager.service';
import {
    ArtDatesSelector,
    OpportunityFaceArtDates,
    OpportunityFacesWithArts,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { OpportunityLockedFaceType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import {
    ART_TYPES_WITH_IMMUTABLE_DURATION,
    childrenAreInmutable,
    parseArtDurations,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { computeDuration } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-calculation.model';
import {
    SDError,
    SDSaleValueData,
    TOTAL_KEY,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ArtSetup } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { cloneDeep, isArray, isEqual, mapValues, set } from 'lodash';
import { debounceTime } from 'rxjs';

@Component({
    selector: 'opportunities-distribution-arts-list',
    templateUrl: './arts-list.component.html',
    imports: [
        NgTemplateOutlet,
        MatIconModule,
        MatTooltipModule,
        FormsModule,
        ReactiveFormsModule,
        MatChipsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianOverlayTextDirective,
        InvianSelectorWithPreviewComponent,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        MatButtonModule,
    ],
})
export class DistributionArtsListComponent implements OnInit {
    // Inputs
    public row = input.required<OpportunityFacesWithArts>();
    public saleType = input<FaceSaleType>(FaceSaleType.SLOT);
    public artSetup = input<ArtSetup>(ArtSetup.AUTOMATIC);
    public opportunitySettings = input.required<OpportunitySettings>();
    public opportunity = input.required<Opportunity>();
    public loading = input(false);
    public facesDistribution = input.required<Map<number, OpportunityFaceArtDates[]>>();
    public recommendedMessages = input.required<Record<number, Record<number, SDSaleValueData> | undefined>>();

    // Public properties
    public missingArtsFromFaceMap: Map<number, OpportunityArtDates[]> | null = null;
    public previzualitationConfig: PrevizualitationConfig = {
        imageProperties: {
            id: 'art_temporary.id',
            path: 'art_temporary.path',
            type: 'art_temporary.type',
            alt: (data: any) => data.art_temporary.name,
            artServiceType: 'temporary_v2',
        },
        dataSourceSearchFields: ['art_temporary.name'],
    };
    protected artList = computed(() => {
        return this.row().arts?.map((art) => {
            return {
                ...art,
                tooltip: this.getArtTooltip(art, this.customDuration()),
            };
        });
    });

    // Private properties
    private customDuration = signal<Record<string, number>>({});

    /**
     * Constructor
     */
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
     * @param art : OpportunityFaceArtDates - The art to get the duration
     * @returns Formmatted string with the duration in seconds
     */
    public getArtTooltip(art: OpportunityFaceArtDates, customDuration: Record<string, number>): string {
        if (this.row().face.type_element === 'static') {
            return art.art_temporary.name;
        }

        const name = art.art_temporary.name;

        if (art.art_temporary.type === 'image' || art.art_temporary.type === 'html') {
            const seconds = customDuration[art.date.id + ''] ?? art.duration ?? art.art_temporary.duration;

            return `${name} | ${Number(seconds)} s`;
        }

        return `${name} | ${art.art_temporary.duration} s`;
    }

    /**
     * Remove art from the face and add it to the missingArtsFromFaces map
     * @param opportunityFace : OpportunityDistribution - The distribution to be expanded
     * @param opportunityFaceArtDate : OpportunityFaceArtDate - The art to be removed from the face
     */
    public onRemoveArt(
        opportunityFace: OpportunityFacesWithArts,
        opportunityFaceArtDate: OpportunityFaceArtDates
    ): OpportunityFaceArtDates[] {
        if (!this.opportunity()) return opportunityFace.arts ?? [];

        const result = this.artsManagerService.unassignArtFromFace(opportunityFace, opportunityFaceArtDate);

        if (!result) return opportunityFace.arts ?? [];

        this.distributionSales.replaceFaceController(opportunityFace, result);

        return result;
    }

    /**
     *
     */
    private artDatesSelector2OpportunityFaceArtDates(
        artDateSelector: OpportunityArtDates,
        row: OpportunityFacesWithArts,
        faceDistribution: Map<number, OpportunityFaceArtDates[]>
    ): OpportunityFaceArtDates {
        // Check if the art is already in the distribution. This means that the art is already assigned to the face and it was
        // removed only in the frontend
        const artInCurrentDistribution = faceDistribution
            .get(row.id)
            ?.find((art) => art.date.id === artDateSelector.id);
        return {
            art_temporary: {
                ...artDateSelector.art_temporary,
                duration: Number(artDateSelector.art_temporary.duration) || 0,
            },
            date: artDateSelector,
            opportunity: {
                art: {
                    id: artDateSelector.art_temporary.opportunities_arts_id,
                    type: artDateSelector.art_temporary.type === 'image' ? 'mixed' : 'digital',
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
                artDateSelector.art_temporary.type,
                artDateSelector.art_temporary.duration,
                this.customDuration()[artDateSelector.id + ''] ?? row.face.setting.arts_minimum_duration
            ),
        } as OpportunityFaceArtDates;
    }

    public getCmsFormGroup(faceId: number): FormGroup | undefined {
        return this.distributionSales.getFaceController(faceId);
    }

    /**
     * @Refactor MOVE
     * @param row : OpportunityFacesWithArts - The row to compute the previewer config
     * @returns
     */
    public computePreviewerConfig(row: OpportunityFacesWithArts): PrevizualitationConfig {
        const blueprint = cloneDeep(this.previzualitationConfig);
        if (row.face.type_element === 'static') {
            set(blueprint, 'disabled', (data: OpportunityArtDates) => {
                return data.art_temporary.type !== 'image';
            });

            set(blueprint, 'tooltip', (data: OpportunityArtDates) => {
                return data.art_temporary.type !== 'image' ? 'campaigns.invalid_art' : '';
            });
        }

        if (row.face.type_element === 'digital') {
            set(blueprint, 'disabled', (data: OpportunityArtDates) => {
                const checkDuration =
                    ART_TYPES_WITH_IMMUTABLE_DURATION.includes(data.art_temporary.type) ||
                    childrenAreInmutable(data.children);
                return checkDuration && data.art_temporary.duration < (row.face.setting.arts_minimum_duration || 0);
            });

            const tooltip = (data: OpportunityArtDates) =>
                this.translationService.instant('arts_minimum_duration.is_lower', {
                    value: data.art_temporary.name,
                });

            set(blueprint, 'tooltip', (data: OpportunityArtDates) => {
                const checkDuration =
                    ART_TYPES_WITH_IMMUTABLE_DURATION.includes(data.art_temporary.type) ||
                    childrenAreInmutable(data.children);
                return checkDuration && data.art_temporary.duration < (row.face.setting.arts_minimum_duration || 0)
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
    public onAddArts(event: ArtDatesSelector | ArtDatesSelector[], row: OpportunityFacesWithArts): boolean {
        const arrayEvent = isArray(event) ? event : [event];

        const newArts: OpportunityFaceArtDates[] = arrayEvent
            .filter(
                (ev) => this.artsManagerService.assignationRules(row, ev.id, ev.art_temporary, ev.children) === null
            )
            .map((ev) => this.artDatesSelector2OpportunityFaceArtDates(ev, row, this.facesDistribution()));

        if (newArts.length === 0) return false;

        const { original, added } = parseArtDurations(
            {
                original: [...(row.arts ?? [])],
                added: newArts,
            },
            'art_temporary',
            row.face.setting.arts_minimum_duration
        );

        // Se obtiene el tipo de bloqueo de caras de la oportunidad
        const faces_lock_type = this.opportunity().type.options.faces_lock_type!;

        try {
            if (row.face.type_element !== 'static') {
                this.distributionSales.replaceFaceController(row, [...original, ...added], faces_lock_type);
            }

            this.artsManagerService.assignArtToFace(row, added as OpportunityFaceArtDates[]);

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
     * @param param : { editable: boolean; row: OpportunityDistribution; dataSource: OpportunityDistribution[]; } - Object with the row,
     * editable and dataSource
     * @returns string - The tooltip to be displayed
     */
    public getAddTooltip(row: OpportunityFacesWithArts): string {
        // Si la distribución no es editable o está cargando
        if (!this.opportunitySettings().editable.distribution || this.loading()) {
            return 'campaigns.is_in_progress';
        }

        // Si la cara es de tipo estático y tiene artes asignados
        if (row.face.type_element === 'static' && row.arts && row.arts.length > 0) {
            return 'campaigns.is_static';
        }

        // Si no hay mas artes disponibles para asignar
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

        // Si la cara no tiene disponibilidad futura
        if (
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].value === 0 &&
            this.distributionSales.getFaceController(row.id)?.controls[TOTAL_KEY].disabled
        ) {
            // Si el tipo de bloqueo de caras es PRIORITY_DEAL, se permite agregar
            if (this.opportunity().type.options.faces_lock_type === OpportunityLockedFaceType.PRIORITY_DEAL) {
                return 'add';
            }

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
