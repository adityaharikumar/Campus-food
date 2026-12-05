import {lazy,Suspense,useState,useEffect} from 'react';
import {portal,portalNames,validPortal} from './portal';
import {request,post,type Session} from '../lib/api';
import {SignIn} from '../features/session/SignIn';
import {BrandHeader} from '../components/BrandHeader';
const Customer=lazy(()=>import('../features/student/CustomerDashboard'));
const Kitchen=lazy(()=>import('../features/kitchen/KitchenDashboard'));
const Admin=lazy(()=>import('../features/admin/AdminDashboard'));
export function AppShell(){
 const [session,setSession]=useState<Session|null>(null),[error,setError]=useState('');
 const reload=()=>request<Session>('/session').then(setSession).catch(()=>setError('Could not connect to the canteen.'));
 useEffect(()=>{document.title=portalNames[portal]+' | Main Canteen';void reload();},[]);
 if(!validPortal)return <main className="content"><h1>Page not found</h1><a href="/order">Open the menu</a></main>;
 if(!session)return <main className="content" role="status">{error||'Opening the canteen…'} {error&&<button onClick={()=>void reload()}>Retry</button>}</main>;
 if(!session.user||session.user.role!==portal)return <SignIn preview={session.preview} onLogin={user=>setSession({...session,user})}/>;
 async function signOut(){try{await post('/session/logout');setSession(s=>s&&({...s,user:null}));}catch{setError('Could not sign out. Please retry.');}}
 return <main className={'app-shell portal-'+portal}><BrandHeader user={session.user} onExit={signOut}/>
 {error&&<p role="alert">{error}</p>}<Suspense fallback={<p role="status">Loading…</p>}>{portal==='admin'?<Admin/>:portal==='kitchen'?<Kitchen/>:<Customer user={session.user}/>}</Suspense></main>;
}
