import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { InvianPreviewArtInFaceComponent } from '@invian/components/preview-art-in-face/preview-art-in-face.component';
import { CampaignFacesWithArts } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'campaigns-distribution-preview-mode',
    standalone: true,
    imports: [InvianPreviewArtInFaceComponent, MatIconModule, TranslateModule],
    templateUrl: './preview-mode.component.html',
})
export class PreviewModeComponent {
    public loading = input<boolean>(true);
    public distribution = input<CampaignFacesWithArts[]>([]);
    public objectFit = input<'cover' | 'contain'>('contain');

    public isEmpty = computed(() => {
        return (
            this.distribution().length === 0 ||
            this.distribution().every((face) => !face.arts || face.arts.length === 0)
        );
    });
}
