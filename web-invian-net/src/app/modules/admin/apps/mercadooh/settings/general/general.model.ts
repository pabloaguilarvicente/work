import { Panel } from '@shared/models/panel.models';

export interface Platform {
    id?: number;
    name: string;
    title?: string;
    description?: string;
    domain: string;
    api_url: string;
    information_links: InformationLinks;
    analytics: Analytics;
    payment_gateway: PaymentGateway;
    filters: Filters;
    social_media: SocialMedia[];
    apps: App[];
    layout: Layout;
    limit: Limit;
    maps: Maps;
}

export interface InformationLinks {
    complaints_book_url?: string;
    terms_conditions_url?: string;
    privacy_policies_url?: string;
}

export interface Analytics {
    google?: string;
}

export interface PaymentGateway {
    method: string;
    client_id?: string;
    public_key?: string;
    access_token?: string;
    with_pix: boolean;
    choose_currency: boolean;
}

export interface Filters {
    cost_per_day: CostPerDay[];
    dimensions: Dimension[];
}

export interface CostPerDay {
    id: number;
    from: number | null;
    to: number | null;
}

export interface Dimension extends CostPerDay {
    name: string | null;
}

export interface SocialMedia {
    id: string;
    url?: string | null;
    name?: string | null;
    selected?: boolean;
}

export interface App {
    id: string;
    url?: string | null;
    selected?: boolean;
}

export interface ExperienceGroup {
    title?: TextTranslation[];
    subtitle?: TextTranslation[];
    experiences?: Experience[];
}

export interface Experience {
    id?: number;
    loading?: boolean;
    eraseLoading?: boolean;
    image_url?: string;
    text_translations?: TextTranslation[];
}

export interface Layout {
    logo_url: string;
    icon_url: string;
    preview_url: string;
    carousel: Carousel[];
    steps: Step[];
    experience_group: ExperienceGroup;
}

export interface Carousel {
    id?: number;
    loading?: boolean;
    eraseLoading?: boolean;
    image_url?: string;
    title?: TextTranslation[];
    subtitle?: TextTranslation[];
}

export interface Step {
    id?: number;
    loading?: boolean;
    eraseLoading?: boolean;
    image_url?: string;
    title?: TextTranslation[];
    list?: StepList[];
}
export interface StepList {
    id?: number;
    text_translations?: TextTranslation[];
}

export interface TextTranslation {
    lang: string;
    text: string;
}

export interface Limit {
    content: number;
    days_before_payment: number;
}

export interface Maps {
    marker_type: string;
}

export const SocialMedias = [
    {
        id: 'facebook',
        name: 'social_media.facebook',
        selected: false,
    },
    {
        id: 'instagram',
        name: 'social_media.instagram',
        selected: false,
    },
    {
        id: 'tiktok',
        name: 'social_media.tiktok',
        selected: false,
    },
    {
        id: 'twitter',
        name: 'social_media.twitter',
        selected: false,
    },
    {
        id: 'youtube',
        name: 'social_media.youtube',
        selected: false,
    },
    {
        id: 'linkedin',
        name: 'social_media.linkedin',
        selected: false,
    },
];

export const Apps = [
    {
        id: 'apple_store',
        name: 'applications.apple_store',
        selected: false,
    },
    {
        id: 'google_play',
        name: 'applications.google_play',
        selected: false,
    },
];

export const panelList: Panel[] = [
    {
        id: 'ecommerce',
        icon: 'heroicons_outline:shopping-bag',
        title: 'basic_information.label',
        description: 'ecommerce.description',
    },
    {
        id: 'links.information',
        icon: 'heroicons_outline:link',
        title: 'information_links.label',
        description: 'information_links.description',
    },
    {
        id: 'cost.per.day.filter',
        icon: 'heroicons_outline:funnel',
        title: 'cost_per_day.label',
        description: 'cost_per_day.description',
    },
    {
        id: 'dimensions',
        icon: 'heroicons_outline:cube-transparent',
        title: 'dimensions.label',
        description: 'dimensions.description',
    },
    {
        id: 'social.media',
        icon: 'heroicons_outline:globe-alt',
        title: 'social_medias.label',
        description: 'social_media.description',
    },
    {
        id: 'apps',
        icon: 'heroicons_outline:device-phone-mobile',
        title: 'applications.label',
        description: 'applications.description',
    },
    {
        id: 'carrousel',
        icon: 'heroicons_outline:film',
        title: 'carousel.label',
        description: 'carousel.description',
    },
    {
        id: 'steps',
        icon: 'heroicons_outline:photo',
        title: 'steps.label',
        description: 'steps.description',
    },
    {
        id: 'experiences',
        icon: 'heroicons_outline:star',
        title: 'experiences.label',
        description: 'experiences.description',
    },
    {
        id: 'currency',
        icon: 'heroicons_outline:currency-dollar',
        title: 'currency.label',
        description: 'currency.description',
    },
    {
        id: 'category',
        icon: 'heroicons_outline:tag',
        title: 'notifications.label',
        description: 'notifications.description',
    },
];
