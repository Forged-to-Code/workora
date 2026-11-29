import React from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {App} from './App';
import {StreetMap} from './StreetMap';
import './style.css';
const config={demo:import.meta.env.VITE_DEMO_MODE==='true',url:import.meta.env.VITE_SUPABASE_URL||'',key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||''};
const queryClient=new QueryClient({defaultOptions:{queries:{retry:1,staleTime:30000}}});
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={queryClient}><App config={config} StreetMap={StreetMap}/></QueryClientProvider>);
