import { motion } from 'motion/react';
import { ReactElement } from 'react';
export declare const defaultIconPath = "/icons/";
export declare const oldIconPath = "/icons_old/";
export declare const CreateIconOld: (standardName: string) => string;
export declare const CreateIcon: (standardName: string, size?: string, fileExtension?: string) => string;
export interface IWindowSymbols {
    close: string;
    min: string;
    max: string;
    unmax: string;
    search: string;
}
export declare const WindowSymbols: IWindowSymbols;
export interface IIcons {
    [key: string]: string;
}
export declare const Icons: IIcons;
export declare const Icon: (props: {
    icon: keyof IIcons;
    elmtype?: keyof typeof motion;
    [key: string]: any;
}) => ReactElement;
export declare const iconPathToIcon: (x: string) => string;
export declare const DesktopIcons: {
    id: string;
    target: string;
    icon: string;
    title: string;
}[];
export declare const StartMenuIcon: {
    name: string;
    background: string;
    icon: string;
    target: string;
}[];
export declare const IconsOld: IIcons;
