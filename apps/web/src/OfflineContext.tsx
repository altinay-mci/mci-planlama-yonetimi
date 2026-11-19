import {createContext,useContext} from 'react';
export const OfflineContext=createContext({enabled:false});
export const useOffline=()=>useContext(OfflineContext);
