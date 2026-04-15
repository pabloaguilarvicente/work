import { NgClass, NgStyle } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import {
    ConfigurationArt,
    Dimension,
    ScreenPosition,
} from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { UnitDeviceDisplay } from '@shared/models/unit-device-display.model';
import { isNil, isNull } from 'lodash-es';

@Component({
    selector: 'app-configurations',
    templateUrl: './configurations.component.html',
    imports: [
        NgClass,
        NgStyle,
        MatSlideToggleModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class ConfigurationsComponent implements OnChanges {
    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row.name + (row.media_id ? ` (${row.media_id})` : ''),
            captions: (row) => {
                let caption = '';
                if (row?.advertiser?.name) caption += row.advertiser.name;
                if (row?.advertiser?.name && row?.campaign?.name) caption += ' - ';
                if (row?.campaign?.name) caption += row.campaign.name;
                return caption;
            },
            settings: {
                image: { value: 'path' },
            },
        },
        serviceParams: {
            route: 'arts',
            params: {
                sort: { created_at: SortDirection.DESC },
                fields: ['id', 'media_id', 'name', 'path', 'advertiser.name', 'campaign.name'],
                contains: { fields: ['media_id', 'name'] },
            },
        },
        dataSource: [],
    };

    @Input() configurationFormGroup!: FormGroup;
    @Input() fastPositionPlayerControl!: FormControl;
    @Input() personalizeScreenPositionControl!: FormControl;
    @Input() selectedDisplay?: UnitDeviceDisplay;
    @Input() schedule!: Schedule;
    @Input() configurationArt?: ConfigurationArt;

    ngOnChanges(changes: SimpleChanges): void {
        if ('configurationArt' in changes) {
            this.setArtDataSource();
        }

        if ('selectedDisplay' in changes) {
            this.calculateFastPosition();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setArtDataSource(): void {
        if (!this.configurationArt) return;

        this.artsSelectorConfig.dataSource = [this.configurationArt];
    }

    private calculateFastPosition(): void {
        if (!this.selectedDisplay) return;

        // If the player is fullscreen
        if (
            this.configurationFormGroup.get('screen_position.x')?.value === 0 &&
            this.configurationFormGroup.get('screen_position.y')?.value === 0 &&
            this.configurationFormGroup.get('dimension.width')?.value === this.selectedDisplay.width &&
            this.configurationFormGroup.get('dimension.height')?.value === this.selectedDisplay.height
        ) {
            this.fastPositionPlayerControl.setValue('fullscreen');
            this.personalizeScreenPositionControl.setValue(false);
            this.updateScreenPositionStatus();
            return;
        }

        // If the player is in a fast position
        for (const position in this.fastPlayerPositions) {
            const fastPosition = this.fastPlayerPositions[position];

            if (
                fastPosition.x === this.configurationFormGroup.get('screen_position.x')?.value &&
                fastPosition.y === this.configurationFormGroup.get('screen_position.y')?.value
            ) {
                this.fastPositionPlayerControl.setValue(position);
                return;
            }
        }

        // If the player is in a personalized position
        if (
            !isNil(this.configurationFormGroup.get('screen_position.x')?.value) &&
            !isNil(this.configurationFormGroup.get('screen_position.y')?.value)
        ) {
            this.personalizeScreenPositionControl.setValue(true);
            this.onPersonalizeSelectChange();
        }
    }

    private updateScreenPositionStatus(): void {
        if (this.personalizeScreenPositionControl.value) {
            this.configurationFormGroup.get('screen_position')?.enable();
        } else {
            this.configurationFormGroup.get('screen_position')?.disable();
        }
    }

    private setFastPlayerPositions(): void {
        const fastPosition = this.fastPositionPlayerControl.value;

        if (!fastPosition || !this.selectedDisplay) return;

        const position: ScreenPosition = this.fastPlayerPositions[fastPosition ?? 'fullscreen'];

        this.configurationFormGroup.get('screen_position.x')?.setValue(position.x);
        this.configurationFormGroup.get('screen_position.y')?.setValue(position.y);

        this.configurationFormGroup.get('screen_position.x')?.markAsDirty();
        this.configurationFormGroup.get('screen_position.y')?.markAsDirty();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get fastPositionPlayerControlRequired(): boolean {
        return this.fastPositionPlayerControl.hasValidator(Validators.required);
    }

    public get screenPositionIsInvalid(): boolean {
        const screenPosition = this.configurationFormGroup.get('screen_position')?.value;

        if (!screenPosition) return false;

        return (
            screenPosition.x < 0 ||
            screenPosition.y < 0 ||
            screenPosition.x > this.maxPlayerPosition.x ||
            screenPosition.y > this.maxPlayerPosition.y
        );
    }

    public get fastPlayerPositions(): Record<string, ScreenPosition> {
        const positions: Record<string, ScreenPosition> = {
            upper_left: { x: 0, y: 0 },
            lower_left: {
                x: 0,
                y:
                    (this.selectedDisplay ? this.selectedDisplay.height : 0) -
                    (this.configurationFormGroup.get('dimension.height')?.value ?? 0),
            },
            upper_right: {
                x:
                    (this.selectedDisplay ? this.selectedDisplay.width : 0) -
                    (this.configurationFormGroup.get('dimension.width')?.value ?? 0),
                y: 0,
            },
            lower_right: {
                x:
                    (this.selectedDisplay ? this.selectedDisplay.width : 0) -
                    (this.configurationFormGroup.get('dimension.width')?.value ?? 0),
                y:
                    (this.selectedDisplay ? this.selectedDisplay.height : 0) -
                    (this.configurationFormGroup.get('dimension.height')?.value ?? 0),
            },
            fullscreen: { x: 0, y: 0 },
        };

        return positions;
    }

    public get screenDimensions(): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        const containerWidth = 100;
        const containerHeight = 100;

        if (!this.selectedDisplay) return dimension;

        const sourceWidth = this.selectedDisplay.width;
        const sourceHeight = this.selectedDisplay.height;

        if (sourceWidth > sourceHeight) {
            dimension.width = containerWidth;
            dimension.height = (sourceHeight * containerHeight) / sourceWidth;
        } else if (sourceWidth < sourceHeight) {
            dimension.width = (sourceWidth * containerWidth) / sourceHeight;
            dimension.height = containerHeight;
        } else {
            dimension.width = containerWidth;
            dimension.height = containerHeight;
        }

        return dimension;
    }

    public get playerDimensions(): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };

        if (!this.selectedDisplay) return dimension;

        const containerWidth = this.screenDimensions.width;
        const containerHeight = this.screenDimensions.height;

        const sourceWidth = this.configurationFormGroup.get('dimension.width')?.value ?? 0;
        const sourceHeight = this.configurationFormGroup.get('dimension.height')?.value ?? 0;

        const referenceWidth = this.selectedDisplay.width;
        const referenceHeight = this.selectedDisplay.height;

        dimension.width = (sourceWidth * containerWidth) / referenceWidth;
        dimension.height = (sourceHeight * containerHeight) / referenceHeight;

        return dimension;
    }

    public get playerPosition(): ScreenPosition {
        const position: ScreenPosition = { x: 0, y: 0 };

        if (!this.selectedDisplay) return position;

        const containerWidth = this.screenDimensions.width;
        const containerHeight = this.screenDimensions.height;

        const sourceWidth = this.configurationFormGroup.get('screen_position.x')?.value ?? 0;
        const sourceHeight = this.configurationFormGroup.get('screen_position.y')?.value ?? 0;

        const referenceWidth = this.selectedDisplay.width;
        const referenceHeight = this.selectedDisplay.height;

        position.x = (sourceWidth * containerWidth) / referenceWidth;
        position.y = (sourceHeight * containerHeight) / referenceHeight;

        return position;
    }

    public get maxPlayerPosition(): ScreenPosition {
        const position: ScreenPosition = { x: 0, y: 0 };

        if (!this.selectedDisplay) return position;

        position.x = this.selectedDisplay.width - (this.configurationFormGroup.get('dimension.width')?.value ?? 0);
        position.y = this.selectedDisplay.height - (this.configurationFormGroup.get('dimension.height')?.value ?? 0);

        return position;
    }

    public setFastPosition(fastPosition: string): void {
        this.fastPositionPlayerControl.setValue(fastPosition);
        this.personalizeScreenPositionControl.setValue(false);

        this.updateScreenPositionStatus();

        if (this.selectedDisplay) {
            if (fastPosition === 'fullscreen') {
                this.configurationFormGroup.get('dimension.width')?.setValue(this.selectedDisplay.width);
                this.configurationFormGroup.get('dimension.height')?.setValue(this.selectedDisplay.height);
            } else {
                const dimensions = this.configurationFormGroup.get('dimension')?.value;

                if (
                    (isNull(dimensions.width) && isNull(dimensions.height)) ||
                    (dimensions.width === this.selectedDisplay.width &&
                        dimensions.height === this.selectedDisplay.height)
                ) {
                    this.configurationFormGroup.get('dimension.width')?.setValue(this.selectedDisplay.width / 2);
                    this.configurationFormGroup.get('dimension.height')?.setValue(this.selectedDisplay.height / 2);
                }
            }
        }

        this.setFastPlayerPositions();
    }

    public onPlayerDimensionsChange(): void {
        const fastPosition = this.fastPositionPlayerControl.value;

        if (fastPosition === 'fullscreen') {
            this.fastPositionPlayerControl.setValue(null);
        }

        this.setFastPlayerPositions();
    }

    public onPersonalizeSelectChange(): void {
        if (this.personalizeScreenPositionControl.value) {
            this.fastPositionPlayerControl.setValue(null);
            this.fastPositionPlayerControl.disable();
            this.fastPositionPlayerControl.clearValidators();
            this.fastPositionPlayerControl.updateValueAndValidity();
        } else {
            this.fastPositionPlayerControl.enable();
            this.fastPositionPlayerControl.addValidators(Validators.required);
            this.fastPositionPlayerControl.updateValueAndValidity();
        }

        this.updateScreenPositionStatus();
    }
}
