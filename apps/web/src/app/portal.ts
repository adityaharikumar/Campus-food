import type {Role} from '../shared/types';
const path=window.location.pathname.replace(/\/+$/, '')||'/';
export const portal:Role=path==='/admin'?'admin':path==='/kitchen'?'kitchen':'student';
export const validPortal=['/','/order','/kitchen','/admin'].includes(path);
export const portalNames={student:'Campus Food',kitchen:'Kitchen dispatch',admin:'Canteen operations'};
