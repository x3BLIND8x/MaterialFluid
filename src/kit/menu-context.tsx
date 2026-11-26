import {createContext} from 'react';
import type {MenuModel} from './menu-state';
/** An optional delivery driver owns the same state as the eventual renderer. */
export const MenuModelContext=createContext<MenuModel<unknown>|null>(null);
