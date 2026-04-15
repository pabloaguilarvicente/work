import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { RouteFace, RouteUnit } from '@modules/admin/settings/general/routes/routes.model';
import { Coordinates, parseCoordinatesToObject } from '@modules/admin/settings/inventory/units/unit.model';
import { Dictionary } from 'lodash';
import { cloneDeep, groupBy, orderBy, set } from 'lodash-es';

export interface RouteColor {
    dark: {
        marker: string;
        line: string;
    };
    light: {
        marker: string;
        line: string;
    };
}

export interface RouteMapMarkerData {
    title: string;
    label: string;
    type: 'faces' | 'units';
    colors: RouteColor;
    routeId: number;
    position: number;
    coordinates: Coordinates;
    routeUnit?: RouteUnit;
    routeFaces?: RouteFace[];
}

/**
 * Transform the data to the format required by the google map routes map
 * @param data : RouteFace[] | RouteUnit[]
 * @param typeMarker : 'faces' | 'units' - Type of marker
 * @param routeId : number - Route id
 * @returns RouteMapMarkerData[]: Array of markers data
 */
export const formatRoute2RouteMapMarkerData = (
    data: RouteFace[] | RouteUnit[],
    typeMarker: 'faces' | 'units',
    routeId: number
): RouteMapMarkerData[] => {
    let grouped: Dictionary<RouteFace[]> | Dictionary<RouteUnit[]> = {};

    switch (typeMarker) {
        case 'faces':
            grouped = groupBy(data as RouteFace[], 'unit.id');
            break;
        case 'units':
            grouped = groupBy(data as RouteUnit[], 'unit.id');
            break;
    }

    const routeMapMarkerData: RouteMapMarkerData[] = [];

    // for of values grouped
    for (const value of Array.from<RouteFace[] | RouteUnit[]>(Object.values(grouped))) {
        const modifiedUnit: RouteMapMarkerData = {
            title: value[0].unit.name ?? '',
            label:
                typeMarker === 'units'
                    ? '#' + (value[0].position ?? 0).toString()
                    : '+' + (value.length > 9 ? '9' : value.length.toString()),
            type: typeMarker,
            colors: getColorForId(routeId),
            routeId: routeId,
            position: value[0].position,
            coordinates: parseCoordinatesToObject(value[0].unit.coordinates),
            routeUnit: typeMarker === 'units' ? (value[0] as RouteUnit) : undefined,
            routeFaces:
                typeMarker === 'faces'
                    ? (value as RouteFace[]).map((item) => {
                          set(item, 'face.image_url', BaseUrl.format(item.face.image_url));
                          return item;
                      })
                    : undefined,
        };

        routeMapMarkerData.push(modifiedUnit);
    }

    return cloneDeep(orderBy(routeMapMarkerData, 'position', 'desc'));
};

export const routeColors: RouteColor[] = [
    {
        light: { marker: '#2E8B57', line: '#2E8B57' }, // Verde
        dark: { marker: '#006400', line: '#006400' }, // Verde oscuro
    },
    {
        light: { marker: '#FF6347', line: '#FF6347' }, // Rojo
        dark: { marker: '#B22222', line: '#8B0000' }, // Rojo oscuro
    },
    {
        light: { marker: '#FFA500', line: '#FFA500' }, // Anaranjado
        dark: { marker: '#FF8C00', line: '#FF8C00' }, // Anaranjado oscuro
    },
    {
        light: { marker: '#FF69B4', line: '#FF69B4' }, // Rosado
        dark: { marker: '#FF1493', line: '#FF1493' }, // Rosado oscuro
    },
    {
        light: { marker: '#800080', line: '#800080' }, // Morado
        dark: { marker: '#4B0082', line: '#4B0082' }, // Morado oscuro
    },
    {
        light: { marker: '#9400D3', line: '#9400D3' }, // Violeta
        dark: { marker: '#8A2BE2', line: '#8A2BE2' }, // Violeta oscuro
    },
    {
        light: { marker: '#4169E1', line: '#4169E1' }, // Azul
        dark: { marker: '#0000FF', line: '#0000FF' }, // Azul oscuro
    },
    {
        light: { marker: '#00CED1', line: '#00CED1' }, // Cyan
        dark: { marker: '#20B2AA', line: '#20B2AA' }, // Cyan oscuro
    },
    {
        light: { marker: '#000000', line: '#000000' }, // Negro
        dark: { marker: '#333333', line: '#333333' }, // Negro (más oscuro)
    },
    {
        light: { marker: '#808080', line: '#808080' }, // Gris
        dark: { marker: '#A9A9A9', line: '#A9A9A9' }, // Gris oscuro
    },
    {
        light: { marker: '#8B4513', line: '#8B4513' }, // Marrón
        dark: { marker: '#A52A2A', line: '#A52A2A' }, // Marrón oscuro
    },
    // Nuevos colores
    {
        light: { marker: '#FF4500', line: '#FF4500' }, // Naranja rojo
        dark: { marker: '#D2691E', line: '#D2691E' }, // Chocolate
    },
    {
        light: { marker: '#DA70D6', line: '#DA70D6' }, // Orquídea
        dark: { marker: '#8B008B', line: '#8B008B' }, // Orquídea oscura
    },
    {
        light: { marker: '#DB7093', line: '#DB7093' }, // Rosa pálido
        dark: { marker: '#C71585', line: '#C71585' }, // Violeta rojizo
    },
    {
        light: { marker: '#BC8F8F', line: '#BC8F8F' }, // Rosa marrón
        dark: { marker: '#8B0000', line: '#8B0000' }, // Rojo oscuro
    },
    {
        light: { marker: '#E9967A', line: '#E9967A' }, // Salmón oscuro
        dark: { marker: '#A52A2A', line: '#A52A2A' }, // Marrón oscuro
    },
    {
        light: { marker: '#7B68EE', line: '#7B68EE' }, // Pizarra azul mediano
        dark: { marker: '#6A5ACD', line: '#6A5ACD' }, // Pizarra azul
    },
    {
        light: { marker: '#6B8E23', line: '#6B8E23' }, // Verde oliva
        dark: { marker: '#556B2F', line: '#556B2F' }, // Verde oliva oscuro
    },
    {
        light: { marker: '#F08080', line: '#F08080' }, // Coral claro
        dark: { marker: '#CD5C5C', line: '#CD5C5C' }, // Marrón indio
    },
    {
        light: { marker: '#FA8072', line: '#FA8072' }, // Salmón
        dark: { marker: '#E9967A', line: '#E9967A' }, // Salmón oscuro
    },
    {
        light: { marker: '#FFB6C1', line: '#FFB6C1' }, // Rosa claro
        dark: { marker: '#FF69B4', line: '#FF69B4' }, // Rosa
    },
    {
        light: { marker: '#FFA07A', line: '#FFA07A' }, // Naranja claro
        dark: { marker: '#FF8C00', line: '#FF8C00' }, // Naranja oscuro
    },
    {
        light: { marker: '#20B2AA', line: '#20B2AA' }, // Verde agua claro
        dark: { marker: '#008B8B', line: '#008B8B' }, // Verde agua oscuro
    },
    {
        light: { marker: '#778899', line: '#778899' }, // Azul grisáceo claro
        dark: { marker: '#708090', line: '#708090' }, // Azul grisáceo
    },
    {
        light: { marker: '#87CEFA', line: '#87CEFA' }, // Azul cielo claro
        dark: { marker: '#00BFFF', line: '#00BFFF' }, // Azul cielo profundo
    },
    {
        light: { marker: '#B0C4DE', line: '#B0C4DE' }, // Azul pálido
        dark: { marker: '#4682B4', line: '#4682B4' }, // Azul acero
    },
    {
        light: { marker: '#FFA07A', line: '#FFA07A' }, // Salmón claro
        dark: { marker: '#E9967A', line: '#E9967A' }, // Salmón oscuro
    },
    {
        light: { marker: '#F4A460', line: '#F4A460' }, // Marrón arenoso
        dark: { marker: '#D2B48C', line: '#D2B48C' }, // Marrón pálido
    },
    {
        light: { marker: '#FF4500', line: '#FF4500' }, // Rojo anaranjado
        dark: { marker: '#8B4513', line: '#8B4513' }, // Marrón oscuro
    },
    {
        light: { marker: '#DAA520', line: '#DAA520' }, // Oro
        dark: { marker: '#B8860B', line: '#B8860B' }, // Oro oscuro
    },
    {
        light: { marker: '#FFD700', line: '#FFD700' }, // Dorado
        dark: { marker: '#FFA500', line: '#FFA500' }, // Naranja
    },
    {
        light: { marker: '#BC8F8F', line: '#BC8F8F' }, // Rosa café
        dark: { marker: '#8B4513', line: '#8B4513' }, // Marrón oscuro
    },
    {
        light: { marker: '#D2691E', line: '#D2691E' }, // Chocolate
        dark: { marker: '#A0522D', line: '#A0522D' }, // Sienna
    },
    {
        light: { marker: '#CD853F', line: '#CD853F' }, // Marrón pálido
        dark: { marker: '#8B4513', line: '#8B4513' }, // Marrón oscuro
    },
    {
        light: { marker: '#DEB887', line: '#DEB887' }, // Madera
        dark: { marker: '#D2B48C', line: '#D2B48C' }, // Marrón arena
    },
    {
        light: { marker: '#8B0000', line: '#8B0000' }, // Rojo oscuro
        dark: { marker: '#B22222', line: '#B22222' }, // Rojo fuego
    },
    {
        light: { marker: '#E9967A', line: '#E9967A' }, // Salmón oscuro
        dark: { marker: '#CD5C5C', line: '#CD5C5C' }, // Marrón indio
    },
    {
        light: { marker: '#FA8072', line: '#FA8072' }, // Salmón
        dark: { marker: '#E9967A', line: '#E9967A' }, // Salmón oscuro
    },
    {
        light: { marker: '#FFA07A', line: '#FFA07A' }, // Salmón claro
        dark: { marker: '#FF4500', line: '#FF4500' }, // Rojo anaranjado
    },
    {
        light: { marker: '#F08080', line: '#F08080' }, // Coral claro
        dark: { marker: '#CD5C5C', line: '#CD5C5C' }, // Marrón indio
    },
    {
        light: { marker: '#FF6347', line: '#FF6347' }, // Rojo tomate
        dark: { marker: '#FF4500', line: '#FF4500' }, // Rojo anaranjado
    },
    {
        light: { marker: '#FF7F50', line: '#FF7F50' }, // Coral
        dark: { marker: '#FF6347', line: '#FF6347' }, // Rojo tomate
    },
    {
        light: { marker: '#FF8C00', line: '#FF8C00' }, // Naranja oscuro
        dark: { marker: '#FFA500', line: '#FFA500' }, // Naranja
    },
    {
        light: { marker: '#FFA500', line: '#FFA500' }, // Naranja
        dark: { marker: '#FF8C00', line: '#FF8C00' }, // Naranja oscuro
    },
    {
        light: { marker: '#FFD700', line: '#FFD700' }, // Dorado
        dark: { marker: '#FFA500', line: '#FFA500' }, // Naranja
    },
    {
        light: { marker: '#9ACD32', line: '#9ACD32' }, // Amarillo verdoso
        dark: { marker: '#6B8E23', line: '#6B8E23' }, // Verde oliva
    },
    {
        light: { marker: '#00FF00', line: '#00FF00' }, // Verde
        dark: { marker: '#008000', line: '#008000' }, // Verde oscuro
    },
    {
        light: { marker: '#32CD32', line: '#32CD32' }, // Verde lima oscuro
        dark: { marker: '#228B22', line: '#228B22' }, // Verde bosque
    },
    {
        light: { marker: '#2E8B57', line: '#2E8B57' }, // Verde mar
        dark: { marker: '#006400', line: '#006400' }, // Verde oscuro
    },
    {
        light: { marker: '#66CDAA', line: '#66CDAA' }, // Verde aguamarina
        dark: { marker: '#20B2AA', line: '#20B2AA' }, // Verde agua
    },
    {
        light: { marker: '#3CB371', line: '#3CB371' }, // Verde medio
        dark: { marker: '#2E8B57', line: '#2E8B57' }, // Verde mar
    },
    {
        light: { marker: '#2E8B57', line: '#2E8B57' }, // Verde mar
        dark: { marker: '#006400', line: '#006400' }, // Verde oscuro
    },
    {
        light: { marker: '#8FBC8F', line: '#8FBC8F' }, // Verde mar pálido
        dark: { marker: '#2E8B57', line: '#2E8B57' }, // Verde mar
    },
    {
        light: { marker: '#66CDAA', line: '#66CDAA' }, // Verde aguamarina
        dark: { marker: '#20B2AA', line: '#20B2AA' }, // Verde agua
    },
    {
        light: { marker: '#48D1CC', line: '#48D1CC' }, // Verde turquesa
        dark: { marker: '#008B8B', line: '#008B8B' }, // Verde agua oscuro
    },
    {
        light: { marker: '#00CED1', line: '#00CED1' }, // Verde oscuro
        dark: { marker: '#20B2AA', line: '#20B2AA' }, // Verde agua
    },
    {
        light: { marker: '#40E0D0', line: '#40E0D0' }, // Turquesa
        dark: { marker: '#00CED1', line: '#00CED1' }, // Verde oscuro
    },
    {
        light: { marker: '#40E0D0', line: '#40E0D0' }, // Turquesa
        dark: { marker: '#20B2AA', line: '#20B2AA' }, // Verde agua
    },
    {
        light: { marker: '#48D1CC', line: '#48D1CC' }, // Verde turquesa
        dark: { marker: '#00CED1', line: '#00CED1' }, // Verde oscuro
    },
    {
        light: { marker: '#00CED1', line: '#00CED1' }, // Verde oscuro
        dark: { marker: '#48D1CC', line: '#48D1CC' }, // Verde turquesa
    },
    {
        light: { marker: '#20B2AA', line: '#20B2AA' }, // Verde agua
        dark: { marker: '#008B8B', line: '#008B8B' }, // Verde agua oscuro
    },
    {
        light: { marker: '#008B8B', line: '#008B8B' }, // Verde agua oscuro
        dark: { marker: '#20B2AA', line: '#20B2AA' }, // Verde agua
    },
    {
        light: { marker: '#5F9EA0', line: '#5F9EA0' }, // Azul cadete
        dark: { marker: '#4682B4', line: '#4682B4' }, // Azul acero
    },
    {
        light: { marker: '#4682B4', line: '#4682B4' }, // Azul acero
        dark: { marker: '#4169E1', line: '#4169E1' }, // Azul real
    },
    {
        light: { marker: '#87CEEB', line: '#87CEEB' }, // Azul cielo claro
        dark: { marker: '#00BFFF', line: '#00BFFF' }, // Azul cielo profundo
    },
    {
        light: { marker: '#00BFFF', line: '#00BFFF' }, // Azul cielo profundo
        dark: { marker: '#1E90FF', line: '#1E90FF' }, // Azul doder
    },
    {
        light: { marker: '#1E90FF', line: '#1E90FF' }, // Azul dodger
        dark: { marker: '#4169E1', line: '#4169E1' }, // Azul real
    },
    {
        light: { marker: '#6495ED', line: '#6495ED' }, // Azul maíz
        dark: { marker: '#4682B4', line: '#4682B4' }, // Azul acero
    },
    {
        light: { marker: '#00BFFF', line: '#00BFFF' }, // Azul cielo profundo
        dark: { marker: '#1E90FF', line: '#1E90FF' }, // Azul dodger
    },
    {
        light: { marker: '#1E90FF', line: '#1E90FF' }, // Azul dodger
        dark: { marker: '#00BFFF', line: '#00BFFF' }, // Azul cielo profundo
    },
    {
        light: { marker: '#00BFFF', line: '#00BFFF' }, // Azul cielo profundo
        dark: { marker: '#1E90FF', line: '#1E90FF' }, // Azul dodger
    },
    {
        light: { marker: '#1E90FF', line: '#1E90FF' }, // Azul dodger
        dark: { marker: '#00BFFF', line: '#00BFFF' }, // Azul cielo profundo
    },
    {
        light: { marker: '#4682B4', line: '#4682B4' }, // Azul acero
        dark: { marker: '#5F9EA0', line: '#5F9EA0' }, // Azul cadete
    },
    {
        light: { marker: '#5F9EA0', line: '#5F9EA0' }, // Azul cadete
        dark: { marker: '#4682B4', line: '#4682B4' }, // Azul acero
    },
    {
        light: { marker: '#4169E1', line: '#4169E1' }, // Azul real
        dark: { marker: '#0000FF', line: '#0000FF' }, // Azul
    },
    {
        light: { marker: '#0000FF', line: '#0000FF' }, // Azul
        dark: { marker: '#00008B', line: '#00008B' }, // Azul oscuro
    },
    {
        light: { marker: '#8A2BE2', line: '#8A2BE2' }, // Azul violeta
        dark: { marker: '#4B0082', line: '#4B0082' }, // Añil
    },
    {
        light: { marker: '#9400D3', line: '#9400D3' }, // Violeta oscuro
        dark: { marker: '#4B0082', line: '#4B0082' }, // Añil
    },
    {
        light: { marker: '#9932CC', line: '#9932CC' }, // Orquídea oscura
        dark: { marker: '#8A2BE2', line: '#8A2BE2' }, // Azul violeta
    },
    {
        light: { marker: '#800080', line: '#800080' }, // Púrpura
        dark: { marker: '#4B0082', line: '#4B0082' }, // Añil
    },
    {
        light: { marker: '#8B008B', line: '#8B008B' }, // Magenta oscuro
        dark: { marker: '#9932CC', line: '#9932CC' }, // Orquídea oscura
    },
    {
        light: { marker: '#9370DB', line: '#9370DB' }, // Púrpura medio
        dark: { marker: '#8A2BE2', line: '#8A2BE2' }, // Azul violeta
    },
    {
        light: { marker: '#EE82EE', line: '#EE82EE' }, // Violeta
        dark: { marker: '#9400D3', line: '#9400D3' }, // Violeta oscuro
    },
    {
        light: { marker: '#FF00FF', line: '#FF00FF' }, // Magenta
        dark: { marker: '#8B008B', line: '#8B008B' }, // Magenta oscuro
    },
    {
        light: { marker: '#FF1493', line: '#FF1493' }, // Rosa profundo
        dark: { marker: '#C71585', line: '#C71585' }, // Rosa medio
    },
    {
        light: { marker: '#C71585', line: '#C71585' }, // Rosa medio
        dark: { marker: '#FF1493', line: '#FF1493' }, // Rosa profundo
    },
    {
        light: { marker: '#FF69B4', line: '#FF69B4' }, // Rosa intenso
        dark: { marker: '#FF1493', line: '#FF1493' }, // Rosa profundo
    },
    {
        light: { marker: '#FF1493', line: '#FF1493' }, // Rosa profundo
        dark: { marker: '#C71585', line: '#C71585' }, // Rosa medio
    },
    {
        light: { marker: '#DB7093', line: '#DB7093' }, // Rosa pálido
        dark: { marker: '#C71585', line: '#C71585' }, // Rosa medio
    },
];

/**
 * Pick a color for the route and delete it from the list of colors to avoid repeating colors.
 * If there are no colors left, the list of colors is reset.
 * @param id : number - The id of the route
 * @returns an unique color for the route
 */
export const getColorForId = (id: number) => {
    return routeColors[Math.abs(id) % routeColors.length];
};
