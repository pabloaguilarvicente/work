/* eslint-disable @typescript-eslint/no-unused-vars */
import { Component, input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ArtCustomDurationService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/art-custom-duration/art-custom-duration.service';
import {
    OpportunityFaceArtDates,
    OpportunityFacesWithArts,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import {
    ART_TYPES_WITH_IMMUTABLE_DURATION,
    childrenAreInmutable,
    getHigherDuration,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { SDFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { TranslateModule } from '@ngx-translate/core';
import { isEqual } from 'lodash';
import { debounceTime, filter, map, pairwise, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunities-art-custom-duration',
    imports: [MatFormFieldModule, TranslateModule, ReactiveFormsModule, MatTooltipModule, MatInputModule],
    templateUrl: './art-custom-duration.component.html',
})
export class ArtCustomDurationComponent implements OnChanges, OnDestroy {
    public formGroup: FormGroup = new FormGroup({});

    public readonly disabled = input<boolean>(false);
    public readonly loading = input<boolean>(false);
    public readonly row = input<OpportunityFacesWithArts>();

    private trackEnabledFormControls: string[] = [];
    private onDestroy = new Subject<void>();

    protected whenEmptyFormControl = new FormControl({
        value: 0,
        disabled: true,
    });

    constructor(
        private salesDistribution: SalesDistributionService,
        private artCustomDuration: ArtCustomDurationService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['row']?.currentValue || changes['disabled']?.currentValue) {
            this.onRowChanges(!isEqual(changes['row']?.previousValue?.arts, changes['row']?.currentValue?.arts));
        }

        if (changes['loading']) {
            this.saveDisabled(changes['loading']?.currentValue);
        }
    }

    private onRowChanges(artsHasChange: boolean) {
        if (this.row()?.arts?.length === 0) {
            this.whenEmptyFormControl.setValue(this.row()?.face.setting.arts_minimum_duration ?? 0);
            return;
        }

        const higherDuration = getHigherDuration(this.row()?.arts, 'art_temporary');

        this.formGroup = this.toFormGroup(this.row()?.arts ?? [], higherDuration);

        if (!artsHasChange) return;
        this.saveCurrentDurations();
    }

    private toFormGroup(arts: OpportunityFaceArtDates[], higherDuration: number | null): FormGroup {
        const formGroup = new FormGroup({});
        arts.forEach((art) => {
            if (
                ART_TYPES_WITH_IMMUTABLE_DURATION.includes(art.art_temporary.type) ||
                childrenAreInmutable(art.date.children)
            ) {
                const durt = this.computeDuration(art);

                const formControl = new FormControl<number>(
                    {
                        value: durt,
                        disabled: true,
                    },
                    [Validators.required, Validators.min(1)]
                );

                formGroup.setControl(art.date.id.toString(), formControl);
                return;
            }

            const duration = art.duration ?? higherDuration ?? this.row()?.face.setting.arts_minimum_duration ?? 10;

            const formControl = new FormControl<number>(duration, [
                Validators.required,
                Validators.min(this.row()?.face.setting.arts_minimum_duration ?? 1),
            ]);

            this.addListener(art, formControl);
            formGroup.setControl(art.date.id.toString(), formControl);
        });
        return formGroup;
    }

    private saveCurrentDurations() {
        if (this.row()?.arts && this.row()!.arts!.length > 0) {
            this.artCustomDuration.addFaceArtDurations(this.row()!.id, this.row()!.arts!);
        }
    }

    private saveDisabled(condition: boolean) {
        if (condition) {
            Object.keys(this.formGroup.controls).forEach((control) => {
                if (this.formGroup.get(control)?.enabled) {
                    this.trackEnabledFormControls.push(control);
                }
            });

            this.formGroup.disable();
        } else {
            this.trackEnabledFormControls.forEach((control) => {
                this.formGroup.get(control)?.enable();
            });
            this.trackEnabledFormControls = [];
        }
    }

    private computeDuration(art: OpportunityFaceArtDates): number {
        if (art.duration) return art.duration;

        if (ART_TYPES_WITH_IMMUTABLE_DURATION.includes(art.art_temporary.type))
            return Number(art.art_temporary.duration);
        return this.row()?.face.setting.arts_minimum_duration ?? 0;
    }

    public getArtMinimumDurationTooltip(art: OpportunityFaceArtDates): string {
        if (ART_TYPES_WITH_IMMUTABLE_DURATION.includes(art.art_temporary.type)) {
            return 'arts_minimum_duration.no_modifiable_arts';
        }

        if (
            art.date.children &&
            art.date.children.every((child) => ART_TYPES_WITH_IMMUTABLE_DURATION.includes(child.art_temporary.type))
        ) {
            return 'arts_minimum_duration.no_modifiable_arts';
        }

        return '';
    }

    private addListener(art: SDFaceArtDates, formControl: FormControl) {
        if (!this.row()) return;

        formControl.valueChanges
            .pipe(
                debounceTime(250),
                takeUntil(this.onDestroy),
                pairwise(),
                filter(([prev, next]) => prev !== next),
                map(([_, next]) => next)
            )
            .subscribe((value) => {
                if (!this.row()) return;

                this.salesDistribution.onUpdateArtDuration(this.row()!.id, this.row()!, art, value);

                this.artCustomDuration.addChanges({
                    sd_face_id: this.row()!.id,
                    sd_art_date_id: art.date.id,
                    duration: Number(value),
                });

                this.artCustomDuration.invalid = formControl.invalid;
            });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }
}
