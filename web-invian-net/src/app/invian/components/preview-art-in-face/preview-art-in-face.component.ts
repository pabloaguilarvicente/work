import { NgClass } from '@angular/common';
import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { ImageSizes } from '@invian/pipes/images/images.models';
import { Measure, transformMeasure2Pixels } from '@modules/admin/settings/inventory/measures/measures.model';

@Component({
    selector: 'invian-preview-art-in-face',
    templateUrl: './preview-art-in-face.component.html',
    imports: [NgClass, MatTooltipModule, InvianMediaFilesComponent],
})
export class InvianPreviewArtInFaceComponent implements OnInit {
    @ViewChild(InvianMediaFilesComponent, { static: true }) mediaFile!: InvianMediaFilesComponent;

    widthPx!: number;
    heightPx!: number;

    size = ImageSizes.s;

    @Input() objectFit: 'cover' | 'contain' = 'contain';
    @Input() imgUrl!: string;
    @Input() truncateArtName = false;
    @Input() artName?: string;
    @Input() staticMeasure = false;
    @Input() measure!: Pick<Measure, 'id' | 'width' | 'height' | 'unit'>;
    @Input() measureBase = 300;

    ngOnInit(): void {
        this.size = this.computeSize();

        const measure = transformMeasure2Pixels(this.measure, this.measureBase);
        this.widthPx = measure.width || this.measureBase;
        this.heightPx = measure.height || this.measureBase;
    }

    private computeSize(): ImageSizes {
        if (this.staticMeasure) {
            return this.size;
        }

        if (this.widthPx > 0 && this.widthPx < 200) {
            return ImageSizes.s;
        } else if (this.widthPx >= 200 && this.widthPx < 400) {
            return ImageSizes.m;
        } else if (this.widthPx >= 400 && this.widthPx < 600) {
            return ImageSizes.l;
        } else if (this.widthPx >= 600 && this.widthPx < 800) {
            return ImageSizes.xl;
        }

        return ImageSizes.s;
    }
}
